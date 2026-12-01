const crypto = require("node:crypto");
const dns = require("node:dns").promises;
const http = require("node:http");
const https = require("node:https");
const net = require("node:net");
const { URL } = require("node:url");

const QINIU_FAILOVER_ENDPOINTS = [
  "https://up-z0.qiniup.com/",
  "https://up.qiniup.com/",
  "https://upload.qiniup.com/",
  "https://upload-z0.qiniup.com/"
];

function firstDefined(...values) {
  for (const val of values) {
    if (val !== undefined && val !== null && val !== "") return val;
  }
  return undefined;
}

function isQiniuUpload(config = {}, endpoint = "") {
  return Boolean(config.qnToken || config.qiniuToken || config.uploadToken)
    || /(^|\.)qiniup\.com$/i.test(String(endpoint || ""))
    || /qiniup\.com/i.test(String(endpoint || ""));
}

/**
 * Build an ordered, deduplicated list of upload endpoints.
 * Qiniu gets HTTPS failover clusters so a stalled upload host can be skipped.
 */
function buildOssEndpointCandidates(primaryEndpoint, config = {}) {
  const candidates = [];
  const pushUnique = (rawUrl) => {
    const clean = String(rawUrl || "").trim();
    if (!clean) return;
    try {
      const normalized = new URL(clean).toString();
      if (!candidates.includes(normalized)) candidates.push(normalized);
    } catch {
      if (!candidates.includes(clean)) candidates.push(clean);
    }
  };

  const qiniu = isQiniuUpload(config, primaryEndpoint);
  const primary = qiniu ? String(primaryEndpoint || "").replace(/^http:/i, "https:") : primaryEndpoint;
  if (/^https:\/\/upload\.qiniup\.com\/?$/i.test(primary || "")) {
    pushUnique(QINIU_FAILOVER_ENDPOINTS[0]);
  }
  pushUnique(primary);
  if (qiniu) {
    for (const fallback of QINIU_FAILOVER_ENDPOINTS) {
      pushUnique(fallback);
    }
  }
  return candidates;
}

function extractOssFieldEntries(config = {}, objectKey = "") {
  const qiniuToken = firstDefined(config.qnToken, config.qiniuToken, config.uploadToken);
  const fieldMap = qiniuToken
    ? {
        key: objectKey,
        token: qiniuToken
      }
    : config.txHostUrl && config.txPolicy
      ? {
          key: objectKey,
          policy: config.txPolicy,
          "q-sign-algorithm": "sha1",
          "q-ak": config.txQak,
          "q-key-time": config.txQkeyTime,
          "q-signature": config.txQsignature,
          success_action_status: "200"
        }
      : {
          key: objectKey,
          policy: firstDefined(config.policy, config.Policy),
          signature: firstDefined(config.signature, config.Signature),
          OSSAccessKeyId: firstDefined(
            config.OSSAccessKeyId,
            config.accessid,
            config.accessId,
            config.AccessKeyId,
            config.accessKeyId
          ),
          success_action_status: firstDefined(config.success_action_status, config.successActionStatus, "200"),
          callback: config.callback,
          "x-oss-security-token": firstDefined(config.securityToken, config.SecurityToken, config.token, config.stsToken)
        };

  const entries = [];
  const seenKeys = new Set();
  for (const [k, v] of Object.entries(fieldMap)) {
    if (v === undefined || v === null || v === "") continue;
    seenKeys.add(k);
    entries.push([k, String(v)]);
  }

  const extraFields = config.formData || config.form || config.fields;
  if (extraFields && typeof extraFields === "object") {
    for (const [k, v] of Object.entries(extraFields)) {
      if (!seenKeys.has(k) && v !== undefined && v !== null) {
        seenKeys.add(k);
        entries.push([k, String(v)]);
      }
    }
  }
  return entries;
}

function sanitizeHeaderToken(value, fallback) {
  const clean = String(value || "").replace(/["\r\n]/g, "").trim();
  return clean || fallback;
}

/**
 * Encode multipart/form-data synchronously into a single contiguous Buffer with known Content-Length.
 */
function encodeOssMultipartBuffer({ fields = [], fileName = "upload.jpg", contentType = "image/jpeg", buffer }) {
  const boundary = `----YouChatOssBoundary${crypto.randomBytes(8).toString("hex")}`;
  const chunks = [];
  for (const [name, val] of fields) {
    const safeName = sanitizeHeaderToken(name, "field");
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${safeName}"\r\n\r\n${String(val)}\r\n`,
        "utf8"
      )
    );
  }
  const safeFile = sanitizeHeaderToken(fileName, "upload.jpg");
  const safeMime = String(contentType || "application/octet-stream").replace(/[\r\n]/g, "").trim() || "application/octet-stream";
  chunks.push(
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${safeFile}"\r\nContent-Type: ${safeMime}\r\n\r\n`,
      "utf8"
    )
  );
  chunks.push(Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer || ""));
  chunks.push(Buffer.from(`\r\n--${boundary}--\r\n`, "utf8"));

  return {
    bodyBuffer: Buffer.concat(chunks),
    contentTypeHeader: `multipart/form-data; boundary=${boundary}`
  };
}

