const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const {
  ALIMAMA_ENDPOINTS,
  ALIMAMA_ORIGIN,
  ALIMAMA_OVERVIEW_URL,
  ALIMAMA_PRESET_QUESTIONS,
  buildAssistantMessage,
  buildOrderDetailsQueryParams,
  buildOrderLookupSummary,
  classifyAlimamaResponse,
  extractTaobaoOrderNumbers,
  normalizeAlimamaOrderRecord,
  parseAssistantSseStream,
  readCookieValue,
  summarizeDiagnoseResults
} = require("./alimama-protocol");

const DEFAULT_LOCAL_HELPER_URL = "http://127.0.0.1:18765";
const WORKER_TTL_MS = 65000;
const LOCAL_PROBE_TTL_MS = 20000;
const DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function maskText(value) {
  const str = String(value || "").trim();
  if (!str) return "";
  if (str.length <= 2) return "*".repeat(str.length);
  if (str.length <= 6) return `${str[0]}***${str[str.length - 1]}`;
  return `${str.slice(0, 2)}***${str.slice(-2)}`;
}

function normalizeHttpUrl(value, fallback = "") {
  const raw = String(value || "").trim().replace(/\/+$/, "");
  if (!raw) return fallback;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return fallback;
    return `${parsed.origin}${parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, "")}`;
  } catch {
    return fallback;
  }
}

function parseHelperUrlList(value) {
  const raw = String(value || "").trim();
  if (!raw) return [];
  const parts = raw.split(/[,;\s]+/).map((s) => normalizeHttpUrl(s, "")).filter(Boolean);
  return [...new Set(parts)];
}

function normalizeHelperUrlSetting(value, fallback = "") {
  const str = String(value ?? "").trim();
  if (!str) return "";
  const list = parseHelperUrlList(str);
  return list.length ? list.join(",") : normalizeHttpUrl(fallback, "");
}

function sanitizePublicAccount(raw = {}, fallbackSource = "win_electron") {
  const status = ["online", "needs_slider", "expired", "checking", "error", "disabled", "unknown"].includes(raw.status)
    ? raw.status
    : (raw.enabled === false ? "disabled" : "unknown");
  const statusTextMap = {
    online: "在线保活中",
    needs_slider: "需手动滑块验证",
    expired: "登录已失效",
    checking: "检测中",
    error: "请求异常",
    disabled: "已停用",
    unknown: "待检测"
  };
  return {
    id: String(raw.id || ""),
    label: String(raw.label || raw.mmNick || raw.tbNickName || raw.loginIdMask || "未命名账号"),
    loginIdMask: String(raw.loginIdMask || (raw.loginId ? maskText(raw.loginId) : "")),
    mmNick: String(raw.mmNick || ""),
    tbNickName: String(raw.tbNickName || ""),
    memberId: String(raw.memberId || ""),
    avatar: String(raw.avatar || ""),
    enabled: raw.enabled !== false,
    hasPassword: Boolean(raw.hasPassword),
    hasCookie: Boolean(raw.hasCookie || raw.cookie),
    status,
    statusText: String(raw.statusText || statusTextMap[status] || "待检测"),
    lastKeepAliveAt: String(raw.lastKeepAliveAt || ""),
    lastCheckAt: String(raw.lastCheckAt || ""),
    lastError: String(raw.lastError || ""),
    source: String(raw.source || fallbackSource),
    dockerSynced: Boolean(raw.dockerSynced),
    dockerStatus: String(raw.dockerStatus || ""),
    lastSyncedAt: String(raw.lastSyncedAt || "")
  };
}

function mergeCookieHeaderWithSetCookies(cookieHeader, setCookieList = []) {
  const existing = String(cookieHeader || "").trim();
  if (!Array.isArray(setCookieList) || !setCookieList.length) return existing;
  const jar = new Map();
  const order = [];
  for (const part of existing.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (!k) continue;
    if (!jar.has(k)) order.push(k);
    jar.set(k, v);
  }
  let changed = false;
  for (const rawSet of setCookieList) {
    const firstSeg = String(rawSet || "").split(";")[0].trim();
    const eq = firstSeg.indexOf("=");
    if (eq <= 0) continue;
    const k = firstSeg.slice(0, eq).trim();
    const v = firstSeg.slice(eq + 1).trim();
    if (!k || !v || v === '""' || v === "deleted") continue;
    if (jar.get(k) !== v) {
      if (!jar.has(k)) order.push(k);
      jar.set(k, v);
      changed = true;
    }
  }
  if (!changed) return existing;
  return order.map((k) => `${k}=${jar.get(k)}`).join("; ");
}

