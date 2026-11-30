const crypto = require("node:crypto");
const http = require("node:http");
const https = require("node:https");
const { URL } = require("node:url");

const QINIU_FAILOVER_ENDPOINTS = [
  "https://upload-z0.qiniup.com/",
  "https://up-z0.qiniup.com/",
  "https://up.qiniup.com/",
  "https://upload.qiniup.com/",
  "http://up-z0.qiniup.com/",
  "http://upload.qiniup.com/"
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
 * Qiniu gets z0/up/http failover clusters so a single stalled VIP never fails the upload.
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

  pushUnique(primaryEndpoint);
  if (isQiniuUpload(config, primaryEndpoint)) {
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
 * Perform a single fresh TCP/TLS upload (agent: false) so stale NAT/keep-alive sockets cannot hang.
 */
function postMultipartOnce(endpointUrl, options = {}) {
  const {
    bodyBuffer,
    contentTypeHeader,
    connectTimeoutMs = 5000,
    attemptTimeoutMs = 15000,
    family = 4,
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
      reject(wrapped);
    };

    const req = transport.request({
      protocol: target.protocol,
      hostname: target.hostname,
      port: target.port || (isHttps ? 443 : 80),
      path: `${target.pathname || "/"}${target.search || ""}`,
      method: "POST",
      agent: false,
      family,
      servername: isHttps ? target.hostname : undefined,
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
    connectTimeoutMs = 5000,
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
    : (payload.bodyBuffer.length > 800 * 1024 ? 22000 : 15000);
  const startedAt = Date.now();
  const attempts = [];
  let lastResult = null;
  let lastError = null;

  for (const endpoint of endpoints) {
    const remainingMs = totalTimeoutMs - (Date.now() - startedAt);
    if (attempts.length > 0 && remainingMs <= 1200) break;
    const effectiveTimeout = Math.min(perAttemptMs, Math.max(800, remainingMs));

    try {
      const res = await postMultipartOnce(endpoint, {
        bodyBuffer: payload.bodyBuffer,
        contentTypeHeader: payload.contentTypeHeader,
        connectTimeoutMs: Math.min(connectTimeoutMs, effectiveTimeout),
        attemptTimeoutMs: effectiveTimeout,
        httpImpl,
        httpsImpl
      });
      attempts.push({
        endpoint,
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
        const confirmed = await verifyExistingUrl(objectKey).catch(() => false);
        if (confirmed) {
          return {
            ok: true,
            status: 200,
            text: JSON.stringify({ key: objectKey, recoveredFrom614: true }),
            headers: res.headers,
            endpoint,
            elapsedMs: res.elapsedMs,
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
        status: 0,
        elapsedMs: Number(err?.elapsedMs || 0),
        ok: false,
        error: err?.message || String(err)
      });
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

function buildWarmupUrlCandidates(url) {
  const raw = String(url || "").trim();
  if (!/^https?:\/\//i.test(raw)) return [];
  const candidates = [];
  const compatible = toWeChatCompatibleOssUrl(raw);
  if (compatible) candidates.push(compatible);
  if (!candidates.includes(raw)) candidates.push(raw);
  return candidates;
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
      headers: {
        Host: target.host,
        Range: "bytes=0-1023",
        Connection: "close",
        "User-Agent": "YouChat-CDN-Warmup/1.0"
      }
    }, (res) => {
      const status = Number(res.statusCode || 0);
      const ct = String(res.headers?.["content-type"] || "").toLowerCase();
      res.resume();
      res.on("end", () => {
        const isImageOrBinary = !ct || ct.startsWith("image/") || ct.includes("octet-stream");
        const isErrorPayload = /text\/html|application\/json/i.test(ct);
        const ok = (status === 200 || status === 206) && isImageOrBinary && !isErrorPayload;
        finish(ok, status, ct);
      });
      res.on("error", () => finish(false, status, ct));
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
 * Warm up uploaded Qiniu CDN URL across both HTTP & HTTPS edge entrypoints with bounded retries
 * so downstream WeChat robots never hit a 404/negative cache right after /local/oss-upload finishes.
 */
async function warmUpOssPublicUrl(url, options = {}) {
  const {
    retryDelaysMs = [350, 650, 1000],
    settleDelayMs = 200,
    timeoutMs = 6000,
    family = 4,
    httpImpl = http,
    httpsImpl = https
  } = options;
  const candidates = buildWarmupUrlCandidates(url);
  if (!candidates.length) return false;

  const maxAttempts = 1 + retryDelaysMs.length;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const primaryTarget = candidates[0];
    const primaryRes = await probeOssUrlOnce(primaryTarget, { timeoutMs, family, httpImpl, httpsImpl });
    if (primaryRes.ok) {
      if (candidates.length > 1) {
        await probeOssUrlOnce(candidates[1], { timeoutMs: Math.min(timeoutMs, 3500), family, httpImpl, httpsImpl });
      }
      if (settleDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, settleDelayMs));
      }
      return true;
    }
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