/**
 * Pick an IPv4 address from a /24 subnet (or IP) we haven't tried yet so retries avoid the same stalled VIP.
 */
async function resolveDiverseIpv4(hostname, triedIps = new Set(), triedSubnets = new Set()) {
  const host = String(hostname || "").trim().replace(/^\[|\]$/g, "");
  if (!host || net.isIP(host)) return "";
  try {
    const entries = await dns.lookup(host, { all: true, family: 4 });
    const ips = [...new Set(entries.map((entry) => entry?.address).filter((ip) => ip && net.isIPv4(ip)))];
    if (!ips.length) return "";
    const freshSubnetIp = ips.find((ip) => !triedSubnets.has(ip.split(".").slice(0, 3).join(".")));
    if (freshSubnetIp) return freshSubnetIp;
    const freshIp = ips.find((ip) => !triedIps.has(ip));
    return freshIp || "";
  } catch {
    return "";
  }
}

/**
 * Perform a single fresh TCP/TLS upload (agent: false) so stale NAT/keep-alive sockets cannot hang.
 */
function postMultipartOnce(endpointUrl, options = {}) {
  const {
    bodyBuffer,
    contentTypeHeader,
    connectTimeoutMs = 4000,
    attemptTimeoutMs = 18000,
    family = 4,
    tlsMaxVersion = "TLSv1.2",
    resolvedIp = "",
    httpImpl = http,
    httpsImpl = https
  } = options;

  const target = new URL(endpointUrl);
  const isHttps = target.protocol === "https:";
  const transport = isHttps ? httpsImpl : httpImpl;
  const startedAt = Date.now();

  return new Promise((resolve, reject) => {
    let settled = false;
    let connectTimer = null;
    let totalTimer = null;

    const cleanup = () => {
      if (connectTimer) {
        clearTimeout(connectTimer);
        connectTimer = null;
      }
      if (totalTimer) {
        clearTimeout(totalTimer);
        totalTimer = null;
      }
    };

    const fail = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      const wrapped = err instanceof Error ? err : new Error(String(err || "OSS upload error"));
      wrapped.elapsedMs = Date.now() - startedAt;
      wrapped.endpoint = endpointUrl;
      if (resolvedIp) wrapped.resolvedIp = resolvedIp;
      reject(wrapped);
    };

    const req = transport.request({
      protocol: target.protocol,
      ...(resolvedIp ? { host: resolvedIp } : { hostname: target.hostname }),
      port: target.port || (isHttps ? 443 : 80),
      path: `${target.pathname || "/"}${target.search || ""}`,
      method: "POST",
      agent: false,
      family,
      servername: isHttps ? target.hostname : undefined,
      ...(isHttps && tlsMaxVersion ? { maxVersion: tlsMaxVersion } : {}),
      headers: {
        Host: target.host,
        "Content-Type": contentTypeHeader,
        "Content-Length": String(bodyBuffer.length),
        Connection: "close",
        "User-Agent": "YouChat-OSS-Uploader/1.0"
      }
    }, (res) => {
      const resChunks = [];
      res.on("data", (chunk) => resChunks.push(chunk));
      res.on("end", () => {
        if (settled) return;
        settled = true;
        cleanup();
        const text = Buffer.concat(resChunks).toString("utf8");
        const status = Number(res.statusCode || 0);
        resolve({
          ok: status >= 200 && status < 300,
          status,
          text,
          headers: res.headers || {},
          endpoint: endpointUrl,
          resolvedIp: resolvedIp || undefined,
          elapsedMs: Date.now() - startedAt
        });
      });
      res.on("error", fail);
    });

    connectTimer = setTimeout(() => {
      const err = new Error(`OSS connect/handshake timed out after ${Math.round(connectTimeoutMs / 1000)}s`);
      err.code = "ETIMEDOUT";
      req.destroy(err);
      fail(err);
    }, connectTimeoutMs);

    totalTimer = setTimeout(() => {
      const err = new Error(`OSS upload timed out after ${Math.round(attemptTimeoutMs / 1000)}s`);
      err.code = "ETIMEDOUT";
      req.destroy(err);
      fail(err);
    }, attemptTimeoutMs);

    req.on("socket", (socket) => {
      const clearHandshake = () => {
        if (connectTimer) {
          clearTimeout(connectTimer);
          connectTimer = null;
        }
      };
      if (isHttps) {
        socket.once("secureConnect", clearHandshake);
      } else {
        socket.once("connect", clearHandshake);
      }
      socket.on("error", fail);
    });

    req.on("error", fail);
    req.end(bodyBuffer);
  });
}