function createAlimamaBridge(options = {}) {
  const configFile = String(options.configFile || "").trim();
  const fetchImpl = typeof options.fetchImpl === "function" ? options.fetchImpl : (...args) => global.fetch(...args);
  const onStatusChange = typeof options.onStatusChange === "function" ? options.onStatusChange : () => {};
  const serverCertRenderer = typeof options.serverCertRenderer === "function" ? options.serverCertRenderer : null;
  const fallbackCertRenderer = typeof options.fallbackCertRenderer === "function" ? options.fallbackCertRenderer : null;
  const nowFn = typeof options.now === "function" ? options.now : () => new Date();

  let memoryConfig = {
    localHelperUrl: DEFAULT_LOCAL_HELPER_URL,
    bridgeKey: "",
    preferDockerLookup: true,
    dockerKeepAliveEnabled: true,
    dockerKeepAliveIntervalMinutes: 9,
    cloudAccounts: [],
    updatedAt: ""
  };

  const workers = new Map();
  const workerStreams = new Map();
  const pendingTasks = new Map();
  let keepAliveStartupTimer = null;
  let keepAliveIntervalTimer = null;
  let keepAliveRunning = false;
  let localProbeCache = {
    checkedAt: 0,
    online: false,
    error: "",
    activeHelperUrl: "",
    accounts: [],
    helperInfo: null
  };

  function normalizeCloudAccount(raw = {}, index = 0) {
    const id = String(raw.id || `cloud-${Date.now().toString(36)}-${index}`).trim();
    return {
      id,
      label: String(raw.label || raw.mmNick || `容器账号 ${index + 1}`).trim(),
      loginIdMask: String(raw.loginIdMask || "").trim(),
      cookie: String(raw.cookie || "").trim(),
      userAgent: String(raw.userAgent || DEFAULT_UA).trim() || DEFAULT_UA,
      enabled: raw.enabled !== false,
      mmNick: String(raw.mmNick || "").trim(),
      tbNickName: String(raw.tbNickName || "").trim(),
      memberId: String(raw.memberId || "").trim(),
      avatar: String(raw.avatar || "").trim(),
      status: String(raw.status || "unknown"),
      statusText: String(raw.statusText || "待检测"),
      lastKeepAliveAt: String(raw.lastKeepAliveAt || ""),
      lastCheckAt: String(raw.lastCheckAt || ""),
      lastError: String(raw.lastError || ""),
      syncedFromWorkerId: String(raw.syncedFromWorkerId || "").trim(),
      lastSyncedAt: String(raw.lastSyncedAt || "").trim(),
      autoSynced: Boolean(raw.autoSynced)
    };
  }

  function normalizeStoredConfig(raw = {}) {
    const cloudList = Array.isArray(raw.cloudAccounts)
      ? raw.cloudAccounts.map((acc, idx) => normalizeCloudAccount(acc, idx)).filter((acc) => acc.id)
      : [];
    const kaMinutes = Number(raw.dockerKeepAliveIntervalMinutes);
    return {
      localHelperUrl: raw.localHelperUrl === ""
        ? ""
        : normalizeHelperUrlSetting(raw.localHelperUrl, DEFAULT_LOCAL_HELPER_URL),
      bridgeKey: String(raw.bridgeKey || "").trim(),
      preferDockerLookup: raw.preferDockerLookup !== false,
      dockerKeepAliveEnabled: raw.dockerKeepAliveEnabled !== false,
      dockerKeepAliveIntervalMinutes: Number.isFinite(kaMinutes)
        ? Math.min(60, Math.max(3, Math.round(kaMinutes)))
        : 9,
      cloudAccounts: cloudList,
      updatedAt: String(raw.updatedAt || "")
    };
  }

  function readConfig() {
    if (!configFile) return normalizeStoredConfig(memoryConfig);
    try {
      if (!fs.existsSync(configFile)) return normalizeStoredConfig(memoryConfig);
      const parsed = JSON.parse(fs.readFileSync(configFile, "utf8"));
      return normalizeStoredConfig(parsed && typeof parsed === "object" ? parsed : {});
    } catch {
      return normalizeStoredConfig(memoryConfig);
    }
  }

  function writeConfig(nextConfig) {
    const normalized = normalizeStoredConfig(nextConfig);
    memoryConfig = normalized;
    if (!configFile) return normalized;
    const dir = path.dirname(configFile);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmpFile = `${configFile}.${process.pid}.tmp`;
    fs.writeFileSync(tmpFile, `${JSON.stringify(normalized, null, 2)}\n`, "utf8");
    fs.renameSync(tmpFile, configFile);
    return normalized;
  }

  function notifyStatusChange() {
    try {
      onStatusChange(getStatus());
    } catch {
      // Ignore listener errors.
    }
  }

  function verifyBridgeAuth(req, urlObj) {
    const cfg = readConfig();
    if (!cfg.bridgeKey) return { ok: true };
    const headerKey = String(req?.headers?.["x-alimama-bridge-key"] || "").trim();
    const authHeader = String(req?.headers?.authorization || "").trim();
    const bearerKey = /^Bearer\s+(.+)$/i.test(authHeader) ? authHeader.replace(/^Bearer\s+/i, "").trim() : "";
    const queryKey = String(urlObj?.searchParams?.get("bridgeKey") || "").trim();
    if (headerKey === cfg.bridgeKey || bearerKey === cfg.bridgeKey || queryKey === cfg.bridgeKey) {
      return { ok: true };
    }
    return { ok: false, message: "桥接密钥校验失败（请在 Win 助手或请求头填入正确的 bridgeKey）" };
  }

  function pruneStaleWorkers() {
    const nowMs = nowFn().getTime();
    let changed = false;
    for (const [workerId, info] of workers.entries()) {
      const hasStream = workerStreams.has(workerId);
      if (!hasStream && nowMs - Number(info.lastSeenMs || 0) > WORKER_TTL_MS) {
        workers.delete(workerId);
        changed = true;
      }
    }
    return changed;
  }

  function getActiveStreamWorkers() {
    pruneStaleWorkers();
    const out = [];
    for (const [workerId, stream] of workerStreams.entries()) {
      if (!stream || !stream.res || stream.res.destroyed || stream.res.writableEnded) {
        workerStreams.delete(workerId);
        continue;
      }
      const meta = workers.get(workerId) || { workerId, lastSeenMs: 0, accounts: [] };
      out.push({ workerId, stream, meta });
    }
    out.sort((a, b) => Number(b.meta.lastSeenMs || 0) - Number(a.meta.lastSeenMs || 0));
    return out;
  }

  function upsertAuthAccountsIntoConfig(cfg, workerId, machineName, authAccounts = []) {
    if (!Array.isArray(authAccounts) || !authAccounts.length) {
      return { changed: false, syncedCount: 0, cloudAccountsCount: cfg.cloudAccounts.length };
    }
    const nowIso = nowFn().toISOString();
    let changed = false;
    let syncedCount = 0;

    for (const raw of authAccounts) {
      if (!raw || typeof raw !== "object") continue;
      const cookie = String(raw.cookie || "").trim();
      if (!cookie) continue;
      const rawId = String(raw.id || "").trim();
      const rawMemberId = String(raw.memberId || "").trim();
      const idx = cfg.cloudAccounts.findIndex((a) => (
        (rawId && a.id === rawId)
        || (rawMemberId && a.memberId && a.memberId === rawMemberId)
      ));
      const ua = String(raw.userAgent || DEFAULT_UA).trim() || DEFAULT_UA;
      if (idx >= 0) {
        const prev = cfg.cloudAccounts[idx];
        cfg.cloudAccounts[idx] = normalizeCloudAccount({
          ...prev,
          label: String(raw.label || prev.label || raw.mmNick || "容器账号").trim(),
          loginIdMask: String(raw.loginIdMask || prev.loginIdMask || "").trim(),
          cookie,
          userAgent: ua,
          enabled: raw.enabled !== undefined ? raw.enabled !== false : prev.enabled,
          mmNick: String(raw.mmNick || prev.mmNick || "").trim(),
          tbNickName: String(raw.tbNickName || prev.tbNickName || "").trim(),
          memberId: rawMemberId || prev.memberId || "",
          avatar: String(raw.avatar || prev.avatar || "").trim(),
          status: "online",
          statusText: "Win已同步 · 容器保活中",
          lastKeepAliveAt: String(raw.lastKeepAliveAt || prev.lastKeepAliveAt || nowIso),
          lastCheckAt: String(raw.lastCheckAt || nowIso),
          lastError: "",
          syncedFromWorkerId: String(workerId || prev.syncedFromWorkerId || "win").trim(),
          lastSyncedAt: nowIso,
          autoSynced: true
        }, idx);
      } else {
        cfg.cloudAccounts.push(normalizeCloudAccount({
          id: rawId || `sync-${rawMemberId || Date.now().toString(36)}-${cfg.cloudAccounts.length}`,
          label: String(raw.label || raw.mmNick || `同步账号 ${cfg.cloudAccounts.length + 1}`).trim(),
          loginIdMask: String(raw.loginIdMask || "").trim(),
          cookie,
          userAgent: ua,
          enabled: raw.enabled !== false,
          mmNick: String(raw.mmNick || "").trim(),
          tbNickName: String(raw.tbNickName || "").trim(),
          memberId: rawMemberId,
          avatar: String(raw.avatar || "").trim(),
          status: "online",
          statusText: "Win已同步 · 容器保活中",
          lastKeepAliveAt: String(raw.lastKeepAliveAt || nowIso),
          lastCheckAt: String(raw.lastCheckAt || nowIso),
          lastError: "",
          syncedFromWorkerId: String(workerId || machineName || "win").trim(),
          lastSyncedAt: nowIso,
          autoSynced: true
        }, cfg.cloudAccounts.length));
      }
      changed = true;
      syncedCount += 1;
    }

    if (changed) {
      cfg.updatedAt = nowIso;
      writeConfig(cfg);
    }
    return { changed, syncedCount, cloudAccountsCount: cfg.cloudAccounts.length, syncedAt: nowIso };
  }

  function syncWorkerAuthAccounts(workerId, machineName, authAccounts = []) {
    const cfg = readConfig();
    const res = upsertAuthAccountsIntoConfig(cfg, workerId, machineName, authAccounts);
    if (res.changed) {
      notifyStatusChange();
    }
    return { success: true, ...res };
  }

  function recordWorkerHeartbeat(payload = {}) {
    const workerId = String(payload.workerId || payload.machineId || payload.machineName || "default-win").trim();
    if (!workerId) throw new Error("workerId 不能为空");
    const machineName = String(payload.machineName || workers.get(workerId)?.machineName || "Windows 助手");
    const nowMs = nowFn().getTime();
    const prev = workers.get(workerId);
    const prevSig = prev ? JSON.stringify(prev.accounts) : "";
    const accounts = Array.isArray(payload.accounts)
      ? payload.accounts.map((acc) => sanitizePublicAccount(acc, "win_electron"))
      : (prev?.accounts || []);
    const next = {
      workerId,
      machineName,
      version: String(payload.version || prev?.version || ""),
      localPort: Number(payload.localPort || prev?.localPort || 0) || 0,
      keepAliveEnabled: payload.keepAliveEnabled !== undefined ? Boolean(payload.keepAliveEnabled) : (prev?.keepAliveEnabled !== false),
      lastSeenMs: nowMs,
      lastSeenAt: new Date(nowMs).toISOString(),
      accounts
    };
    workers.set(workerId, next);

    let syncResult = { changed: false, syncedCount: 0 };
    if (Array.isArray(payload.authAccounts) && payload.authAccounts.length) {
      syncResult = upsertAuthAccountsIntoConfig(readConfig(), workerId, machineName, payload.authAccounts);
    }

    const nextSig = JSON.stringify(accounts);
    if (!prev || prevSig !== nextSig || syncResult.changed) {
      notifyStatusChange();
    }
    return {
      success: true,
      workerId,
      receivedAt: next.lastSeenAt,
      streamConnected: workerStreams.has(workerId),
      syncedAuthCount: syncResult.syncedCount
    };
  }

  function registerWorkerStream(workerId, res, meta = {}) {
    const cleanId = String(workerId || "default-win").trim();
    const existing = workerStreams.get(cleanId);
    if (existing?.keepAliveTimer) clearInterval(existing.keepAliveTimer);
    if (existing?.res && !existing.res.destroyed && !existing.res.writableEnded) {
      try {
        existing.res.end();
      } catch {
        // Ignore stale stream close error.
      }
    }

    const nowMs = nowFn().getTime();
    const prevMeta = workers.get(cleanId) || { workerId: cleanId, accounts: [] };
    workers.set(cleanId, {
      ...prevMeta,
      workerId: cleanId,
      machineName: String(meta.machineName || prevMeta.machineName || "Windows 助手"),
      lastSeenMs: nowMs,
      lastSeenAt: new Date(nowMs).toISOString()
    });

    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    });
    res.write(`event: ready\ndata: ${JSON.stringify({ workerId: cleanId, connectedAt: new Date(nowMs).toISOString() })}\n\n`);

    const keepAliveTimer = setInterval(() => {
      if (res.destroyed || res.writableEnded) {
        clearInterval(keepAliveTimer);
        return;
      }
      res.write(`: ping ${Date.now()}\n\n`);
    }, 20000);
    if (typeof keepAliveTimer.unref === "function") keepAliveTimer.unref();

    const entry = { workerId: cleanId, res, keepAliveTimer, connectedAt: nowMs };
    workerStreams.set(cleanId, entry);

    const cleanup = () => {
      clearInterval(keepAliveTimer);
      if (workerStreams.get(cleanId) === entry) {
        workerStreams.delete(cleanId);
        notifyStatusChange();
      }
    };
    res.on("close", cleanup);
    res.on("error", cleanup);
    notifyStatusChange();
    return entry;
  }

  function dispatchWorkerTask(type, payload = {}, timeoutMs = 28000) {
    const active = getActiveStreamWorkers();
    if (!active.length) {
      return Promise.reject(new Error("Windows 查单助手当前未建立在线指令通道"));
    }
    const target = active[0];
    const taskId = crypto.randomUUID ? crypto.randomUUID() : `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pendingTasks.delete(taskId);
        reject(new Error(`Windows 助手执行超时（${Math.round(timeoutMs / 1000)}s）`));
      }, timeoutMs);
      if (typeof timer.unref === "function") timer.unref();

      pendingTasks.set(taskId, {
        taskId,
        workerId: target.workerId,
        type,
        resolve,
        reject,
        timer
      });

      try {
        target.stream.res.write(`event: task\ndata: ${JSON.stringify({ taskId, type, payload })}\n\n`);
      } catch (err) {
        clearTimeout(timer);
        pendingTasks.delete(taskId);
        reject(new Error(`发送指令到 Windows 助手失败: ${err.message}`));
      }
    });
  }

  function resolveWorkerTask(body = {}) {
    const taskId = String(body.taskId || "").trim();
    if (!taskId) return { found: false, message: "缺少 taskId" };
    const pending = pendingTasks.get(taskId);
    if (!pending) return { found: false, message: "任务已超时或不存在" };
    clearTimeout(pending.timer);
    pendingTasks.delete(taskId);
    if (body.ok === false || body.error) {
      pending.reject(new Error(String(body.error || body.message || "Windows 助手执行失败")));
    } else {
      pending.resolve(body.result ?? body.data ?? {});
    }
    return { found: true, taskId };
  }

  function getOrderedHelperUrls(cfg = readConfig()) {
    const urls = parseHelperUrlList(cfg.localHelperUrl);
    if (!urls.length) return [];
    const active = localProbeCache.online ? localProbeCache.activeHelperUrl : "";
    if (active && urls.includes(active) && urls[0] !== active) {
      return [active, ...urls.filter((u) => u !== active)];
    }
    return urls;
  }

  async function probeLocalHelper(force = false) {
    const cfg = readConfig();
    const urls = getOrderedHelperUrls(cfg);
    if (!urls.length) {
      localProbeCache = { checkedAt: nowFn().getTime(), online: false, error: "未配置查单接口地址", activeHelperUrl: "", accounts: [], helperInfo: null };
      return localProbeCache;
    }
    const nowMs = nowFn().getTime();
    if (!force && localProbeCache.checkedAt > 0 && nowMs - localProbeCache.checkedAt < LOCAL_PROBE_TTL_MS) {
      return localProbeCache;
    }
    const probeHeaders = cfg.bridgeKey ? { "x-alimama-bridge-key": cfg.bridgeKey } : undefined;
    let lastError = "无法连接助手";
    for (const baseUrl of urls) {
      try {
        const res = await fetchImpl(`${baseUrl}/api/accounts`, {
          method: "GET",
          ...(probeHeaders ? { headers: probeHeaders } : {})
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const accounts = Array.isArray(json.accounts)
          ? json.accounts.map((acc) => sanitizePublicAccount(acc, "local_helper"))
          : [];
        localProbeCache = {
          checkedAt: nowMs,
          online: true,
          error: "",
          activeHelperUrl: baseUrl,
          accounts,
          helperInfo: json.helper || null
        };
        return localProbeCache;
      } catch (err) {
        lastError = err?.message || "无法连接助手";
      }
    }
    localProbeCache = {
      checkedAt: nowMs,
      online: false,
      error: lastError,
      activeHelperUrl: "",
      accounts: [],
      helperInfo: null
    };
    return localProbeCache;
  }

  function findMatchingCloudAccount(cfg, acc) {
    const list = cfg.cloudAccounts || [];
    const id = String(acc?.id || "").trim();
    const memberId = String(acc?.memberId || "").trim();
    return list.find((c) => (id && c.id === id) || (memberId && c.memberId && c.memberId === memberId)) || null;
  }

  function buildMergedAccounts(cfg, activeWorkers, localProbe) {
    const list = [];
    const seenAccountIds = new Set();
    const seenMemberIds = new Set();

    const pushAccount = (rawItem, sourceType, extra = {}) => {
      const cloudMatch = findMatchingCloudAccount(cfg, rawItem);
      const item = sanitizePublicAccount({
        ...rawItem,
        hasCookie: Boolean(rawItem.hasCookie || rawItem.cookie || cloudMatch?.cookie),
        dockerSynced: Boolean(cloudMatch?.cookie),
        dockerStatus: cloudMatch?.status || "",
        lastSyncedAt: cloudMatch?.lastSyncedAt || ""
      }, sourceType);
      Object.assign(item, extra);
      const accId = String(item.id || "").trim();
      const memId = String(item.memberId || "").trim();
      if ((accId && seenAccountIds.has(accId)) || (memId && seenMemberIds.has(memId))) {
        return;
      }
      if (accId) seenAccountIds.add(accId);
      if (memId) seenMemberIds.add(memId);
      list.push(item);
    };

    if (activeWorkers.length > 0) {
      for (const worker of activeWorkers) {
        for (const acc of worker.accounts || []) {
          pushAccount(acc, "win_electron", {
            workerId: worker.workerId,
            machineName: worker.machineName
          });
        }
      }
    } else if (localProbe?.online && Array.isArray(localProbe.accounts)) {
      for (const acc of localProbe.accounts) {
        pushAccount(acc, "local_helper");
      }
    }

    for (const cloud of cfg.cloudAccounts || []) {
      const accId = String(cloud.id || "").trim();
      const memId = String(cloud.memberId || "").trim();
      if ((accId && seenAccountIds.has(accId)) || (memId && seenMemberIds.has(memId))) {
        continue;
      }
      if (accId) seenAccountIds.add(accId);
      if (memId) seenMemberIds.add(memId);
      list.push(sanitizePublicAccount({
        ...cloud,
        dockerSynced: Boolean(cloud.cookie),
        dockerStatus: cloud.status || "",
        lastSyncedAt: cloud.lastSyncedAt || ""
      }, "docker_cookie"));
    }

    return list;
  }

  function getStatusSync(extraLocalProbe = null) {
    pruneStaleWorkers();
    const cfg = readConfig();
    const nowMs = nowFn().getTime();
    const activeWorkers = [...workers.values()].map((w) => ({
      workerId: w.workerId,
      machineName: w.machineName,
      version: w.version,
      localPort: w.localPort,
      keepAliveEnabled: w.keepAliveEnabled,
      lastSeenAt: w.lastSeenAt,
      streamConnected: workerStreams.has(w.workerId),
      accounts: w.accounts || []
    }));
    const hasStreamWorker = activeWorkers.some((w) => w.streamConnected);
    const hasRecentWorker = activeWorkers.length > 0;
    const localProbe = extraLocalProbe || (nowMs - localProbeCache.checkedAt < LOCAL_PROBE_TTL_MS * 2 ? localProbeCache : null);
    const usableCloud = (cfg.cloudAccounts || []).filter(
      (acc) => acc.enabled !== false && acc.cookie && acc.status !== "needs_slider" && acc.status !== "expired"
    );

    let mode = "offline";
    if (hasStreamWorker || hasRecentWorker) mode = "win-uplink";
    else if (localProbe?.online) mode = "local-direct";
    else if ((cfg.cloudAccounts || []).some((acc) => acc.enabled !== false && acc.cookie)) mode = "docker-cookie";

    const executionEngine = cfg.preferDockerLookup !== false && usableCloud.length > 0
      ? "docker-cookie"
      : mode;

    const accounts = buildMergedAccounts(cfg, activeWorkers, localProbe);
    const enabledAccounts = accounts.filter((acc) => acc.enabled !== false);
    const counts = {
      totalCount: accounts.length,
      enabledCount: enabledAccounts.length,
      onlineCount: enabledAccounts.filter((acc) => acc.status === "online").length,
      sliderCount: enabledAccounts.filter((acc) => acc.status === "needs_slider").length,
      expiredCount: enabledAccounts.filter((acc) => acc.status === "expired").length,
      dockerSyncedCount: (cfg.cloudAccounts || []).filter((acc) => acc.enabled !== false && acc.cookie).length,
      dockerOnlineCount: usableCloud.length
    };

    return {
      success: true,
      mode,
      executionEngine,
      preferDockerLookup: cfg.preferDockerLookup !== false,
      dockerKeepAliveEnabled: cfg.dockerKeepAliveEnabled !== false,
      dockerKeepAliveIntervalMinutes: cfg.dockerKeepAliveIntervalMinutes || 9,
      hasStreamWorker,
      localHelperUrl: cfg.localHelperUrl,
      activeHelperUrl: localProbe?.activeHelperUrl || localProbeCache.activeHelperUrl || "",
      apiPort: Number(options.apiPort || 0) || 0,
      publicApiBaseUrl: normalizeHttpUrl(options.publicApiBaseUrl || process.env.ALIMAMA_PUBLIC_BASE_URL || "", ""),
      publicApiIpv6Url: normalizeHttpUrl(options.publicApiIpv6Url || process.env.ALIMAMA_PUBLIC_IPV6_URL || "", ""),
      localDirectOnline: Boolean(localProbe?.online),
      bridgeKeyConfigured: Boolean(cfg.bridgeKey),
      workers: activeWorkers.map(({ accounts: _omit, ...meta }) => meta),
      accounts,
      cloudAccounts: (cfg.cloudAccounts || []).map((acc) => sanitizePublicAccount({
        ...acc,
        dockerSynced: Boolean(acc.cookie),
        dockerStatus: acc.status || "",
        lastSyncedAt: acc.lastSyncedAt || ""
      }, "docker_cookie")),
      counts,
      presetQuestions: ALIMAMA_PRESET_QUESTIONS,
      updatedAt: cfg.updatedAt
    };
  }

  function getStatus() {
    return getStatusSync(null);
  }

  async function getStatusAsync(options = {}) {
    let localProbe = null;
    if (options.probeLocal || !getActiveStreamWorkers().length) {
      localProbe = await probeLocalHelper(Boolean(options.probeLocal));
    }
    return getStatusSync(localProbe);
  }

  function saveConfig(patch = {}) {
    const current = readConfig();
    const next = {
      ...current,
      cloudAccounts: [...current.cloudAccounts]
    };
    if (patch.localHelperUrl !== undefined) {
      next.localHelperUrl = String(patch.localHelperUrl || "").trim() === ""
        ? ""
        : normalizeHelperUrlSetting(patch.localHelperUrl, current.localHelperUrl || DEFAULT_LOCAL_HELPER_URL);
    }
    if (patch.clearBridgeKey) {
      next.bridgeKey = "";
    } else if (patch.bridgeKey !== undefined && String(patch.bridgeKey).trim() !== "") {
      next.bridgeKey = String(patch.bridgeKey).trim();
    }
    if (patch.preferDockerLookup !== undefined) {
      next.preferDockerLookup = Boolean(patch.preferDockerLookup);
    }
    if (patch.dockerKeepAliveEnabled !== undefined) {
      next.dockerKeepAliveEnabled = Boolean(patch.dockerKeepAliveEnabled);
    }
    if (patch.dockerKeepAliveIntervalMinutes !== undefined) {
      const m = Number(patch.dockerKeepAliveIntervalMinutes);
      if (Number.isFinite(m)) {
        next.dockerKeepAliveIntervalMinutes = Math.min(60, Math.max(3, Math.round(m)));
      }
    }

    if (patch.upsertCloudAccount && typeof patch.upsertCloudAccount === "object") {
      const rawAcc = patch.upsertCloudAccount;
      const existingIdx = next.cloudAccounts.findIndex((a) => a.id === String(rawAcc.id || ""));
      if (existingIdx >= 0) {
        const prev = next.cloudAccounts[existingIdx];
        next.cloudAccounts[existingIdx] = normalizeCloudAccount({
          ...prev,
          ...rawAcc,
          cookie: rawAcc.cookie !== undefined && String(rawAcc.cookie).trim() ? String(rawAcc.cookie).trim() : prev.cookie
        }, existingIdx);
      } else {
        if (!String(rawAcc.cookie || "").trim()) {
          throw new Error("新增容器兜底账号时 Cookie 不能为空");
        }
        next.cloudAccounts.push(normalizeCloudAccount(rawAcc, next.cloudAccounts.length));
      }
    }

    if (patch.removeCloudAccountId) {
      const targetId = String(patch.removeCloudAccountId).trim();
      next.cloudAccounts = next.cloudAccounts.filter((a) => a.id !== targetId);
    }

    next.updatedAt = nowFn().toISOString();
    writeConfig(next);
    if (keepAliveIntervalTimer && (
      patch.dockerKeepAliveEnabled !== undefined
      || patch.dockerKeepAliveIntervalMinutes !== undefined
    )) {
      startKeepAliveScheduler({ skipInitial: true });
    }
    notifyStatusChange();
    return getStatus();
  }

  async function requestCloudAccountJson(account, url, init = {}) {
    const cookie = String(account.cookie || "").trim();
    if (!cookie) {
      throw new Error("该容器账号未配置 Cookie");
    }
    const headers = {
      accept: "application/json, text/plain, */*",
      "user-agent": String(account.userAgent || DEFAULT_UA).trim() || DEFAULT_UA,
      referer: `${ALIMAMA_OVERVIEW_URL}`,
      origin: ALIMAMA_ORIGIN,
      cookie,
      ...(init.headers || {})
    };
    const response = await fetchImpl(url, {
      method: init.method || "GET",
      headers,
      body: init.body
    });
    const setCookies = typeof response.headers?.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [];
    if (setCookies.length) {
      const mergedCookie = mergeCookieHeaderWithSetCookies(cookie, setCookies);
      if (mergedCookie && mergedCookie !== cookie) {
        account.cookie = mergedCookie;
        updateCloudAccountStatus(account.id, { cookie: mergedCookie });
      }
    }
    const text = await response.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
    const verdict = classifyAlimamaResponse(json, response.status, response.url || url);
    if (verdict.state !== "ok") {
      return { ok: false, state: verdict.state, message: verdict.message, status: response.status, json, rawText: text };
    }
    if (!response.ok) {
      return { ok: false, state: "error", message: `HTTP ${response.status}`, status: response.status, json, rawText: text };
    }
    return { ok: true, state: "ok", status: response.status, json, rawText: text };
  }

  function updateCloudAccountStatus(accountId, patch) {
    const cfg = readConfig();
    const idx = cfg.cloudAccounts.findIndex((a) => a.id === accountId);
    if (idx === -1) return;
    cfg.cloudAccounts[idx] = normalizeCloudAccount({ ...cfg.cloudAccounts[idx], ...patch }, idx);
    cfg.updatedAt = nowFn().toISOString();
    writeConfig(cfg);
  }

  async function checkSingleCloudAccount(acc, { skipRecentMinutes = 0 } = {}) {
    if (!acc.cookie) {
      return { accountId: acc.id, status: "expired", message: "未同步 Cookie" };
    }
    const nowMs = nowFn().getTime();
    if (skipRecentMinutes > 0 && acc.status === "online" && acc.lastKeepAliveAt) {
      const lastMs = Date.parse(acc.lastKeepAliveAt);
      if (Number.isFinite(lastMs) && nowMs - lastMs < skipRecentMinutes * 60 * 1000) {
        return { accountId: acc.id, status: "online", skippedRecent: true, mmNick: acc.mmNick || "" };
      }
    }
    const checkedAt = new Date(nowMs).toISOString();
    try {
      const res = await requestCloudAccountJson(acc, ALIMAMA_ENDPOINTS.userLoginInfo, {
        headers: { "x-requested-with": "XMLHttpRequest" }
      });
      if (res.ok && res.json?.model?.memberId) {
        const model = res.json.model;
        updateCloudAccountStatus(acc.id, {
          mmNick: String(model.memberNickName || model.tbNickName || acc.mmNick || ""),
          tbNickName: String(model.tbNickName || acc.tbNickName || ""),
          memberId: String(model.memberId || acc.memberId || ""),
          avatar: String(model.avatar || acc.avatar || ""),
          status: "online",
          statusText: acc.autoSynced ? "Win已同步 · 容器保活中" : "容器 Cookie 在线",
          lastCheckAt: checkedAt,
          lastKeepAliveAt: checkedAt,
          lastError: ""
        });
        return { accountId: acc.id, status: "online", mmNick: model.memberNickName || "" };
      }

      if (res.state !== "needs_slider") {
        const ctxRes = await requestCloudAccountJson(acc, ALIMAMA_ENDPOINTS.contextInfo, {
          headers: { "x-requested-with": "XMLHttpRequest" }
        });
        if (ctxRes.ok && ctxRes.json?.data?.memberid) {
          const d = ctxRes.json.data;
          updateCloudAccountStatus(acc.id, {
            mmNick: String(d.mmNick || acc.mmNick || ""),
            memberId: String(d.memberid || acc.memberId || ""),
            avatar: d.avatar ? (d.avatar.startsWith("//") ? `https:${d.avatar}` : d.avatar) : (acc.avatar || ""),
            status: "online",
            statusText: acc.autoSynced ? "Win已同步 · 容器保活中" : "容器 Cookie 在线",
            lastCheckAt: checkedAt,
            lastKeepAliveAt: checkedAt,
            lastError: ""
          });
          return { accountId: acc.id, status: "online", mmNick: d.mmNick || "" };
        }
        if (ctxRes.state === "needs_slider" || ctxRes.state === "expired") {
          updateCloudAccountStatus(acc.id, {
            status: ctxRes.state,
            statusText: ctxRes.message,
            lastCheckAt: checkedAt,
            lastError: ctxRes.message
          });
          return { accountId: acc.id, status: ctxRes.state, message: ctxRes.message };
        }
      }

      const failState = res.state !== "ok" ? res.state : "expired";
      const failMessage = res.message || "容器 Cookie 登录态已失效";
      updateCloudAccountStatus(acc.id, {
        status: failState,
        statusText: failMessage,
        lastCheckAt: checkedAt,
        lastError: failMessage
      });
      return { accountId: acc.id, status: failState, message: failMessage };
    } catch (err) {
      updateCloudAccountStatus(acc.id, {
        status: "error",
        statusText: "检测失败",
        lastCheckAt: checkedAt,
        lastError: err.message
      });
      return { accountId: acc.id, status: "error", message: err.message };
    }
  }

  async function checkCloudAccounts(accountIds = [], opts = {}) {
    const cfg = readConfig();
    const idSet = Array.isArray(accountIds) && accountIds.length ? new Set(accountIds.map(String)) : null;
    const targets = cfg.cloudAccounts.filter((acc) => acc.enabled !== false && acc.cookie && (!idSet || idSet.has(acc.id)));
    if (!targets.length) {
      return { success: true, source: "docker_cookie", results: [] };
    }
    const staggerMs = Math.max(0, Number(opts.staggerMs || 0) || 0);
    const skipRecentMinutes = Math.max(0, Number(opts.skipRecentMinutes || 0) || 0);
    let results;
    if (staggerMs > 0) {
      results = [];
      for (let i = 0; i < targets.length; i += 1) {
        if (i > 0) await new Promise((r) => setTimeout(r, staggerMs));
        results.push(await checkSingleCloudAccount(targets[i], { skipRecentMinutes }));
      }
    } else {
      results = await Promise.all(
        targets.map((acc) => checkSingleCloudAccount(acc, { skipRecentMinutes }))
      );
    }
    notifyStatusChange();
    return { success: true, source: "docker_cookie", results };
  }

  function stopKeepAliveScheduler() {
    if (keepAliveStartupTimer) {
      clearTimeout(keepAliveStartupTimer);
      keepAliveStartupTimer = null;
    }
    if (keepAliveIntervalTimer) {
      clearInterval(keepAliveIntervalTimer);
      keepAliveIntervalTimer = null;
    }
  }

  function startKeepAliveScheduler({ skipInitial = false } = {}) {
    stopKeepAliveScheduler();
    const cfg = readConfig();
    if (cfg.dockerKeepAliveEnabled === false) return;
    const intervalMs = Math.max(3, cfg.dockerKeepAliveIntervalMinutes || 9) * 60 * 1000;
    const runPass = async () => {
      if (keepAliveRunning) return;
      const latest = readConfig();
      if (latest.dockerKeepAliveEnabled === false) return;
      if (!latest.cloudAccounts.some((acc) => acc.enabled !== false && acc.cookie)) return;
      keepAliveRunning = true;
      try {
        await checkCloudAccounts([], { staggerMs: 1200, skipRecentMinutes: 6 });
      } finally {
        keepAliveRunning = false;
      }
    };
    if (!skipInitial) {
      keepAliveStartupTimer = setTimeout(() => {
        runPass().catch(() => {});
      }, 15000);
      if (typeof keepAliveStartupTimer.unref === "function") keepAliveStartupTimer.unref();
    }
    keepAliveIntervalTimer = setInterval(() => {
      const jitter = 5000 + Math.floor(Math.random() * 10000);
      const t = setTimeout(() => {
        runPass().catch(() => {});
      }, jitter);
      if (typeof t.unref === "function") t.unref();
    }, intervalMs);
    if (typeof keepAliveIntervalTimer.unref === "function") keepAliveIntervalTimer.unref();
  }

  async function queryCloudOrders(params = {}) {
    const cfg = readConfig();
    const idSet = Array.isArray(params.accountIds) && params.accountIds.length ? new Set(params.accountIds.map(String)) : null;
    const targets = cfg.cloudAccounts.filter((acc) => acc.enabled !== false && acc.cookie && (!idSet || idSet.has(acc.id)));
    if (!targets.length) {
      throw new Error("Windows 助手未连接，且容器端未配置可用淘宝联盟 Cookie 账号");
    }
    const extracted = params.orderNo
      ? [String(params.orderNo).trim()]
      : Array.isArray(params.orderNos) && params.orderNos.length
        ? params.orderNos.map((x) => String(x).trim()).filter(Boolean)
        : params.text
          ? extractTaobaoOrderNumbers(params.text)
          : [];
    const orderNos = extracted.length ? extracted : [""];

    const allOrders = [];
    const perAccount = [];

    await Promise.all(targets.map(async (acc) => {
      const tbToken = readCookieValue(acc.cookie, "_tb_token_") || "test";
      const started = Date.now();
      let hitCount = 0;
      let finalStatus = "online";
      let errorMsg = "";

      for (const orderNo of orderNos) {
        const qTypes = orderNo ? [Number(params.queryType || 2), 1] : [Number(params.queryType || 2)];
        let foundForNo = false;
        for (const qt of [...new Set(qTypes)]) {
          const qs = new URLSearchParams(buildOrderDetailsQueryParams({
            ...params,
            orderNo,
            queryType: qt,
            tbToken
          })).toString();
          const res = await requestCloudAccountJson(acc, `${ALIMAMA_ENDPOINTS.orderDetails}?${qs}`, {
            headers: { "x-requested-with": "XMLHttpRequest" }
          });
          if (!res.ok) {
            finalStatus = res.state;
            errorMsg = res.message;
            updateCloudAccountStatus(acc.id, {
              status: res.state,
              statusText: res.message,
              lastCheckAt: nowFn().toISOString(),
              lastError: res.message
            });
            break;
          }
          const rows = Array.isArray(res.json?.data?.result) ? res.json.data.result : [];
          if (rows.length > 0) {
            rows.forEach((r) => allOrders.push(normalizeAlimamaOrderRecord(r, acc)));
            hitCount += rows.length;
            foundForNo = true;
            break;
          }
        }
        if (finalStatus !== "online" || (orderNo && foundForNo)) continue;
      }

      if (finalStatus === "online") {
        updateCloudAccountStatus(acc.id, {
          status: "online",
          statusText: "容器 Cookie 在线",
          lastKeepAliveAt: nowFn().toISOString(),
          lastCheckAt: nowFn().toISOString(),
          lastError: ""
        });
      }

      perAccount.push({
        accountId: acc.id,
        label: acc.label,
        mmNick: acc.mmNick,
        memberId: acc.memberId,
        status: finalStatus,
        hitCount,
        durationMs: Date.now() - started,
        error: errorMsg
      });
    }));

    notifyStatusChange();
    const queriedOrderNos = orderNos.filter(Boolean);
    const diagnoseMap = {};
    if (queriedOrderNos.length > 0 && queriedOrderNos.length <= 5 && params.includeDiagnosis !== false) {
      const needDiagNos = queriedOrderNos.filter((qNo) => {
        if (params.forceDiagnose) return true;
        const hits = allOrders.filter(
          (o) => String(o.parentOrderNo || "") === qNo || String(o.childOrderNo || "") === qNo || String(o.orderNo || "") === qNo
        );
        if (!hits.length) return true;
        return hits.some((o) => String(o.parentOrderNo || "") === qNo && String(o.childOrderNo || "") && String(o.childOrderNo) !== qNo);
      });
      if (needDiagNos.length > 0) {
        const diagSettled = await Promise.allSettled(
          needDiagNos.map((qNo) => diagnoseCloudOrder({
            orderNo: qNo,
            question: params.diagnoseQuestion || "订单丢单原因查询",
            accountIds: params.accountIds
          }))
        );
        diagSettled.forEach((item, idx) => {
          if (item.status === "fulfilled" && item.value) {
            diagnoseMap[needDiagNos[idx]] = item.value;
          }
        });
      }
    }
    const summary = queriedOrderNos.length
      ? buildOrderLookupSummary({ queriedOrderNos, orders: allOrders, diagnoseMap })
      : null;

    return {
      success: true,
      source: "docker_cookie",
      queriedOrderNos,
      orders: allOrders,
      total: allOrders.length,
      perAccount,
      summary,
      diagnoseMap
    };
  }

  async function diagnoseCloudOrder(params = {}) {
    const cfg = readConfig();
    const orderNo = String(params.orderNo || "").trim() || extractTaobaoOrderNumbers(params.text || "")[0] || "";
    if (!orderNo) throw new Error("请提供要诊断的淘宝订单号");
    const idSet = Array.isArray(params.accountIds) && params.accountIds.length ? new Set(params.accountIds.map(String)) : null;
    const targets = cfg.cloudAccounts.filter((acc) => acc.enabled !== false && acc.cookie && (!idSet || idSet.has(acc.id)));
    if (!targets.length) {
      throw new Error("Windows 助手未连接，且容器端未配置可用淘宝联盟 Cookie 账号");
    }
    const message = buildAssistantMessage(params.question, orderNo);
    const results = await Promise.all(targets.map(async (acc) => {
      const started = Date.now();
      try {
        const res = await requestCloudAccountJson(acc, ALIMAMA_ENDPOINTS.assistantChat, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "text/event-stream"
          },
          body: JSON.stringify({ message })
        });
        if (!res.ok) {
          updateCloudAccountStatus(acc.id, {
            status: res.state,
            statusText: res.message,
            lastCheckAt: nowFn().toISOString(),
            lastError: res.message
          });
          return {
            accountId: acc.id,
            label: acc.label,
            mmNick: acc.mmNick,
            memberId: acc.memberId,
            orderNo,
            status: res.state,
            hasRelation: false,
            error: res.message,
            durationMs: Date.now() - started
          };
        }
        const parsed = parseAssistantSseStream(res.rawText);
        return {
          accountId: acc.id,
          label: acc.label,
          mmNick: acc.mmNick,
          memberId: acc.memberId,
          orderNo,
          status: "online",
          hasRelation: parsed.hasRelation,
          conclusion: parsed.conclusion,
          shortSummary: parsed.shortSummary,
          parentOrderNo: parsed.parentOrderNo,
          subOrderIds: parsed.subOrderIds,
          items: parsed.items,
          usefulItems: parsed.usefulItems,
          rawText: parsed.rawText,
          error: parsed.error,
          durationMs: Date.now() - started
        };
      } catch (err) {
        return {
          accountId: acc.id,
          label: acc.label,
          mmNick: acc.mmNick,
          memberId: acc.memberId,
          orderNo,
          status: "error",
          hasRelation: false,
          error: err.message,
          durationMs: Date.now() - started
        };
      }
    }));

    results.sort((a, b) => Number(b.hasRelation) - Number(a.hasRelation));
    const summary = summarizeDiagnoseResults({ orderNo, results });
    notifyStatusChange();
    return {
      success: true,
      source: "docker_cookie",
      orderNo,
      question: params.question || ALIMAMA_PRESET_QUESTIONS[0].prompt,
      summary,
      results
    };
  }

  async function callLocalHelperApi(apiPath, body) {
    const cfg = readConfig();
    const urls = getOrderedHelperUrls(cfg);
    if (!urls.length) {
      throw new Error("未配置查单接口地址");
    }
    const headers = { "content-type": "application/json" };
    if (cfg.bridgeKey) headers["x-alimama-bridge-key"] = cfg.bridgeKey;
    let lastError = null;
    for (const baseUrl of urls) {
      try {
        const response = await fetchImpl(`${baseUrl}${apiPath}`, {
          method: "POST",
          headers,
          body: JSON.stringify(body || {})
        });
        const text = await response.text();
        let json = null;
        try {
          json = JSON.parse(text);
        } catch {
          throw new Error(`查单接口返回非 JSON（HTTP ${response.status}）`);
        }
        if (!response.ok || json?.success === false) {
          const msg = json?.message || json?.error || `查单接口 HTTP ${response.status}`;
          if (response.status === 401) throw new Error(msg);
          throw new Error(msg);
        }
        localProbeCache = { ...localProbeCache, online: true, activeHelperUrl: baseUrl, checkedAt: nowFn().getTime() };
        return json;
      } catch (err) {
        lastError = err;
        if (/鉴权|401/.test(err?.message || "")) throw err;
      }
    }
    throw lastError || new Error("查单接口请求失败");
  }

  function hasUsableCloudAccounts(cfg = readConfig()) {
    return (cfg.cloudAccounts || []).some(
      (acc) => acc.enabled !== false && acc.cookie && acc.status !== "needs_slider" && acc.status !== "expired"
    );
  }

  async function queryOrders(params = {}) {
    const cfg = readConfig();
    const preferDocker = params.forceWin !== true && cfg.preferDockerLookup !== false && hasUsableCloudAccounts(cfg);
    if (preferDocker) {
      const cloudRes = await queryCloudOrders(params);
      const allFailed = Array.isArray(cloudRes.perAccount)
        && cloudRes.perAccount.length > 0
        && cloudRes.perAccount.every((a) => a.status !== "online");
      if (!allFailed) {
        return cloudRes;
      }
      if (getActiveStreamWorkers().length > 0) {
        return dispatchWorkerTask("query_orders", params, 55000);
      }
      const fallbackProbe = await probeLocalHelper(false);
      if (fallbackProbe.online) {
        return callLocalHelperApi("/api/orders/query", params);
      }
      return cloudRes;
    }
    if (getActiveStreamWorkers().length > 0) {
      return dispatchWorkerTask("query_orders", params, 55000);
    }
    const probe = await probeLocalHelper(false);
    if (probe.online) {
      return callLocalHelperApi("/api/orders/query", params);
    }
    return queryCloudOrders(params);
  }

  async function diagnoseOrder(params = {}) {
    const cfg = readConfig();
    const preferDocker = params.forceWin !== true && cfg.preferDockerLookup !== false && hasUsableCloudAccounts(cfg);
    if (preferDocker) {
      const cloudRes = await diagnoseCloudOrder(params);
      const allFailed = Array.isArray(cloudRes.results)
        && cloudRes.results.length > 0
        && cloudRes.results.every((r) => r.status !== "online");
      if (!allFailed) {
        return cloudRes;
      }
      if (getActiveStreamWorkers().length > 0) {
        return dispatchWorkerTask("diagnose_order", params, 45000);
      }
      const fallbackProbe = await probeLocalHelper(false);
      if (fallbackProbe.online) {
        return callLocalHelperApi("/api/orders/diagnose", params);
      }
      return cloudRes;
    }
    if (getActiveStreamWorkers().length > 0) {
      return dispatchWorkerTask("diagnose_order", params, 45000);
    }
    const probe = await probeLocalHelper(false);
    if (probe.online) {
      return callLocalHelperApi("/api/orders/diagnose", params);
    }
    return diagnoseCloudOrder(params);
  }

  async function renderCertCard(params = {}) {
    if (serverCertRenderer) {
      try {
        const serverRendered = await serverCertRenderer(params);
        if (serverRendered && serverRendered.dataUrl) {
          return serverRendered;
        }
      } catch {
        // Fall through to Win Electron or browser fallback if native Node canvas is unavailable.
      }
    }
    if (getActiveStreamWorkers().length > 0) {
      return dispatchWorkerTask("render_cert", params, 25000);
    }
    const probe = await probeLocalHelper(false);
    if (probe.online) {
      return callLocalHelperApi("/api/orders/render-cert", params);
    }
    if (fallbackCertRenderer) {
      return fallbackCertRenderer(params);
    }
    throw new Error("Windows 查单助手或在线工作台渲染端未就绪，无法渲染核验图");
  }

  async function triggerAccountAction(params = {}) {
    const action = String(params.action || "check").trim();
    const ids = params.accountIds || (params.accountId ? [params.accountId] : []);
    if (action === "check_docker") {
      return checkCloudAccounts(ids, { staggerMs: 400 });
    }
    if (action === "sync_from_win") {
      if (getActiveStreamWorkers().length > 0) {
        return dispatchWorkerTask("sync_auth", { force: true }, 20000);
      }
      const probe = await probeLocalHelper(true);
      if (probe.online) {
        throw new Error("本机直连模式下请在 Win 助手界面点击“立即同步授权到 Docker”");
      }
      throw new Error("Windows 助手未连接，无法拉取最新授权");
    }
    if (getActiveStreamWorkers().length > 0) {
      if (action === "open_login") {
        return dispatchWorkerTask("open_login", { accountId: params.accountId || "" }, 15000);
      }
      return dispatchWorkerTask("check_accounts", { accountId: params.accountId || "", accountIds: params.accountIds || [] }, 30000);
    }
    const probe = await probeLocalHelper(true);
    if (probe.online) {
      if (action === "open_login") {
        return callLocalHelperApi("/api/accounts/open-login", { accountId: params.accountId || "" });
      }
      return callLocalHelperApi("/api/accounts/check", { accountId: params.accountId || "", accountIds: params.accountIds || [] });
    }
    if (action === "open_login") {
      throw new Error("仅 Windows 桌面助手支持弹出手动滑块登录窗口，请先启动本地查单助手并开启容器上报。");
    }
    return checkCloudAccounts(ids);
  }

  return {
    DEFAULT_LOCAL_HELPER_URL,
    verifyBridgeAuth,
    recordWorkerHeartbeat,
    syncWorkerAuthAccounts,
    registerWorkerStream,
    dispatchWorkerTask,
    resolveWorkerTask,
    probeLocalHelper,
    getStatus,
    getStatusAsync,
    saveConfig,
    checkCloudAccounts,
    startKeepAliveScheduler,
    stopKeepAliveScheduler,
    queryOrders,
    diagnoseOrder,
    renderCertCard,
    triggerAccountAction
  };
}

module.exports = {
  createAlimamaBridge,
  sanitizePublicAccount,
  maskText
};