function isNonRetryableClientStatus(status) {
  const code = Number(status || 0);
  if (code < 400 || code >= 500) return false;
  // Retry 408 timeout and 429 rate-limit; fast-fail on billing/auth errors such as 451 / 403 / 401 / 400
  return code !== 408 && code !== 429;
}

/**
 * Upload an OSS/Qiniu image buffer with fresh TCP connections and automatic multi-endpoint failover.
 */
async function uploadOssWithFailover(options = {}) {
  const {
    primaryEndpoint,
    config = {},
    objectKey = "",
    fileName = "upload.jpg",
    contentType = "image/jpeg",
    buffer,
    connectTimeoutMs = 4000,
    attemptTimeoutMs,
    totalTimeoutMs = 55000,
    verifyExistingUrl = null,
    httpImpl,
    httpsImpl,
    endpointsOverride = null
  } = options;

  const qiniuMode = isQiniuUpload(config, primaryEndpoint);
  const endpoints = Array.isArray(endpointsOverride) && endpointsOverride.length
    ? endpointsOverride
    : buildOssEndpointCandidates(primaryEndpoint, config);
  if (!endpoints.length) {
    throw new Error("OSS upload endpoint is missing");
  }

  const fields = extractOssFieldEntries(config, objectKey);
  const payload = encodeOssMultipartBuffer({ fields, fileName, contentType, buffer });
  const perAttemptMs = Number.isFinite(Number(attemptTimeoutMs))
    ? Math.max(100, Number(attemptTimeoutMs))
    : (payload.bodyBuffer.length > 500 * 1024 ? 26000 : 18000);
  const startedAt = Date.now();
  const attempts = [];
  const triedIps = new Set();
  const triedSubnets = new Set();
  const useDefaultTransport = (!httpImpl || httpImpl === http) && (!httpsImpl || httpsImpl === https);
  let lastResult = null;
  let lastError = null;

  const minRemainingForRetryMs = Math.min(2500, Math.round(perAttemptMs * 0.4));
  for (let index = 0; index < endpoints.length; index += 1) {
    const endpoint = endpoints[index];
    const remainingMs = totalTimeoutMs - (Date.now() - startedAt);
    if (remainingMs <= 0 || (attempts.length > 0 && remainingMs < minRemainingForRetryMs)) break;
    const effectiveTimeout = Math.min(perAttemptMs, remainingMs);

    let resolvedIp = "";
    if (useDefaultTransport) {
      try {
        const parsed = new URL(endpoint);
        resolvedIp = await resolveDiverseIpv4(parsed.hostname, triedIps, triedSubnets);
        if (resolvedIp) {
          triedIps.add(resolvedIp);
          triedSubnets.add(resolvedIp.split(".").slice(0, 3).join("."));
        }
      } catch {
        resolvedIp = "";
      }
    }

    try {
      const res = await postMultipartOnce(endpoint, {
        bodyBuffer: payload.bodyBuffer,
        contentTypeHeader: payload.contentTypeHeader,
        connectTimeoutMs: Math.min(connectTimeoutMs, effectiveTimeout),
        attemptTimeoutMs: effectiveTimeout,
        resolvedIp,
        httpImpl,
        httpsImpl
      });
      attempts.push({
        endpoint,
        ip: resolvedIp || undefined,
        status: res.status,
        elapsedMs: res.elapsedMs,
        ok: res.ok
      });

      if (res.ok) {
        return {
          ...res,
          retryable: false,
          attempts
        };
      }

      // Qiniu returns HTTP 614 ("file exists") if an earlier timed-out attempt actually persisted objectKey
      if (qiniuMode && res.status === 614 && typeof verifyExistingUrl === "function") {
        const verifyBudgetMs = Math.min(1800, totalTimeoutMs - (Date.now() - startedAt));
        const confirmed = verifyBudgetMs > 0 && await verifyExistingUrl(objectKey, verifyBudgetMs).catch(() => false);
        if (confirmed) {
          return {
            ok: true,
            status: 200,
            text: JSON.stringify({ key: objectKey, recoveredFrom614: true }),
            headers: res.headers,
            endpoint,
            elapsedMs: res.elapsedMs,
            publicUrlVerified: true,
            retryable: false,
            attempts
          };
        }
      }

      lastResult = { ...res, retryable: !isNonRetryableClientStatus(res.status), attempts };
      if (isNonRetryableClientStatus(res.status)) {
        return lastResult;
      }
    } catch (err) {
      lastError = err;
      attempts.push({
        endpoint,
        ip: resolvedIp || undefined,
        status: 0,
        elapsedMs: Number(err?.elapsedMs || 0),
        ok: false,
        error: err?.message || String(err)
      });

      if (qiniuMode && typeof verifyExistingUrl === "function" && /upload timed out/i.test(String(err?.message || ""))) {
        const remainingAfterErr = Math.max(0, totalTimeoutMs - (Date.now() - startedAt));
        const isLastEligibleAttempt = index + 1 >= endpoints.length || remainingAfterErr < minRemainingForRetryMs;
        if (remainingAfterErr >= 500 || isLastEligibleAttempt) {
          const verifyBudgetMs = Math.max(Math.min(2000, remainingAfterErr), isLastEligibleAttempt ? 1800 : 0);
          const confirmed = verifyBudgetMs > 0 && await verifyExistingUrl(objectKey, verifyBudgetMs).catch(() => false);
          if (confirmed) {
            return {
              ok: true,
              status: 200,
              text: JSON.stringify({ key: objectKey, recoveredAfterTimeout: true }),
              headers: {},
              endpoint,
              elapsedMs: Number(err?.elapsedMs || 0),
              publicUrlVerified: true,
              retryable: false,
              attempts
            };
          }
        }
      }
    }
  }

  if (lastResult) return lastResult;
  const errToThrow = lastError || new Error("OSS upload failed across all endpoints");
  errToThrow.attempts = attempts;
  throw errToThrow;
}

const WECHAT_COMPATIBLE_HTTP_OSS_RE = /^https:\/\/(qiniu\.yunsert\.com)(\/.*)$/i;

/**
 * Convert Qiniu custom CDN HTTPS URLs whose SNI-less / older Windows TLS clients fail
 * certificate verification into HTTP so both PC and mobile WeChat robots can download them.
 */
function toWeChatCompatibleOssUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  return raw.replace(WECHAT_COMPATIBLE_HTTP_OSS_RE, "http://$1$2");
}

function probeOssUrlOnce(targetUrl, options = {}) {
  const {
    timeoutMs = 6000,
    family = 4,
    httpImpl = http,
    httpsImpl = https
  } = options;
  const target = new URL(targetUrl);
  const isHttps = target.protocol === "https:";
  const transport = isHttps ? httpsImpl : httpImpl;

  return new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const finish = (ok, status = 0, contentType = "") => {
      if (settled) return;
      settled = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      resolve({ ok, status, contentType });
    };

    const req = transport.request({
      protocol: target.protocol,
      hostname: target.hostname,
      port: target.port || (isHttps ? 443 : 80),
      path: `${target.pathname || "/"}${target.search || ""}`,
      method: "GET",
      agent: false,
      family,
      servername: isHttps ? target.hostname : undefined,
      ...(isHttps ? { maxVersion: "TLSv1.2" } : {}),
      headers: {
        Host: target.host,
        Range: "bytes=0-1023",
        Connection: "close",
        "User-Agent": "YouChat-CDN-Warmup/1.0"
      }
    }, (res) => {
      const status = Number(res.statusCode || 0);
      const ct = String(res.headers?.["content-type"] || "").toLowerCase();
      res.on("error", () => finish(false, status, ct));
      if (!(status === 200 || status === 206) || !/^(image\/|application\/octet-stream\b)/.test(ct)) {
        finish(false, status, ct);
        res.destroy();
        return;
      }
      res.once("data", (chunk) => {
        finish(chunk.length > 0, status, ct);
        res.destroy();
      });
      res.once("end", () => finish(false, status, ct));
    });

    timer = setTimeout(() => {
      req.destroy(new Error("CDN warmup timed out"));
      finish(false, 0, "");
    }, timeoutMs);

    req.on("error", () => finish(false, 0, ""));
    req.end();
  });
}

/**
 * Verify the URL the relay will fetch. Probing the other scheme can mask an unavailable URL.
 */
async function warmUpOssPublicUrl(url, options = {}) {
  const {
    retryDelaysMs = [350, 700],
    timeoutMs = 2500,
    family = 4,
    httpImpl = http,
    httpsImpl = https
  } = options;
  const target = toWeChatCompatibleOssUrl(url);
  if (!/^https?:\/\//i.test(target)) return false;

  const maxAttempts = 1 + retryDelaysMs.length;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const result = await probeOssUrlOnce(target, { timeoutMs, family, httpImpl, httpsImpl });
    if (result.ok) return true;
    if (attempt < retryDelaysMs.length) {
      await new Promise((resolve) => setTimeout(resolve, retryDelaysMs[attempt]));
    }
  }
  return false;
}

module.exports = {
  QINIU_FAILOVER_ENDPOINTS,
  buildOssEndpointCandidates,
  extractOssFieldEntries,
  encodeOssMultipartBuffer,
  postMultipartOnce,
  uploadOssWithFailover,
  toWeChatCompatibleOssUrl,
  warmUpOssPublicUrl
};
