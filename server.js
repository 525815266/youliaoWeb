const http = require("http");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const dns = require("dns").promises;
const net = require("net");
const { Readable } = require("stream");
const { URL } = require("url");
const signalR = require("@microsoft/signalr");
const { appendCapture, summarizePollResponse } = require("./capture-log");
const signalRPolicy = require("./public/signalr-policy");
const { createContactPager } = require("./contact-list");
const { createSessionHub } = require("./lib/session-hub");
const { createFocusWatermarkStore } = require("./lib/focus-watermarks");
const { cleanupSkillsCollection } = require("./lib/knowledge-matcher");
const campaignManager = require("./lib/campaign-manager");
const { createOperatorBridge } = require("./lib/operator-bridge");
const { createAlimamaBridge } = require("./lib/alimama-bridge");
const { renderCertCardInNode } = require("./lib/cert-card-node-renderer");
const { createTaobaoBindGuard } = require("./lib/taobao-bind-guard");
const { uploadOssWithFailover, toWeChatCompatibleOssUrl, warmUpOssPublicUrl } = require("./lib/oss-uploader");
const sessionHub = createSessionHub();
const contactPager = createContactPager({
  fetchPage: async (params, { base, authorization }) => {
    const response = await fetchWithTimeout(`${base}/Contact/GetContactList`, {
      method: "POST",
      headers: authorization ? { Authorization: authorization } : {},
      body: new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)]))
    }, 15000, "Contact list page");
    if (!response.ok) throw new Error(`Contact list HTTP ${response.status}`);
    return response.json();
  }
});

const PORT = Number(process.env.PORT || 5177);
const ALIMAMA_API_PORT = Number(process.env.ALIMAMA_API_PORT || 0);
const ALIMAMA_PUBLIC_BASE_URL = String(process.env.ALIMAMA_PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "");
const ALIMAMA_PUBLIC_IPV6_URL = String(process.env.ALIMAMA_PUBLIC_IPV6_URL || "").trim().replace(/\/+$/, "");
const DEFAULT_API_BASE = process.env.YOUCHAT_API_BASE || "http://192.168.9.83:18080/api";
const BROWSER_API_BASE = String(process.env.YOUCHAT_BROWSER_API_BASE || "").trim();
const FNOS_MYSQL_CONNECTION_STRING = ensureMySQLConnectionStringOptions(process.env.YOUCHAT_MYSQL_CONNECTION_STRING || "");
const PUBLIC_DIR = path.join(__dirname, "public");
const CLIENT_WWWROOT = process.env.YOUCHAT_DESKTOP_WWWROOT || "C:\\Program Files\\youchat-desktop\\wwwroot";
const BUNDLED_BRAFT_ICONS_FILE = path.join(PUBLIC_DIR, "native-icons", "braft-icons.woff");
const BUNDLED_EMOJI_SOURCE_FILE = path.join(PUBLIC_DIR, "static", "emojiSource.cdbf96da.png");
const SIGNALR_BROWSER_FILE = path.join(__dirname, "node_modules", "@microsoft", "signalr", "dist", "browser", "signalr.min.js");
const LOG_DIR = path.join(__dirname, "logs");
const DATA_DIR = path.join(__dirname, "data");
const CONFIG_DIR = path.join(__dirname, "config");
const AI_PROVIDERS_FILE = path.join(CONFIG_DIR, "ai-providers.json");
const operatorBridge = createOperatorBridge({
  configFile: path.join(CONFIG_DIR, "operator-bridge.json"),
  fetchImpl: (url, opts) => fetchWithTimeout(url, opts, 25000, "3.52youzai operator API")
});
const pendingBrowserRenderTasks = new Map();
let latestYouChatAuthorization = "";
let taobaoBindGuardTimer = null;

function dispatchBrowserCertRender(payload = {}, timeoutMs = 15000) {
  const renderTaskId = `br-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pendingBrowserRenderTasks.delete(renderTaskId);
      reject(new Error("在线网页渲染超时，请确保 Windows 查单助手或悠聊工作台处于打开状态"));
    }, timeoutMs);
    if (typeof timer.unref === "function") timer.unref();
    pendingBrowserRenderTasks.set(renderTaskId, { resolve, reject, timer });
    sessionHub.broadcastAll("alimama_render_cert_request", { renderTaskId, payload });
  });
}

function resolveBrowserCertRender(body = {}) {
  const renderTaskId = String(body.renderTaskId || "").trim();
  const entry = pendingBrowserRenderTasks.get(renderTaskId);
  if (!entry) return false;
  pendingBrowserRenderTasks.delete(renderTaskId);
  clearTimeout(entry.timer);
  if (body.ok !== false && body.dataUrl) {
    entry.resolve({
      success: true,
      dataUrl: body.dataUrl,
      mimeType: body.mimeType || "image/jpeg",
      model: body.model || null
    });
  } else {
    entry.reject(new Error(String(body.error || "网页端渲染核验图失败")));
  }
  return true;
}

const alimamaBridge = createAlimamaBridge({
  configFile: path.join(CONFIG_DIR, "alimama-bridge.json"),
  fetchImpl: (url, opts) => fetchWithTimeout(url, opts, 55000, "Alimama bridge API"),
  apiPort: ALIMAMA_API_PORT || PORT,
  publicApiBaseUrl: ALIMAMA_PUBLIC_BASE_URL,
  publicApiIpv6Url: ALIMAMA_PUBLIC_IPV6_URL,
  serverCertRenderer: (payload) => renderCertCardInNode(payload),
  fallbackCertRenderer: (payload) => dispatchBrowserCertRender(payload),
  onStatusChange: (status) => {
    sessionHub.broadcastAll("alimama_status", status);
  }
});

async function postYouChatGuardApi(pathname, payload = {}, apiBase = DEFAULT_API_BASE) {
  const base = String(apiBase || DEFAULT_API_BASE).replace(/\/+$/, "");
  const target = new URL(`${base}${pathname.startsWith("/") ? pathname : `/${pathname}`}`);
  const form = new FormData();
  Object.entries(payload || {}).forEach(([key, value]) => appendFormValue(form, key, value));
  const headers = latestYouChatAuthorization ? { Authorization: latestYouChatAuthorization } : {};
  const upstream = await fetchWithTimeout(target, {
    method: "POST",
    headers,
    body: form
  }, Math.min(API_PROXY_TIMEOUT_MS, 30000), `YouChat guard ${pathname}`);
  const text = await upstream.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { success: false, message: text };
  }
  if (!upstream.ok || parsed?.success === false) {
    throw new Error(parsed?.message || `HTTP ${upstream.status}`);
  }
  return parsed;
}

const taobaoBindGuard = createTaobaoBindGuard({
  configFile: path.join(DATA_DIR, "taobao-bind-guard.json"),
  alimamaBridge,
  listRecentContacts: async (size = 25) => {
    const payload = await postYouChatGuardApi("/Contact/GetContactList", {
      pageIndex: 1,
      pageSize: size,
      isGuestbook: false,
      isHistory: false
    });
    return getPayloadRecords(payload);
  },
  fetchContactMessages: async (contactId) => {
    const payload = await postYouChatGuardApi("/ChatContent/GetList", {
      contactId,
      current: 1,
      size: 40,
      onlyRepointMsg: false
    });
    return getPayloadRecords(payload);
  },
  fetchYouChatOrders: async ({ contactId, userName, orderType = 0, keyword = "" }) => {
    const payload = await postYouChatGuardApi("/Order/GetPageList", {
      userName: userName || "",
      contactId: contactId || "",
      orderType,
      orderDeviceType: 0,
      current: 1,
      size: keyword ? 10 : 25,
      keyword: keyword || ""
    });
    return getPayloadRecords(payload);
  },
  uploadChatImage: (contactId, fileName, contentType, buffer) => (
    uploadBufferToYouChatOss(contactId, fileName, contentType, buffer, DEFAULT_API_BASE, {
      totalTimeoutMs: GUARD_IMAGE_UPLOAD_BUDGET_MS,
      attemptTimeoutMs: GUARD_IMAGE_UPLOAD_ATTEMPT_MS
    })
  ),
  sendChatMessage: async ({ contactId, accountId, content, contentType }) => {
    const resolvedAccountId = await resolveGuardAccountId(contactId, accountId);
    const outgoingContent = (Number(contentType) === 1 || Number(contentType) === 4)
      ? toWeChatCompatibleOssUrl(content)
      : content;
    return postYouChatGuardApi("/ChatContent/SendMsg", {
      contactId,
      accountId: resolvedAccountId,
      content: outgoingContent,
      contentType
    });
  },
  onEvent: (ev) => {
    sessionHub.broadcastAll("alimama_guard_event", ev);
  }
});

function scheduleTaobaoBindGuardScan(reason = "signalr") {
  if (taobaoBindGuardTimer) clearTimeout(taobaoBindGuardTimer);
  taobaoBindGuardTimer = setTimeout(() => {
    taobaoBindGuardTimer = null;
    taobaoBindGuard.scanRecentContacts(reason).catch(() => {});
  }, 1500);
  if (typeof taobaoBindGuardTimer.unref === "function") taobaoBindGuardTimer.unref();
}
const REPLY_SKILLS_FILE = path.join(DATA_DIR, "reply-skills.json");
const CAMPAIGN_SKILL_FILE = path.join(DATA_DIR, "campaign-commission-scan.json");
const FOCUS_WATERMARKS_FILE = path.join(DATA_DIR, "focus-watermarks.json");
const focusWatermarkStore = createFocusWatermarkStore({ filePath: FOCUS_WATERMARKS_FILE });
const CAMPAIGN_GUIDE_FILE = path.join(PUBLIC_DIR, "assets", "campaign-influencer-floor-guide.png");
const CAMPAIGN_GUIDE_UPLOAD_FILE = path.join(PUBLIC_DIR, "assets", "campaign-influencer-floor-guide-upload.jpg");
const API_CAPTURE_FILE = path.join(LOG_DIR, "api-capture.ndjson");
const MAX_CAPTURE_TEXT = 8000;
const MAX_LINK_PREVIEW_BYTES = 900000;
const API_PROXY_TIMEOUT_MS = 60000;
const OSS_UPLOAD_TIMEOUT_MS = 60000;
const CHAT_IMAGE_UPLOAD_BUDGET_MS = 45000;
const CHAT_IMAGE_UPLOAD_ATTEMPT_MS = 18000;
const GUARD_IMAGE_UPLOAD_BUDGET_MS = 48000;
const GUARD_IMAGE_UPLOAD_ATTEMPT_MS = 18000;
const AI_PROXY_TIMEOUT_MS = 90000;
const MEDIA_PROXY_TIMEOUT_MS = 30000;
const PROMPTWORKS_TIMEOUT_MS = Math.max(10000, Number(process.env.PROMPTWORKS_TIMEOUT_MS || 60000));
const SIGNALR_START_TIMEOUT_MS = 12000;
const SIGNALR_KEEP_ALIVE_MS = signalRPolicy.keepAliveMs;
const SIGNALR_REGISTRATION_REFRESH_MS = 45000;
const CAMPAIGN_SCAN_INTERVAL_MS = Math.max(5 * 60 * 1000, Number(process.env.YOUCHAT_CAMPAIGN_SCAN_INTERVAL_MS || 15 * 60 * 1000));
const DATABASE_GUARD_ENABLED = process.env.YOUCHAT_DATABASE_GUARD_ENABLED !== "0";
const DATABASE_GUARD_INTERVAL_MS = Math.max(60000, Number(process.env.YOUCHAT_DATABASE_GUARD_INTERVAL_MS || 5 * 60 * 1000));
const DATABASE_GUARD_MIN_HISTORY_COUNT = Number(process.env.YOUCHAT_DATABASE_GUARD_MIN_HISTORY_COUNT || 1000);
const DATABASE_GUARD_FAILURE_THRESHOLD = Math.max(2, Number(process.env.YOUCHAT_DATABASE_GUARD_FAILURE_THRESHOLD || 2));
const DATABASE_GUARD_CONFIRM_DELAY_MS = Math.max(1000, Number(process.env.YOUCHAT_DATABASE_GUARD_CONFIRM_DELAY_MS || 3000));
const CONTAINER_API_BASE = String(process.env.YOUCHAT_CONTAINER_API_BASE || "").trim();
const CONTAINER_HOST_GATEWAY = String(process.env.YOUCHAT_CONTAINER_HOST_GATEWAY || "host.docker.internal").trim();
const IS_CONTAINER_RUNTIME = fs.existsSync("/.dockerenv") || process.env.YOUCHAT_CONTAINER_NETWORK === "1";
const FNOS_YOUCHAT_SERVICE_DIR = String(process.env.YOUCHAT_SERVICE_DIR || process.env.FNOS_YOUCHAT_SERVICE_DIR || (IS_CONTAINER_RUNTIME ? "/youchat-service" : "")).trim();
const FNOS_CONFIG_REPAIR_WAIT_MS = Math.max(5000, Number(process.env.YOUCHAT_CONFIG_REPAIR_WAIT_MS || 45000));
const PROMPTWORKS_API_BASE = process.env.PROMPTWORKS_API_BASE || (IS_CONTAINER_RUNTIME ? "http://host.docker.internal:5188/api/v1" : "http://192.168.9.83:5188/api/v1");
const DIRECT_VIDEO_EXTENSIONS = /\.(mp4|webm|ogg|ogv|mov|m4v|m3u8)(?:$|\?)/i;

// SSRF allowlists. Host derived from the trusted backend so any backend-served
// media/preview and the /api?__target= forward proxy keep working, while every
// other internal/reserved address is blocked. Extend via env for other setups.
function hostFromBaseSafe(value) {
  try {
    return new URL(String(value || "")).host.toLowerCase();
  } catch {
    return "";
  }
}
function hostnameFromBaseSafe(value) {
  try {
    return new URL(String(value || "")).hostname.toLowerCase();
  } catch {
    return "";
  }
}
function parseHostList(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}
// Hostnames whose resolved-to-private IPs are tolerated for media/link-preview.
const MEDIA_PROXY_ALLOW_HOSTS = new Set(
  [hostnameFromBaseSafe(DEFAULT_API_BASE), ...parseHostList(process.env.YOUCHAT_MEDIA_ALLOW_HOSTS)].filter(Boolean)
);
// host:port values accepted for the /api?__target= forward proxy.
const API_TARGET_ALLOW_HOSTS = new Set(
  [hostFromBaseSafe(DEFAULT_API_BASE), ...parseHostList(process.env.YOUCHAT_ALLOWED_API_HOSTS)].filter(Boolean)
);
const signalRHubConnections = new Map();
const databaseGuardState = {
  enabled: DATABASE_GUARD_ENABLED,
  intervalMs: DATABASE_GUARD_INTERVAL_MS,
  intervalMinutes: Math.round(DATABASE_GUARD_INTERVAL_MS / 60000),
  running: false,
  lastReason: "",
  lastCheckedAt: "",
  lastRepairAt: "",
  lastError: "",
  lastHealth: null,
  lastResult: null,
  repairCount: 0,
  consecutiveFailures: 0,
  pendingRepairReason: ""
};
const campaignScannerRuntime = {
  running: false,
  lastStartedAt: "",
  lastCompletedAt: "",
  lastError: "",
  progress: {
    running: false,
    stage: "",
    percent: 0,
    scannedContacts: 0,
    totalContacts: 0,
    candidatesFound: 0,
    reviewedCount: 0,
    totalToReview: 0
  }
};

function emitCampaignProgress(patch = {}) {
  campaignScannerRuntime.progress = {
    ...campaignScannerRuntime.progress,
    ...patch
  };
  sessionHub.broadcastAll("campaign_progress", campaignScannerRuntime.progress);
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".wav": "audio/wav",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf"
};

let aiProvidersCache = { mtimeMs: -1, loadedAt: 0, data: {} };

function readAiProvidersConfig() {
  try {
    const stat = fs.statSync(AI_PROVIDERS_FILE);
    if (aiProvidersCache.mtimeMs === stat.mtimeMs && aiProvidersCache.loadedAt > 0) {
      return aiProvidersCache.data;
    }
    const raw = fs.readFileSync(AI_PROVIDERS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    const data = parsed && typeof parsed === "object" ? parsed : {};
    aiProvidersCache = { mtimeMs: stat.mtimeMs, loadedAt: Date.now(), data };
    return data;
  } catch {
    return aiProvidersCache.data || {};
  }
}

function getAiProvidersState() {
  const cfg = readAiProvidersConfig();
  const defaultProvider = String(cfg.defaultProvider || "sub2").trim() || "sub2";
  const presets = cfg.providers && typeof cfg.providers === "object" ? cfg.providers : {};
  const defaultPreset = presets[defaultProvider] || {};
  return {
    defaultProvider,
    presets,
    defaultBase: process.env.YOUCHAT_AI_BASE || defaultPreset.baseUrl || "https://sub2.sn55.cn/",
    defaultModel: process.env.YOUCHAT_AI_MODEL || defaultPreset.model || "gpt-5.4-mini"
  };
}

const DEFAULT_AI_MODEL = getAiProvidersState().defaultModel;
const DEFAULT_AI_BASE = getAiProvidersState().defaultBase;

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload, null, 2));
}

async function fetchWithTimeout(resource, options = {}, timeoutMs = API_PROXY_TIMEOUT_MS, label = "request") {
  const controller = new AbortController();
  const externalSignal = options.signal;
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const abortFromExternal = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener("abort", abortFromExternal, { once: true });
  }

  try {
    return await fetch(resource, { ...options, signal: controller.signal });
  } catch (error) {
    if (timedOut) throw new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s`);
    if (error?.name === "AbortError") throw new Error(`${label} was canceled`);
    throw error;
  } finally {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener("abort", abortFromExternal);
  }
}

function sendClientBraftIcons(res) {
  try {
    if (fs.existsSync(BUNDLED_BRAFT_ICONS_FILE)) {
      const buffer = fs.readFileSync(BUNDLED_BRAFT_ICONS_FILE);
      res.writeHead(200, {
        "Content-Type": "font/woff",
        "Cache-Control": "public, max-age=86400"
      });
      res.end(buffer);
      return;
    }

    const cssFile = fs
      .readdirSync(CLIENT_WWWROOT)
      .find((name) => name.endsWith(".css") && fs.readFileSync(path.join(CLIENT_WWWROOT, name), "utf8").includes("braft-icons"));
    if (!cssFile) throw new Error("braft-icons CSS not found in desktop wwwroot");
    const css = fs.readFileSync(path.join(CLIENT_WWWROOT, cssFile), "utf8");
    const match = css.match(/@font-face\{font-family:braft-icons;src:url\((data:font\/woff;base64,[^)]+)\)/);
    if (!match) throw new Error("braft-icons font data not found");
    const buffer = Buffer.from(match[1].replace(/^data:font\/woff;base64,/, ""), "base64");
    res.writeHead(200, {
      "Content-Type": "font/woff",
      "Cache-Control": "public, max-age=86400"
    });
    res.end(buffer);
  } catch (error) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(error.message);
  }
}

function sendClientStaticAsset(res, relativePath, contentType) {
  const normalizedRelativePath = String(relativePath || "").replace(/\\/g, "/");
  if (normalizedRelativePath === "static/emojiSource.cdbf96da.png" && fs.existsSync(BUNDLED_EMOJI_SOURCE_FILE)) {
    fs.readFile(BUNDLED_EMOJI_SOURCE_FILE, (error, content) => {
      if (error) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not found");
        return;
      }
      res.writeHead(200, {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400"
      });
      res.end(content);
    });
    return;
  }

  const filePath = path.normalize(path.join(CLIENT_WWWROOT, relativePath));
  if (!filePath.startsWith(CLIENT_WWWROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=86400"
    });
    res.end(content);
  });
}

function sendSignalRBrowserClient(res) {
  fs.readFile(SIGNALR_BROWSER_FILE, (error, content) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("@microsoft/signalr browser bundle not found. Run npm install in the project root.");
      return;
    }
    res.writeHead(200, {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=86400"
    });
    res.end(content);
  });
}

function ensureLogDir() {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

function trimCaptureText(value, max = MAX_CAPTURE_TEXT) {
  const text = String(value || "");
  return text.length > max ? `${text.slice(0, max)}...<truncated ${text.length - max} chars>` : text;
}

function decodeCaptureBody(buffer, contentType = "") {
  if (!buffer || !buffer.length) return "";
  const type = String(contentType || "").toLowerCase();
  if (
    type.includes("application/json") ||
    type.includes("text/") ||
    type.includes("application/x-www-form-urlencoded") ||
    type.includes("multipart/form-data") ||
    !type
  ) {
    return trimCaptureText(buffer.toString("utf8"));
  }
  return `<binary ${buffer.length} bytes>`;
}

function summarizeUploadConfig(config = {}) {
  return {
    cloudType: config.cloudType,
    qnDomain: config.qnDomain || config.qiniuDomain || "",
    qnRegionUrl: config.qnRegionUrl || config.qiniuUploadUrl || config.qnUploadUrl || "",
    hasQnToken: Boolean(config.qnToken || config.qiniuToken || config.uploadToken),
    txHostUrl: config.txHostUrl || "",
    uploadUrl: config.uploadUrl || config.action || config.host || config.endpoint || config.ossHost || config.domain || "",
    hasPolicy: Boolean(config.policy || config.Policy),
    hasSignature: Boolean(config.signature || config.Signature)
  };
}

// 抓包日志脱敏：登录请求体(账号密码)与响应体(auth token)不能明文落盘。
// 在写入前统一替换常见敏感字段的值，覆盖 JSON 与 form/query 两种形态。
function redactSensitiveCaptureText(text) {
  if (!text) return text;
  const SENSITIVE = "password|passwd|pwd|token|access[_-]?token|refresh[_-]?token|api[_-]?key|apikey|secret|authorization|signature|sign";
  let out = String(text);
  // JSON: "field":"value"
  out = out.replace(
    new RegExp(`"(\\w*(?:${SENSITIVE})\\w*)"\\s*:\\s*"([^"]*)"`, "gi"),
    (match, key) => `"${key}":"<redacted>"`
  );
  // form / query: field=value
  out = out.replace(
    new RegExp(`(\\b\\w*(?:${SENSITIVE})\\w*=)([^&\\s"]+)`, "gi"),
    (match, key) => `${key}<redacted>`
  );
  return out;
}

function captureApi(entry) {
  try {
    ensureLogDir();
    const safeEntry = { ...entry };
    if (typeof safeEntry.requestBody === "string") safeEntry.requestBody = redactSensitiveCaptureText(safeEntry.requestBody);
    if (typeof safeEntry.responseBody === "string") safeEntry.responseBody = redactSensitiveCaptureText(safeEntry.responseBody);
    appendCapture(API_CAPTURE_FILE, safeEntry);
  } catch (error) {
    console.warn(`Failed to write API capture log: ${error.message}`);
  }
}

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function defaultReplySkills() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    skills: [
      {
        id: "order-redpacket-not-bound",
        title: "订单查不到/红包避坑",
        source: "built-in",
        enabled: true,
        allowAutoReply: true,
        noReply: false,
        priority: 90,
        intentKey: "order_missing",
        keywords: [
          "查不到",
          "怎么查不到",
          "这一单怎么查不到",
          "没有绑定",
          "没绑定",
          "绑定失败",
          "没成功",
          "没有返利",
          "没返利",
          "无返利",
          "订单没有",
          "怎么没有"
        ],
        negativeKeywords: ["提现成功", "提现", "到账", "支付宝", "绑定支付宝", "未绑定支付宝"],
        samples: ["这一单怎么查不到", "查询后怎么没绑定", "怎么没成功"],
        replySteps: [
          {
            type: "text",
            content: "你好，目前大促期间订单没有返利，常见是两种原因：用了不参与返利的红包，或者从直播间/其他入口返回下单。你可以先检查订单优惠明细，如果用了红包，建议尽快取消后去掉红包重新下。"
          },
          {
            type: "image",
            url: "/assets/skill-order-redpacket-guide.png",
            label: "下单攻略/红包避坑图"
          },
          {
            type: "text",
            content: "不提示返利的订单，大概率就是用了红包或入口不对。取消后商家一般会自动拦截；如果不取消，这单通常就没有返利了。仍有疑问的话，可以发“客服”联系在线客服继续核实。"
          }
        ],
        fallback: "如果客户仍有疑问，引导发送“客服”联系在线客服。",
        contactUrl: "https://work.weixin.qq.com/kfid/kfcac6535078c49e290"
      },
      {
        id: "alipay-bind-failed",
        title: "支付宝绑定失败",
        source: "built-in",
        enabled: true,
        allowAutoReply: true,
        noReply: false,
        priority: 88,
        intentKey: "bind_failed",
        keywords: [
          "绑定支付宝",
          "绑定失败",
          "未绑定支付宝",
          "能不绑定支付宝吗",
          "怎么没绑定",
          "怎么没成功",
          "绑定方法",
          "支付宝账号"
        ],
        negativeKeywords: ["订单查不到", "没返利", "无返利", "红包"],
        samples: ["绑定支付宝", "绑定失败", "能不绑定支付宝吗"],
        replySteps: [
          {
            type: "text",
            content: "亲，绑定支付宝需要按这个格式发送：绑定支付宝 姓名 支付宝账号。中间要留空格，比如：绑定支付宝 张三 123456@qq.com。"
          },
          {
            type: "text",
            content: "如果还是提示失败，麻烦核对姓名和支付宝账号是否一致；不确定的话可以重新发一遍，我帮您看下格式。"
          }
        ],
        fallback: "引导客户按“绑定支付宝 姓名 支付宝账号”的格式重新发送。"
      },
      {
        id: "withdraw-success-no-reply",
        title: "提现成功提醒，无需回复",
        source: "built-in",
        enabled: true,
        allowAutoReply: false,
        noReply: true,
        priority: 80,
        intentKey: "withdraw_query",
        keywords: ["提现成功", "提取成功", "提了成功", "已经处理", "成功到账", "提现已提交", "提取已提交", "正在等待处理", "正在同步处理"],
        negativeKeywords: ["怎么", "为什么", "不到账", "没到账", "多久", "什么时候"],
        samples: ["提现成功", "提取成功", "您的提现已提交系统", "您的提现将尽快处理"],
        replySteps: [],
        fallback: "这类消息通常只是提醒客服查看状态，不需要回复客户。"
      },
      {
        id: "system-conversation-event",
        title: "系统会话提示，无需回复",
        source: "built-in",
        enabled: true,
        allowAutoReply: false,
        noReply: true,
        systemOnly: true,
        priority: 70,
        intentKey: "general",
        keywords: ["会话", "结束", "接待客服", "类型：系统关闭", "系统提示"],
        negativeKeywords: [],
        samples: ["会话结束，接待客服，类型：系统关闭"],
        replySteps: [],
        fallback: "这是内部系统提示，只给客服看，不作为客户消息处理。"
      }
    ]
  };
}

function mergeDefaultReplySkills(data) {
  const defaults = defaultReplySkills();
  const existing = Array.isArray(data?.skills) ? data.skills : [];
  const seen = new Set(existing.map((skill) => String(skill.id || "")));
  const missing = defaults.skills.filter((skill) => !seen.has(String(skill.id)));
  return {
    changed: missing.length > 0,
    data: {
      version: Number(data?.version || defaults.version || 1),
      updatedAt: data?.updatedAt || defaults.updatedAt,
      skills: [...existing, ...missing]
    }
  };
}

function readReplySkills() {
  ensureDataDir();
  if (!fs.existsSync(REPLY_SKILLS_FILE)) {
    const defaults = defaultReplySkills();
    fs.writeFileSync(REPLY_SKILLS_FILE, JSON.stringify(defaults, null, 2), "utf8");
    return defaults;
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(REPLY_SKILLS_FILE, "utf8"));
    if (parsed && Array.isArray(parsed.skills)) {
      const merged = mergeDefaultReplySkills(parsed);
      if (merged.changed) return writeReplySkills(merged.data);
      return merged.data;
    }
  } catch (error) {
    const backup = `${REPLY_SKILLS_FILE}.${Date.now()}.broken`;
    fs.copyFileSync(REPLY_SKILLS_FILE, backup);
    console.warn(`Reply skills file was invalid, backed up to ${backup}`);
  }

  const defaults = defaultReplySkills();
  fs.writeFileSync(REPLY_SKILLS_FILE, JSON.stringify(defaults, null, 2), "utf8");
  return defaults;
}

function writeReplySkills(payload) {
  ensureDataDir();
  const next = {
    version: Number(payload.version || 1),
    updatedAt: new Date().toISOString(),
    skills: Array.isArray(payload.skills) ? payload.skills : []
  };
  // 原子写：先写临时文件再 rename，避免崩溃/断电产生半写损坏的 JSON
  // （损坏后 readReplySkills 会把文件重置为默认，丢光已学习 skill）。
  const tmpFile = `${REPLY_SKILLS_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), "utf8");
  fs.renameSync(tmpFile, REPLY_SKILLS_FILE);
  return next;
}

function defaultCampaignSkillState() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    settings: campaignManager.defaultCampaignSettings(),
    guideImageUrl: "",
    findings: [],
    stats: {
      scanCount: 0,
      candidateCount: 0,
      reviewedCount: 0,
      sentCount: 0,
      scanCursor: { current: 1, guestbook: 1, history: 1 },
      lastScanAt: "",
      lastScanReason: "",
      lastError: ""
    }
  };
}

function clampNumber(value, minimum, maximum, fallback) {
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) return fallback;
  return Math.min(maximum, Math.max(minimum, numberValue));
}

function normalizeCampaignSettings(settings = {}) {
  return campaignManager.normalizeCampaignSettings(settings);
}

function normalizeCampaignFinding(finding = {}) {
  return {
    ...finding,
    key: String(finding.key || ""),
    contactId: String(finding.contactId || ""),
    userName: String(finding.userName || ""),
    accountId: String(finding.accountId || ""),
    orderNo: String(finding.orderNo || ""),
    confidence: clampNumber(finding.confidence, 0, 1, 0),
    status: String(finding.status || "pending"),
    updatedAt: String(finding.updatedAt || new Date().toISOString())
  };
}

function readCampaignSkillState() {
  ensureDataDir();
  const defaults = defaultCampaignSkillState();
  if (!fs.existsSync(CAMPAIGN_SKILL_FILE)) {
    return writeCampaignSkillState(defaults);
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(CAMPAIGN_SKILL_FILE, "utf8"));
    return {
      version: 1,
      updatedAt: parsed.updatedAt || defaults.updatedAt,
      settings: normalizeCampaignSettings(parsed.settings),
      guideImageUrl: String(parsed.guideImageUrl || ""),
      findings: (Array.isArray(parsed.findings) ? parsed.findings : []).map(normalizeCampaignFinding).slice(0, 300),
      stats: { ...defaults.stats, ...(parsed.stats || {}) }
    };
  } catch (error) {
    const backup = `${CAMPAIGN_SKILL_FILE}.${Date.now()}.broken`;
    fs.copyFileSync(CAMPAIGN_SKILL_FILE, backup);
    console.warn(`Campaign skill state was invalid, backed up to ${backup}`);
    return writeCampaignSkillState(defaults);
  }
}

function writeCampaignSkillState(payload) {
  ensureDataDir();
  const defaults = defaultCampaignSkillState();
  const next = {
    version: 1,
    updatedAt: new Date().toISOString(),
    settings: normalizeCampaignSettings(payload.settings),
    guideImageUrl: String(payload.guideImageUrl || ""),
    findings: (Array.isArray(payload.findings) ? payload.findings : [])
      .map(normalizeCampaignFinding)
      .sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0))
      .slice(0, 300),
    stats: { ...defaults.stats, ...(payload.stats || {}) }
  };
  const tmpFile = `${CAMPAIGN_SKILL_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), "utf8");
  fs.renameSync(tmpFile, CAMPAIGN_SKILL_FILE);
  return next;
}

function campaignTimestamp(value) {
  const numberValue = Number(value);
  if (Number.isFinite(numberValue) && numberValue > 0) return numberValue < 100000000000 ? numberValue * 1000 : numberValue;
  const parsed = Date.parse(String(value || ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function getCampaignContactId(contact) {
  return String(firstNonEmpty(contact?.id, contact?.contactId, contact?.contactID, contact?.customerId, contact?.wxid, "") || "");
}

function getCampaignContactUserName(contact) {
  return String(firstNonEmpty(contact?.userName, contact?.wxid, contact?.userIdStr, contact?.userId, "") || "");
}

function getCampaignContactUpdateTime(contact) {
  return campaignTimestamp(firstNonEmpty(contact?.updateTime, contact?.lastTime, contact?.sendTime, contact?.createTime));
}

function getCampaignOrderTime(order) {
  return campaignTimestamp(firstNonEmpty(order?.paydt, order?.createdt, order?.payTime, order?.createTime, order?.createdAt));
}

function getCampaignOrderNo(order) {
  return String(firstNonEmpty(order?.parentOrderNo, order?.orderNo, order?.orderId, order?.id, "") || "");
}

function isCampaignTaobaoOrder(order) {
  const text = [order?.orderType, order?.platformName, order?.platform, order?.source, order?.title].filter(Boolean).join(" ");
  return Number(order?.orderTypeId) === 1 || Number(order?.orderSource) === 1 || /(淘宝|天猫|taobao|tmall)/i.test(text);
}

function isCampaignOrderUsable(order) {
  const statusText = [order?.statusStr, order?.reStatusStr, order?.statusName, order?.remark].filter(Boolean).join(" ");
  if (/(退款|退货|维权|失效|关闭|取消|作废)/.test(statusText)) return false;
  const status = Number(order?.status);
  return !Number.isFinite(status) || status >= 0;
}

function hasCampaignOrderSignal(order) {
  const title = String(order?.title || order?.goodsName || "");
  return /(李佳琦|薇娅|达人|直播间|橱窗|主播|付定金|定金|预售|双11|双12|618|大促)/i.test(title);
}

function getCampaignMessageText(message) {
  return String(firstNonEmpty(message?.content, message?.msg, message?.message, message?.text, "") || "").trim();
}

function getCampaignMessageSource(message) {
  return String(firstNonEmpty(message?.source, message?.msgSource, message?.fromType, message?.direction, "") || "").toLowerCase();
}

function isCampaignManualOutgoing(message) {
  const source = getCampaignMessageSource(message);
  return source === "2" || source === "service" || source === "outgoing" || message?.isCustomerService === true;
}

function parseCampaignChatEvidence(messages = [], order = {}) {
  return campaignManager.correlateCampaignEvidence(messages, order);
}

function buildCampaignCandidate(contact, order, messages, settings) {
  const rate = Number(order?.commissionRate ?? order?.rate);
  const payment = Number(order?.payment ?? order?.amount ?? order?.orderAmount);
  const actualRebate = Number(order?.reUserBal ?? order?.rebate ?? order?.rebateAmount);
  const orderTime = getCampaignOrderTime(order);
  const cutoff = Date.now() - Number(settings.recentDays || 7) * 24 * 60 * 60 * 1000;
  if (!isCampaignTaobaoOrder(order) || !isCampaignOrderUsable(order)) return null;
  if (!Number.isFinite(rate) || rate < 0.09 || rate > 0.11) return null;
  if (!(payment > 0) || !(actualRebate > 0) || (orderTime && orderTime < cutoff)) return null;
  const evidence = parseCampaignChatEvidence(messages, order);
  const hasTitleSignal = hasCampaignOrderSignal(order);
  const depositRatio = evidence.expectedAmount > 0 ? payment / evidence.expectedAmount : 1;
  const looksLikeDeposit = /定金|预售/.test(String(order?.title || "")) || (evidence.expectedAmount > payment && depositRatio <= 0.35);
  if (!hasTitleSignal && !looksLikeDeposit) return null;
  let deterministicConfidence = 0.46;
  if (hasTitleSignal) deterministicConfidence += 0.14;
  if (looksLikeDeposit) deterministicConfidence += 0.12;
  if (evidence.expectedRebate > 0) deterministicConfidence += 0.12;
  if (evidence.expectedRebate >= actualRebate * 5) deterministicConfidence += 0.08;
  if (evidence.questionText) deterministicConfidence += 0.05;
  const orderNo = getCampaignOrderNo(order);
  return {
    key: `${getCampaignContactId(contact)}:${orderNo}`,
    contactId: getCampaignContactId(contact),
    userName: getCampaignContactUserName(contact),
    nickName: String(contact?.nickName || contact?.userRemark || ""),
    accountId: String(firstNonEmpty(contact?.accountId, contact?.accId, contact?.csAccountId, "") || ""),
    listSource: String(contact?.campaignListSource || ""),
    orderNo,
    title: String(order?.title || order?.goodsName || ""),
    orderTime,
    payment,
    expectedAmount: evidence.expectedAmount,
    expectedRebate: evidence.expectedRebate,
    actualRebate,
    commissionRate: rate,
    depositRatio,
    orderKind: looksLikeDeposit ? "deposit" : "campaign_order",
    ruleKey: "taobao_influencer_floor_0_1",
    ruleLabel: "淘宝达人 0.1% 保底",
    pendingConfidence: settings.pendingConfidence,
    deterministicConfidence: Math.min(0.97, deterministicConfidence),
    evidence
  };
}

function campaignContactLooksRelevant(contact) {
  const records = Array.isArray(contact?.records) ? contact.records : [];
  const text = records.map(getCampaignMessageText).join("\n");
  return /(李佳琦|薇娅|达人|直播间|橱窗|主播|付定金|预售|若\s*\d+(?:\.\d+)?\s*成交|返利.*(?:少|不一样)|回馈.*(?:少|不一样))/i.test(text);
}

async function resolveCampaignContact(options = {}) {
  const contactId = String(options.contactId || "").trim();
  let info = {};
  if (contactId) {
    try {
      const payload = await postYouChatApi("/Contact/GetContactInfo", { contactId }, options.apiBase || DEFAULT_API_BASE);
      const data = getPayloadData(payload);
      info = data && typeof data === "object" ? data : {};
    } catch (error) {
      console.warn(`Campaign contact ${contactId} info failed: ${error.message}`);
    }
  }
  return {
    ...info,
    id: contactId || getCampaignContactId(info),
    contactId: contactId || getCampaignContactId(info),
    userName: String(options.userName || getCampaignContactUserName(info) || ""),
    nickName: String(options.nickName || info.nickName || info.userRemark || ""),
    accountId: String(options.accountId || info.accountId || info.accId || ""),
    campaignListSource: String(options.listSource || ""),
    records: Array.isArray(info.records) ? info.records : []
  };
}

async function collectCampaignContacts(settings, options = {}, scanState = null) {
  if (options.contactId || options.userName) {
    return [await resolveCampaignContact(options)].filter((contact) => getCampaignContactId(contact) && getCampaignContactUserName(contact));
  }
  const cutoff = Date.now() - Number(settings.recentDays || 7) * 24 * 60 * 60 * 1000;
  const tabs = [
    { name: "current", isGuestbook: false, isHistory: false },
    { name: "guestbook", isGuestbook: true, isHistory: false },
    { name: "history", isGuestbook: false, isHistory: true }
  ];
  const seen = new Map();
  for (const tab of tabs) {
    const cursorMap = scanState?.stats?.scanCursor || {};
    const startPage = Math.max(1, Number(cursorMap[tab.name] || 1));
    const pages = [1];
    for (let page = startPage; pages.length < settings.maxContactPages; page += 1) {
      if (!pages.includes(page)) pages.push(page);
    }
    let nextPage = startPage;
    let resetCursor = false;
    for (const page of pages) {
      const payload = await postYouChatApi("/Contact/GetContactList", {
        pageIndex: page,
        pageSize: settings.contactPageSize,
        isGuestbook: tab.isGuestbook,
        isHistory: tab.isHistory
      }, options.apiBase || DEFAULT_API_BASE);
      const contacts = getPayloadRecords(payload);
      if (!contacts.length) {
        resetCursor = true;
        break;
      }
      let recentOnPage = 0;
      contacts.forEach((contact) => {
        const contactId = getCampaignContactId(contact);
        const updatedAt = getCampaignContactUpdateTime(contact);
        if (!contactId || (updatedAt && updatedAt < cutoff)) return;
        recentOnPage += 1;
        const current = seen.get(contactId);
        if (!current || getCampaignContactUpdateTime(contact) > getCampaignContactUpdateTime(current)) {
          seen.set(contactId, { ...contact, campaignListSource: tab.name });
        }
      });
      if (page !== 1) nextPage = page + 1;
      if (contacts.length < settings.contactPageSize || recentOnPage === 0) {
        resetCursor = true;
        break;
      }
    }
    if (scanState?.stats) {
      scanState.stats.scanCursor = {
        ...(scanState.stats.scanCursor || {}),
        [tab.name]: resetCursor ? 1 : nextPage
      };
    }
  }
  return [...seen.values()]
    .sort((a, b) => getCampaignContactUpdateTime(b) - getCampaignContactUpdateTime(a))
    .filter(campaignContactLooksRelevant)
    .slice(0, settings.maxCandidateContacts);
}

async function fetchCampaignMessages(contact, settings, options = {}) {
  const contactId = getCampaignContactId(contact);
  const payload = await postYouChatApi("/ChatContent/GetList", {
    contactId,
    current: 1,
    size: Math.max(80, Math.min(180, Number(settings.messageLimit || 140))),
    onlyRepointMsg: false
  }, options.apiBase || DEFAULT_API_BASE);
  return getPayloadRecords(payload);
}

async function fetchCampaignOrders(contact, settings, options = {}) {
  const contactId = getCampaignContactId(contact);
  const userName = getCampaignContactUserName(contact);
  const payload = await postYouChatApi("/Order/GetPageList", {
    userName,
    contactId,
    orderType: 0,
    orderDeviceType: 0,
    current: 1,
    size: 100,
    keyword: ""
  }, options.apiBase || DEFAULT_API_BASE);
  return getPayloadRecords(payload);
}

function extractCampaignReviewJson(value) {
  const text = String(value || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(text.slice(start, end + 1));
    throw new Error("AI did not return valid JSON");
  }
}

async function reviewCampaignCandidateWithAi(candidate, settings) {
  const provider = resolveServerAiProvider(settings.providerId, "");
  if (!provider) throw new Error(`AI provider ${settings.providerId} has no server key`);
  const target = getAiChatCompletionsUrl(provider.baseUrl);
  const conversation = candidate.evidence.recentMessages
    .map((message) => `${message.source || "?"} | ${new Date(message.time || 0).toISOString()} | ${message.text}`)
    .join("\n")
    .slice(-12000);
  const systemPrompt = [
    "你是悠聊客服大促订单巡检器，只判断淘宝/天猫订单是否因达人、直播间或橱窗链路触发了0.1%保底佣金。",
    "硬规则：佣金率必须约为0.1%，订单必须有效；低返金额本身不能作为结论。",
    "结合订单标题、定金/成交额、查询时预计回馈、实际回馈和聊天上下文判断。",
    "如果客服已经向客户解释过同一问题，shouldNotify 必须为 false，避免重复打扰。",
    "证据不足时 shouldNotify=false。只返回一个JSON对象，不要Markdown。",
    "字段：shouldNotify(boolean), confidence(0到1), reason(string), customerMessage(string), riskFlags(string数组)。"
  ].join("\n");
  const userPrompt = JSON.stringify({
    order: {
      orderNo: candidate.orderNo,
      title: candidate.title,
      payment: candidate.payment,
      expectedAmount: candidate.expectedAmount,
      expectedRebate: candidate.expectedRebate,
      actualRebate: candidate.actualRebate,
      commissionRate: candidate.commissionRate,
      depositRatio: candidate.depositRatio
    },
    deterministicConfidence: candidate.deterministicConfidence,
    alreadyExplained: candidate.evidence.alreadyExplained,
    conversation
  });
  const { upstream, text, fallbackModel } = await postUpstreamAiWithFallback({
    targetUrl,
    requestHeaders: {
      "Content-Type": "application/json",
      ...getAiAuthHeaders(provider.apiKey, provider.authType, target.toString())
    },
    payload: {
      model: settings.model,
      temperature: 0.1,
      max_tokens: 700,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    },
    providerId: settings.providerId,
    baseUrl: provider.baseUrl,
    timeoutMs: AI_PROXY_TIMEOUT_MS,
    autoFallback: true,
    label: `Campaign AI review ${candidate.orderNo}`
  });
  if (!upstream.ok) throw new Error(`AI HTTP ${upstream.status}: ${trimCaptureText(text, 300)}`);
  const payload = parseMaybeJson(text);
  const rawChoiceContent = payload?.choices?.[0]?.message?.content ?? payload?.choices?.[0]?.delta?.content ?? payload?.content ?? "";
  const content = Array.isArray(rawChoiceContent)
    ? rawChoiceContent.map((b) => (typeof b === "string" ? b : b?.text || b?.content || "")).filter(Boolean).join("\n")
    : rawChoiceContent;
  const review = extractCampaignReviewJson(content);
  return {
    shouldNotify: Boolean(review.shouldNotify),
    confidence: clampNumber(review.confidence, 0, 1, 0),
    reason: String(review.reason || "AI 未给出原因").slice(0, 600),
    customerMessage: String(review.customerMessage || "").slice(0, 1200),
    riskFlags: (Array.isArray(review.riskFlags) ? review.riskFlags : []).map(String).slice(0, 8),
    model: fallbackModel || settings.model,
    providerId: settings.providerId
  };
}

function buildCampaignFinding(candidate, review, existing = null) {
  const now = new Date().toISOString();
  const aiConfidence = Number(review?.confidence || 0);
  const confidence = review
    ? Math.min(0.99, candidate.deterministicConfidence * 0.45 + aiConfidence * 0.55)
    : candidate.deterministicConfidence;
  let status = "pending_review";
  if (candidate.evidence.alreadyExplained) status = "resolved";
  else if (review?.shouldNotify && confidence >= Number(candidate.pendingConfidence || 0.68)) status = "pending";
  else if (review && !review.shouldNotify) status = "dismissed";
  else if (review) status = "low_confidence";
  const { recentMessages, ...evidence } = candidate.evidence;
  const preserved = existing && ["sent", "ignored"].includes(existing.status) ? existing.status : status;
  return normalizeCampaignFinding({
    ...(existing || {}),
    key: candidate.key,
    contactId: candidate.contactId,
    userName: candidate.userName,
    nickName: candidate.nickName,
    accountId: candidate.accountId,
    listSource: candidate.listSource,
    orderNo: candidate.orderNo,
    title: candidate.title,
    orderTime: candidate.orderTime,
    payment: candidate.payment,
    expectedAmount: candidate.expectedAmount,
    expectedRebate: candidate.expectedRebate,
    actualRebate: candidate.actualRebate,
    commissionRate: candidate.commissionRate,
    orderKind: candidate.orderKind,
    ruleKey: candidate.ruleKey,
    ruleLabel: candidate.ruleLabel,
    deterministicConfidence: candidate.deterministicConfidence,
    confidence,
    status: preserved,
    reason: candidate.evidence.alreadyExplained
      ? `客服已解释过，避免重复发送：${candidate.evidence.explanationText}`
      : review?.reason || "AI 复核失败，保留人工审核",
    customerMessage: review?.customerMessage || "",
    riskFlags: review?.riskFlags || [],
    aiModel: review?.model || "",
    aiProviderId: review?.providerId || "",
    evidence,
    firstSeenAt: existing?.firstSeenAt || now,
    lastSeenAt: now,
    reviewedAt: review ? now : existing?.reviewedAt || "",
    updatedAt: now
  });
}

let cachedGuardDefaultAccount = { id: "", fetchedAt: 0 };

async function getDefaultGuardAccountId(apiBase = DEFAULT_API_BASE) {
  const now = Date.now();
  if (cachedGuardDefaultAccount.id && now - cachedGuardDefaultAccount.fetchedAt < 5 * 60 * 1000) {
    return cachedGuardDefaultAccount.id;
  }
  try {
    const base = String(apiBase || DEFAULT_API_BASE).replace(/\/+$/, "");
    const headers = latestYouChatAuthorization ? { Authorization: latestYouChatAuthorization } : {};
    const res = await fetchWithTimeout(`${base}/Senstive/GetAccountList`, { method: "GET", headers }, 8000, "GetAccountList");
    if (res.ok) {
      const json = parseMaybeJson(await res.text());
      const rows = getPayloadRecords(json);
      const active = rows.find((r) => !r?.isDelete && Number(r?.id) > 0) || rows.find((r) => Number(r?.id) > 0);
      if (active) {
        cachedGuardDefaultAccount = { id: String(active.id), fetchedAt: now };
        return cachedGuardDefaultAccount.id;
      }
    }
  } catch {
    // Keep previous cached value if transient network error occurs.
  }
  return cachedGuardDefaultAccount.id || "";
}

async function resolveGuardAccountId(contactId, hintAccountId = "", apiBase = DEFAULT_API_BASE) {
  const hintNum = Number(hintAccountId);
  if (Number.isFinite(hintNum) && hintNum > 0) {
    return String(Math.trunc(hintNum));
  }
  try {
    const listPayload = await postYouChatGuardApi("/Contact/GetContactList", {
      pageIndex: 1,
      pageSize: 30,
      isGuestbook: false,
      isHistory: false
    }, apiBase);
    const hit = getPayloadRecords(listPayload).find(
      (row) => String(firstNonEmpty(row?.id, row?.contactId, "")) === String(contactId) && Number(row?.accountId) > 0
    );
    if (hit) {
      return String(Math.trunc(Number(hit.accountId)));
    }
  } catch {
    // Fall back to GetContactInfo / GetAccountList.
  }
  const fromInfo = await resolveCampaignAccountId({ contactId }, apiBase);
  if (Number(fromInfo) > 0) {
    return String(Math.trunc(Number(fromInfo)));
  }
  return getDefaultGuardAccountId(apiBase);
}

function verifyExistingImageUrl(url, timeoutMs) {
  return warmUpOssPublicUrl(url, { timeoutMs, retryDelaysMs: [] });
}

async function uploadBufferToYouChatOss(contactId, fileName, contentType, buffer, apiBase = DEFAULT_API_BASE, uploadOptions = {}) {
  const rawName = String(fileName || "").trim();
  const safeName = /^[0-9a-f]{32}\.[a-z0-9]{2,6}$/i.test(rawName)
    ? rawName
    : createOssUploadFileName(rawName, contentType);
  const configPayload = await postYouChatGuardApi("/ChatContent/GetOssConfig", { contactId, fileName: safeName }, apiBase);
  const config = getPayloadData(configPayload) || {};
  const endpoint = extractUploadEndpoint(config);
  if (!endpoint) throw new Error("GetOssConfig 未返回可识别的上传地址");
  const objectKey = buildOssObjectKey(config, safeName);
  const publicHost = firstNonEmpty(config.qnDomain, config.qiniuDomain, endpoint);
  const candidatePublicUrl = publicHost && objectKey ? joinUrl(publicHost, objectKey) : "";
  const totalTimeoutMs = Number(uploadOptions.totalTimeoutMs) || CHAT_IMAGE_UPLOAD_BUDGET_MS;
  const attemptTimeoutMs = Number(uploadOptions.attemptTimeoutMs) || CHAT_IMAGE_UPLOAD_ATTEMPT_MS;
  const uploadResult = await uploadOssWithFailover({
    primaryEndpoint: endpoint,
    config,
    objectKey,
    fileName: safeName,
    contentType: contentType || "image/jpeg",
    buffer,
    totalTimeoutMs,
    attemptTimeoutMs,
    verifyExistingUrl: candidatePublicUrl
      ? (_, timeoutMs) => verifyExistingImageUrl(candidatePublicUrl, timeoutMs)
      : null
  });
  if (!uploadResult.ok) throw new Error(describeOssUploadFailure(uploadResult.status, uploadResult.text));
  const rawUrl = extractUploadedUrl(parseMaybeJson(uploadResult.text), publicHost, objectKey);
  if (!rawUrl) throw new Error("图片上传完成但未生成外网地址");
  if (!uploadResult.publicUrlVerified && !await warmUpOssPublicUrl(rawUrl)) {
    throw new Error("图片已上传，但外网地址暂不可读取，未提交给客户");
  }
  return toWeChatCompatibleOssUrl(rawUrl);
}

async function ensureCampaignGuideUploaded(state, contactId, apiBase = DEFAULT_API_BASE) {
  if (/^https?:\/\//i.test(state.guideImageUrl || "")) return state.guideImageUrl;
  if (!fs.existsSync(CAMPAIGN_GUIDE_FILE)) throw new Error("大促巡检指南图不存在");
  const uploadFile = fs.existsSync(CAMPAIGN_GUIDE_UPLOAD_FILE) ? CAMPAIGN_GUIDE_UPLOAD_FILE : CAMPAIGN_GUIDE_FILE;
  const isJpeg = uploadFile === CAMPAIGN_GUIDE_UPLOAD_FILE;
  const fileName = `campaign-influencer-floor-${crypto.randomBytes(6).toString("hex")}${isJpeg ? ".jpg" : ".png"}`;
  const configPayload = await postYouChatApi("/ChatContent/GetOssConfig", { contactId, fileName }, apiBase);
  const config = getPayloadData(configPayload) || {};
  const endpoint = extractUploadEndpoint(config);
  if (!endpoint) throw new Error("GetOssConfig 未返回可识别的上传地址");
  const objectKey = buildOssObjectKey(config, fileName);
  const buffer = fs.readFileSync(uploadFile);
  const form = buildOssFormData(config, objectKey, fileName, isJpeg ? "image/jpeg" : "image/png", buffer);
  const response = await fetchWithTimeout(endpoint, { method: "POST", body: form }, OSS_UPLOAD_TIMEOUT_MS, "Campaign guide upload");
  const text = await response.text();
  if (!response.ok) throw new Error(describeOssUploadFailure(response.status, text));
  const url = extractUploadedUrl(parseMaybeJson(text), firstNonEmpty(config.qnDomain, config.qiniuDomain, endpoint), objectKey);
  if (!url) throw new Error("指南图上传完成但未生成外网地址");
  state.guideImageUrl = url;
  return url;
}

function waitCampaign(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function resolveCampaignAccountId(finding, apiBase = DEFAULT_API_BASE) {
  if (finding.accountId) return finding.accountId;
  try {
    const payload = await postYouChatApi("/Contact/GetContactInfo", { contactId: finding.contactId }, apiBase);
    const info = getPayloadData(payload) || {};
    const accountId = String(firstNonEmpty(info.accountId, info.accId, info.csAccountId, "") || "");
    if (accountId) finding.accountId = accountId;
    return accountId;
  } catch {
    return "";
  }
}

async function sendCampaignFindingGroup(findings, state, options = {}) {
  const active = findings.filter((finding) => finding && finding.status !== "sent");
  if (!active.length) return { sent: 0 };
  const first = active[0];
  if (active.some((finding) => String(finding.contactId) !== String(first.contactId))) {
    throw new Error("只能合并发送同一客户的巡检结果");
  }
  const apiBase = options.apiBase || DEFAULT_API_BASE;
  const accountId = await resolveCampaignAccountId(first, apiBase);
  const orderNos = [...new Set(active.map((finding) => finding.orderNo).filter(Boolean))];
  const sendPayload = campaignManager.resolveCampaignSendPayload(first, {
    customMessage: options.customMessage,
    includeGuideImage: options.includeGuideImage,
    orderNos
  });
  const imageUrl = sendPayload.includeGuideImage
    ? await ensureCampaignGuideUploaded(state, first.contactId, apiBase)
    : "";
  const send = (content, contentType) => postYouChatApi("/ChatContent/SendMsg", {
    contactId: first.contactId,
    accountId,
    content,
    contentType
  }, apiBase);
  for (let i = 0; i < sendPayload.texts.length; i += 1) {
    await send(sendPayload.texts[i], 0);
    if (i === 0 && imageUrl) {
      await waitCampaign(280);
      await send(imageUrl, 1);
    }
    if (i < sendPayload.texts.length - 1 || (imageUrl && sendPayload.texts.length === 1)) {
      await waitCampaign(280);
    }
  }
  const now = new Date().toISOString();
  active.forEach((finding) => {
    finding.status = "sent";
    finding.sentAt = now;
    finding.sentMode = options.manual ? "manual" : "auto";
    if (options.customMessage) finding.customerMessage = String(options.customMessage).trim();
    finding.updatedAt = now;
  });
  state.stats.sentCount = Number(state.stats.sentCount || 0) + active.length;
  return { sent: active.length, orderNos };
}

async function runCampaignSkillScan(reason = "manual", options = {}) {
  if (campaignScannerRuntime.running) {
    return { busy: true, state: readCampaignSkillState(), summary: { message: "大促巡检正在运行" } };
  }
  const initial = readCampaignSkillState();
  if (!initial.settings.globalEnabled) {
    if (reason === "manual") {
      throw new Error("大促巡检总开关已关闭，请先开启大促模式");
    }
    return { skipped: true, state: initial, summary: { message: "大促模式未开启" } };
  }
  if (!initial.settings.enabled && reason === "timer") {
    return { skipped: true, state: initial, summary: { message: "大促自动巡检已关闭" } };
  }
  campaignScannerRuntime.running = true;
  campaignScannerRuntime.lastStartedAt = new Date().toISOString();
  campaignScannerRuntime.lastError = "";
  emitCampaignProgress({
    running: true,
    stage: "collecting",
    percent: 5,
    scannedContacts: 0,
    totalContacts: 0,
    candidatesFound: 0,
    reviewedCount: 0,
    totalToReview: 0
  });
  const state = initial;
  const settings = state.settings;
  const startedAt = Date.now();
  try {
    const contacts = await collectCampaignContacts(settings, options, state);
    const candidates = [];
    const errors = [];
    emitCampaignProgress({
      running: true,
      stage: "scanning_orders",
      percent: 15,
      scannedContacts: 0,
      totalContacts: contacts.length,
      candidatesFound: 0
    });
    for (let idx = 0; idx < contacts.length; idx += 1) {
      const contact = contacts[idx];
      try {
        const [messages, orders] = await Promise.all([
          fetchCampaignMessages(contact, settings, options),
          fetchCampaignOrders(contact, settings, options)
        ]);
        orders.forEach((order) => {
          const candidate = buildCampaignCandidate(contact, order, messages, settings);
          if (candidate) candidates.push(candidate);
        });
      } catch (error) {
        errors.push(`${getCampaignContactId(contact) || getCampaignContactUserName(contact)}: ${error.message}`);
      }
      const pct = contacts.length ? Math.round(15 + ((idx + 1) / contacts.length) * 45) : 60;
      emitCampaignProgress({
        running: true,
        stage: "scanning_orders",
        percent: pct,
        scannedContacts: idx + 1,
        totalContacts: contacts.length,
        candidatesFound: candidates.length
      });
    }

    const existingByKey = new Map(state.findings.map((finding) => [finding.key, finding]));
    const reviewed = [];
    const toReview = candidates.slice(0, settings.maxAiReviewsPerRun);
    emitCampaignProgress({
      running: true,
      stage: "ai_review",
      percent: 62,
      reviewedCount: 0,
      totalToReview: toReview.length
    });
    for (let idx = 0; idx < toReview.length; idx += 1) {
      const candidate = toReview[idx];
      const existing = existingByKey.get(candidate.key) || null;
      if (existing && ["sent", "ignored"].includes(existing.status)) {
        existing.lastSeenAt = new Date().toISOString();
        existing.updatedAt = existing.lastSeenAt;
        reviewed.push(existing);
      } else {
        let review = null;
        try {
          review = await reviewCampaignCandidateWithAi(candidate, settings);
        } catch (error) {
          errors.push(`${candidate.orderNo}: ${error.message}`);
        }
        const finding = buildCampaignFinding(candidate, review, existing);
        existingByKey.set(candidate.key, finding);
        reviewed.push(finding);
      }
      const pct = toReview.length ? Math.round(62 + ((idx + 1) / toReview.length) * 33) : 95;
      emitCampaignProgress({
        running: true,
        stage: "ai_review",
        percent: pct,
        reviewedCount: idx + 1,
        totalToReview: toReview.length
      });
    }
    candidates.slice(settings.maxAiReviewsPerRun).forEach((candidate) => {
      const existing = existingByKey.get(candidate.key) || null;
      if (!existing) existingByKey.set(candidate.key, buildCampaignFinding(candidate, null, null));
    });
    state.findings = [...existingByKey.values()];

    let autoSentGroups = 0;
    if (settings.globalEnabled && settings.autoSend && reason !== "manual" && settings.maxAutoSendsPerRun > 0) {
      const grouped = new Map();
      reviewed.filter((finding) => finding.status === "pending" && finding.confidence >= settings.autoSendConfidence)
        .forEach((finding) => {
          if (!grouped.has(finding.contactId)) grouped.set(finding.contactId, []);
          grouped.get(finding.contactId).push(finding);
        });
      for (const group of grouped.values()) {
        if (autoSentGroups >= settings.maxAutoSendsPerRun) break;
        try {
          await sendCampaignFindingGroup(group, state, { apiBase: options.apiBase, manual: false });
          autoSentGroups += 1;
        } catch (error) {
          errors.push(`send ${group[0]?.contactId}: ${error.message}`);
          group.forEach((finding) => {
            finding.status = "send_error";
            finding.reason = `${finding.reason || ""} | 发送失败：${error.message}`.trim();
            finding.updatedAt = new Date().toISOString();
          });
        }
      }
    }

    state.stats.scanCount = Number(state.stats.scanCount || 0) + 1;
    state.stats.candidateCount = Number(state.stats.candidateCount || 0) + candidates.length;
    state.stats.reviewedCount = Number(state.stats.reviewedCount || 0) + reviewed.length;
    state.stats.lastScanAt = new Date().toISOString();
    state.stats.lastScanReason = reason;
    state.stats.lastError = errors.join(" | ").slice(0, 2000);
    const saved = writeCampaignSkillState(state);
    campaignScannerRuntime.lastCompletedAt = new Date().toISOString();
    emitCampaignProgress({
      running: false,
      stage: "done",
      percent: 100
    });
    return {
      state: saved,
      summary: {
        contacts: contacts.length,
        candidates: candidates.length,
        reviewed: reviewed.length,
        autoSentGroups,
        elapsedMs: Date.now() - startedAt,
        errors
      }
    };
  } catch (error) {
    state.stats.lastError = error.message;
    state.stats.lastScanAt = new Date().toISOString();
    state.stats.lastScanReason = reason;
    writeCampaignSkillState(state);
    campaignScannerRuntime.lastError = error.message;
    emitCampaignProgress({
      running: false,
      stage: "error",
      percent: 0
    });
    throw error;
  } finally {
    campaignScannerRuntime.running = false;
  }
}

function publicCampaignSkillState(state = readCampaignSkillState()) {
  const counts = state.findings.reduce((result, finding) => {
    result[finding.status] = (result[finding.status] || 0) + 1;
    return result;
  }, {});
  return {
    ...state,
    runtime: { ...campaignScannerRuntime },
    counts
  };
}

async function handleCampaignSkill(req, res) {
  const pathname = new URL(req.url, `http://localhost:${PORT}`).pathname;
  try {
    if (req.method === "GET" && pathname === "/local/campaign-skill") {
      sendJson(res, 200, { success: true, ...publicCampaignSkillState() });
      return;
    }
    const body = req.method === "POST" ? await readBody(req) : Buffer.alloc(0);
    const payload = body.length ? JSON.parse(body.toString("utf8")) : {};
    if (req.method === "POST" && pathname === "/local/campaign-skill/settings") {
      const state = readCampaignSkillState();
      state.settings = normalizeCampaignSettings({ ...state.settings, ...(payload.settings || payload) });
      const saved = writeCampaignSkillState(state);
      sendJson(res, 200, { success: true, message: "大促巡检设置已保存", ...publicCampaignSkillState(saved) });
      return;
    }
    if (req.method === "POST" && pathname === "/local/campaign-skill/scan") {
      const result = await runCampaignSkillScan("manual", payload);
      sendJson(res, 200, { success: true, ...result, ...publicCampaignSkillState(result.state) });
      return;
    }
    if (req.method === "POST" && pathname === "/local/campaign-skill/action") {
      const state = readCampaignSkillState();
      if (payload.action === "ignore-all") {
        const now = new Date().toISOString();
        let count = 0;
        state.findings.forEach((item) => {
          if (["pending", "pending_review", "low_confidence", "send_error"].includes(item.status)) {
            item.status = "ignored";
            item.ignoredAt = now;
            item.updatedAt = now;
            count += 1;
          }
        });
        const saved = writeCampaignSkillState(state);
        sendJson(res, 200, { success: true, message: `已批量忽略 ${count} 条`, ...publicCampaignSkillState(saved) });
        return;
      }
      const finding = state.findings.find((item) => String(item.key) === String(payload.key || ""));
      if (!finding) throw new Error("没有找到该巡检结果");
      if (payload.action === "ignore") {
        finding.status = "ignored";
        finding.ignoredAt = new Date().toISOString();
        finding.updatedAt = finding.ignoredAt;
      } else if (payload.action === "send") {
        if (finding.status === "sent") throw new Error("该订单已经发送过，已阻止重复发送");
        await sendCampaignFindingGroup([finding], state, {
          manual: true,
          customMessage: payload.customMessage,
          includeGuideImage: payload.includeGuideImage
        });
      } else if (payload.action === "reopen") {
        finding.status = "pending";
        finding.updatedAt = new Date().toISOString();
      } else {
        throw new Error("不支持的巡检动作");
      }
      const saved = writeCampaignSkillState(state);
      sendJson(res, 200, { success: true, message: "巡检结果已更新", ...publicCampaignSkillState(saved) });
      return;
    }
    sendJson(res, 405, { success: false, message: "Method not allowed" });
  } catch (error) {
    sendJson(res, 400, { success: false, message: error.message || "大促巡检失败" });
  }
}

function normalizeLearnedSkill(skill) {
  const now = Date.now();
  const title = String(skill.title || "自动学习回复").trim();
  const normalized = {
    id: String(skill.id || `learned-${now}`),
    title,
    source: skill.source || "learned",
    enabled: skill.enabled !== false,
    allowAutoReply: Boolean(skill.allowAutoReply),
    noReply: Boolean(skill.noReply),
    priority: Number.isFinite(Number(skill.priority)) ? Number(skill.priority) : 50,
    hitCount: Number.isFinite(Number(skill.hitCount || skill.learnCount)) ? Number(skill.hitCount || skill.learnCount) : 1,
    keywords: Array.isArray(skill.keywords) ? skill.keywords.map(String).filter(Boolean).slice(0, 20) : [],
    negativeKeywords: Array.isArray(skill.negativeKeywords) ? skill.negativeKeywords.map(String).filter(Boolean).slice(0, 20) : [],
    samples: Array.isArray(skill.samples) ? skill.samples.map(String).filter(Boolean).slice(0, 10) : [],
    replySteps: Array.isArray(skill.replySteps) ? skill.replySteps.map((step) => ({
      type: step.type === "image" ? "image" : "text",
      content: String(step.content || ""),
      url: String(step.url || ""),
      label: String(step.label || "")
    })).filter((step) => step.content || step.url) : [],
    fallback: String(skill.fallback || ""),
    contactUrl: String(skill.contactUrl || "")
  };

  if (skill.platformKey) normalized.platformKey = String(skill.platformKey);
  if (Array.isArray(skill.platformKeys)) normalized.platformKeys = skill.platformKeys.map(String).filter(Boolean).slice(0, 6);
  if (skill.intentKey) normalized.intentKey = String(skill.intentKey);
  if (Array.isArray(skill.intentKeys)) normalized.intentKeys = skill.intentKeys.map(String).filter(Boolean).slice(0, 8);
  if (Array.isArray(skill.manualOverrides)) normalized.manualOverrides = skill.manualOverrides.slice(0, 24);
  if (skill.learningMode) normalized.learningMode = String(skill.learningMode);
  if (skill.learningBucketKey) normalized.learningBucketKey = String(skill.learningBucketKey);
  if (skill.learningStage) normalized.learningStage = String(skill.learningStage);
  if (skill.trainingStatus) normalized.trainingStatus = String(skill.trainingStatus);
  if (skill.trainingNote) normalized.trainingNote = String(skill.trainingNote);
  if (skill.reviewedAt) normalized.reviewedAt = String(skill.reviewedAt);
  if (skill.updatedAt) normalized.updatedAt = String(skill.updatedAt);
  if (Number.isFinite(Number(skill.revisionCount))) normalized.revisionCount = Number(skill.revisionCount);
  if (skill.lastManualOverrideAt) normalized.lastManualOverrideAt = String(skill.lastManualOverrideAt);
  if (skill.lastAutoRevisedAt) normalized.lastAutoRevisedAt = String(skill.lastAutoRevisedAt);
  if (skill.lastOptimizedAt) normalized.lastOptimizedAt = String(skill.lastOptimizedAt);
  return normalized;
}

async function handleReplySkills(req, res) {
  if (req.method === "GET") {
    sendJson(res, 200, readReplySkills());
    return;
  }

  if (req.method === "POST") {
    try {
      const body = await readBody(req);
      const payload = body.length ? JSON.parse(body.toString("utf8")) : {};
      sendJson(res, 200, writeReplySkills(payload));
    } catch (error) {
      sendJson(res, 400, { success: false, message: "Invalid reply skills payload", error: error.message });
    }
    return;
  }

  sendJson(res, 405, { success: false, message: "Method not allowed" });
}

async function handleReplySkillCleanup(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { success: false, message: "Method not allowed" });
    return;
  }
  try {
    const data = readReplySkills();
    if (fs.existsSync(REPLY_SKILLS_FILE)) {
      const backupFile = `${REPLY_SKILLS_FILE}.cleanup-${Date.now()}.bak`;
      fs.copyFileSync(REPLY_SKILLS_FILE, backupFile);
    }
    const { skills, report } = cleanupSkillsCollection(data.skills || []);
    const saved = writeReplySkills({ ...data, skills });
    sendJson(res, 200, {
      success: true,
      message: `已清理话术库：净化关键词 ${report.cleanedKeywordsCount} 条，修正平台 ${report.fixedPlatformCount} 条，停用噪声 ${report.disabledNoisyCount} 条`,
      report,
      ...saved
    });
  } catch (error) {
    sendJson(res, 400, { success: false, message: "清理话术库失败", error: error.message });
  }
}

async function handleReplySkillLearn(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { success: false, message: "Method not allowed" });
    return;
  }

  try {
    const body = await readBody(req);
    const payload = body.length ? JSON.parse(body.toString("utf8")) : {};
    const data = readReplySkills();
    const skill = normalizeLearnedSkill(payload.skill || payload);
    const existingIndex = data.skills.findIndex((item) => String(item.id) === String(skill.id));
    if (existingIndex >= 0) {
      data.skills[existingIndex] = { ...data.skills[existingIndex], ...skill };
    } else {
      data.skills.unshift(skill);
    }
    sendJson(res, 200, writeReplySkills(data));
  } catch (error) {
    sendJson(res, 400, { success: false, message: "Invalid learned skill payload", error: error.message });
  }
}

function getShanghaiDateKey(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const partMap = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${partMap.year}-${partMap.month}-${partMap.day}`;
}

function parseSkillTimestamp(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getSkillCreatedAt(skill) {
  const explicit = parseSkillTimestamp(skill.createdAt || skill.updatedAt || skill.lastManualOverrideAt || skill.lastAutoRevisedAt || skill.lastOptimizedAt);
  if (explicit) return explicit;
  const idMatch = String(skill.id || "").match(/learned-(\d{10,})/);
  if (!idMatch) return null;
  const timestamp = Number(idMatch[1]);
  if (!Number.isFinite(timestamp)) return null;
  return new Date(timestamp);
}

function getSkillActivityDates(skill) {
  const dates = [
    getSkillCreatedAt(skill),
    parseSkillTimestamp(skill.updatedAt),
    parseSkillTimestamp(skill.lastManualOverrideAt),
    parseSkillTimestamp(skill.lastAutoRevisedAt),
    parseSkillTimestamp(skill.lastOptimizedAt),
    ...(Array.isArray(skill.manualOverrides) ? skill.manualOverrides.map((item) => parseSkillTimestamp(item.at)) : [])
  ].filter(Boolean);
  return dates.sort((a, b) => b.getTime() - a.getTime());
}

function getSkillServerText(skill) {
  const steps = Array.isArray(skill.replySteps) ? skill.replySteps : [];
  const text = steps
    .filter((step) => step && step.type !== "image")
    .map((step) => String(step.content || "").trim())
    .filter(Boolean)
    .join("\n\n");
  return text || String(skill.fallback || "").trim();
}

function getSkillServerImageUrls(skill) {
  const steps = Array.isArray(skill.replySteps) ? skill.replySteps : [];
  return steps
    .filter((step) => step && step.type === "image")
    .map((step) => String(step.url || step.content || "").trim())
    .filter(Boolean);
}

function splitSkillListField(value) {
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean);
  return String(value || "")
    .split(/[\n,，、\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeTrainingComparableText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[，。！？、,.!?;；:："'“”‘’（）()【】[\]{}]/g, "")
    .trim();
}

function uniqueTrainingList(values, limit = 12) {
  const seen = new Set();
  const result = [];
  (Array.isArray(values) ? values : []).forEach((value) => {
    const text = String(value || "").trim();
    if (!text) return;
    const key = normalizeTrainingComparableText(text);
    if (seen.has(key)) return;
    seen.add(key);
    result.push(text);
  });
  return result.slice(0, limit);
}

const TRAINING_PLATFORM_LABELS = {
  taobao: "淘宝/天猫",
  jd: "京东",
  pdd: "拼多多",
  douyin: "抖音",
  kuaishou: "快手",
  vip: "唯品会",
  meituan: "美团",
  eleme: "饿了么"
};

const TRAINING_INTENT_LABELS = {
  order_missing: "订单无回馈/查不到",
  order_waiting: "订单未提示",
  bind_failed: "绑定失败",
  withdraw_query: "提现相关",
  rebate_status: "到账/回馈状态",
  manual_service: "转人工",
  general: "通用"
};

function getTrainingStageLabel(stage) {
  const map = {
    first_answer: "首次答复",
    customer_followup: "客户追问",
    after_service_reply: "客服补充",
    no_reply_guidance: "未回复引导"
  };
  return map[String(stage || "")] || "";
}

function getSkillOverrideImages(override) {
  return Array.isArray(override?.imageUrls)
    ? override.imageUrls.map((url) => String(url || "").trim()).filter(Boolean)
    : [];
}

function buildSkillManualTrainingSummary(skill) {
  const overrides = Array.isArray(skill.manualOverrides) ? skill.manualOverrides : [];
  const replyMap = new Map();
  const promptValues = [];
  const imageValues = [];
  const stageValues = [];

  overrides.forEach((override) => {
    const count = Math.max(1, Number(override?.count || 1));
    const prompt = String(override?.prompt || "").trim();
    const reply = String(override?.reply || "").trim();
    const images = getSkillOverrideImages(override);
    if (prompt) promptValues.push(prompt);
    images.forEach((url) => imageValues.push(url));
    if (override?.learningStage) stageValues.push(override.learningStage);

    const key = [
      normalizeTrainingComparableText(reply) || "[图片回复]",
      images.map(normalizeTrainingComparableText).join("|"),
      String(override?.platformKey || ""),
      String(override?.intentKey || ""),
      String(override?.learningStage || "")
    ].join("::");
    const existing = replyMap.get(key) || {
      reply,
      imageUrls: [],
      prompts: [],
      count: 0,
      latestAt: "",
      platformKey: String(override?.platformKey || ""),
      intentKey: String(override?.intentKey || ""),
      learningStage: String(override?.learningStage || "")
    };
    existing.count += count;
    existing.imageUrls = uniqueTrainingList([...existing.imageUrls, ...images], 8);
    existing.prompts = uniqueTrainingList([...existing.prompts, prompt], 6);
    if (!existing.reply && reply) existing.reply = reply;
    if (!existing.latestAt || new Date(override?.at || 0) > new Date(existing.latestAt || 0)) {
      existing.latestAt = String(override?.at || "");
    }
    replyMap.set(key, existing);
  });

  const replyVariants = [...replyMap.values()]
    .sort((a, b) => (
      Number(b.count || 0) - Number(a.count || 0) ||
      new Date(b.latestAt || 0).getTime() - new Date(a.latestAt || 0).getTime()
    ))
    .slice(0, 6);
  const totalCount = overrides.reduce((sum, item) => sum + Math.max(1, Number(item?.count || 1)), 0);

  return {
    totalCount,
    rawCount: overrides.length,
    promptVariants: uniqueTrainingList(promptValues, 8),
    replyVariants,
    imageUrls: uniqueTrainingList(imageValues, 12),
    stageLabels: uniqueTrainingList(stageValues.map(getTrainingStageLabel).filter(Boolean), 4)
  };
}

function chooseSkillTrainingProposalText(skill, currentText, manualSummary) {
  const bestVariant = manualSummary?.replyVariants?.find((item) => String(item.reply || "").trim());
  if (bestVariant?.reply && (isTrainingDirtyText(currentText) || String(skill.trainingStatus || "") === "needs_optimization" || skill.enabled === false)) {
    return bestVariant.reply;
  }
  return isTrainingDirtyText(currentText) ? "" : currentText;
}

function chooseSkillTrainingImages(skill, manualSummary) {
  const current = getSkillServerImageUrls(skill);
  if (current.length) return current;
  const variantImages = manualSummary?.replyVariants?.flatMap((item) => item.imageUrls || []) || [];
  return uniqueTrainingList([...(manualSummary?.imageUrls || []), ...variantImages], 12);
}

function normalizeTrainingOrderNo(value) {
  return String(value || "").trim().replace(/[^\dA-Za-z-]/g, "");
}

function getTrainingOrderNumbers(text) {
  return [...new Set((String(text || "").match(/[A-Za-z0-9-]{8,24}/g) || [])
    .map(normalizeTrainingOrderNo)
    .filter(isLikelyTrainingOrderNo))];
}

function isLikelyTrainingOrderNo(value) {
  const text = normalizeTrainingOrderNo(value);
  return /^\d{8}-\d{4,}$/.test(text) || /^\d{10,24}$/.test(text) || /^5\d{18}$/.test(text);
}

function stripTrainingOrderNumbers(text) {
  let value = String(text || "");
  getTrainingOrderNumbers(value).forEach((orderNo) => {
    value = value.replaceAll(orderNo, " ");
  });
  return value.replace(/[^\p{Script=Han}A-Za-z]+/gu, "").trim();
}

function isPureTrainingOrderPrompt(text) {
  const orderNos = getTrainingOrderNumbers(text);
  if (!orderNos.length) return false;
  return stripTrainingOrderNumbers(text).length === 0;
}

function hasTrainingOrderSignal(text) {
  return getTrainingOrderNumbers(text).length > 0 || /(订单|单号|下单|跟单|提示|回馈|返利|饭粒|红包|鸿包)/.test(String(text || ""));
}

function getTrainingPlatformLabel(key) {
  return TRAINING_PLATFORM_LABELS[String(key || "")] || "";
}

function getTrainingIntentLabel(key) {
  return TRAINING_INTENT_LABELS[String(key || "")] || "";
}

function detectTrainingOrderPlatformKey(text) {
  const value = String(text || "");
  const candidates = value.match(/[A-Za-z0-9-]{8,24}/g) || [];
  const explicitPlatformKey = detectTrainingPlatformAliasKey(value);
  for (const candidate of candidates) {
    const orderNo = String(candidate || "").trim().replace(/[^\dA-Za-z-]/g, "");
    if (!orderNo) continue;
    if (/^\d{8}-\d{4,}$/.test(orderNo)) return "pdd";
    if (/^5\d{18}$/.test(orderNo)) return "douyin";
    if (explicitPlatformKey && /^\d{10,24}$/.test(orderNo)) return explicitPlatformKey;
  }
  return "";
}

function detectTrainingPlatformAliasKey(text) {
  const value = String(text || "").toLowerCase();
  if (/(抖音|抖店|抖音小店|douyin|iesdouyin|aweme)/i.test(value)) return "douyin";
  if (/(拼多多|pdd|pinduoduo|yangkeduo|多多)/i.test(value)) return "pdd";
  if (/(京东|jd|jdmobile)/i.test(value)) return "jd";
  if (/(淘宝|天猫|taobao|tmall|tbopen)/i.test(value)) return "taobao";
  if (/(唯品会|vipshop)/i.test(value)) return "vip";
  if (/(美团|meituan|大众点评)/i.test(value)) return "meituan";
  if (/(饿了么|eleme|ele\.me)/i.test(value)) return "eleme";
  if (/(快手|kuaishou|kwai|gifshow)/i.test(value)) return "kuaishou";
  return "";
}

function detectTrainingPlatformKey(text) {
  const value = String(text || "");
  return detectTrainingOrderPlatformKey(value) || detectTrainingPlatformAliasKey(value);
}

function detectTrainingIntentKey(text, options = {}) {
  const prompt = String(options.prompt || text || "");
  const value = normalizeTrainingComparableText(text);
  if (isPureTrainingOrderPrompt(prompt)) return "order_waiting";
  if (/(查不到|查不出|没返利|无返利|没成功|订单没有|不提示|没绑定|怎么没绑定)/.test(value)) return "order_missing";
  if (/(还没提示|还没显示|没等到订单|还没跟单|订单还没出|怎么还没出)/.test(value)) return "order_waiting";
  if (/(绑定失败|绑定不了|怎么绑定|未绑定|绑定方法|支付宝账号|绑定支付宝)/.test(value)) return "bind_failed";
  if (/(提现|提取|余额提现|提现入口|提现多久到账|提现审核|提现到支付宝)/.test(value)) return "withdraw_query";
  if (/(什么时候到账|多久到账|待返利|已返利|返利|到账没|到帐没)/.test(value)) return "rebate_status";
  if (/(在线客服|联系客服|人工客服|客服链接|客服在哪)/.test(value)) return "manual_service";
  if (getTrainingOrderNumbers(prompt || text).length) return "order_waiting";
  return "general";
}

function buildTrainingSemanticKeywords(context = {}) {
  const platformLabel = getTrainingPlatformLabel(context.platformKey);
  const intentLabel = getTrainingIntentLabel(context.intentKey);
  return uniqueTrainingList([
    platformLabel ? `${platformLabel}订单` : "订单号",
    intentLabel,
    context.learningStage ? getTrainingStageLabel(context.learningStage) : "",
    "客户发订单号"
  ], 8);
}

function extractTrainingKeywords(text, context = {}) {
  const normalized = String(text || "").replace(/[，。！？、,.!?]/g, " ").trim();
  const pieces = normalized
    .split(/\s+/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 2 && !isLikelyTrainingOrderNo(item) && !/^https?:\/\//i.test(item));
  if (isPureTrainingOrderPrompt(text) || (!pieces.length && getTrainingOrderNumbers(text).length)) {
    return buildTrainingSemanticKeywords(context);
  }
  const fallback = normalized.length > 12 ? [normalized.slice(0, 12), normalized.slice(-8)] : [normalized];
  return uniqueTrainingList(pieces.length ? pieces : fallback.filter((item) => !isLikelyTrainingOrderNo(item)), 8);
}

function buildServerLearningBucketKey(prompt, platformKey = "", intentKey = "", learningStage = "first_answer") {
  const keywords = extractTrainingKeywords(prompt, { platformKey, intentKey, learningStage })
    .map(normalizeTrainingComparableText)
    .filter(Boolean)
    .slice(0, 3)
    .join("_");
  return ["learn", platformKey || "all", intentKey || "general", learningStage || "first_answer", keywords || normalizeTrainingComparableText(prompt).slice(0, 18)].join(":");
}

function isTrainingAdLikeText(text) {
  const value = String(text || "");
  return /(加微|加v|微信[:：]?|VX|QQ|兼职|刷单|贷款|办卡|推广|引流|合作|代理|招商|招聘|色粉|约吗|博彩|棋牌|返佣项目|私聊|私信|进群|群发|http[s]?:\/\/|www\.)/i.test(value);
}

function isLowValueTrainingReply(text) {
  const value = normalizeTrainingComparableText(text);
  if (!value) return true;
  if (value.length <= 2) return true;
  return /^(好的|收到|嗯嗯|可以|谢谢|不客气|您好|你好|稍等|稍等一下|我看看|看一下|已处理|没事|可以的|ok|OK)$/i.test(String(text || "").trim());
}

function shouldSkipTrainingCandidate(prompt, reply, imageUrls = []) {
  const text = `${prompt}\n${reply}`;
  const hasOrder = hasTrainingOrderSignal(text);
  if (!hasOrder && isTrainingAdLikeText(prompt)) return { skip: true, reason: "疑似广告/无关客户消息" };
  if (!hasOrder && !imageUrls.length && isLowValueTrainingReply(reply)) return { skip: true, reason: "礼貌性短回复，不适合作为 skill" };
  if (!hasOrder && !detectTrainingPlatformAliasKey(text) && detectTrainingIntentKey(text) === "general" && String(reply || "").trim().length < 12) {
    return { skip: true, reason: "缺少可学习场景" };
  }
  return { skip: false, reason: "" };
}

function sanitizeTrainingKeywords(values, context = {}) {
  const raw = splitSkillListField(values);
  const hasOrderKeyword = raw.some(isLikelyTrainingOrderNo);
  const filtered = raw.filter((item) => !isLikelyTrainingOrderNo(item) && !isTrainingAdLikeText(item));
  const sourceText = String(context.sourceText || "");
  const semantic = hasOrderKeyword || getTrainingOrderNumbers(sourceText).length
    ? buildTrainingSemanticKeywords(context)
    : [];
  return uniqueTrainingList([...filtered, ...semantic], 24);
}

function buildTrainingSkillTitle(prompt, platformKey, intentKey) {
  if (isPureTrainingOrderPrompt(prompt) || getTrainingOrderNumbers(prompt).length) {
    return `待训练：${[getTrainingPlatformLabel(platformKey), getTrainingIntentLabel(intentKey)].filter(Boolean).join(" ") || "订单号场景"}`;
  }
  return `待训练：${String(prompt || "").slice(0, 18)}`;
}

function queueTrainingCandidate(data, sample) {
  const prompt = String(sample.prompt || "").trim();
  const reply = String(sample.reply || "").trim();
  const imageUrls = uniqueTrainingList(sample.imageUrls || [], 8);
  if (prompt.length < 2 || (reply.length < 2 && !imageUrls.length)) return { skipped: true };

  const skip = shouldSkipTrainingCandidate(prompt, reply, imageUrls);
  if (skip.skip) return { skipped: true, reason: skip.reason };

  const platformKey = sample.platformKey || detectTrainingPlatformKey(`${prompt}\n${reply}`);
  const intentKey = sample.intentKey || detectTrainingIntentKey(`${prompt}\n${reply}`, { prompt, reply, platformKey });
  const learningStage = sample.learningStage || "first_answer";
  const learningBucketKey = buildServerLearningBucketKey(prompt, platformKey, intentKey, learningStage);
  const now = new Date().toISOString();
  const override = {
    at: now,
    prompt,
    reply,
    imageUrls,
    contactId: sample.contactId || "",
    messageKey: sample.messageKey || "",
    platformKey,
    intentKey,
    learningStage
  };

  data.skills = Array.isArray(data.skills) ? data.skills : [];
  let index = data.skills.findIndex((skill) => String(skill.learningBucketKey || "") === learningBucketKey);
  if (index < 0 && !isPureTrainingOrderPrompt(prompt)) {
    const promptKey = normalizeTrainingComparableText(prompt);
    index = data.skills.findIndex((skill) => (
      ["learned", "manual"].includes(String(skill.source || "")) &&
      String(skill.platformKey || "") === platformKey &&
      String(skill.intentKey || "") === intentKey &&
      String(skill.learningStage || "") === learningStage &&
      (Array.isArray(skill.samples) ? skill.samples : []).some((item) => normalizeTrainingComparableText(item).includes(promptKey) || promptKey.includes(normalizeTrainingComparableText(item)))
    ));
  }

  const existing = index >= 0 ? data.skills[index] : null;
  const overrides = Array.isArray(existing?.manualOverrides) ? existing.manualOverrides.slice() : [];
  const mergedOverrides = mergeTrainingOverrideList(overrides, override).slice(0, 24);
  const totalCount = mergedOverrides.reduce((sum, item) => sum + Math.max(1, Number(item.count || 1)), 0);
  const steps = [
    reply ? { type: "text", content: reply, url: "", label: "" } : null,
    ...imageUrls.map((url, imageIndex) => ({ type: "image", content: "", url, label: `采样图片 ${imageIndex + 1}` }))
  ].filter(Boolean);

  const nextSkill = {
    ...(existing || {}),
    id: existing?.id || `sampled-${Date.now()}-${crypto.createHash("sha1").update(learningBucketKey).digest("hex").slice(0, 8)}`,
    title: existing?.title || buildTrainingSkillTitle(prompt, platformKey, intentKey),
    source: "learned",
    enabled: existing ? existing.enabled !== false : false,
    allowAutoReply: Boolean(existing?.allowAutoReply),
    noReply: Boolean(existing?.noReply),
    priority: Math.max(Number(existing?.priority || 45), 45),
    hitCount: totalCount,
    platformKey: existing?.platformKey || platformKey,
    intentKey: existing?.intentKey || intentKey,
    learningMode: "review_queue",
    learningBucketKey,
    learningStage,
    trainingStatus: "needs_optimization",
    keywords: sanitizeTrainingKeywords([...(existing?.keywords || []), ...extractTrainingKeywords(prompt, { platformKey, intentKey, learningStage })], {
      platformKey,
      intentKey,
      learningStage,
      sourceText: prompt
    }),
    samples: uniqueTrainingList([...(existing?.samples || []), prompt, ...mergedOverrides.map((item) => item.prompt)], 14),
    manualOverrides: mergedOverrides,
    lastManualOverrideAt: now,
    revisionCount: Number(existing?.revisionCount || 0) + 1,
    replySteps: Array.isArray(existing?.replySteps) && existing.replySteps.length ? existing.replySteps : steps,
    fallback: existing?.fallback || reply || "",
    updatedAt: now
  };

  if (index >= 0) {
    data.skills[index] = nextSkill;
    return { updated: true };
  }
  data.skills.unshift(nextSkill);
  return { created: true };
}

function mergeTrainingOverrideList(overrides, override) {
  const normalizedPrompt = normalizeTrainingComparableText(override.prompt);
  const normalizedReply = normalizeTrainingComparableText(override.reply);
  const imageKey = (override.imageUrls || []).map(normalizeTrainingComparableText).join("|");
  const duplicateIndex = overrides.findIndex((item) => (
    normalizeTrainingComparableText(item.prompt) === normalizedPrompt &&
    normalizeTrainingComparableText(item.reply) === normalizedReply &&
    getSkillOverrideImages(item).map(normalizeTrainingComparableText).join("|") === imageKey &&
    String(item.platformKey || "") === String(override.platformKey || "") &&
    String(item.intentKey || "") === String(override.intentKey || "") &&
    String(item.learningStage || "") === String(override.learningStage || "")
  ));
  if (duplicateIndex >= 0) {
    overrides[duplicateIndex] = {
      ...overrides[duplicateIndex],
      ...override,
      count: Number(overrides[duplicateIndex].count || 1) + 1
    };
    return overrides;
  }
  return [override, ...overrides];
}

function isTrainingDirtyText(text) {
  const value = String(text || "").trim();
  if (!value) return true;
  if (/^\d{3,}$/.test(value)) return true;
  if (value.length > 700) return true;
  return /(下载链接|文件名称|文件大小|CRC32|MD5|SHA1|SHA256|Kaspersky|\.rar|测试版|http:\/\/4275\.com|巴嘎|454654)/i.test(value);
}

function getSkillTrainingReasons(skill, text, latestDateKey, selectedDateKey) {
  const reasons = [];
  const source = String(skill.source || "");
  const overrides = Array.isArray(skill.manualOverrides) ? skill.manualOverrides : [];
  const todayOverrides = overrides.filter((item) => getShanghaiDateKey(item.at) === selectedDateKey);
  const imageCount = getSkillServerImageUrls(skill).length;
  const manualSummary = buildSkillManualTrainingSummary(skill);

  if (source === "learned") reasons.push({ level: "info", label: "自动学习" });
  if (source === "manual") reasons.push({ level: "ok", label: "手动沉淀" });
  if (skill.learningMode === "review_queue") reasons.push({ level: "warn", label: "待训练候选" });
  if (todayOverrides.length) reasons.push({ level: "warn", label: `今日覆盖 ${todayOverrides.length}` });
  if (manualSummary.totalCount >= 2) reasons.push({ level: "warn", label: `相似样本 ${manualSummary.totalCount}` });
  if (manualSummary.replyVariants.length >= 2) reasons.push({ level: "warn", label: `话术变体 ${manualSummary.replyVariants.length}` });
  if (manualSummary.stageLabels.length) reasons.push({ level: "info", label: manualSummary.stageLabels[0] });
  if (String(latestDateKey) === String(selectedDateKey)) reasons.push({ level: "info", label: "今日变动" });
  if (imageCount || manualSummary.imageUrls.length) reasons.push({ level: "info", label: `${Math.max(imageCount, manualSummary.imageUrls.length)} 张图片` });
  const promptLikeValues = [
    ...(Array.isArray(skill.samples) ? skill.samples : []),
    ...(Array.isArray(skill.manualOverrides) ? skill.manualOverrides.map((item) => item.prompt || "") : [])
  ];
  if (promptLikeValues.some(isPureTrainingOrderPrompt)) {
    reasons.push({ level: "warn", label: "纯订单号已语义化" });
  }
  if (Array.isArray(skill.manualOverrides) && skill.manualOverrides.some((item) => isTrainingAdLikeText(item.prompt) && !hasTrainingOrderSignal(item.prompt))) {
    reasons.push({ level: "danger", label: "疑似广告样本" });
  }
  if ((text || !(imageCount || manualSummary.imageUrls.length)) && (isTrainingDirtyText(text) || splitSkillListField(skill.keywords).some(isTrainingDirtyText))) {
    reasons.push({ level: "danger", label: "疑似脏学习" });
  }
  if (text.length > 420) reasons.push({ level: "warn", label: "话术过长" });
  if (skill.trainingStatus === "needs_optimization") reasons.push({ level: "warn", label: "待优化" });
  if (skill.trainingStatus === "approved") reasons.push({ level: "ok", label: "已批准" });
  if (skill.trainingStatus === "optimized") reasons.push({ level: "ok", label: "已优化" });
  if (skill.enabled === false) reasons.push({ level: "muted", label: "已停用" });
  return reasons;
}

function getLatestSkillOverride(skill) {
  const overrides = Array.isArray(skill.manualOverrides) ? skill.manualOverrides : [];
  return [...overrides].sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0))[0] || null;
}

function buildTrainingRecommendation(skill, reasons, manualSummary) {
  if (reasons.some((item) => item.label === "疑似广告样本")) {
    return "疑似广告或无关推广带来的礼貌回复，建议删除记录或不再使用。";
  }
  if (reasons.some((item) => item.label === "纯订单号已语义化")) {
    return "客户只发订单号时，先确认平台和回复类型；关键词应是平台订单/订单未提示，不要保留订单号本身。";
  }
  if (reasons.some((item) => item.level === "danger" || item.level === "warn")) {
    return "建议先改写、停用或删除这条学习记录。";
  }
  if (manualSummary?.replyVariants?.length >= 2) {
    return "存在多种人工回复，请选最稳定的一种保存，避免后续推荐来回摇摆。";
  }
  return "可以保存并启用，后续推荐会继续参考。";
}

function buildSkillTrainingItems(data, options = {}) {
  const selectedDate = options.date || getShanghaiDateKey();
  const scope = options.scope || "today";
  const skills = Array.isArray(data.skills) ? data.skills : [];
  const items = skills.map((skill) => {
    const activityDates = getSkillActivityDates(skill);
    const latestDate = activityDates[0] || null;
    const latestDateKey = latestDate ? getShanghaiDateKey(latestDate) : "";
    const text = getSkillServerText(skill);
    const latestOverride = getLatestSkillOverride(skill);
    const manualSummary = buildSkillManualTrainingSummary(skill);
    const reasons = getSkillTrainingReasons(skill, text, latestDateKey, selectedDate);
    const hasIssue = reasons.some((item) => ["danger", "warn"].includes(item.level));
    const isToday = latestDateKey === selectedDate || (Array.isArray(skill.manualOverrides) && skill.manualOverrides.some((item) => getShanghaiDateKey(item.at) === selectedDate));
    const include = scope === "all" || isToday || hasIssue || skill.trainingStatus === "needs_optimization" || skill.learningMode === "review_queue";
    if (!include) return null;
    return {
      id: String(skill.id || ""),
      title: String(skill.title || "未命名话术"),
      source: String(skill.source || ""),
      enabled: skill.enabled !== false,
      allowAutoReply: Boolean(skill.allowAutoReply),
      noReply: Boolean(skill.noReply),
      priority: Number(skill.priority || 0),
      hitCount: Number(skill.hitCount || 0),
      revisionCount: Number(skill.revisionCount || 0),
      platformKey: String(skill.platformKey || ""),
      intentKey: String(skill.intentKey || ""),
      learningMode: String(skill.learningMode || ""),
      learningBucketKey: String(skill.learningBucketKey || ""),
      learningStage: String(skill.learningStage || ""),
      trainingStatus: String(skill.trainingStatus || ""),
      reviewedAt: String(skill.reviewedAt || ""),
      latestAt: latestDate ? latestDate.toISOString() : "",
      keywords: Array.isArray(skill.keywords) ? skill.keywords : [],
      samples: Array.isArray(skill.samples) ? skill.samples : [],
      currentText: text,
      proposedText: chooseSkillTrainingProposalText(skill, text, manualSummary),
      imageUrls: chooseSkillTrainingImages(skill, manualSummary),
      storedImageUrls: getSkillServerImageUrls(skill),
      manualOverrideCount: manualSummary.totalCount,
      manualOverrideRawCount: manualSummary.rawCount,
      promptVariants: manualSummary.promptVariants,
      replyVariants: manualSummary.replyVariants,
      stageLabels: manualSummary.stageLabels,
      latestOverride: latestOverride ? {
        at: latestOverride.at || "",
        prompt: latestOverride.prompt || "",
        reply: latestOverride.reply || "",
        imageUrls: Array.isArray(latestOverride.imageUrls) ? latestOverride.imageUrls : [],
        count: Number(latestOverride.count || 1),
        learningStage: String(latestOverride.learningStage || "")
      } : null,
      reasons,
      recommendation: buildTrainingRecommendation(skill, reasons, manualSummary)
    };
  }).filter(Boolean);

  return items.sort((a, b) => {
    const dangerDelta = Number(b.reasons.some((item) => item.level === "danger")) - Number(a.reasons.some((item) => item.level === "danger"));
    if (dangerDelta) return dangerDelta;
    const warnDelta = Number(b.reasons.some((item) => item.level === "warn")) - Number(a.reasons.some((item) => item.level === "warn"));
    if (warnDelta) return warnDelta;
    return new Date(b.latestAt || 0) - new Date(a.latestAt || 0);
  });
}

function summarizeSkillTrainingItems(items, date) {
  const issueCount = items.filter((item) => item.reasons.some((reason) => ["danger", "warn"].includes(reason.level))).length;
  const dirtyCount = items.filter((item) => item.reasons.some((reason) => reason.level === "danger")).length;
  const learnedCount = items.filter((item) => item.source === "learned").length;
  const overrideCount = items.reduce((sum, item) => sum + Number(item.manualOverrideCount || 0), 0);
  const imageCount = items.reduce((sum, item) => sum + (Array.isArray(item.imageUrls) ? item.imageUrls.length : 0), 0);
  const lines = [
    `${date} 共整理 ${items.length} 条待审话术。`,
    `自动学习 ${learnedCount} 条，学习覆盖 ${overrideCount} 条，带图片 ${imageCount} 条。`,
    issueCount ? `其中 ${issueCount} 条建议人工复核，${dirtyCount} 条疑似脏学习优先处理。` : "当前没有明显异常项，可以逐条批准。"
  ];
  return {
    total: items.length,
    issueCount,
    dirtyCount,
    learnedCount,
    overrideCount,
    imageCount,
    lines
  };
}

function applySkillTrainingPatch(skill, patch = {}, action = "approve") {
  const now = new Date().toISOString();
  const next = { ...skill };
  if (patch.title !== undefined) next.title = String(patch.title || next.title || "未命名话术").trim();
  if (patch.platformKey !== undefined) next.platformKey = String(patch.platformKey || "").trim();
  if (patch.intentKey !== undefined) next.intentKey = String(patch.intentKey || "").trim();
  if (patch.learningStage !== undefined) next.learningStage = String(patch.learningStage || "").trim();
  if ((next.intentKey === "general" || !next.intentKey) && isPureTrainingOrderPrompt([patch.samples, next.samples].flat().join("\n"))) {
    next.intentKey = "order_waiting";
  }
  if (patch.keywords !== undefined) next.keywords = sanitizeTrainingKeywords(patch.keywords, {
    platformKey: String(next.platformKey || ""),
    intentKey: String(next.intentKey || ""),
    learningStage: String(next.learningStage || ""),
    sourceText: [patch.samples, next.samples, next.keywords].flat().join("\n")
  });
  if (patch.samples !== undefined) next.samples = splitSkillListField(patch.samples).slice(0, 14);
  if (patch.allowAutoReply !== undefined) next.allowAutoReply = Boolean(patch.allowAutoReply);
  if (patch.noReply !== undefined) next.noReply = Boolean(patch.noReply);
  if (patch.enabled !== undefined) next.enabled = Boolean(patch.enabled);
  if (patch.replyText !== undefined || patch.imageUrls !== undefined) {
    const replyText = String(patch.replyText || "").trim();
    const imageUrls = patch.imageUrls !== undefined
      ? splitSkillListField(patch.imageUrls)
      : getSkillServerImageUrls(skill);
    next.replySteps = [
      replyText ? { type: "text", content: replyText, url: "", label: "" } : null,
      ...imageUrls.map((url, index) => ({ type: "image", content: "", url, label: `skill 图片 ${index + 1}` }))
    ].filter(Boolean);
    next.fallback = replyText;
  }
  if (["approved", "optimized"].includes(action)) {
    next.enabled = patch.enabled !== undefined ? Boolean(patch.enabled) : true;
    next.learningMode = "approved";
  }
  if (action === "needs_optimization" && !next.learningMode) {
    next.learningMode = "review_queue";
  }
  if (action === "optimized") {
    next.revisionCount = Number(next.revisionCount || 0) + 1;
    next.lastOptimizedAt = now;
  }
  next.trainingStatus = action;
  next.reviewedAt = now;
  next.trainingNote = String(patch.note || next.trainingNote || "").trim();
  next.updatedAt = now;
  return next;
}

async function handleSkillTraining(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const data = readReplySkills();

  if (url.pathname === "/local/skill-training/sample") {
    if (req.method !== "POST") {
      sendJson(res, 405, { success: false, message: "Method not allowed" });
      return;
    }
    try {
      const body = await readBody(req);
      const payload = body.length ? JSON.parse(body.toString("utf8")) : {};
      const targetData = payload.dryRun ? JSON.parse(JSON.stringify(data)) : data;
      const result = await sampleManualRepliesForTraining(targetData, payload);
      const next = payload.dryRun ? targetData : writeReplySkills(targetData);
      const date = payload.date || getShanghaiDateKey();
      const scope = payload.scope || "today";
      const items = buildSkillTrainingItems(next, { date, scope });
      sendJson(res, 200, {
        success: true,
        message: "已采样人工回复并加入训练候选",
        sampled: result,
        date,
        scope,
        summary: summarizeSkillTrainingItems(items, date),
        items
      });
    } catch (error) {
      sendJson(res, 400, { success: false, message: error.message || "闲时采样失败" });
    }
    return;
  }

  if (req.method === "GET") {
    const date = url.searchParams.get("date") || getShanghaiDateKey();
    const scope = url.searchParams.get("scope") || "today";
    const items = buildSkillTrainingItems(data, { date, scope });
    sendJson(res, 200, {
      success: true,
      date,
      scope,
      summary: summarizeSkillTrainingItems(items, date),
      items
    });
    return;
  }

  if (req.method !== "POST") {
    sendJson(res, 405, { success: false, message: "Method not allowed" });
    return;
  }

  try {
    const body = await readBody(req);
    const payload = body.length ? JSON.parse(body.toString("utf8")) : {};
    const action = String(payload.action || "").trim();
    const skillId = String(payload.skillId || "").trim();
    const skillIndex = data.skills.findIndex((skill) => String(skill.id || "") === skillId);
    if (skillIndex < 0) throw new Error("没有找到要训练的 skill");

    if (action === "delete") {
      data.skills.splice(skillIndex, 1);
    } else if (action === "disable") {
      data.skills[skillIndex] = applySkillTrainingPatch(data.skills[skillIndex], { ...(payload.patch || {}), enabled: false }, "disabled");
    } else if (action === "needs-review") {
      data.skills[skillIndex] = applySkillTrainingPatch(data.skills[skillIndex], payload.patch || {}, "needs_optimization");
    } else if (action === "clear-overrides") {
      data.skills[skillIndex] = {
        ...data.skills[skillIndex],
        manualOverrides: [],
        lastManualOverrideAt: null,
        trainingStatus: "overrides_cleared",
        reviewedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
    } else if (action === "approve") {
      data.skills[skillIndex] = applySkillTrainingPatch(data.skills[skillIndex], payload.patch || {}, "approved");
    } else if (action === "optimize") {
      data.skills[skillIndex] = applySkillTrainingPatch(data.skills[skillIndex], payload.patch || {}, "optimized");
    } else {
      throw new Error("不支持的训练动作");
    }

    const next = writeReplySkills(data);
    const date = payload.date || getShanghaiDateKey();
    const scope = payload.scope || "today";
    const items = buildSkillTrainingItems(next, { date, scope });
    sendJson(res, 200, {
      success: true,
      message: "skill 训练已保存",
      date,
      scope,
      summary: summarizeSkillTrainingItems(items, date),
      items
    });
  } catch (error) {
    sendJson(res, 400, { success: false, message: error.message || "skill 训练失败" });
  }
}

function firstNonEmpty(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function getPayloadData(payload) {
  if (!payload || typeof payload !== "object") return payload;
  if (payload.data !== undefined) return payload.data;
  if (payload.result !== undefined) return payload.result;
  if (payload.response !== undefined) return payload.response;
  return payload;
}

function getPayloadRecords(payload) {
  const data = getPayloadData(payload);
  if (Array.isArray(data)) return data;
  const candidates = [data?.records, data?.rows, data?.list, data?.items, data?.data, data?.result];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object") {
      const nested = candidate.records || candidate.rows || candidate.list || candidate.items || candidate.data;
      if (Array.isArray(nested)) return nested;
    }
  }
  return [];
}

function appendFormValue(form, key, value) {
  if (value === undefined || value === null) return;
  if (Array.isArray(value)) {
    value.forEach((item) => appendFormValue(form, key, item));
    return;
  }
  form.append(key, String(value));
}

function appendDotFormValues(form, prefix, value) {
  if (value === undefined || value === null) return;
  if (Array.isArray(value)) {
    value.forEach((item) => appendDotFormValues(form, prefix, item));
    return;
  }
  if (value && typeof value === "object") {
    Object.entries(value).forEach(([key, nestedValue]) => {
      appendDotFormValues(form, prefix ? `${prefix}.${key}` : key, nestedValue);
    });
    return;
  }
  form.append(prefix, String(value));
}

async function postYouChatDotForm(pathname, payload = {}, apiBase = DEFAULT_API_BASE) {
  // YouChat SetOptions binds nested option objects from dotted form fields; JSON can reset database mode.
  const base = String(apiBase || DEFAULT_API_BASE).replace(/\/+$/, "");
  const target = new URL(`${base}${pathname.startsWith("/") ? pathname : `/${pathname}`}`);
  const form = new FormData();
  appendDotFormValues(form, "", payload || {});
  const upstream = await fetchWithTimeout(target, {
    method: "POST",
    body: form
  }, Math.min(API_PROXY_TIMEOUT_MS, 30000), `YouChat dot form ${pathname}`);
  const text = await upstream.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { success: false, message: text };
  }
  if (!upstream.ok || parsed?.success === false) {
    throw new Error(parsed?.message || `HTTP ${upstream.status}`);
  }
  return parsed;
}

async function postYouChatApi(pathname, payload = {}, apiBase = DEFAULT_API_BASE) {
  const base = String(apiBase || DEFAULT_API_BASE).replace(/\/+$/, "");
  const target = new URL(`${base}${pathname.startsWith("/") ? pathname : `/${pathname}`}`);
  const form = new FormData();
  Object.entries(payload || {}).forEach(([key, value]) => appendFormValue(form, key, value));
  const upstream = await fetchWithTimeout(target, {
    method: "POST",
    body: form
  }, Math.min(API_PROXY_TIMEOUT_MS, 30000), `YouChat sample ${pathname}`);
  const text = await upstream.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { success: false, message: text };
  }
  if (!upstream.ok || parsed?.success === false) {
    throw new Error(parsed?.message || `HTTP ${upstream.status}`);
  }
  return parsed;
}

async function postYouChatJson(pathname, payload = {}, apiBase = DEFAULT_API_BASE) {
  const base = String(apiBase || DEFAULT_API_BASE).replace(/\/+$/, "");
  const target = new URL(`${base}${pathname.startsWith("/") ? pathname : `/${pathname}`}`);
  const upstream = await fetchWithTimeout(target, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {})
  }, Math.min(API_PROXY_TIMEOUT_MS, 30000), `YouChat JSON ${pathname}`);
  const text = await upstream.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { success: false, message: text };
  }
  if (!upstream.ok || parsed?.success === false) {
    throw new Error(parsed?.message || `HTTP ${upstream.status}`);
  }
  return parsed;
}

function getYouChatOptionsData(payload) {
  return payload?.data && typeof payload.data === "object" ? payload.data : {};
}

async function getYouChatOptions(apiBase = DEFAULT_API_BASE) {
  const payload = await postYouChatApi("/System/GetOptions", {}, apiBase);
  return getYouChatOptionsData(payload);
}

function normalizeBoolean(value, fallback = false) {
  if (value === true || value === false) return value;
  if (value === 1 || value === "1") return true;
  if (value === 0 || value === "0") return false;
  if (typeof value === "string") {
    if (/^true$/i.test(value)) return true;
    if (/^false$/i.test(value)) return false;
  }
  return fallback;
}

function buildSafeClientOptionsForSave(incoming = {}, current = {}) {
  const currentDatabaseOptions = current.dataBaseOptions || current.DataBaseOptions || {};
  const incomingDatabaseOptions = incoming.dataBaseOptions || incoming.DataBaseOptions || {};
  const currentJobOptions = current.jobOptions || current.JobOptions || {};
  const incomingJobOptions = incoming.jobOptions || incoming.JobOptions || {};

  const dataBaseOptions = {
    ...currentDatabaseOptions,
    ...incomingDatabaseOptions,
    databaseType: 0
  };
  dataBaseOptions.connectionString = String(
    incomingDatabaseOptions.connectionString ||
    currentDatabaseOptions.connectionString ||
    FNOS_MYSQL_CONNECTION_STRING ||
    buildMySQLConnectionStringFromEnv(readFnOSServiceEnv())
  ).trim();

  const commonOptions = {
    ...(current.commonOptions || current.CommonOptions || {}),
    ...(incoming.commonOptions || incoming.CommonOptions || {})
  };
  const jobOptions = {
    ...currentJobOptions,
    ...incomingJobOptions,
    autoShutDown: false,
    runTimeoutCheckJob: normalizeBoolean(incomingJobOptions.runTimeoutCheckJob, normalizeBoolean(currentJobOptions.runTimeoutCheckJob, true))
  };
  if (jobOptions.closeTime === undefined || jobOptions.closeTime === null || jobOptions.closeTime === "") jobOptions.closeTime = 20;
  if (jobOptions.timeout === undefined || jobOptions.timeout === null || jobOptions.timeout === "") jobOptions.timeout = 5;
  if (jobOptions.getMsgByDate === undefined || jobOptions.getMsgByDate === null || jobOptions.getMsgByDate === "") jobOptions.getMsgByDate = 2;

  const aiOptions = {
    ...(current.aiOptions || current.AiOptions || {}),
    ...(incoming.aiOptions || incoming.AiOptions || {})
  };

  return {
    dataBaseOptions,
    commonOptions,
    jobOptions,
    aiOptions
  };
}

function summarizeDatabaseGuardState() {
  return {
    enabled: databaseGuardState.enabled,
    intervalMs: databaseGuardState.intervalMs,
    intervalMinutes: databaseGuardState.intervalMinutes,
    running: databaseGuardState.running,
    lastReason: databaseGuardState.lastReason,
    lastCheckedAt: databaseGuardState.lastCheckedAt,
    lastRepairAt: databaseGuardState.lastRepairAt,
    lastError: databaseGuardState.lastError,
    repairCount: databaseGuardState.repairCount,
    consecutiveFailures: databaseGuardState.consecutiveFailures,
    failureThreshold: DATABASE_GUARD_FAILURE_THRESHOLD,
    pendingRepairReason: databaseGuardState.pendingRepairReason
  };
}

function getYouChatDatabaseMode(databaseType) {
  const type = Number(databaseType);
  if (type === 0) return "mysql";
  if (type === 1) return "sqlserver";
  if (type === 2) return "sqlite";
  return "unknown";
}

function isDirectorySafe(dir) {
  try {
    return Boolean(dir) && fs.statSync(dir).isDirectory();
  } catch {
    return false;
  }
}

function parseEnvFile(content) {
  const result = {};
  String(content || "").split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) return;
    const index = trimmed.indexOf("=");
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key) result[key] = value;
  });
  return result;
}

function readFnOSServiceEnv() {
  if (!isDirectorySafe(FNOS_YOUCHAT_SERVICE_DIR)) return {};
  try {
    return parseEnvFile(fs.readFileSync(path.join(FNOS_YOUCHAT_SERVICE_DIR, ".env"), "utf8"));
  } catch {
    return {};
  }
}

function buildMySQLConnectionStringFromEnv(env = {}) {
  const direct = String(env.YOUCHAT_DB_CONNECTION_STRING || "").trim();
  if (direct) return ensureMySQLConnectionStringOptions(direct);
  const host = String(env.YOUCHAT_DB_HOST || "mysql").trim();
  const port = String(env.YOUCHAT_DB_PORT || "3306").trim();
  const database = String(env.YOUCHAT_DB_NAME || "1556504756803862529").trim();
  const user = String(env.YOUCHAT_DB_USERNAME || "yz").trim();
  const password = String(env.YOUCHAT_DB_PASSWORD || env.MYSQL_YZ_PASSWORD || "").trim();
  const sslMode = String(env.YOUCHAT_DB_SSL_MODE || "None").trim();
  if (!host || !database || !user || !password) return "";
  if ([host, port, database, user, password, sslMode].some((item) => item.includes(";"))) return "";
  return ensureMySQLConnectionStringOptions(`Server=${host};Port=${port};Database=${database};User ID=${user};Password=${password};CharSet=utf8mb4;SslMode=${sslMode};AllowPublicKeyRetrieval=True;Allow User Variables=true;`);
}

function ensureMySQLConnectionStringOptions(value = "") {
  let connectionString = String(value || "").trim();
  if (!connectionString) return "";
  if (/AllowPublicKeyRetrieval\s*=/i.test(connectionString)) {
    connectionString = connectionString.replace(/AllowPublicKeyRetrieval\s*=\s*[^;]*/i, "AllowPublicKeyRetrieval=True");
  } else {
    connectionString = `${connectionString.replace(/;?\s*$/, ";")}AllowPublicKeyRetrieval=True;`;
  }
  if (/Allow User Variables\s*=/i.test(connectionString)) {
    connectionString = connectionString.replace(/Allow User Variables\s*=\s*[^;]*/i, "Allow User Variables=true");
  } else {
    connectionString = `${connectionString.replace(/;?\s*$/, ";")}Allow User Variables=true;`;
  }
  return connectionString;
}

function hasMySQLPublicKeyRetrieval(value = "") {
  return /AllowPublicKeyRetrieval\s*=\s*True/i.test(String(value || ""));
}

function getConfigSection(config, upperName, lowerName) {
  const section = config?.[upperName] || config?.[lowerName];
  return section && typeof section === "object" && !Array.isArray(section) ? section : {};
}

function getConfigValue(section, upperName, lowerName) {
  return firstNonEmpty(section?.[upperName], section?.[lowerName]);
}

function normalizeYouChatConfigForMySQL(source = {}, connectionString = "") {
  const dataBaseOptions = getConfigSection(source, "DataBaseOptions", "dataBaseOptions");
  const commonOptions = getConfigSection(source, "CommonOptions", "commonOptions");
  const jobOptions = getConfigSection(source, "JobOptions", "jobOptions");
  const aiOptions = getConfigSection(source, "AiOptions", "aiOptions");
  const resolvedConnection = ensureMySQLConnectionStringOptions(String(
    connectionString ||
    getConfigValue(dataBaseOptions, "ConnectionString", "connectionString") ||
    FNOS_MYSQL_CONNECTION_STRING
  ).trim());

  return {
    DataBaseOptions: {
      ...dataBaseOptions,
      DatabaseType: 0,
      ConnectionString: resolvedConnection
    },
    CommonOptions: {
      AudioNotice: false,
      AlertSysNotice: false,
      ContactNameFilter: "c",
      SwitchType: 0,
      ...commonOptions
    },
    JobOptions: {
      RunTimeoutCheckJob: true,
      Timeout: 5,
      TimeoutNotice: true,
      CloseTime: 20,
      AutoScoreTime: 30,
      IgnorRobotReply: true,
      AutoInviteScore: false,
      AutoLeaveMsg: false,
      GetMsgByDate: 2,
      ...jobOptions,
      AutoShutDown: false
    },
    AiOptions: {
      IsOpen: false,
      ConfigType: null,
      ConfigValue: null,
      Token: null,
      ...aiOptions
    }
  };
}

function parseYouChatConfigFile(filePath) {
  const summary = {
    path: filePath || "",
    exists: false,
    size: 0,
    validJson: false,
    databaseType: null,
    databaseMode: "unknown",
    connectionStringPresent: false,
    connectionStringHasPublicKeyRetrieval: false,
    autoShutDown: null,
    ok: false,
    error: ""
  };
  if (!filePath) {
    summary.error = "YouChatConfig.json not found";
    return summary;
  }
  try {
    const stat = fs.statSync(filePath);
    summary.exists = stat.isFile();
    summary.size = stat.size;
    if (!summary.exists || summary.size <= 0) {
      summary.error = "config file is empty";
      return summary;
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    summary.validJson = true;
    const dataBaseOptions = getConfigSection(parsed, "DataBaseOptions", "dataBaseOptions");
    const jobOptions = getConfigSection(parsed, "JobOptions", "jobOptions");
    const connectionString = String(getConfigValue(dataBaseOptions, "ConnectionString", "connectionString") || "").trim();
    summary.databaseType = Number(getConfigValue(dataBaseOptions, "DatabaseType", "databaseType"));
    summary.databaseMode = getYouChatDatabaseMode(summary.databaseType);
    summary.connectionStringPresent = Boolean(connectionString);
    summary.connectionStringHasPublicKeyRetrieval = hasMySQLPublicKeyRetrieval(connectionString);
    summary.autoShutDown = normalizeBoolean(getConfigValue(jobOptions, "AutoShutDown", "autoShutDown"), false);
    summary.ok = summary.validJson && summary.databaseType === 0 && summary.connectionStringPresent && summary.connectionStringHasPublicKeyRetrieval && summary.autoShutDown === false;
    if (!summary.ok) {
      summary.error = `config is not safe mysql mode: databaseType=${summary.databaseType}, publicKeyRetrieval=${summary.connectionStringHasPublicKeyRetrieval}, autoShutDown=${summary.autoShutDown}`;
    }
  } catch (error) {
    summary.error = error.message || String(error);
  }
  return summary;
}

function findFnOSYouChatConfigFile() {
  if (!isDirectorySafe(FNOS_YOUCHAT_SERVICE_DIR)) return "";
  try {
    const direct = fs.readdirSync(FNOS_YOUCHAT_SERVICE_DIR)
      .find((name) => /YouChatConfig\.json$/i.test(name));
    if (direct) return path.join(FNOS_YOUCHAT_SERVICE_DIR, direct);
  } catch {
    return "";
  }
  return path.join(FNOS_YOUCHAT_SERVICE_DIR, "\\悠聊数据库\\config\\YouChatConfig.json");
}

function collectConfigBackupCandidates(root, maxDepth = 5, depth = 0, results = []) {
  if (!root || depth > maxDepth) return results;
  let entries = [];
  try {
    entries = fs.readdirSync(root, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    const fullPath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      collectConfigBackupCandidates(fullPath, maxDepth, depth + 1, results);
    } else if (/YouChatConfig\.json(\.after|\.before)?$/i.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

function findBestFnOSConfigBackup() {
  if (!isDirectorySafe(FNOS_YOUCHAT_SERVICE_DIR)) return null;
  const backupsRoot = path.join(FNOS_YOUCHAT_SERVICE_DIR, "docker-control", "config-backups");
  const candidates = collectConfigBackupCandidates(backupsRoot)
    .map((filePath) => {
      try {
        return { filePath, stat: fs.statSync(filePath), summary: parseYouChatConfigFile(filePath) };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .filter((item) => item.summary.validJson && item.summary.databaseType === 0 && item.summary.connectionStringPresent)
    .sort((a, b) => {
      const aAfter = /\.after$/i.test(a.filePath) ? 1 : 0;
      const bAfter = /\.after$/i.test(b.filePath) ? 1 : 0;
      if (aAfter !== bAfter) return bAfter - aAfter;
      return b.stat.mtimeMs - a.stat.mtimeMs;
    });
  return candidates[0] || null;
}

function writeFileAtomic(filePath, content) {
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, content, "utf8");
  fs.renameSync(tmp, filePath);
}

function backupFnOSConfigFile(configPath, reason) {
  if (!configPath || !fs.existsSync(configPath)) return "";
  const stamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  const backupDir = path.join(FNOS_YOUCHAT_SERVICE_DIR, "docker-control", "config-backups", `${reason}-${stamp}`);
  fs.mkdirSync(backupDir, { recursive: true });
  const backupPath = path.join(backupDir, "YouChatConfig.json.before");
  fs.copyFileSync(configPath, backupPath);
  return backupPath;
}

function requestFnOSYouChatRestart(reason = "config repair") {
  if (!isDirectorySafe(FNOS_YOUCHAT_SERVICE_DIR)) return null;
  const controlDir = path.join(FNOS_YOUCHAT_SERVICE_DIR, "docker-control");
  fs.mkdirSync(controlDir, { recursive: true });
  const requestId = `web-config-repair-${Date.now()}`;
  fs.writeFileSync(path.join(controlDir, "restart.request"), `${requestId}\n`, "utf8");
  fs.writeFileSync(path.join(controlDir, "restart-reason"), `${reason}\n`, "utf8");
  return requestId;
}

function inspectFnOSConfigFile() {
  const configPath = findFnOSYouChatConfigFile();
  const summary = parseYouChatConfigFile(configPath);
  return {
    available: isDirectorySafe(FNOS_YOUCHAT_SERVICE_DIR),
    serviceDir: FNOS_YOUCHAT_SERVICE_DIR,
    ...summary
  };
}

function repairFnOSConfigFile(options = {}) {
  if (!isDirectorySafe(FNOS_YOUCHAT_SERVICE_DIR)) {
    throw new Error("FnOS YouChat service directory is not mounted into the Web container.");
  }
  const configPath = findFnOSYouChatConfigFile();
  if (!configPath) throw new Error("YouChatConfig.json not found.");
  const before = parseYouChatConfigFile(configPath);
  const env = readFnOSServiceEnv();
  const envConnectionString = buildMySQLConnectionStringFromEnv(env);
  const backup = findBestFnOSConfigBackup();
  let source = {};
  let sourcePath = "";
  if (backup?.filePath) {
    sourcePath = backup.filePath;
    source = JSON.parse(fs.readFileSync(backup.filePath, "utf8"));
  } else if (before.validJson && before.exists && before.size > 0) {
    sourcePath = configPath;
    source = JSON.parse(fs.readFileSync(configPath, "utf8"));
  }
  const connectionString = String(options.connectionString || envConnectionString || FNOS_MYSQL_CONNECTION_STRING || "").trim();
  if (!connectionString) throw new Error("MySQL connection string is missing; cannot repair YouChatConfig.json.");
  const next = normalizeYouChatConfigForMySQL(source, connectionString);
  const backupPath = backupFnOSConfigFile(configPath, "web-config-repair");
  writeFileAtomic(configPath, JSON.stringify(next, null, 2) + "\n");
  const after = parseYouChatConfigFile(configPath);
  if (!after.ok) throw new Error(after.error || "YouChatConfig.json repair did not produce safe MySQL config.");
  const restartRequestId = requestFnOSYouChatRestart("config repair");
  return {
    repaired: true,
    before,
    after,
    backupPath,
    sourcePath,
    restartRequestId,
    repairedAt: new Date().toISOString()
  };
}

async function getYouChatContactCount(body = {}, apiBase = DEFAULT_API_BASE) {
  const payload = await postYouChatApi("/Contact/GetContactList", body, apiBase);
  const data = getPayloadData(payload);
  if (data === null || data === undefined) return 0;
  if (typeof data === "number") return data;
  if (typeof data === "string" && /^\d+$/.test(data)) return Number(data);
  if (Number.isFinite(Number(data?.total))) return Number(data.total);
  const records = getPayloadRecords(payload);
  return records.length;
}

async function getFnOSDatabaseHealth(options = {}) {
  const apiBase = options.apiBase || DEFAULT_API_BASE;
  const minHistoryCount = Number(options.minHistoryCount ?? 1000);
  const summary = {
    apiBase,
    ok: true,
    databaseType: null,
    databaseMode: "unknown",
    connectionStringPresent: false,
    connectionStringHasPublicKeyRetrieval: false,
    serviceConfig: null,
    offlineRepairAvailable: isDirectorySafe(FNOS_YOUCHAT_SERVICE_DIR),
    totalContacts: 0,
    historyContacts: 0,
    guestbookContacts: 0,
    currentAccount2: 0,
    checkedAt: new Date().toISOString(),
    errors: []
  };

  try {
    const optionsPayload = await postYouChatApi("/System/GetOptions", {}, apiBase);
    const databaseOptions = optionsPayload?.data?.dataBaseOptions || {};
    const runtimeConnectionString = String(databaseOptions.connectionString || "").trim();
    summary.databaseType = Number(databaseOptions.databaseType);
    summary.databaseMode = getYouChatDatabaseMode(summary.databaseType);
    summary.connectionStringPresent = Boolean(runtimeConnectionString);
    summary.connectionStringHasPublicKeyRetrieval = hasMySQLPublicKeyRetrieval(runtimeConnectionString);
    summary.serviceConfig = inspectFnOSConfigFile();
    if (summary.databaseType !== 0) {
      summary.ok = false;
      summary.errors.push("FnOS service is not using MySQL mode.");
    }
    if (summary.databaseType === 0 && !summary.connectionStringHasPublicKeyRetrieval) {
      summary.ok = false;
      summary.errors.push("MySQL connection string is missing AllowPublicKeyRetrieval=True; incoming messages can fail to write.");
    }
    if (summary.serviceConfig?.exists && summary.serviceConfig.validJson && !summary.serviceConfig.ok) {
      summary.ok = false;
      summary.errors.push("FnOS service config is not safe: " + summary.serviceConfig.error);
    }
  } catch (error) {
    summary.ok = false;
    summary.serviceConfig = inspectFnOSConfigFile();
    summary.errors.push("System/GetOptions failed: " + error.message);
  }

  try {
    summary.totalContacts = await getYouChatContactCount({ pageIndex: 1, pageSize: 20 }, apiBase);
    if (summary.totalContacts <= 0) {
      summary.ok = false;
      summary.errors.push("Contact total is empty.");
    }
  } catch (error) {
    summary.ok = false;
    summary.errors.push("Contact total check failed: " + error.message);
  }

  try {
    summary.historyContacts = await getYouChatContactCount({ pageIndex: 1, pageSize: 20, isHistory: "true" }, apiBase);
    if (summary.historyContacts < minHistoryCount) {
      summary.ok = false;
      summary.errors.push("History contact count looks abnormal: " + summary.historyContacts);
    }
  } catch (error) {
    summary.ok = false;
    summary.errors.push("History contact check failed: " + error.message);
  }

  try {
    summary.guestbookContacts = await getYouChatContactCount({ pageIndex: 1, pageSize: 20, isGuestbook: "true" }, apiBase);
  } catch (error) {
    summary.errors.push("Guestbook contact check failed: " + error.message);
  }

  try {
    summary.currentAccount2 = await getYouChatContactCount({ pageIndex: 1, pageSize: 20, accountId: 2 }, apiBase);
  } catch (error) {
    summary.errors.push("Current account probe failed: " + error.message);
  }

  return summary;
}

async function waitForFnOSYouChatApi(apiBase, timeoutMs = FNOS_CONFIG_REPAIR_WAIT_MS) {
  const startedAt = Date.now();
  let lastError = null;
  while (Date.now() - startedAt < timeoutMs) {
    try {
      return await postYouChatApi("/System/GetOptions", {}, apiBase);
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 2500));
    }
  }
  throw new Error("YouChat API did not recover after config repair: " + (lastError?.message || "timeout"));
}

async function restoreFnOSDatabaseToMySQL(options = {}) {
  const apiBase = options.apiBase || DEFAULT_API_BASE;
  const serviceEnv = readFnOSServiceEnv();
  const connectionString = ensureMySQLConnectionStringOptions(String(
    options.connectionString ||
    buildMySQLConnectionStringFromEnv(serviceEnv) ||
    FNOS_MYSQL_CONNECTION_STRING
  ).trim());
  if (!connectionString) throw new Error("MySQL connection string is empty.");

  try {
    const before = await getFnOSDatabaseHealth({ apiBase, minHistoryCount: options.minHistoryCount });
    const connectResult = await postYouChatApi("/System/ConnectDatabase", {
      type: 0,
      connectionString
    }, apiBase);
    if (!connectResult?.data) throw new Error(connectResult?.message || "ConnectDatabase failed");

    const saveResult = await postYouChatApi("/System/SetConnectionString", {
      type: 0,
      connectionString
    }, apiBase);
    if (!saveResult?.data) throw new Error(saveResult?.message || "SetConnectionString failed");

    const persisted = await postYouChatApi("/System/GetConnectionString", {}, apiBase);
    const persistedType = Number(persisted?.data?.databaseType);
    const persistedConnection = String(persisted?.data?.connectionString || "");
    if (persistedType !== 0 || !/^Server=mysql/i.test(persistedConnection)) {
      throw new Error("Saved connection string is still abnormal: databaseType=" + persistedType);
    }

    const after = await getFnOSDatabaseHealth({ apiBase, minHistoryCount: options.minHistoryCount });
    if (after.databaseType !== 0) throw new Error("Backend is still not in MySQL mode after repair.");

    return {
      method: "api",
      before,
      after,
      persistedDatabaseType: persistedType,
      restoredAt: new Date().toISOString()
    };
  } catch (apiError) {
    const fileRepair = repairFnOSConfigFile({ connectionString });
    await waitForFnOSYouChatApi(apiBase);
    const after = await getFnOSDatabaseHealth({ apiBase, minHistoryCount: options.minHistoryCount });
    if (after.databaseType !== 0) throw new Error("Backend is still not in MySQL mode after config-file repair.");
    return {
      method: "config-file",
      before: fileRepair.before,
      after,
      fileRepair,
      apiError: apiError.message || String(apiError),
      restoredAt: new Date().toISOString()
    };
  }
}

async function saveClientOptionsSafely(payload = {}) {
  const apiBase = payload.apiBase || DEFAULT_API_BASE;
  const current = await getYouChatOptions(apiBase);
  const options = buildSafeClientOptionsForSave(payload, current);
  const saveResult = await postYouChatDotForm("/System/SetOptions", options, apiBase);
  let health = await getFnOSDatabaseHealth({
    apiBase,
    minHistoryCount: DATABASE_GUARD_MIN_HISTORY_COUNT
  });
  let repaired = false;
  let repairResult = null;

  if (!health.ok || Number(health.databaseType) !== 0) {
    repairResult = await restoreFnOSDatabaseToMySQL({
      apiBase,
      minHistoryCount: DATABASE_GUARD_MIN_HISTORY_COUNT
    });
    health = repairResult.after || health;
    repaired = true;
    databaseGuardState.lastResult = repairResult;
    databaseGuardState.lastHealth = health;
    databaseGuardState.lastRepairAt = new Date().toISOString();
    databaseGuardState.repairCount += 1;
  } else {
    databaseGuardState.lastHealth = health;
    databaseGuardState.lastCheckedAt = new Date().toISOString();
  }

  const savedOptions = await getYouChatOptions(apiBase);
  const savedAutoShutDown = normalizeBoolean(savedOptions?.jobOptions?.autoShutDown, true);
  const savedDatabaseType = Number(savedOptions?.dataBaseOptions?.databaseType);
  if (savedDatabaseType !== 0) {
    throw new Error("Client settings save left database in an abnormal mode: databaseType=" + savedDatabaseType);
  }
  if (savedAutoShutDown !== false) {
    throw new Error("Client settings save left auto-close enabled; the unsafe save was blocked.");
  }

  return {
    saveResult,
    options: savedOptions,
    health,
    repaired,
    repairResult
  };
}

async function runDatabaseGuardCheck(reason = "timer") {
  if (!DATABASE_GUARD_ENABLED) return null;
  if (databaseGuardState.running) return null;
  databaseGuardState.running = true;
  databaseGuardState.lastReason = reason;
  databaseGuardState.lastError = "";
  try {
    const health = await getFnOSDatabaseHealth({
      apiBase: DEFAULT_API_BASE,
      minHistoryCount: DATABASE_GUARD_MIN_HISTORY_COUNT
    });
    databaseGuardState.lastHealth = health;
    databaseGuardState.lastCheckedAt = new Date().toISOString();
    let repairReason = getDatabaseGuardRepairReason(health);
    if (!repairReason) {
      databaseGuardState.consecutiveFailures = 0;
      databaseGuardState.pendingRepairReason = "";
      return { health };
    }

    databaseGuardState.consecutiveFailures = 1;
    databaseGuardState.pendingRepairReason = repairReason;
    while (databaseGuardState.consecutiveFailures < DATABASE_GUARD_FAILURE_THRESHOLD) {
      await new Promise((resolve) => setTimeout(resolve, DATABASE_GUARD_CONFIRM_DELAY_MS));
      const confirmation = await getFnOSDatabaseHealth({
        apiBase: DEFAULT_API_BASE,
        minHistoryCount: DATABASE_GUARD_MIN_HISTORY_COUNT
      });
      databaseGuardState.lastHealth = confirmation;
      databaseGuardState.lastCheckedAt = new Date().toISOString();
      const confirmedReason = getDatabaseGuardRepairReason(confirmation);
      if (!confirmedReason) {
        console.warn(`[database-guard] transient anomaly ignored after ${reason}: ${repairReason}`);
        databaseGuardState.consecutiveFailures = 0;
        databaseGuardState.pendingRepairReason = "";
        return { health: confirmation, transient: true };
      }
      repairReason = confirmedReason;
      databaseGuardState.pendingRepairReason = confirmedReason;
      databaseGuardState.consecutiveFailures += 1;
    }

    if (databaseGuardState.consecutiveFailures >= DATABASE_GUARD_FAILURE_THRESHOLD) {
      const result = await restoreFnOSDatabaseToMySQL({
        apiBase: DEFAULT_API_BASE,
        minHistoryCount: DATABASE_GUARD_MIN_HISTORY_COUNT
      });
      databaseGuardState.lastResult = result;
      databaseGuardState.lastHealth = result.after || health;
      databaseGuardState.lastRepairAt = new Date().toISOString();
      databaseGuardState.repairCount += 1;
      databaseGuardState.consecutiveFailures = 0;
      databaseGuardState.pendingRepairReason = "";
      console.warn(`[database-guard] repaired database mode after ${reason}: ${repairReason}`);
      return result;
    }
    return { health };
  } catch (error) {
    databaseGuardState.lastError = error.message || String(error);
    console.warn(`[database-guard] check failed: ${databaseGuardState.lastError}`);
    return null;
  } finally {
    databaseGuardState.running = false;
  }
}

function getDatabaseGuardRepairReason(health) {
  if (!health || typeof health !== "object") return "";

  const runtimeTypeKnown = health.databaseType !== null
    && health.databaseType !== undefined
    && health.databaseType !== ""
    && Number.isFinite(Number(health.databaseType));
  if (runtimeTypeKnown && Number(health.databaseType) !== 0) {
    return `runtime databaseType=${health.databaseType}`;
  }

  const config = health.serviceConfig;
  if (!config?.available || !config.exists) return "";
  if (!config.validJson) return "service config is not valid JSON";
  if (Number(config.databaseType) !== 0) return `service config databaseType=${config.databaseType}`;
  if (!config.connectionStringPresent) return "service config MySQL connection string is missing";
  if (!config.connectionStringHasPublicKeyRetrieval) return "service config is missing AllowPublicKeyRetrieval=True";
  if (config.autoShutDown !== false) return "service config autoShutDown is enabled";
  return "";
}

async function handleFnOSDatabase(req, res) {
  const url = new URL(req.url, "http://localhost:" + PORT);
  try {
    if (url.pathname === "/local/fnos/health") {
      const minHistoryCountParam = url.searchParams.get("minHistoryCount");
      const health = await getFnOSDatabaseHealth({
        apiBase: url.searchParams.get("apiBase") || DEFAULT_API_BASE,
        minHistoryCount: minHistoryCountParam === null ? DATABASE_GUARD_MIN_HISTORY_COUNT : Number(minHistoryCountParam)
      });
      databaseGuardState.lastHealth = health;
      databaseGuardState.lastCheckedAt = new Date().toISOString();
      sendJson(res, 200, { success: true, health, guard: summarizeDatabaseGuardState() });
      return;
    }

    if (url.pathname === "/local/fnos/guard") {
      if (req.method === "POST") {
        await runDatabaseGuardCheck("manual");
      }
      sendJson(res, 200, {
        success: true,
        guard: summarizeDatabaseGuardState(),
        health: databaseGuardState.lastHealth
      });
      return;
    }

    if (url.pathname === "/local/fnos/restore-mysql") {
      if (req.method !== "POST") {
        sendJson(res, 405, { success: false, message: "Method not allowed" });
        return;
      }
      const body = await readBody(req);
      const payload = body.length ? JSON.parse(body.toString("utf8")) : {};
      const result = await restoreFnOSDatabaseToMySQL(payload);
      databaseGuardState.lastResult = result;
      databaseGuardState.lastHealth = result.after || null;
      databaseGuardState.lastRepairAt = new Date().toISOString();
      databaseGuardState.repairCount += 1;
      sendJson(res, 200, {
        success: true,
        message: result.method === "config-file" ? "FnOS backend config was repaired and MySQL mode is back." : "FnOS database mode is MySQL.",
        result,
        guard: summarizeDatabaseGuardState()
      });
      return;
    }

    sendJson(res, 404, { success: false, message: "Unknown FnOS database endpoint" });
  } catch (error) {
    sendJson(res, 400, { success: false, message: error.message || "FnOS database operation failed" });
  }
}

async function handleClientOptionsSave(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { success: false, message: "Method not allowed" });
    return;
  }
  try {
    const body = await readBody(req);
    const payload = body.length ? JSON.parse(body.toString("utf8")) : {};
    const result = await saveClientOptionsSafely(payload);
    sendJson(res, 200, {
      success: true,
      message: result.repaired ? "Client settings were saved and MySQL mode was restored." : "Client settings were saved.",
      options: result.options,
      health: result.health,
      repaired: result.repaired,
      guard: summarizeDatabaseGuardState()
    });
  } catch (error) {
    sendJson(res, 400, {
      success: false,
      message: error.message || "Client settings save failed"
    });
  }
}

function getSampleContactId(contact) {
  return firstNonEmpty(contact?.id, contact?.contactId, contact?.contactID, contact?.userId, contact?.customerId, contact?.wxid);
}

function getSampleMessageTime(message) {
  const value = firstNonEmpty(message?.sendTime, message?.createTime, message?.time, message?.timestamp, message?.msgTime, message?.addTime);
  const numberValue = Number(value);
  if (Number.isFinite(numberValue) && numberValue > 0) return numberValue < 100000000000 ? numberValue * 1000 : numberValue;
  const parsed = Date.parse(String(value || ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function getSampleMessageText(message) {
  return String(firstNonEmpty(message?.content, message?.msg, message?.message, message?.text, message?.title, "") || "").trim();
}

function getSampleMessageImage(message) {
  const value = firstNonEmpty(message?.img, message?.image, message?.imageUrl, message?.url, message?.picUrl, "");
  const text = String(value || getSampleMessageText(message)).trim();
  return /^https?:\/\//i.test(text) && /\.(png|jpe?g|gif|webp)(?:$|\?)/i.test(text) ? text : "";
}

function getSampleMessageSource(message) {
  const source = firstNonEmpty(message?.source, message?.msgSource, message?.fromType, message?.direction);
  return String(source ?? "");
}

function isSampleIncomingMessage(message) {
  const source = getSampleMessageSource(message);
  if (source === "0" || source === "customer" || source === "incoming") return true;
  return message?.isCustomer === true || message?.direction === "incoming";
}

function isSampleOutgoingManualMessage(message) {
  const source = getSampleMessageSource(message);
  if (source === "2" || source === "service" || source === "outgoing") return true;
  return message?.isCustomerService === true || message?.direction === "outgoing";
}

function isSampleSystemText(text) {
  const raw = String(text || "").trim();
  const value = normalizeTrainingComparableText(text);
  if (!value) return true;
  return (
    /(会话.*结束|接待客服|系统关闭|转接|自动回复|机器人|撤回了一条消息|接入会话|关闭会话|我拍了拍)/.test(value) ||
    /(客服.*接入会话|接入会话|会话.*结束|类型[:：]?\s*系统关闭|系统关闭|关闭会话|转接|撤回了一条消息|我拍了拍)/.test(raw)
  );
}

function isSampleSystemMessage(message, text = getSampleMessageText(message)) {
  const source = getSampleMessageSource(message).toLowerCase();
  const msgType = String(firstNonEmpty(message?.msgType, message?.contentType, message?.type, "") || "").toLowerCase();
  const bizType = String(firstNonEmpty(message?.bizType, message?.businessType, "") || "");
  if (message?.isSystem || message?.systemNotice || source.includes("system")) return true;
  if (msgType === "system" || bizType === "-1") return true;
  return isSampleSystemText(text);
}

function getSampleMessageKey(message, fallback = "") {
  return String(firstNonEmpty(message?.id, message?.msgId, message?.messageId, message?.chatContentId, fallback) || "");
}

async function collectManualReplySamples(options = {}) {
  const contactLimit = Math.max(1, Math.min(Number(options.contactLimit || 18), 80));
  const messageLimit = Math.max(20, Math.min(Number(options.messageLimit || 80), 180));
  const sampleLimit = Math.max(1, Math.min(Number(options.sampleLimit || 80), 500));
  const contactPayloads = [
    { pageIndex: 1, pageSize: contactLimit },
    { pageIndex: 1, pageSize: contactLimit, isHistory: true }
  ];
  const contacts = [];
  const contactSeen = new Set();
  const errors = [];

  for (const payload of contactPayloads) {
    try {
      const result = await postYouChatApi("/Contact/GetContactList", payload, options.apiBase);
      getPayloadRecords(result).forEach((contact) => {
        const contactId = String(getSampleContactId(contact) || "");
        if (!contactId || contactSeen.has(contactId)) return;
        contactSeen.add(contactId);
        contacts.push(contact);
      });
    } catch (error) {
      errors.push(`contact:${error.message}`);
    }
  }

  const samples = [];
  for (const contact of contacts.slice(0, contactLimit)) {
    if (samples.length >= sampleLimit) break;
    const contactId = String(getSampleContactId(contact) || "");
    if (!contactId) continue;
    try {
      const result = await postYouChatApi("/ChatContent/GetList", {
        contactId,
        size: messageLimit,
        current: 1,
        onlyRepointMsg: false
      }, options.apiBase);
      const messages = getPayloadRecords(result)
        .slice()
        .sort((a, b) => getSampleMessageTime(a) - getSampleMessageTime(b));
      let lastIncoming = null;
      let lastOutgoingSeen = false;
      for (const message of messages) {
        if (samples.length >= sampleLimit) break;
        const text = getSampleMessageText(message);
        if (isSampleSystemMessage(message, text)) continue;
        if (isSampleIncomingMessage(message)) {
          lastIncoming = message;
          lastOutgoingSeen = false;
          continue;
        }
        if (!isSampleOutgoingManualMessage(message) || !lastIncoming || lastOutgoingSeen) continue;
        const reply = text;
        const image = getSampleMessageImage(message);
        if (isSampleSystemMessage(message, reply) && !image) continue;
        const prompt = getSampleMessageText(lastIncoming);
        if (prompt.length < 2 || (reply.length < 2 && !image)) continue;
        const incomingIndex = messages.indexOf(lastIncoming);
        const previous = messages.slice(0, incomingIndex).reverse().find((item) => isSampleIncomingMessage(item) || isSampleOutgoingManualMessage(item));
        const learningStage = previous && isSampleOutgoingManualMessage(previous) ? "customer_followup" : "first_answer";
        const sampleText = `${prompt}\n${reply}`;
        const replyAtMs = getSampleMessageTime(message);
        const customerAtMs = getSampleMessageTime(lastIncoming);
        samples.push({
          prompt,
          reply,
          imageUrls: image ? [image] : [],
          contactId,
          messageKey: getSampleMessageKey(message, `${contactId}:${samples.length}`),
          platformKey: detectTrainingPlatformKey(sampleText),
          intentKey: detectTrainingIntentKey(sampleText, { prompt, reply }),
          learningStage,
          customerAt: customerAtMs ? new Date(customerAtMs).toISOString() : "",
          replyAt: replyAtMs ? new Date(replyAtMs).toISOString() : ""
        });
        lastOutgoingSeen = true;
      }
    } catch (error) {
      errors.push(`contact ${contactId}:${error.message}`);
    }
  }

  return {
    contacts,
    samples,
    errors: errors.slice(0, 12)
  };
}

async function sampleManualRepliesForTraining(data, options = {}) {
  const collected = await collectManualReplySamples(options);
  let sampledPairs = 0;
  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const sample of collected.samples) {
    const queued = queueTrainingCandidate(data, sample);
    sampledPairs += 1;
    if (queued.created) created += 1;
    else if (queued.updated) updated += 1;
    else skipped += 1;
  }

  return {
    contacts: collected.contacts.length,
    sampledPairs,
    created,
    updated,
    skipped,
    errors: collected.errors.slice(0, 8)
  };
}

function normalizePromptWorksApiBase(value = "") {
  const raw = String(value || PROMPTWORKS_API_BASE).trim().replace(/\/+$/, "");
  if (!raw) return PROMPTWORKS_API_BASE;
  if (/\/api\/v1$/i.test(raw)) return raw;
  return `${raw}/api/v1`;
}

async function promptWorksRequest(pathname, options = {}) {
  const apiBase = normalizePromptWorksApiBase(options.apiBase);
  const target = new URL(`${apiBase}${pathname.startsWith("/") ? pathname : `/${pathname}`}`);
  const fetchOptions = {
    method: options.method || "GET",
    headers: {
      Accept: "application/json",
      ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {})
    }
  };
  if (options.body !== undefined) fetchOptions.body = JSON.stringify(options.body);
  const upstream = await fetchWithTimeout(target, fetchOptions, PROMPTWORKS_TIMEOUT_MS, `PromptWorks ${pathname}`);
  const text = await upstream.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }
  if (!upstream.ok) {
    const message = typeof parsed === "object" && parsed ? getMessage(parsed) : String(parsed || "");
    throw new Error(message || `PromptWorks HTTP ${upstream.status}`);
  }
  return parsed;
}

function getPromptWorksList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.value)) return payload.value;
  return [];
}

function buildPromptWorksTrainingPromptContent() {
  return [
    "你是悠聊客服回复训练助手。",
    "请根据客户消息、平台、意图、会话阶段和可参考的历史人工回复，生成一条更适合当前客户的客服回复。",
    "要求：",
    "1. 回复要口语化、短句清晰，避免生硬模板腔。",
    "2. 需要解决问题时优先给出具体处理步骤，不要过早引导第三方客服。",
    "3. 如涉及敏感词，尽量使用自然替代表达，但含义不能变。",
    "4. 如果客户消息属于系统提示、提现成功通知等无需回复场景，请输出“无需回复”。",
    "5. 如果参考回复包含图片，请在文字中说明需要配合发送对应图片，但不要伪造图片链接。",
    "",
    "客户消息：{customer_message}",
    "平台：{platform_key}",
    "意图：{intent_key}",
    "会话阶段：{learning_stage}",
    "历史人工回复：{manual_reply}",
    "参考图片：{image_urls}",
    "",
    "请输出最终建议回复："
  ].join("\n");
}

function buildPromptWorksTrainingCases(samples, limit = 80) {
  const seen = new Set();
  const cases = [];
  for (const sample of samples) {
    const customerMessage = String(sample.prompt || "").trim();
    const manualReply = String(sample.reply || "").trim();
    const key = normalizeTrainingComparableText(`${customerMessage}\n${manualReply}\n${sample.platformKey}\n${sample.intentKey}\n${sample.learningStage}`);
    if (!customerMessage || (!manualReply && !sample.imageUrls?.length) || seen.has(key)) continue;
    seen.add(key);
    cases.push({
      customer_message: customerMessage,
      manual_reply: manualReply,
      platform_key: sample.platformKey || "unknown",
      intent_key: sample.intentKey || "general",
      learning_stage: sample.learningStage || "first_answer",
      image_urls: Array.isArray(sample.imageUrls) ? sample.imageUrls.join("\n") : "",
      contact_id: sample.contactId || "",
      message_key: sample.messageKey || "",
      customer_at: sample.customerAt || "",
      reply_at: sample.replyAt || ""
    });
    if (cases.length >= limit) break;
  }
  return cases;
}

function summarizePromptWorksCases(cases) {
  const byIntent = {};
  const byPlatform = {};
  const byStage = {};
  cases.forEach((item) => {
    byIntent[item.intent_key || "general"] = (byIntent[item.intent_key || "general"] || 0) + 1;
    byPlatform[item.platform_key || "unknown"] = (byPlatform[item.platform_key || "unknown"] || 0) + 1;
    byStage[item.learning_stage || "first_answer"] = (byStage[item.learning_stage || "first_answer"] || 0) + 1;
  });
  return {
    total: cases.length,
    byIntent,
    byPlatform,
    byStage
  };
}

function normalizePromptWorksTaskName(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  const meaningful = text.replace(/[\s\d:._-]/g, "");
  if (!meaningful || /^\?+$/.test(meaningful)) return "";
  return text.slice(0, 120);
}

async function findOrCreatePromptWorksTrainingPrompt(options = {}) {
  const apiBase = options.apiBase;
  const promptName = String(options.promptName || "悠聊客服回复训练").trim();
  const version = String(options.version || `import-${getShanghaiDateKey()}`).trim();
  const existing = getPromptWorksList(await promptWorksRequest(`/prompts/?limit=200&q=${encodeURIComponent(promptName)}`, { apiBase }));
  const prompt = existing.find((item) => String(item.name || "") === promptName);
  if (prompt?.id) {
    const versions = Array.isArray(prompt.versions) ? prompt.versions : [];
    const existingVersion = versions.find((item) => String(item.version || "") === version);
    if (existingVersion?.id) return { prompt, version: existingVersion, created: false };
    const updated = await promptWorksRequest(`/prompts/${prompt.id}`, {
      apiBase,
      method: "PUT",
      body: {
        version,
        content: buildPromptWorksTrainingPromptContent()
      }
    });
    return { prompt: updated, version: updated?.current_version || updated?.currentVersion || null, created: false, versionCreated: true };
  }

  const created = await promptWorksRequest("/prompts/", {
    apiBase,
    method: "POST",
    body: {
      name: promptName,
      description: "从悠聊真实客服会话导入的客户问题与人工回复样本，用于评估和优化客服话术。",
      author: "YouChat Web",
      class_name: "悠聊客服训练",
      class_description: "由悠聊 Web 从真实数据库/接口抽样生成的客服训练 Prompt。",
      version,
      content: buildPromptWorksTrainingPromptContent(),
      tag_ids: []
    }
  });
  return { prompt: created, version: created?.current_version || created?.currentVersion || null, created: true };
}

async function getPromptWorksDefaultModel(apiBase) {
  const providers = getPromptWorksList(await promptWorksRequest("/llm-providers/", { apiBase }));
  for (const provider of providers) {
    const models = Array.isArray(provider.models) ? provider.models : [];
    const defaultName = String(provider.default_model_name || "").trim();
    const model = models.find((item) => String(item.name || "") === defaultName) || models[0];
    if (provider?.id && model?.name) {
      return {
        providerId: Number(provider.id),
        providerKey: String(provider.provider_key || provider.providerName || provider.provider_name || "").trim(),
        modelId: model.id ? Number(model.id) : null,
        modelName: String(model.name)
      };
    }
  }
  throw new Error("PromptWorks 还没有可用模型，请先在模型管理里配置 sub2/DeepSeek 等模型。");
}

async function createPromptWorksTrainingTask({ apiBase, promptVersionId, cases, model, taskName }) {
  const task = await promptWorksRequest("/prompt-test/tasks", {
    apiBase,
    method: "POST",
    body: {
      name: taskName,
      description: `从悠聊真实会话导入 ${cases.length} 条人工回复样本，用于训练/评估客服回复。`,
      prompt_version_id: promptVersionId,
      config: {
        source: "youchat-web",
        importedAt: new Date().toISOString(),
        sampleCount: cases.length,
        mode: "manual_reply_training"
      },
      units: [
        {
          name: `人工回复样本 ${getShanghaiDateKey()}`,
          description: "客户消息 + 历史人工回复变量集。",
          model_name: model.modelName,
          llm_provider_id: model.providerId,
          prompt_version_id: promptVersionId,
          temperature: 0.35,
          rounds: 1,
          prompt_template: null,
          variables: {
            cases
          },
          expectations: {
            target: "回复应贴近人工高质量客服处理方式，并识别无需回复场景。"
          },
          tags: ["youchat", "manual-reply", "training"],
          extra: {
            provider_key: model.providerKey || "",
            llm_model_id: model.modelId,
            source: "youchat-web"
          }
        }
      ],
      auto_execute: false
    }
  });
  return task;
}

async function importYouChatRepliesToPromptWorks(options = {}) {
  const dryRun = options.dryRun !== false;
  const apiBase = normalizePromptWorksApiBase(options.promptWorksApiBase || options.promptworksApiBase || PROMPTWORKS_API_BASE);
  const sampleLimit = Math.max(1, Math.min(Number(options.sampleLimit || 80), 500));
  const collected = await collectManualReplySamples({
    ...options,
    sampleLimit
  });
  const cases = buildPromptWorksTrainingCases(collected.samples, sampleLimit);
  const summary = summarizePromptWorksCases(cases);
  const preview = cases.slice(0, Math.min(Number(options.previewLimit || 8), 20));
  if (dryRun) {
    return {
      dryRun: true,
      apiBase,
      sampledContacts: collected.contacts.length,
      sampledPairs: collected.samples.length,
      summary,
      preview,
      errors: collected.errors
    };
  }
  if (!cases.length) throw new Error("没有采集到可导入 PromptWorks 的人工回复样本。");
  const promptResult = await findOrCreatePromptWorksTrainingPrompt({
    apiBase,
    promptName: options.promptName,
    version: options.version || `import-${getShanghaiDateKey()}-${Date.now().toString().slice(-5)}`
  });
  const promptVersionId = Number(promptResult.version?.id || promptResult.prompt?.current_version?.id || promptResult.prompt?.currentVersion?.id);
  if (!promptVersionId) throw new Error("PromptWorks Prompt 创建成功但没有拿到版本 ID。");
  const model = await getPromptWorksDefaultModel(apiBase);
  const taskName = normalizePromptWorksTaskName(options.taskName) || `悠聊人工回复训练 ${getShanghaiDateKey()} ${new Date().toTimeString().slice(0, 5)}`;
  const task = await createPromptWorksTrainingTask({
    apiBase,
    promptVersionId,
    cases,
    model,
    taskName
  });
  return {
    dryRun: false,
    apiBase,
    sampledContacts: collected.contacts.length,
    sampledPairs: collected.samples.length,
    summary,
    preview,
    prompt: {
      id: promptResult.prompt?.id,
      name: promptResult.prompt?.name,
      versionId: promptVersionId,
      created: Boolean(promptResult.created),
      versionCreated: Boolean(promptResult.versionCreated)
    },
    model,
    task: {
      id: task?.id,
      name: task?.name,
      status: task?.status,
      unitCount: Array.isArray(task?.units) ? task.units.length : 0
    },
    errors: collected.errors
  };
}

async function handlePromptWorksImportTraining(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { success: false, message: "Method not allowed" });
    return;
  }
  try {
    const body = await readBody(req);
    const payload = body.length ? JSON.parse(body.toString("utf8")) : {};
    const result = await importYouChatRepliesToPromptWorks(payload);
    sendJson(res, 200, {
      success: true,
      message: result.dryRun ? "已预览可导入 PromptWorks 的真实人工回复样本。" : "已把真实人工回复样本导入 PromptWorks。",
      result
    });
  } catch (error) {
    sendJson(res, 400, {
      success: false,
      message: error.message || "导入 PromptWorks 失败"
    });
  }
}

function extractUploadEndpoint(config) {
  const host = firstNonEmpty(
    config.txHostUrl,
    config.qnRegionUrl,
    config.qiniuUploadUrl,
    config.qnUploadUrl,
    config.uploadUrl,
    config.action,
    config.host,
    config.endpoint,
    config.ossHost,
    config.domain
  );
  return normalizeUploadEndpoint(host, config);
}

function normalizeUploadEndpoint(host, config = {}) {
  if (!host) return "";
  const text = String(host).trim();
  const normalized = /^https?:\/\//i.test(text) ? text : `https://${text.replace(/^\/+/, "")}`;
  try {
    const url = new URL(normalized);
    const isQiniu = Boolean(config.qnToken || config.qiniuToken || config.uploadToken) || /(^|\.)qiniup\.com$/i.test(url.hostname);
    if (isQiniu && url.protocol === "http:") url.protocol = "https:";
    return url.toString();
  } catch {
    return normalized;
  }
}

function getUploadEndpointHost(endpoint) {
  try {
    return new URL(endpoint).host;
  } catch {
    return "";
  }
}

function buildOssObjectKey(config, fileName) {
  const explicitKey = firstNonEmpty(
    config.key,
    config.objectKey,
    config.fileKey,
    config.path,
    config.filePath,
    config.fullPath
  );
  if (explicitKey) return normalizeOssObjectKey(explicitKey, fileName);
  return joinOssKey(firstNonEmpty(config.dir, config.prefix), fileName || createOssUploadFileName(fileName));
}

function normalizeOssObjectKey(value, fileName) {
  let key = String(value || "")
    .replace(/\$\{fileName\}|\$\{filename\}|\{fileName\}|\{filename\}|%fileName%|%filename%/g, fileName)
    .replace(/^https?:\/\/[^/]+\//i, "")
    .replace(/^\/+/, "");
  if (!key || /\/$/.test(key)) key = joinOssKey(key, fileName);
  return key || fileName;
}

function joinOssKey(prefix, fileName) {
  const cleanFileName = String(fileName || createOssUploadFileName()).replace(/^\/+/, "");
  const cleanPrefix = String(prefix || "").replace(/^\/+|\/+$/g, "");
  return cleanPrefix ? `${cleanPrefix}/${cleanFileName}` : cleanFileName;
}

function createOssUploadFileName(fileName = "", contentType = "") {
  return `${crypto.randomBytes(16).toString("hex")}${getSafeImageExtension(fileName, contentType)}`;
}

function getSafeImageExtension(fileName = "", contentType = "") {
  const match = String(fileName).toLowerCase().match(/\.([a-z0-9]{2,8})$/);
  const ext = match ? `.${match[1]}` : "";
  if ([".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"].includes(ext)) return ext === ".jpeg" ? ".jpg" : ext;
  const type = String(contentType || "").toLowerCase();
  if (type.includes("gif")) return ".gif";
  if (type.includes("webp")) return ".webp";
  if (type.includes("jpeg") || type.includes("jpg")) return ".jpg";
  if (type.includes("bmp")) return ".bmp";
  return ".png";
}

function buildOssFormData(config, objectKey, fileName, contentType, buffer) {
  const form = new FormData();
  const qiniuToken = firstNonEmpty(config.qnToken, config.qiniuToken, config.uploadToken);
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
        policy: firstNonEmpty(config.policy, config.Policy),
        signature: firstNonEmpty(config.signature, config.Signature),
        OSSAccessKeyId: firstNonEmpty(config.OSSAccessKeyId, config.accessid, config.accessId, config.AccessKeyId, config.accessKeyId),
        success_action_status: firstNonEmpty(config.success_action_status, config.successActionStatus, "200"),
        callback: config.callback,
        "x-oss-security-token": firstNonEmpty(config.securityToken, config.SecurityToken, config.token, config.stsToken)
      };

  Object.entries(fieldMap).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") form.append(key, value);
  });

  const extraFields = config.formData || config.form || config.fields;
  if (extraFields && typeof extraFields === "object") {
    Object.entries(extraFields).forEach(([key, value]) => {
      if (!form.has(key) && value !== undefined && value !== null) form.append(key, value);
    });
  }

  form.append("file", new Blob([buffer], { type: contentType || "application/octet-stream" }), fileName);
  return form;
}

function joinUrl(base, value) {
  const baseText = String(base || "").replace(/\/+$/, "");
  const pathText = String(value || "").replace(/^\/+/, "");
  return pathText ? `${baseText}/${pathText}` : baseText;
}

function extractUploadedUrl(payload, fallbackHost, objectKey) {
  const data = getPayloadData(payload) || payload || {};
  if (typeof data === "string" && (/^https?:\/\//i.test(data) || data.startsWith("//"))) {
    return data.startsWith("//") ? `https:${data}` : data;
  }
  const url = firstNonEmpty(
    data.fileUrl,
    data.url,
    data.imageUrl,
    data.imgUrl,
    data.path,
    data.fullPath,
    data.objectUrl,
    data.Location,
    data.location
  );
  if (url && (/^https?:\/\//i.test(String(url)) || String(url).startsWith("//"))) {
    return String(url).startsWith("//") ? `https:${url}` : String(url);
  }
  const publicHost = firstNonEmpty(data.qnDomain, data.qiniuDomain, data.publicDomain, data.cdnDomain);
  return (publicHost || fallbackHost) && objectKey ? joinUrl(publicHost || fallbackHost, objectKey) : "";
}

async function handleOssVerify(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { success: false, message: "Method not allowed" });
    return;
  }

  const startedAt = Date.now();
  try {
    const body = await readBody(req);
    const payload = body.length ? JSON.parse(body.toString("utf8")) : {};
    const rawUrl = String(payload.url || "").trim();
    if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
      sendJson(res, 400, { success: false, message: "缺少有效的图片外网地址", warmed: false, url: "" });
      return;
    }

    try {
      await assertSafeExternalTarget(rawUrl);
    } catch (error) {
      sendJson(res, 400, {
        success: false,
        warmed: false,
        url: "",
        message: error.message || "非法图片地址"
      });
      return;
    }

    const warmed = await warmUpOssPublicUrl(rawUrl);
    const ok = Boolean(rawUrl) && warmed;
    const finalUrl = ok ? toWeChatCompatibleOssUrl(rawUrl) : "";
    const verifyElapsedMs = Date.now() - startedAt;
    const status = ok ? 200 : 502;

    captureApi({
      at: new Date().toISOString(),
      method: req.method,
      url: req.url,
      target: String(payload.endpointHost || rawUrl),
      status,
      requestBody: JSON.stringify({
        source: String(payload.source || "browser_direct"),
        objectKey: String(payload.objectKey || ""),
        bytes: Number(payload.bytes || 0),
        clientElapsedMs: Number(payload.elapsedMs || 0),
        verifyElapsedMs,
        warmed,
        url: finalUrl
      }),
      responseContentType: "application/json",
      responseBody: ""
    });

    sendJson(res, status, {
      success: ok,
      warmed,
      url: finalUrl,
      httpsUrl: rawUrl,
      message: ok ? "" : "图片已上传，但外网地址暂不可读取，未提交给客户",
      retryable: !ok,
      elapsedMs: verifyElapsedMs
    });
  } catch (error) {
    const verifyElapsedMs = Date.now() - startedAt;
    sendJson(res, 400, {
      success: false,
      warmed: false,
      url: "",
      message: error.message || "校验图片地址失败",
      retryable: false,
      elapsedMs: verifyElapsedMs
    });
  }
}

async function handleOssUpload(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { success: false, message: "Method not allowed" });
    return;
  }

  const startedAt = Date.now();
  let stage = "read_request";
  let endpoint = "";
  let uploadBytes = 0;
  try {
    const body = await readBody(req);
    stage = "parse_request";
    const payload = body.length ? JSON.parse(body.toString("utf8")) : {};
    const config = payload.config && typeof payload.config === "object" ? payload.config : {};
    const fileName = String(payload.fileName || `upload-${Date.now()}`);
    const contentType = String(payload.contentType || "application/octet-stream");
    const base64 = String(payload.base64 || "").replace(/^data:[^;]+;base64,/, "");
    if (!base64) {
      sendJson(res, 400, { success: false, message: "File payload is empty" });
      return;
    }

    const buffer = Buffer.from(base64, "base64");
    uploadBytes = buffer.length;
    endpoint = extractUploadEndpoint(config);
    if (!endpoint) {
      sendJson(res, 400, { success: false, message: "OSS upload endpoint is missing", config: summarizeUploadConfig(config) });
      return;
    }

    const objectKey = payload.objectKey || buildOssObjectKey(config, fileName || createOssUploadFileName(fileName, contentType));
    const publicHost = firstNonEmpty(config.qnDomain, config.qiniuDomain, endpoint);
    const candidatePublicUrl = publicHost && objectKey ? joinUrl(publicHost, objectKey) : "";
    stage = "upload_upstream";
    const upstream = await uploadOssWithFailover({
      primaryEndpoint: endpoint,
      config,
      objectKey,
      fileName,
      contentType,
      buffer,
      totalTimeoutMs: CHAT_IMAGE_UPLOAD_BUDGET_MS,
      attemptTimeoutMs: CHAT_IMAGE_UPLOAD_ATTEMPT_MS,
      verifyExistingUrl: candidatePublicUrl
        ? (_, timeoutMs) => verifyExistingImageUrl(candidatePublicUrl, timeoutMs)
        : null
    });
    stage = "read_upstream_response";
    const text = String(upstream.text || "");
    const usedEndpoint = upstream.endpoint || endpoint;
    const parsed = parseMaybeJson(text);
    const rawUrl = extractUploadedUrl(parsed, publicHost, objectKey);
    let warmed = Boolean(upstream.publicUrlVerified);
    if (upstream.ok && rawUrl && !warmed) {
      stage = "warmup_cdn";
      warmed = await warmUpOssPublicUrl(rawUrl);
    }
    const ok = upstream.ok && Boolean(rawUrl) && warmed;
    const url = ok ? toWeChatCompatibleOssUrl(rawUrl) : "";
    const responseStatus = ok ? 200 : 502;
    const elapsedMs = Date.now() - startedAt;

    captureApi({
      at: new Date().toISOString(),
      method: req.method,
      url: req.url,
      target: usedEndpoint,
      status: responseStatus,
      requestBody: JSON.stringify({
        fileName,
        contentType,
        bytes: buffer.length,
        stage,
        elapsedMs,
        upstreamStatus: upstream.status,
        objectKey,
        warmed,
        url,
        attempts: upstream.attempts || [],
        config: summarizeUploadConfig(config)
      }),
      responseContentType: String(upstream.headers?.["content-type"] || ""),
      responseBody: trimCaptureText(text, 1200)
    });

    sendJson(res, responseStatus, {
      success: ok,
      status: upstream.status,
      message: ok ? "" : upstream.ok ? "图片已上传，但外网地址暂不可读取，未提交给客户" : describeOssUploadFailure(upstream.status, text),
      retryable: !ok && (upstream.ok || upstream.retryable === true),
      url,
      httpsUrl: rawUrl,
      warmed,
      objectKey,
      bytes: buffer.length,
      elapsedMs,
      endpointHost: getUploadEndpointHost(usedEndpoint),
      attempts: upstream.attempts || [],
      response: trimCaptureText(text, 1200)
    });
  } catch (error) {
    const timedOut = /timed?\s*out|timeout/i.test(String(error.message || error));
    const elapsedMs = Date.now() - startedAt;
    captureApi({
      at: new Date().toISOString(),
      method: req.method,
      url: req.url,
      target: endpoint || "/local/oss-upload",
      status: timedOut ? 504 : 502,
      requestBody: JSON.stringify({ stage, bytes: uploadBytes, elapsedMs, endpointHost: getUploadEndpointHost(endpoint), attempts: error.attempts || [] }),
      error: error.message
    });
    sendJson(res, timedOut ? 504 : 502, {
      success: false,
      message: timedOut ? "图片上传超时" : "图片上传代理失败",
      error: error.message,
      stage,
      bytes: uploadBytes,
      elapsedMs,
      endpointHost: getUploadEndpointHost(endpoint),
      retryable: true
    });
  }
}

function describeOssUploadFailure(status, text) {
  if (status === 451 && /arrears|recharge/i.test(text)) {
    return "图片存储服务欠费，请联系悠聊服务商恢复该账号的存储服务";
  }
  return `图片存储服务拒绝上传（HTTP ${status}）`;
}

function parseMaybeJson(text) {
  if (!text) return "";
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function getMessage(payload, seen = null) {
  if (!payload) return "";
  if (typeof payload === "string") return payload.trim();
  if (typeof payload !== "object") return "";
  const visited = seen || new Set();
  if (visited.has(payload)) return "";
  visited.add(payload);

  for (const key of ["message", "msg", "error_msg", "detail"]) {
    const val = payload[key];
    if (typeof val === "string" && val.trim()) return val.trim();
    if (val && typeof val === "object") {
      const nested = getMessage(val, visited);
      if (nested) return nested;
    }
  }
  if (payload.error) {
    if (typeof payload.error === "string" && payload.error.trim()) return payload.error.trim();
    if (typeof payload.error === "object") {
      const nested = getMessage(payload.error, visited);
      if (nested) return nested;
      try {
        const serialized = JSON.stringify(payload.error);
        if (serialized && serialized !== "{}" && serialized !== "[]") return serialized.slice(0, 180);
      } catch {
        // Ignore serialization failure.
      }
    }
  }
  if (payload.data && typeof payload.data === "object") {
    for (const key of ["msg", "message", "error_msg", "detail", "error"]) {
      const nested = getMessage(payload.data[key], visited);
      if (nested) return nested;
    }
  }
  return "";
}

function parseRequestPayload(buffer, req) {
  const text = Buffer.isBuffer(buffer) ? buffer.toString("utf8") : String(buffer || "");
  const contentType = String(req.headers["content-type"] || "");
  if (!text) return {};
  if (contentType.includes("application/json")) {
    const parsed = parseMaybeJson(text);
    return parsed && typeof parsed === "object" ? parsed : {};
  }
  const params = new URLSearchParams(text);
  return Object.fromEntries(params.entries());
}

const MAX_REQUEST_BODY_BYTES = 32 * 1024 * 1024; // 32MB 上限，防止超大 POST 撑爆内存

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_REQUEST_BODY_BYTES) {
        reject(new Error("Request body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function decodeHtmlEntities(value = "") {
  return String(value)
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

function extractMetaContent(html, ...names) {
  for (const name of names) {
    const escaped = String(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const propertyRegex = new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']*)["'][^>]*>`, "i");
    const reverseRegex = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`, "i");
    const match = html.match(propertyRegex) || html.match(reverseRegex);
    if (match?.[1]) return decodeHtmlEntities(match[1].trim());
  }
  return "";
}

function extractTitle(html) {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "";
  return decodeHtmlEntities(title.replace(/\s+/g, " ").trim());
}

function absolutizeUrl(baseUrl, value) {
  const text = String(value || "").trim();
  if (!text) return "";
  try {
    return new URL(text, baseUrl).toString();
  } catch {
    return "";
  }
}

// True for loopback / private / link-local / CGNAT / multicast / reserved IPs —
// the addresses an SSRF payload would use to reach internal services or the
// cloud metadata endpoint (169.254.169.254).
function isPrivateOrReservedIp(ip) {
  let addr = String(ip || "").trim().toLowerCase();
  if (!addr) return true;
  const mapped = addr.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  if (mapped) addr = mapped[1];
  if (net.isIPv4(addr)) {
    const p = addr.split(".").map(Number);
    if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
    const [a, b] = p;
    if (a === 0 || a === 10 || a === 127) return true;          // this-host / private / loopback
    if (a === 169 && b === 254) return true;                    // link-local incl. metadata
    if (a === 172 && b >= 16 && b <= 31) return true;           // private
    if (a === 192 && b === 168) return true;                    // private
    if (a === 100 && b >= 64 && b <= 127) return true;          // CGNAT
    if (a >= 224) return true;                                  // multicast + reserved
    return false;
  }
  if (net.isIPv6(addr)) {
    if (addr === "::1" || addr === "::") return true;           // loopback / unspecified
    if (/^f[cd]/.test(addr)) return true;                       // unique-local fc00::/7
    if (/^fe[89ab]/.test(addr)) return true;                    // link-local fe80::/10
    return false;
  }
  return true; // not a recognizable IP literal -> treat as unsafe
}

// Reject a fetch target that points at an internal address before we ever
// connect. Resolves DNS names so `http://name-that-resolves-to-127.0.0.1/`
// is caught too. Allowlisted hosts (trusted backend) bypass the IP check.
async function assertSafeExternalTarget(rawUrl) {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Blocked non-http(s) target: ${parsed.protocol}`);
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (MEDIA_PROXY_ALLOW_HOSTS.has(host)) return parsed;
  let addresses;
  if (net.isIP(host)) {
    addresses = [host];
  } else {
    let looked;
    try {
      looked = await dns.lookup(host, { all: true });
    } catch {
      throw new Error(`DNS resolution failed for ${host}`);
    }
    addresses = looked.map((entry) => entry.address);
  }
  if (!addresses.length) throw new Error(`No address resolved for ${host}`);
  for (const address of addresses) {
    if (isPrivateOrReservedIp(address)) {
      throw new Error(`Blocked internal address: ${host} -> ${address}`);
    }
  }
  return parsed;
}

// Fetch that validates every hop against SSRF rules. Redirects are followed
// manually so a public URL cannot 30x-bounce us onto an internal address.
async function safeSsrfFetch(rawUrl, options = {}, timeoutMs = MEDIA_PROXY_TIMEOUT_MS, label = "safe fetch", maxRedirects = 5) {
  let currentUrl = String(rawUrl);
  for (let hop = 0; hop <= maxRedirects; hop++) {
    await assertSafeExternalTarget(currentUrl);
    const response = await fetchWithTimeout(currentUrl, { ...options, redirect: "manual" }, timeoutMs, label);
    if (response.status >= 300 && response.status < 400 && response.headers.get("location")) {
      const next = new URL(response.headers.get("location"), currentUrl).toString();
      if (response.body && typeof response.body.cancel === "function") {
        try { await response.body.cancel(); } catch { /* ignore */ }
      }
      currentUrl = next;
      continue;
    }
    return response;
  }
  throw new Error("Too many redirects");
}

function normalizePreviewUrl(value) {
  const text = String(value || "").trim();
  if (!/^https?:\/\//i.test(text)) return "";
  try {
    const parsed = new URL(text);
    if (!["http:", "https:"].includes(parsed.protocol)) return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

function isVideoContentType(value) {
  return /^video\//i.test(String(value || ""));
}

function isVideoFileUrl(value) {
  try {
    return DIRECT_VIDEO_EXTENSIONS.test(new URL(value).pathname);
  } catch {
    return false;
  }
}

async function readLimitedResponse(response, limit = MAX_LINK_PREVIEW_BYTES) {
  const reader = response.body?.getReader?.();
  if (!reader) return await response.text();
  const chunks = [];
  let total = 0;
  while (total < limit) {
    const { value, done } = await reader.read();
    if (done) break;
    if (!value) continue;
    const slice = value.slice(0, Math.max(0, limit - total));
    chunks.push(Buffer.from(slice));
    total += slice.length;
    if (slice.length < value.length) break;
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function handleLinkPreview(req, res) {
  if (req.method !== "GET") {
    sendJson(res, 405, { success: false, message: "Method not allowed" });
    return;
  }

  const parsed = new URL(req.url, `http://localhost:${PORT}`);
  const url = normalizePreviewUrl(parsed.searchParams.get("url"));
  if (!url) {
    sendJson(res, 400, { success: false, message: "Invalid preview URL" });
    return;
  }

  try {
    const upstream = await safeSsrfFetch(url, {
      method: "GET",
      headers: {
        "User-Agent": "Mozilla/5.0 YouChat-Web-LinkPreview/1.0",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
      }
    }, 8000, "link preview");
    const contentType = upstream.headers.get("content-type") || "";
    if (isVideoContentType(contentType) || isVideoFileUrl(upstream.url || url)) {
      const finalUrl = upstream.url || url;
      sendJson(res, 200, {
        success: true,
        data: {
          url,
          finalUrl,
          title: path.basename(new URL(finalUrl).pathname) || new URL(finalUrl).hostname,
          description: contentType || "video",
          siteName: new URL(finalUrl).hostname,
          video: finalUrl,
          videoType: contentType || "video",
          contentType,
          loaded: true
        }
      });
      return;
    }

    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      const finalUrl = upstream.url || url;
      sendJson(res, 200, {
        success: true,
        data: {
          url,
          finalUrl,
          title: path.basename(new URL(finalUrl).pathname) || new URL(finalUrl).hostname,
          description: contentType || "",
          siteName: new URL(finalUrl).hostname,
          contentType,
          loaded: true
        }
      });
      return;
    }

    const html = await readLimitedResponse(upstream);
    const finalUrl = upstream.url || url;
    const image = extractMetaContent(html, "og:image", "twitter:image", "image");
    const video = extractMetaContent(html, "og:video:secure_url", "og:video:url", "og:video", "twitter:player:stream");
    const player = extractMetaContent(html, "twitter:player", "og:video:iframe");
    const videoType = extractMetaContent(html, "og:video:type", "twitter:player:stream:content_type");
    sendJson(res, 200, {
      success: true,
      data: {
        url,
        finalUrl,
        title: extractMetaContent(html, "og:title", "twitter:title") || extractTitle(html) || new URL(finalUrl).hostname,
        description: extractMetaContent(html, "og:description", "twitter:description", "description"),
        siteName: extractMetaContent(html, "og:site_name", "application-name") || new URL(finalUrl).hostname,
        image: absolutizeUrl(finalUrl, image),
        video: absolutizeUrl(finalUrl, video),
        player: absolutizeUrl(finalUrl, player),
        videoType,
        status: upstream.status,
        contentType,
        loaded: true
      }
    });
  } catch (error) {
    sendJson(res, 502, {
      success: false,
      message: "Link preview request failed",
      url,
      error: error.message
    });
  }
}

async function handleMediaProxy(req, res) {
  if (req.method !== "GET") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method not allowed");
    return;
  }

  const parsed = new URL(req.url, `http://localhost:${PORT}`);
  const url = normalizePreviewUrl(parsed.searchParams.get("url"));
  if (!url) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Invalid media URL");
    return;
  }

  try {
    const upstream = await safeSsrfFetch(url, {
      method: "GET",
      headers: {
        "User-Agent": "Mozilla/5.0 YouChat-Web-MediaProxy/1.0",
        Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,video/*,*/*;q=0.8"
      }
    }, MEDIA_PROXY_TIMEOUT_MS, "media proxy");

    if (!upstream.ok) {
      res.writeHead(upstream.status, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(`Upstream media returned ${upstream.status}`);
      return;
    }

    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    const lowerType = contentType.toLowerCase();
    const finalUrl = upstream.url || url;
    const finalPath = new URL(finalUrl).pathname;
    const allowedType = lowerType.startsWith("image/")
      || lowerType.startsWith("video/")
      || lowerType.includes("octet-stream")
      || /\.(png|jpe?g|gif|webp|avif|svg|bmp|ico|mp4|webm|ogg|ogv|mov|m4v|m3u8)$/i.test(finalPath);
    if (!allowedType) {
      res.writeHead(415, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(`Unsupported media type: ${contentType}`);
      return;
    }

    const headers = {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff"
    };
    const contentLength = upstream.headers.get("content-length");
    if (contentLength) headers["Content-Length"] = contentLength;
    res.writeHead(200, headers);
    if (upstream.body) {
      const upstreamStream = Readable.fromWeb(upstream.body);
      upstreamStream.on("error", (streamError) => {
        console.warn(`Media proxy stream error: ${streamError.message}`);
        res.destroy();
      });
      res.on("close", () => upstreamStream.destroy());
      upstreamStream.pipe(res);
    } else {
      res.end(Buffer.from(await upstream.arrayBuffer()));
    }
  } catch (error) {
    res.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`Media proxy failed: ${error.message}`);
  }
}

function normalizeApiBase(value) {
  const raw = String(value || DEFAULT_API_BASE).trim().replace(/\/+$/, "");
  if (!raw) return DEFAULT_API_BASE;
  return (/^https?:\/\//i.test(raw) ? raw : `http://${raw}`).replace(/\/+$/, "");
}

function getContainerReachableApiBase(apiBase) {
  const normalized = normalizeApiBase(apiBase);
  const explicit = normalizeOptionalApiBase(CONTAINER_API_BASE);
  if (explicit) return explicit;
  if (!IS_CONTAINER_RUNTIME || !CONTAINER_HOST_GATEWAY) return normalized;

  try {
    const url = new URL(normalized);
    if (shouldUseContainerHostGateway(url)) {
      url.hostname = CONTAINER_HOST_GATEWAY;
      return url.toString().replace(/\/+$/, "");
    }
  } catch {
    // Keep the original base if it cannot be parsed.
  }
  return normalized;
}

function normalizeOptionalApiBase(value) {
  const raw = String(value || "").trim();
  return raw ? normalizeApiBase(raw) : "";
}

function shouldUseContainerHostGateway(url) {
  const host = String(url.hostname || "").toLowerCase();
  if (!host || host === "localhost" || host === "127.0.0.1" || host === CONTAINER_HOST_GATEWAY.toLowerCase()) {
    return false;
  }
  if (/^(10|172\.(1[6-9]|2\d|3[0-1])|192\.168)\./.test(host)) return true;
  return false;
}

function getApiBaseCandidates(apiBase) {
  const normalized = normalizeApiBase(apiBase);
  const reachable = getContainerReachableApiBase(normalized);
  return [...new Set([reachable, normalized].filter(Boolean))];
}

function getSignalRBaseUrl(apiBase) {
  try {
    const url = new URL(normalizeApiBase(apiBase));
    const apiPath = url.pathname.replace(/\/+$/, "");
    if (apiPath.toLowerCase().endsWith("/api")) {
      url.pathname = apiPath.slice(0, -4) || "/";
    }
    url.search = "";
    url.hash = "";
    return url.toString().replace(/\/+$/, "");
  } catch {
    return normalizeApiBase(apiBase).replace(/\/api\/?$/i, "").replace(/\/+$/, "");
  }
}

function buildSignalRHubUrl(apiBase, accountId) {
  const userName = encodeURIComponent(String(accountId || "").trim());
  return `${getSignalRBaseUrl(apiBase)}/chathub?mode=client&userName=${userName}`;
}

function withTimeout(promise, timeoutMs, label) {
  let timer = null;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s`)), timeoutMs);
    })
  ]).finally(() => clearTimeout(timer));
}

function getSignalRConnectionKey(apiBase, accountId) {
  return `${getSignalRBaseUrl(apiBase)}::${String(accountId || "").trim()}`;
}

async function registerSignalRClient(connection, apiBase, accountId, options = {}) {
  const normalizedAccountId = signalRPolicy.normalizeAccountId(accountId);
  if (!normalizedAccountId) throw new Error("SignalR requires a positive Int32 customer-service account ID");
  const key = getSignalRConnectionKey(apiBase, normalizedAccountId);
  const isReconnect = Boolean(options.isReconnect);
  const registerResult = await connection.invoke("RegisterUser", normalizedAccountId, false, isReconnect, 0);
  const recovery = {
    syncClientState: null,
    ensureRejoinGroup: null,
    warnings: []
  };

  try {
    recovery.syncClientState = await connection.invoke("SyncClientState", normalizedAccountId, false);
  } catch (error) {
    recovery.warnings.push(`SyncClientState: ${error.message}`);
  }

  try {
    recovery.ensureRejoinGroup = await connection.invoke("EnsureRejoinGroup", normalizedAccountId, 0);
  } catch (error) {
    recovery.warnings.push(`EnsureRejoinGroup: ${error.message}`);
  }

  const registeredAt = Date.now();
  const cached = signalRHubConnections.get(key);
  if (cached?.connection === connection) {
    cached.lastRegisteredAt = registeredAt;
    cached.lastRegistrationError = "";
    cached.lastRegistrationReason = options.reason || (isReconnect ? "reconnected" : "online");
    cached.lastRegistrationRecovery = recovery;
  }

  return {
    registerResult,
    registeredAt,
    reason: options.reason || (isReconnect ? "reconnected" : "online"),
    recovery
  };
}

async function ensureServerSignalRConnection(apiBase, accountId) {
  const normalizedAccountId = signalRPolicy.normalizeAccountId(accountId);
  if (!normalizedAccountId) throw new Error("SignalR accountId is required");

  const key = getSignalRConnectionKey(apiBase, normalizedAccountId);
  const cached = signalRHubConnections.get(key);
  if (cached?.connection?.state === signalR.HubConnectionState.Connected) {
    cached.lastUsedAt = Date.now();
    return cached.connection;
  }
  if (cached?.connecting) return cached.connecting;

  const hubUrl = buildSignalRHubUrl(apiBase, normalizedAccountId);
  const connecting = (async () => {
    if (cached?.connection && cached.connection.state !== signalR.HubConnectionState.Disconnected) {
      try {
        await cached.connection.stop();
      } catch (error) {
        console.warn(`SignalR bridge stop before reconnect failed: ${error.message}`);
      }
    }

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl)
      .withKeepAliveInterval(SIGNALR_KEEP_ALIVE_MS)
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    const notices = { total: 0, counts: {}, lastAt: "", lastName: "" };
    signalRPolicy.observe(connection, (name) => {
      notices.total += 1;
      notices.counts[name] = (notices.counts[name] || 0) + 1;
      notices.lastAt = new Date().toISOString();
      notices.lastName = name;
      if (["msgNotice", "allMsgNotice", "timeoutNotice", "accessIn", "msgShutDown", "unBound"].includes(name)) contactPager.invalidate();
      if (["msgNotice", "allMsgNotice", "timeoutNotice", "unBound"].includes(name)) {
        scheduleTaobaoBindGuardScan(`signalr:${name}`);
      }
      sessionHub.broadcast(key, "hub_notice", {
        type: name,
        at: notices.lastAt,
        accountId: normalizedAccountId
      });
    });

    connection.onclose((error) => {
      const current = signalRHubConnections.get(key);
      if (current?.connection === connection) {
        signalRHubConnections.delete(key);
      }
      if (error) console.warn(`SignalR bridge closed: ${error.message}`);
    });

    connection.onreconnected(async () => {
      try {
        await registerSignalRClient(connection, apiBase, normalizedAccountId, {
          isReconnect: true,
          reason: "transport-reconnected"
        });
      } catch (error) {
        const current = signalRHubConnections.get(key);
        if (current?.connection === connection) current.lastRegistrationError = error.message;
        console.warn(`SignalR bridge re-registration failed: ${error.message}`);
      }
    });

    await withTimeout(connection.start(), SIGNALR_START_TIMEOUT_MS, "SignalR bridge start");
    signalRHubConnections.set(key, {
      connection,
      connecting: null,
      hubUrl,
      accountId: normalizedAccountId,
      lastUsedAt: Date.now(),
      lastRegisteredAt: 0,
      lastRegistrationError: "",
      notices
    });
    await registerSignalRClient(connection, apiBase, normalizedAccountId, {
      isReconnect: false,
      reason: "connection-started"
    });
    return connection;
  })();

  signalRHubConnections.set(key, {
    connection: cached?.connection || null,
    connecting,
    hubUrl,
    accountId: normalizedAccountId,
    lastUsedAt: Date.now()
  });

  try {
    return await connecting;
  } catch (error) {
    signalRHubConnections.delete(key);
    throw error;
  }
}

function getSignalRConnectionStatus(apiBase, accountId, connection = null) {
  const normalizedAccountId = String(accountId || "").trim();
  const key = getSignalRConnectionKey(apiBase, normalizedAccountId);
  const cached = signalRHubConnections.get(key);
  const activeConnection = connection || cached?.connection || null;
  return {
    state: activeConnection?.state || "Disconnected",
    hubUrl: cached?.hubUrl || buildSignalRHubUrl(apiBase, normalizedAccountId),
    lastUsedAt: cached?.lastUsedAt ? new Date(cached.lastUsedAt).toISOString() : "",
    lastRegisteredAt: cached?.lastRegisteredAt ? new Date(cached.lastRegisteredAt).toISOString() : "",
    lastRegistrationReason: cached?.lastRegistrationReason || "",
    lastRegistrationRecovery: cached?.lastRegistrationRecovery || null,
    lastRegistrationError: cached?.lastRegistrationError || "",
    notices: cached?.notices || null
  };
}

async function handleSignalROnline(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { success: false, message: "Method not allowed" });
    return;
  }

  const body = await readBody(req);
  const payload = parseRequestPayload(body, req);
  const apiBase = normalizeApiBase(payload.apiBase || DEFAULT_API_BASE);
  const accountId = signalRPolicy.normalizeAccountId(payload.accountId);
  const clientId = String(payload.clientId || req.headers["x-youchat-client-id"] || "").trim() || `legacy-${Date.now()}`;
  const deviceLabel = String(payload.deviceLabel || "Web 工作台").trim().slice(0, 64);

  if (!accountId) {
    sendJson(res, 400, { success: false, message: "SignalR requires a positive Int32 customer-service account ID" });
    return;
  }

  const attempts = [];
  for (const candidateBase of getApiBaseCandidates(apiBase)) {
    try {
      const connection = await ensureServerSignalRConnection(candidateBase, accountId);
      const key = getSignalRConnectionKey(candidateBase, accountId);
      const cached = signalRHubConnections.get(key);
      const registrationAge = Date.now() - Number(cached?.lastRegisteredAt || 0);
      if (registrationAge >= SIGNALR_REGISTRATION_REFRESH_MS || payload.forceRegister) {
        await sessionHub.runLockedRegistration(key, async () => {
          const latestCached = signalRHubConnections.get(key);
          const latestAge = Date.now() - Number(latestCached?.lastRegisteredAt || 0);
          if (latestAge >= SIGNALR_REGISTRATION_REFRESH_MS || payload.forceRegister) {
            await registerSignalRClient(connection, candidateBase, accountId, {
              isReconnect: true,
              reason: "online-refresh"
            });
          }
        });
      }
      const lease = sessionHub.touchLease(key, {
        clientId,
        deviceLabel,
        accountId,
        signalRBase: getSignalRBaseUrl(candidateBase)
      });
      const status = getSignalRConnectionStatus(candidateBase, accountId, connection);
      sendJson(res, 200, {
        success: true,
        source: "node-signalr-online",
        apiBase,
        resolvedApiBase: candidateBase,
        hubUrl: status.hubUrl,
        accountId,
        clientId: lease.clientId,
        activeClients: lease.activeClients,
        devices: lease.devices,
        state: status.state,
        lastUsedAt: status.lastUsedAt,
        lastRegisteredAt: status.lastRegisteredAt,
        lastRegistrationReason: status.lastRegistrationReason,
        registrationRecovery: status.lastRegistrationRecovery,
        lastRegistrationError: status.lastRegistrationError,
        notices: status.notices,
        failedAttempts: attempts
      });
      return;
    } catch (error) {
      attempts.push({
        apiBase: candidateBase,
        hubUrl: buildSignalRHubUrl(candidateBase, accountId),
        error: error.message
      });
    }
  }

  sendJson(res, 502, {
    success: false,
    message: "SignalR online registration failed",
    error: attempts.map((item) => `${item.apiBase}: ${item.error}`).join("; "),
    apiBase,
    hubUrl: buildSignalRHubUrl(apiBase, accountId),
    accountId,
    attempts
  });
}

async function handleSignalROffline(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { success: false, message: "Method not allowed" });
    return;
  }

  const body = await readBody(req);
  const payload = parseRequestPayload(body, req);
  const apiBase = normalizeApiBase(payload.apiBase || DEFAULT_API_BASE);
  const accountId = signalRPolicy.normalizeAccountId(payload.accountId);
  const clientId = String(payload.clientId || req.headers["x-youchat-client-id"] || "").trim();
  const forceGlobal = Boolean(payload.forceGlobal);

  if (!accountId) {
    sendJson(res, 400, { success: false, message: "SignalR accountId is required" });
    return;
  }

  const closed = [];
  const attempts = [];
  let remainingTotal = 0;
  let remainingDevices = [];
  let detachedOnly = false;

  for (const candidateBase of getApiBaseCandidates(apiBase)) {
    const key = getSignalRConnectionKey(candidateBase, accountId);
    const leaseInfo = clientId && !forceGlobal
      ? sessionHub.removeLease(key, clientId)
      : { removed: false, remainingClients: sessionHub.getClientCount(key), devices: sessionHub.listDevices(key) };

    if (!forceGlobal && leaseInfo.remainingClients > 0) {
      detachedOnly = true;
      remainingTotal = Math.max(remainingTotal, leaseInfo.remainingClients);
      remainingDevices = leaseInfo.devices;
      closed.push({ apiBase: candidateBase, state: "detached", remainingClients: leaseInfo.remainingClients });
      continue;
    }

    if (forceGlobal) sessionHub.clearHubLeases(key);
    const cached = signalRHubConnections.get(key);
    const connection = cached?.connection;
    if (!connection) {
      closed.push({ apiBase: candidateBase, state: "missing" });
      continue;
    }

    try {
      if (connection.state === signalR.HubConnectionState.Connected) {
        await withTimeout(
          connection.invoke("UnRegisterUser", accountId),
          SIGNALR_START_TIMEOUT_MS,
          "SignalR UnRegisterUser"
        );
      }
      if (connection.state !== signalR.HubConnectionState.Disconnected) {
        await connection.stop();
      }
      signalRHubConnections.delete(key);
      closed.push({ apiBase: candidateBase, state: "closed" });
    } catch (error) {
      signalRHubConnections.delete(key);
      attempts.push({
        apiBase: candidateBase,
        hubUrl: buildSignalRHubUrl(candidateBase, accountId),
        error: error.message
      });
    }
  }

  if (attempts.length && !closed.some((item) => item.state === "closed" || item.state === "detached")) {
    sendJson(res, 502, {
      success: false,
      message: "SignalR offline unregister failed",
      error: attempts.map((item) => `${item.apiBase}: ${item.error}`).join("; "),
      apiBase,
      accountId,
      attempts
    });
    return;
  }

  sendJson(res, 200, {
    success: true,
    source: "node-signalr-offline",
    apiBase,
    accountId,
    detachedOnly,
    remainingClients: remainingTotal,
    devices: remainingDevices,
    closed,
    failedAttempts: attempts
  });
}

async function handleSignalRConsume(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { success: false, message: "Method not allowed" });
    return;
  }

  const body = await readBody(req);
  const payload = parseRequestPayload(body, req);
  const apiBase = normalizeApiBase(payload.apiBase || DEFAULT_API_BASE);
  const accountId = signalRPolicy.normalizeAccountId(payload.accountId);
  const contactId = Number(payload.contactId || 0);
  const msgId = Number(payload.msgId || 0);
  const byClientId = String(payload.clientId || req.headers["x-youchat-client-id"] || "").trim();

  if (!accountId) {
    sendJson(res, 400, { success: false, message: "SignalR accountId is required" });
    return;
  }
  if (!Number.isFinite(contactId)) {
    sendJson(res, 400, { success: false, message: "SignalR contactId is invalid" });
    return;
  }

  const attempts = [];
  for (const candidateBase of getApiBaseCandidates(apiBase)) {
    try {
      const connection = await ensureServerSignalRConnection(candidateBase, accountId);
      await withTimeout(
        connection.invoke("ConsumeMessage", contactId, Number.isFinite(msgId) ? msgId : 0),
        SIGNALR_START_TIMEOUT_MS,
        "SignalR ConsumeMessage"
      );
      const key = getSignalRConnectionKey(candidateBase, accountId);
      const cached = signalRHubConnections.get(key);
      if (cached) cached.lastUsedAt = Date.now();
      sessionHub.broadcast(key, "contact_read", {
        contactId,
        msgId: Number.isFinite(msgId) ? msgId : 0,
        byClientId,
        at: new Date().toISOString()
      });
      sendJson(res, 200, {
        success: true,
        source: "node-signalr",
        apiBase,
        resolvedApiBase: candidateBase,
        hubUrl: buildSignalRHubUrl(candidateBase, accountId),
        accountId,
        contactId,
        msgId: Number.isFinite(msgId) ? msgId : 0,
        failedAttempts: attempts
      });
      return;
    } catch (error) {
      attempts.push({
        apiBase: candidateBase,
        hubUrl: buildSignalRHubUrl(candidateBase, accountId),
        error: error.message
      });
    }
  }

  sendJson(res, 502, {
    success: false,
    message: "SignalR ConsumeMessage failed",
    error: attempts.map((item) => `${item.apiBase}: ${item.error}`).join("; "),
    apiBase,
    hubUrl: buildSignalRHubUrl(apiBase, accountId),
    accountId,
    contactId,
    msgId: Number.isFinite(msgId) ? msgId : 0,
    attempts
  });
}

async function handleSseEvents(req, res) {
  if (req.method !== "GET") {
    sendJson(res, 405, { success: false, message: "Method not allowed" });
    return;
  }
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const accountId = signalRPolicy.normalizeAccountId(url.searchParams.get("accountId"));
  if (!accountId) {
    sendJson(res, 400, { success: false, message: "Valid Int32 accountId is required" });
    return;
  }
  const requestedBase = normalizeApiBase(url.searchParams.get("apiBase") || DEFAULT_API_BASE);
  const candidates = getApiBaseCandidates(requestedBase);
  const resolvedBase = candidates[0] || requestedBase;
  const key = getSignalRConnectionKey(resolvedBase, accountId);
  const clientId = String(url.searchParams.get("clientId") || "").trim();
  const deviceLabel = String(url.searchParams.get("deviceLabel") || "Web 工作台").trim();

  sessionHub.attachSse(key, req, res, {
    clientId,
    deviceLabel,
    accountId,
    signalRBase: getSignalRBaseUrl(resolvedBase)
  });

  ensureServerSignalRConnection(resolvedBase, accountId).catch(() => {});
}

function handleSessionStatus(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const accountId = signalRPolicy.normalizeAccountId(url.searchParams.get("accountId") || "2") || "2";
  const requestedBase = normalizeApiBase(url.searchParams.get("apiBase") || DEFAULT_API_BASE);
  const candidates = getApiBaseCandidates(requestedBase);
  let matchedDevices = [];
  let matchedSignalR = null;
  for (const candidateBase of candidates) {
    const key = getSignalRConnectionKey(candidateBase, accountId);
    const devices = sessionHub.listDevices(key);
    const status = getSignalRConnectionStatus(candidateBase, accountId);
    if (devices.length || status.state === "Connected") {
      matchedDevices = devices;
      matchedSignalR = status;
      break;
    }
    if (!matchedSignalR) matchedSignalR = status;
  }
  sendJson(res, 200, {
    success: true,
    accountId,
    activeClients: matchedDevices.length,
    devices: matchedDevices,
    signalr: matchedSignalR
  });
}

async function handleFocusState(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname === "/local/focus-state") {
    if (req.method !== "GET") {
      sendJson(res, 405, { success: false, message: "Method not allowed" });
      return;
    }
    const accountId = url.searchParams.get("accountId") || "default";
    sendJson(res, 200, {
      success: true,
      ...focusWatermarkStore.getAccountState(accountId)
    });
    return;
  }

  if (url.pathname === "/local/focus-state/ack") {
    if (req.method !== "POST") {
      sendJson(res, 405, { success: false, message: "Method not allowed" });
      return;
    }
    const body = await readBody(req);
    const payload = parseRequestPayload(body, req);
    const accountId = payload.accountId || "default";
    const byClientId = String(payload.clientId || req.headers["x-youchat-client-id"] || "").trim();

    if (Array.isArray(payload.items)) {
      const batch = focusWatermarkStore.ackBatch(accountId, payload.items);
      for (const item of batch.results) {
        if (!item.changed) continue;
        sessionHub.broadcastAll("focus_watermark", {
          accountId: item.accountId,
          contactId: item.contactId,
          watermark: item.watermark,
          byClientId,
          at: new Date().toISOString()
        });
      }
      sendJson(res, 200, {
        success: true,
        accountId: batch.accountId,
        changedCount: batch.changedCount,
        results: batch.results
      });
      return;
    }

    const contactId = String(payload.contactId || "").trim();
    if (!contactId) {
      sendJson(res, 400, { success: false, message: "contactId is required" });
      return;
    }
    const result = focusWatermarkStore.ackContact(accountId, contactId, {
      handledBeforeTime: payload.handledBeforeTime,
      seenKeys: payload.seenKeys,
      updatedAt: payload.updatedAt
    });
    if (result.changed) {
      sessionHub.broadcastAll("focus_watermark", {
        accountId: result.accountId,
        contactId: result.contactId,
        watermark: result.watermark,
        byClientId,
        at: new Date().toISOString()
      });
    }
    sendJson(res, 200, {
      success: true,
      ...result
    });
    return;
  }

  sendJson(res, 404, { success: false, message: "Focus state endpoint not found" });
}

function isAllowedApiTarget(value) {
  try {
    return API_TARGET_ALLOW_HOSTS.has(new URL(normalizeApiBase(value)).host.toLowerCase());
  } catch {
    return false;
  }
}

function getTargetBase(reqUrl) {
  const parsed = new URL(reqUrl, `http://localhost:${PORT}`);
  const requested = parsed.searchParams.get("__target");
  parsed.searchParams.delete("__target");
  // The client only ever sends its own configured apiBase here; anything not on
  // the allowlist is a forged forward-proxy attempt, so fall back to the default.
  let base = DEFAULT_API_BASE;
  if (requested) {
    if (BROWSER_API_BASE && normalizeApiBase(requested) === normalizeApiBase(BROWSER_API_BASE)) {
      base = DEFAULT_API_BASE;
    } else if (isAllowedApiTarget(requested)) {
      base = requested;
    } else {
      console.warn(`Rejected /api __target not on allowlist: ${requested}`);
    }
  }
  return { base: base.replace(/\/+$/, ""), search: parsed.search };
}

const PROXY_STRIPPED_REQUEST_HEADERS = new Set([
  "host",
  "connection",
  "content-length",
  "expect",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade"
]);

function sanitizeProxyRequestHeaders(requestHeaders) {
  const headers = { ...requestHeaders };
  if (headers["x-youchat-authorization"]) {
    headers.authorization = headers["x-youchat-authorization"];
  }
  delete headers["x-youchat-authorization"];
  Object.keys(headers).forEach((key) => {
    if (PROXY_STRIPPED_REQUEST_HEADERS.has(key.toLowerCase())) {
      delete headers[key];
    }
  });
  return headers;
}

function getAiChatCompletionsUrl(baseUrl) {
  const rawBase = String(baseUrl || DEFAULT_AI_BASE).trim().replace(/\/+$/, "");
  if (!rawBase) {
    throw new Error("AI base URL is empty");
  }
  const parsedBase = new URL(rawBase);
  if (/copilot\.tencent\.com$/i.test(parsedBase.hostname)) {
    if (/\/v2\/chat\/completions$/i.test(parsedBase.pathname)) return new URL(rawBase);
    if (/\/v2$/i.test(parsedBase.pathname)) return new URL(`${rawBase}/chat/completions`);
    return new URL(`${parsedBase.origin}/v2/chat/completions`);
  }
  if (/api\.deepseek\.com$/i.test(parsedBase.hostname)) {
    if (/\/v1\/chat\/completions$/i.test(parsedBase.pathname)) return new URL(`${parsedBase.origin}/chat/completions`);
    if (/\/chat\/completions$/i.test(parsedBase.pathname)) return new URL(rawBase);
    if (/\/v1$/i.test(parsedBase.pathname)) return new URL(`${parsedBase.origin}/chat/completions`);
    return new URL(`${rawBase}/chat/completions`);
  }
  if (/\/chat\/completions$/i.test(rawBase)) return new URL(rawBase);
  if (/\/v1$/i.test(rawBase)) return new URL(`${rawBase}/chat/completions`);
  return new URL(`${rawBase}/v1/chat/completions`);
}

function normalizeAiAuthType(value, targetUrl = "") {
  const normalized = String(value || "").trim().toLowerCase();
  if (["x-api-key", "x_api_key", "api-key", "apikey"].includes(normalized)) return "x-api-key";
  if (["bearer", "authorization", "authorization-bearer"].includes(normalized)) return "bearer";
  try {
    const hostname = new URL(String(targetUrl || DEFAULT_AI_BASE)).hostname;
    if (/codebuddy/i.test(hostname) || /copilot\.tencent\.com$/i.test(hostname)) return "x-api-key";
  } catch {
    // Ignore invalid target here. URL validation happens before proxying.
  }
  return "bearer";
}

function normalizeAiBaseUrlForModels(value = "") {
  const trimmed = String(value || "").trim();
  return trimmed ? trimmed.replace(/\/+$/, "") : "";
}

function getAiModelsUrl(baseUrl) {
  const rawBase = normalizeAiBaseUrlForModels(baseUrl || DEFAULT_AI_BASE);
  if (!rawBase) throw new Error("AI base URL is empty");
  const parsedBase = new URL(rawBase);
  if (/copilot\.tencent\.com$/i.test(parsedBase.hostname)) {
    if (/\/v2\/models$/i.test(parsedBase.pathname)) return new URL(rawBase);
    if (/\/v2$/i.test(parsedBase.pathname)) return new URL(`${rawBase}/models`);
    return new URL(`${parsedBase.origin}/v2/models`);
  }
  if (/api\.deepseek\.com$/i.test(parsedBase.hostname)) {
    if (/\/models$/i.test(parsedBase.pathname)) return new URL(rawBase);
    if (/\/v1$/i.test(parsedBase.pathname)) return new URL(`${parsedBase.origin}/models`);
    return new URL(`${parsedBase.origin}/models`);
  }
  if (/\/models$/i.test(rawBase)) return new URL(rawBase);
  if (/\/v1$/i.test(rawBase)) return new URL(`${rawBase}/models`);
  return new URL(`${rawBase}/v1/models`);
}

function getProviderPresetById(providerId = "") {
  const key = String(providerId || "").trim();
  const { presets } = getAiProvidersState();
  return (key && presets[key]) || null;
}

function findProviderByBaseUrl(baseUrl = "") {
  const normalized = normalizeAiBaseUrlForModels(baseUrl);
  if (!normalized) return null;
  const { presets } = getAiProvidersState();
  return Object.entries(presets).find(([, preset]) => (
    normalizeAiBaseUrlForModels(preset?.baseUrl) === normalized
  )) || null;
}

function getFallbackAiModels({ providerId = "", baseUrl = "" } = {}) {
  const preset = getProviderPresetById(providerId) || findProviderByBaseUrl(baseUrl)?.[1] || {};
  const options = Array.isArray(preset.modelOptions) ? preset.modelOptions : [];
  const deduped = [];
  options.forEach((item) => {
    const model = String(item || "").trim();
    if (model && !deduped.includes(model)) deduped.push(model);
  });
  if (!deduped.length && preset.model) deduped.push(String(preset.model));
  return deduped;
}

async function probeCodeBuddyModels({ apiKey, authType, baseUrl, providerId }) {
  const fallbackModels = getFallbackAiModels({ providerId, baseUrl });
  const target = getAiChatCompletionsUrl(baseUrl).toString();
  const models = [];
  const warnings = [];

  for (const model of fallbackModels) {
    try {
      const upstream = await fetchWithTimeout(target, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAiAuthHeaders(apiKey, authType, target)
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: "ping" }],
          stream: true,
          max_tokens: 8
        })
      }, Math.min(AI_PROXY_TIMEOUT_MS, 30000), `CodeBuddy model probe: ${model}`);
      const text = await upstream.text();
      if (upstream.ok && /data:\s*\{/.test(text)) {
        models.push(model);
      } else {
        warnings.push(`${model}: ${trimCaptureText(text, 180) || `HTTP ${upstream.status}`}`);
      }
    } catch (error) {
      warnings.push(`${model}: ${error.message}`);
    }
  }

  return {
    target,
    models,
    fallbackModels,
    warning: warnings.join(" | ")
  };
}

function extractModelIds(payload) {
  if (!payload) return [];
  const list = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
  const ids = [];
  list.forEach((item) => {
    const model = String(item?.id || item?.model || item?.name || "").trim();
    if (model && !ids.includes(model)) ids.push(model);
  });
  return ids;
}

function safeUrlHost(value) {
  try {
    return new URL(String(value || "")).host.toLowerCase();
  } catch {
    return "";
  }
}

// Resolve a server-configured AI provider that actually has a key, first by
// providerId, then by matching the requested baseUrl host. Returns null when
// no configured provider holds a key. The key lives only in gitignored
// config/ai-providers.json and is injected here so it never ships to browsers.
function resolveServerAiProvider(providerId, baseUrl) {
  const { presets } = getAiProvidersState();
  const pick = (preset) => {
    if (!preset || typeof preset !== "object") return null;
    const key = String(preset.apiKey || "").trim();
    if (!key) return null;
    return { apiKey: key, baseUrl: String(preset.baseUrl || "").trim(), authType: preset.authType };
  };
  const id = String(providerId || "").trim();
  if (id && presets[id]) {
    const direct = pick(presets[id]);
    if (direct) return direct;
  }
  const wantHost = safeUrlHost(baseUrl);
  if (wantHost) {
    for (const preset of Object.values(presets)) {
      if (safeUrlHost(preset && preset.baseUrl) === wantHost) {
        const matched = pick(preset);
        if (matched) return matched;
      }
    }
  }
  return null;
}

const SUB2_FALLBACK_CHAT_MODELS = ["gpt-6-luna", "gpt-5.6-luna", "gpt-6-sol", "gpt-5.4-mini"];

function isRetryableAiModelFailure(status, text = "") {
  const code = Number(status || 0);
  const body = String(text || "");
  if (code === 429) {
    if (/订阅|到期|14015/.test(body)) return false;
    return true;
  }
  if ((code === 400 || code === 404) && /model_not_found|not supported/i.test(body)) {
    return true;
  }
  return false;
}

function getFallbackChatModelsForProxy(providerId = "", resolvedBaseUrl = "", failedModel = "") {
  if (isCodeBuddyTarget(resolvedBaseUrl)) return [];
  const id = String(providerId || "").trim().toLowerCase();
  const host = safeUrlHost(resolvedBaseUrl);
  const isSub2 = id === "sub2" || host === "sub2.sn55.cn";
  const preset = getProviderPresetById(providerId) || findProviderByBaseUrl(resolvedBaseUrl)?.[1] || {};
  const presetOptions = Array.isArray(preset.modelOptions) ? preset.modelOptions : [];
  const rawList = isSub2
    ? [...SUB2_FALLBACK_CHAT_MODELS, ...presetOptions]
    : presetOptions;
  if (!rawList.length) return [];

  const failed = String(failedModel || "").trim();
  const deadLegacy = new Set(["gpt-4.1", "gpt-4o-mini"]);
  const filtered = [];
  for (const item of rawList) {
    const model = String(item || "").trim();
    if (!model || model === failed) continue;
    if (/image|audio|realtime|codex|embed/i.test(model)) continue;
    if (isSub2 && deadLegacy.has(model)) continue;
    if (!filtered.includes(model)) filtered.push(model);
  }
  return filtered.slice(0, 2);
}

function handleAiProvidersConfig(_req, res) {
  // Strip the key before it leaves the process; expose only whether one exists
  // so the browser can enable AI without ever holding the secret.
  const { defaultProvider, presets } = getAiProvidersState();
  const providers = {};
  for (const [id, preset] of Object.entries(presets)) {
    if (!preset || typeof preset !== "object") continue;
    const { apiKey, ...rest } = preset;
    let modelOptions = Array.isArray(rest.modelOptions) ? [...rest.modelOptions] : [];
    if (id === "sub2") {
      const selectedModel = String(rest.model || "").trim();
      const merged = [];
      for (const m of [...SUB2_FALLBACK_CHAT_MODELS, ...modelOptions]) {
        const clean = String(m || "").trim();
        if (!clean) continue;
        if ((clean === "gpt-4.1" || clean === "gpt-4o-mini") && clean !== selectedModel) continue;
        if (!merged.includes(clean)) merged.push(clean);
      }
      modelOptions = merged;
    }
    providers[id] = {
      ...rest,
      modelOptions,
      hasKey: Boolean(String(apiKey || "").trim())
    };
  }
  sendJson(res, 200, {
    success: true,
    defaultProvider,
    providers
  });
}

function getAiAuthHeaders(apiKey, authType, targetUrl) {
  if (normalizeAiAuthType(authType, targetUrl) === "x-api-key") {
    return { "X-Api-Key": apiKey };
  }
  return { Authorization: `Bearer ${apiKey}` };
}

function isCodeBuddyTarget(targetUrl) {
  try {
    const hostname = new URL(String(targetUrl || "")).hostname;
    return /copilot\.tencent\.com$/i.test(hostname) || /codebuddy/i.test(hostname);
  } catch {
    return false;
  }
}

function convertCodeBuddyStreamToJson(text, model = "") {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const chunks = [];
  let done = false;
  for (const line of lines) {
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (!payload) continue;
    if (payload === "[DONE]") {
      done = true;
      continue;
    }
    try {
      const parsed = JSON.parse(payload);
      const content = parsed?.choices?.[0]?.delta?.content ?? parsed?.choices?.[0]?.message?.content ?? "";
      if (content) chunks.push(content);
    } catch {
      // Ignore malformed stream fragments and keep parsing.
    }
  }
  const message = chunks.join("");
  return {
    id: `codebuddy-${Date.now()}`,
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model: model || "codebuddy",
    choices: [
      {
        index: 0,
        message: { role: "assistant", content: message },
        finish_reason: done ? "stop" : "unknown"
      }
    ]
  };
}

async function proxyApi(req, res) {
  const apiPath = req.url.replace(/^\/api/, "");
  const { base, search } = getTargetBase(req.url);
  const cleanedPath = apiPath.split("?")[0] || "/";
  const baseCandidates = getApiBaseCandidates(base);
  const body = await readBody(req);
  const started = Date.now();

  const headers = sanitizeProxyRequestHeaders(req.headers);
  if (headers.authorization) latestYouChatAuthorization = headers.authorization;

  const options = {
    method: req.method,
    headers,
    body: ["GET", "HEAD"].includes(req.method) ? undefined : body
  };

  const failedAttempts = [];
  try {
    if (cleanedPath === "/Contact/GetOrderedContactList" && req.method === "POST") {
      const input = parseRequestPayload(body, req);
      const params = {
        id: 0,
        isGuestbook: input.isGuestbook === true || input.isGuestbook === "true",
        isHistory: input.isHistory === true || input.isHistory === "true"
      };
      if (input.accountId) {
        params.accountId = signalRPolicy.normalizeAccountId(input.accountId);
        if (!params.accountId) throw new Error("Invalid contact list account ID");
      }
      if (input.keyWord) params.keyWord = String(input.keyWord);
      const targetBase = baseCandidates[0];
      const authorization = headers.authorization || "";
      const scope = crypto.createHash("sha256").update(JSON.stringify([targetBase, authorization])).digest("hex");
      const result = await contactPager.page({
        scope, params, context: { base: targetBase, authorization },
        pageIndex: Math.max(1, Math.min(10000, Math.floor(Number(input.pageIndex) || 1))),
        pageSize: Math.max(1, Math.min(1000, Math.floor(Number(input.pageSize) || 60))),
        prefix: input.prefix === true,
        selectedId: String(input.selectedId || ""),
        snapshotId: String(input.snapshotId || "")
      });
      sendJson(res, 200, result);
      captureApi({
        at: new Date().toISOString(), method: req.method, url: req.url,
        status: 200, ms: Date.now() - started,
        responseBody: JSON.stringify({ success: true, data: {
          count: result.data.list.length, total: result.data.total, hasMore: result.data.hasMore
        } })
      });
      return;
    }
    let upstream = null;
    let targetUrl = null;
    for (const candidateBase of baseCandidates) {
      targetUrl = new URL(`${candidateBase}${cleanedPath}${search}`);
      try {
        upstream = await fetchWithTimeout(targetUrl, options, API_PROXY_TIMEOUT_MS, "YouChat API proxy");
        break;
      } catch (error) {
        failedAttempts.push({
          target: targetUrl.toString(),
          error: error.cause?.message || error.message
        });
      }
    }
    if (!upstream || !targetUrl) {
      throw new Error(failedAttempts.map((item) => `${item.target}: ${item.error}`).join("; ") || "YouChat API proxy failed");
    }
    const buffer = Buffer.from(await upstream.arrayBuffer());
    if (upstream.ok && /^\/(Conversation|Contact|ChatContent)\//.test(cleanedPath)
      && !/\/(Get|Search|Query)/i.test(cleanedPath)) contactPager.invalidate();
    const responseHeaders = {};

    upstream.headers.forEach((value, key) => {
      if (!["set-cookie", "content-encoding"].includes(key.toLowerCase())) {
        responseHeaders[key] = value;
      }
    });
    responseHeaders["Access-Control-Allow-Origin"] = "*";
    responseHeaders["Access-Control-Allow-Headers"] = "*";
    responseHeaders["Access-Control-Allow-Methods"] = "GET,POST,PUT,PATCH,DELETE,OPTIONS";

    res.writeHead(upstream.status, responseHeaders);
    res.end(buffer);

    if (upstream.ok) {
      if (/^\/ChatContent\/(GetList|GetChatContentList)$/i.test(cleanedPath)) {
        setImmediate(() => {
          try {
            const reqInput = parseRequestPayload(body, req);
            const parsedRes = parseMaybeJson(buffer.toString("utf8"));
            const records = getPayloadRecords(parsedRes);
            const cid = String(reqInput.contactId || records[0]?.contactId || "").trim();
            if (cid && records.length) {
              taobaoBindGuard.inspectContactMessages({
                id: cid,
                contactId: cid,
                accountId: String(reqInput.accountId || "").trim(),
                userName: reqInput.userName || records[0]?.userName || ""
              }, records).catch(() => {});
            }
          } catch {
            // Non-blocking passive hook.
          }
        });
      } else if (/^\/Order\/GetPageList$/i.test(cleanedPath)) {
        setImmediate(() => {
          try {
            const reqInput = parseRequestPayload(body, req);
            const ot = Number(reqInput.orderType);
            if (Number.isInteger(ot) && ot >= 0) {
              const parsedRes = parseMaybeJson(buffer.toString("utf8"));
              const rows = getPayloadRecords(parsedRes);
              if (rows.length) {
                taobaoBindGuard.recordObservedOrders(ot, rows);
              }
            }
          } catch {
            // Non-blocking passive hook.
          }
        });
      }
    }

    captureApi({
      at: new Date().toISOString(),
      method: req.method,
      url: req.url,
      target: targetUrl.toString(),
      status: upstream.status,
      ms: Date.now() - started,
      failedAttempts,
      requestHeaders: {
        authorization: headers.authorization ? "<present>" : "",
        contentType: headers["content-type"] || headers["Content-Type"] || ""
      },
      requestBody: decodeCaptureBody(body, headers["content-type"] || headers["Content-Type"] || ""),
      responseContentType: upstream.headers.get("content-type") || "",
      responseBody: summarizePollResponse(req.url, buffer, upstream.status)
        ?? decodeCaptureBody(buffer, upstream.headers.get("content-type") || "")
    });
  } catch (error) {
    captureApi({
      at: new Date().toISOString(),
      method: req.method,
      url: req.url,
      target: baseCandidates.map((candidateBase) => `${candidateBase}${cleanedPath}${search}`).join(" | "),
      status: 502,
      ms: Date.now() - started,
      failedAttempts,
      requestBody: decodeCaptureBody(body, headers["content-type"] || headers["Content-Type"] || ""),
      error: error.cause?.message || error.message
    });
    sendJson(res, 502, {
      success: false,
      message: "Proxy request failed",
      target: baseCandidates.map((candidateBase) => `${candidateBase}${cleanedPath}${search}`),
      error: error.cause?.message || error.message,
      failedAttempts
    });
  }
}

async function postUpstreamAiWithFallback({
  targetUrl,
  requestHeaders,
  payload,
  providerId = "",
  baseUrl = "",
  timeoutMs = AI_PROXY_TIMEOUT_MS,
  autoFallback = true,
  label = "AI request"
}) {
  const upstream = await fetchWithTimeout(targetUrl, {
    method: "POST",
    headers: requestHeaders,
    body: JSON.stringify(payload)
  }, timeoutMs, label);
  const text = await upstream.text();
  const contentType = upstream.headers.get("content-type") || "application/json; charset=utf-8";

  if (!upstream.ok && autoFallback && !isCodeBuddyTarget(targetUrl.toString()) && isRetryableAiModelFailure(upstream.status, text)) {
    const fallbacks = getFallbackChatModelsForProxy(providerId, baseUrl, payload.model);
    for (const fallbackModel of fallbacks) {
      try {
        const fbUpstream = await fetchWithTimeout(targetUrl, {
          method: "POST",
          headers: requestHeaders,
          body: JSON.stringify({ ...payload, model: fallbackModel })
        }, Math.min(timeoutMs, 30000), `${label} fallback (${fallbackModel})`);
        const fbText = await fbUpstream.text();
        if (fbUpstream.ok) {
          return {
            upstream: fbUpstream,
            text: fbText,
            contentType: fbUpstream.headers.get("content-type") || "application/json; charset=utf-8",
            fallbackModel
          };
        }
      } catch {
        // Continue to next candidate or return original failure.
      }
    }
  }

  return { upstream, text, contentType, fallbackModel: "" };
}

async function proxyAi(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, {
      success: false,
      message: "AI proxy only supports POST"
    });
    return;
  }

  let incoming;
  try {
    const body = await readBody(req);
    incoming = body.length ? JSON.parse(body.toString("utf8")) : {};
  } catch (error) {
    sendJson(res, 400, {
      success: false,
      message: "Invalid JSON body",
      error: error.message
    });
    return;
  }

  let apiKey = String(incoming.apiKey || "").trim();
  // When the browser sends no key, inject the server-configured one. Force the
  // provider's own baseUrl/authType too, so a tampered baseUrl can't redirect
  // the injected key to an attacker endpoint.
  let resolvedBaseUrl = incoming.baseUrl;
  let resolvedAuthType = incoming.authType;
  if (!apiKey) {
    const injected = resolveServerAiProvider(incoming.providerId, incoming.baseUrl);
    if (injected) {
      apiKey = injected.apiKey;
      resolvedBaseUrl = injected.baseUrl || incoming.baseUrl;
      resolvedAuthType = injected.authType || incoming.authType;
    }
  }
  const messages = Array.isArray(incoming.messages) ? incoming.messages : [];
  if (!apiKey) {
    sendJson(res, 400, {
      success: false,
      message: "AI API key is empty"
    });
    return;
  }
  if (!messages.length) {
    sendJson(res, 400, {
      success: false,
      message: "AI messages are empty"
    });
    return;
  }

  let targetUrl;
  try {
    targetUrl = getAiChatCompletionsUrl(resolvedBaseUrl);
  } catch (error) {
    sendJson(res, 400, {
      success: false,
      message: "Invalid AI base URL",
      error: error.message
    });
    return;
  }

  const payload = {
    model: String(incoming.model || DEFAULT_AI_MODEL).trim() || DEFAULT_AI_MODEL,
    messages,
    temperature: Number.isFinite(Number(incoming.temperature)) ? Number(incoming.temperature) : 0.35
  };

  if (incoming.max_tokens !== undefined) payload.max_tokens = Number(incoming.max_tokens);
  if (incoming.stream !== undefined) payload.stream = Boolean(incoming.stream);
  if (incoming.reasoning_effort !== undefined) payload.reasoning_effort = incoming.reasoning_effort;
  if (incoming.thinking !== undefined) payload.thinking = incoming.thinking;
  if (isCodeBuddyTarget(targetUrl.toString())) payload.stream = true;

  try {
    const authHeaders = getAiAuthHeaders(apiKey, resolvedAuthType, targetUrl.toString());
    const requestHeaders = {
      "Content-Type": "application/json",
      ...authHeaders
    };
    const { upstream, text, contentType, fallbackModel } = await postUpstreamAiWithFallback({
      targetUrl,
      requestHeaders,
      payload,
      providerId: incoming.providerId,
      baseUrl: resolvedBaseUrl,
      timeoutMs: AI_PROXY_TIMEOUT_MS,
      autoFallback: incoming.autoFallback !== false,
      label: "AI proxy"
    });

    if (isCodeBuddyTarget(targetUrl.toString()) && /text\/event-stream|stream/i.test(contentType)) {
      const converted = convertCodeBuddyStreamToJson(text, payload.model);
      res.writeHead(upstream.status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS"
      });
      res.end(JSON.stringify(converted));
      return;
    }
    const headers = {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS"
    };
    if (fallbackModel) {
      headers["X-YouChat-AI-Fallback-Model"] = fallbackModel;
      headers["Access-Control-Expose-Headers"] = "X-YouChat-AI-Fallback-Model";
    }
    res.writeHead(upstream.status, headers);
    res.end(text);
  } catch (error) {
    sendJson(res, 502, {
      success: false,
      message: "AI proxy request failed",
      target: targetUrl.toString(),
      error: error.message
    });
  }
}

async function handleAiModels(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, {
      success: false,
      message: "AI models endpoint only supports POST"
    });
    return;
  }

  let incoming;
  try {
    const body = await readBody(req);
    incoming = body.length ? JSON.parse(body.toString("utf8")) : {};
  } catch (error) {
    sendJson(res, 400, {
      success: false,
      message: "Invalid JSON body",
      error: error.message
    });
    return;
  }

  const providerId = String(incoming.providerId || "").trim();
  let apiKey = String(incoming.apiKey || "").trim();
  let baseUrl = String(incoming.baseUrl || "").trim();
  let authType = normalizeAiAuthType(incoming.authType, baseUrl);
  // Inject the server key (and its own endpoint) when the browser sends none,
  // so the model list can be probed without the key living in the frontend.
  if (!apiKey) {
    const injected = resolveServerAiProvider(providerId, baseUrl);
    if (injected) {
      apiKey = injected.apiKey;
      baseUrl = String(injected.baseUrl || baseUrl).trim();
      authType = normalizeAiAuthType(injected.authType, baseUrl);
    }
  }
  const fallbackModels = getFallbackAiModels({ providerId, baseUrl });

  if (!apiKey) {
    sendJson(res, 200, {
      success: true,
      providerId,
      baseUrl,
      source: fallbackModels.length ? "fallback-no-key" : "empty-no-key",
      models: fallbackModels
    });
    return;
  }

  let targetUrl;
  try {
    targetUrl = getAiModelsUrl(baseUrl);
  } catch (error) {
    sendJson(res, 200, {
      success: true,
      providerId,
      baseUrl,
      source: fallbackModels.length ? "fallback-invalid-url" : "empty-invalid-url",
      models: fallbackModels,
      warning: error.message
    });
    return;
  }

  if (providerId === "codebuddy" || isCodeBuddyTarget(baseUrl)) {
    try {
      const probe = await probeCodeBuddyModels({ apiKey, authType, baseUrl, providerId });
      sendJson(res, 200, {
        success: true,
        providerId,
        baseUrl,
        target: probe.target,
        source: probe.models.length ? "probe" : "fallback-probe",
        models: probe.models.length ? probe.models : probe.fallbackModels,
        warning: probe.models.length ? "" : probe.warning
      });
    } catch (error) {
      sendJson(res, 200, {
        success: true,
        providerId,
        baseUrl,
        source: fallbackModels.length ? "fallback-probe-error" : "empty-probe-error",
        models: fallbackModels,
        warning: error.message
      });
    }
    return;
  }

  try {
    const upstream = await fetchWithTimeout(targetUrl, {
      method: "GET",
      headers: {
        ...getAiAuthHeaders(apiKey, authType, targetUrl.toString())
      }
    }, Math.min(AI_PROXY_TIMEOUT_MS, 30000), "AI models");
    const text = await upstream.text();
    const parsed = parseMaybeJson(text);
    const models = extractModelIds(parsed);
    if (!upstream.ok || !models.length) {
      sendJson(res, 200, {
        success: true,
        providerId,
        baseUrl,
        target: targetUrl.toString(),
        source: fallbackModels.length ? "fallback-upstream" : "empty-upstream",
        models: fallbackModels,
        warning: models.length ? "" : getMessage(parsed) || `HTTP ${upstream.status}`
      });
      return;
    }
    sendJson(res, 200, {
      success: true,
      providerId,
      baseUrl,
      target: targetUrl.toString(),
      source: "upstream",
      models
    });
  } catch (error) {
    sendJson(res, 200, {
      success: true,
      providerId,
      baseUrl,
      source: fallbackModels.length ? "fallback-error" : "empty-error",
      models: fallbackModels,
      warning: error.message
    });
  }
}

async function handleOperatorBridge(req, res) {
  const pathname = new URL(req.url, `http://localhost:${PORT}`).pathname;
  if (req.method === "GET" && pathname === "/local/operator/status") {
    sendJson(res, 200, operatorBridge.getStatus());
    return;
  }
  if (req.method === "POST" && pathname === "/local/operator/config") {
    try {
      const body = parseRequestPayload(await readBody(req), req);
      operatorBridge.saveConfig({
        token: body.token,
        clear: Boolean(body.clear),
        timeType: body.timeType,
        baseUrl: body.baseUrl
      });
      sendJson(res, 200, operatorBridge.getStatus());
    } catch (error) {
      sendJson(res, 400, { success: false, message: getMessage(error) || String(error) });
    }
    return;
  }
  if (req.method === "POST" && pathname === "/local/operator/tb-orders") {
    try {
      const body = parseRequestPayload(await readBody(req), req);
      const result = await operatorBridge.queryTbOrders(body);
      sendJson(res, 200, { success: true, ...result });
    } catch (error) {
      const msg = getMessage(error) || String(error);
      const status = /未配置|缺少/.test(msg) ? 400 : 502;
      sendJson(res, status, { success: false, message: msg });
    }
    return;
  }
  sendJson(res, 404, { success: false, message: "Operator endpoint not found" });
}

async function handleAlimamaBridge(req, res) {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;

  if (pathname.startsWith("/local/alimama/bridge/")) {
    const auth = alimamaBridge.verifyBridgeAuth(req, urlObj);
    if (!auth.ok) {
      sendJson(res, 401, { success: false, message: auth.message });
      return;
    }
    if (req.method === "POST" && pathname === "/local/alimama/bridge/heartbeat") {
      try {
        const body = parseRequestPayload(await readBody(req), req);
        sendJson(res, 200, alimamaBridge.recordWorkerHeartbeat(body));
      } catch (error) {
        sendJson(res, 400, { success: false, message: getMessage(error) || String(error) });
      }
      return;
    }
    if (req.method === "POST" && pathname === "/local/alimama/bridge/sync-auth") {
      try {
        const body = parseRequestPayload(await readBody(req), req);
        sendJson(res, 200, alimamaBridge.syncWorkerAuthAccounts(
          body.workerId || body.machineName || "default-win",
          body.machineName || "Windows 助手",
          body.authAccounts || body.accounts || []
        ));
      } catch (error) {
        sendJson(res, 400, { success: false, message: getMessage(error) || String(error) });
      }
      return;
    }
    if (req.method === "GET" && pathname === "/local/alimama/bridge/worker-stream") {
      const workerId = String(urlObj.searchParams.get("workerId") || "default-win").trim();
      const machineName = String(urlObj.searchParams.get("machineName") || "Windows 助手").trim();
      alimamaBridge.registerWorkerStream(workerId, res, { machineName });
      return;
    }
    if (req.method === "POST" && pathname === "/local/alimama/bridge/task-result") {
      try {
        const body = parseRequestPayload(await readBody(req), req);
        const ack = alimamaBridge.resolveWorkerTask(body);
        sendJson(res, ack.found ? 200 : 404, { success: ack.found, ...ack });
      } catch (error) {
        sendJson(res, 400, { success: false, message: getMessage(error) || String(error) });
      }
      return;
    }
    sendJson(res, 404, { success: false, message: "Alimama bridge worker endpoint not found" });
    return;
  }

  if (req.method === "GET" && pathname === "/local/alimama/status") {
    const probeLocal = urlObj.searchParams.get("probeLocal") === "1";
    const status = await alimamaBridge.getStatusAsync({ probeLocal });
    sendJson(res, 200, status);
    return;
  }

  if (req.method === "POST" && pathname === "/local/alimama/config") {
    try {
      const body = parseRequestPayload(await readBody(req), req);
      const next = alimamaBridge.saveConfig(body);
      sendJson(res, 200, next);
    } catch (error) {
      sendJson(res, 400, { success: false, message: getMessage(error) || String(error) });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/local/alimama/query") {
    try {
      const body = parseRequestPayload(await readBody(req), req);
      const result = await alimamaBridge.queryOrders(body);
      sendJson(res, 200, { success: true, ...result });
    } catch (error) {
      const msg = getMessage(error) || String(error);
      const status = /未连接|未配置|缺少|不能为空/.test(msg) ? 400 : 502;
      sendJson(res, status, { success: false, message: msg });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/local/alimama/diagnose") {
    try {
      const body = parseRequestPayload(await readBody(req), req);
      const result = await alimamaBridge.diagnoseOrder(body);
      sendJson(res, 200, { success: true, ...result });
    } catch (error) {
      const msg = getMessage(error) || String(error);
      const status = /未连接|未配置|请提供|不能为空/.test(msg) ? 400 : 502;
      sendJson(res, status, { success: false, message: msg });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/local/alimama/account-action") {
    try {
      const body = parseRequestPayload(await readBody(req), req);
      const result = await alimamaBridge.triggerAccountAction(body);
      sendJson(res, 200, { success: true, ...result });
    } catch (error) {
      const msg = getMessage(error) || String(error);
      const status = /仅 Windows|未连接|未配置/.test(msg) ? 400 : 502;
      sendJson(res, status, { success: false, message: msg });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/local/alimama/render-cert") {
    try {
      const body = parseRequestPayload(await readBody(req), req);
      const rendered = await alimamaBridge.renderCertCard(body);
      sendJson(res, 200, { success: true, ...rendered });
    } catch (error) {
      sendJson(res, 500, { success: false, message: getMessage(error) || String(error) });
    }
    return;
  }

  if (req.method === "GET" && pathname === "/local/alimama/guard/status") {
    sendJson(res, 200, { success: true, ...taobaoBindGuard.getStatus() });
    return;
  }

  if (req.method === "POST" && pathname === "/local/alimama/guard/config") {
    try {
      const body = parseRequestPayload(await readBody(req), req);
      sendJson(res, 200, { success: true, ...taobaoBindGuard.saveSettings(body) });
    } catch (error) {
      sendJson(res, 400, { success: false, message: getMessage(error) || String(error) });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/local/alimama/guard/sample-prefixes") {
    try {
      const resSample = await taobaoBindGuard.sampleOrderPrefixes("manual");
      sendJson(res, 200, { ...resSample, status: taobaoBindGuard.getStatus() });
    } catch (error) {
      sendJson(res, 502, { success: false, message: getMessage(error) || String(error) });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/local/alimama/guard/scan") {
    try {
      const resScan = await taobaoBindGuard.scanRecentContacts("manual");
      sendJson(res, 200, { success: true, ...resScan, status: taobaoBindGuard.getStatus() });
    } catch (error) {
      sendJson(res, 502, { success: false, message: getMessage(error) || String(error) });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/local/alimama/guard/clear-cooldown") {
    try {
      const body = parseRequestPayload(await readBody(req), req);
      const nextStatus = taobaoBindGuard.clearCooldown(body.orderNo || "");
      sendJson(res, 200, { success: true, status: nextStatus });
    } catch (error) {
      sendJson(res, 400, { success: false, message: getMessage(error) || String(error) });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/local/alimama/guard/retry") {
    try {
      const body = parseRequestPayload(await readBody(req), req);
      const retryRes = await taobaoBindGuard.retryOrderSend(body);
      sendJson(res, 200, retryRes);
    } catch (error) {
      const msg = getMessage(error) || String(error);
      const status = /需要提供|未挂载/.test(msg) ? 400 : 502;
      sendJson(res, status, { success: false, message: msg });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/local/alimama/guard/render-callback") {
    try {
      const body = parseRequestPayload(await readBody(req), req);
      const found = resolveBrowserCertRender(body);
      sendJson(res, found ? 200 : 404, { success: found });
    } catch (error) {
      sendJson(res, 400, { success: false, message: getMessage(error) || String(error) });
    }
    return;
  }

  sendJson(res, 404, { success: false, message: "Alimama endpoint not found" });
}

function serveStatic(req, res) {
  const requestPath = new URL(req.url, `http://localhost:${PORT}`).pathname;
  const safePath = requestPath === "/" ? "/index.html" : requestPath;
  const filePath = path.normalize(path.join(PUBLIC_DIR, safePath));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    res.writeHead(200, {
      "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(content);
  });
}

async function stopSignalRHubConnections() {
  sessionHub.closeAll();
  const connections = [...signalRHubConnections.values()].map((entry) => entry.connection).filter(Boolean);
  signalRHubConnections.clear();
  await Promise.allSettled(connections.map((connection) => connection.stop()));
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS"
    });
    res.end();
    return;
  }

  if (req.url.startsWith("/api/")) {
    await proxyApi(req, res);
    return;
  }

  if (req.url.startsWith("/ai/chat/completions")) {
    await proxyAi(req, res);
    return;
  }

  if (req.url.startsWith("/ai/models")) {
    await handleAiModels(req, res);
    return;
  }

  if (req.url.startsWith("/ai/providers")) {
    handleAiProvidersConfig(req, res);
    return;
  }

  if (req.url.startsWith("/local/reply-skills/cleanup")) {
    await handleReplySkillCleanup(req, res);
    return;
  }

  if (req.url.startsWith("/local/reply-skills/learn")) {
    await handleReplySkillLearn(req, res);
    return;
  }

  if (req.url.startsWith("/local/events")) {
    await handleSseEvents(req, res);
    return;
  }

  if (req.url.startsWith("/local/session/status")) {
    handleSessionStatus(req, res);
    return;
  }

  if (req.url.startsWith("/local/focus-state")) {
    await handleFocusState(req, res);
    return;
  }

  if (req.url.startsWith("/local/operator/")) {
    await handleOperatorBridge(req, res);
    return;
  }

  if (req.url.startsWith("/local/alimama/")) {
    await handleAlimamaBridge(req, res);
    return;
  }

  if (req.url.startsWith("/local/campaign-skill")) {
    await handleCampaignSkill(req, res);
    return;
  }

  if (req.url.startsWith("/local/fnos/")) {
    await handleFnOSDatabase(req, res);
    return;
  }

  if (req.url.startsWith("/local/client-options/save")) {
    await handleClientOptionsSave(req, res);
    return;
  }

  if (req.url.startsWith("/local/skill-training")) {
    await handleSkillTraining(req, res);
    return;
  }

  if (req.url.startsWith("/local/promptworks/import-training")) {
    await handlePromptWorksImportTraining(req, res);
    return;
  }

  if (req.url.startsWith("/local/reply-skills")) {
    await handleReplySkills(req, res);
    return;
  }

  if (req.url.startsWith("/local/oss-upload")) {
    await handleOssUpload(req, res);
    return;
  }

  if (req.url.startsWith("/local/oss-verify")) {
    await handleOssVerify(req, res);
    return;
  }

  if (req.url.startsWith("/local/link-preview")) {
    await handleLinkPreview(req, res);
    return;
  }

  if (req.url.startsWith("/local/media-proxy")) {
    await handleMediaProxy(req, res);
    return;
  }

  if (req.url.startsWith("/local/signalr/online")) {
    await handleSignalROnline(req, res);
    return;
  }

  if (req.url.startsWith("/local/signalr/offline")) {
    await handleSignalROffline(req, res);
    return;
  }

  if (req.url.startsWith("/local/signalr/consume")) {
    await handleSignalRConsume(req, res);
    return;
  }

  if (req.url.startsWith("/health")) {
    const aiState = getAiProvidersState();
    const campaignState = readCampaignSkillState();
    sendJson(res, 200, {
      ok: true,
      apiBase: DEFAULT_API_BASE,
      browserApiBase: BROWSER_API_BASE || DEFAULT_API_BASE,
      aiBase: aiState.defaultBase,
      aiModel: aiState.defaultModel,
      aiProvider: aiState.defaultProvider,
      campaignSkill: {
        globalEnabled: Boolean(campaignState.settings.globalEnabled),
        enabled: Boolean(campaignState.settings.enabled),
        running: campaignScannerRuntime.running,
        progress: campaignScannerRuntime.progress,
        lastCompletedAt: campaignScannerRuntime.lastCompletedAt,
        lastError: campaignScannerRuntime.lastError
      },
      promptWorksApiBase: PROMPTWORKS_API_BASE,
      port: PORT,
      alimamaApiPort: ALIMAMA_API_PORT > 0 ? ALIMAMA_API_PORT : PORT
    });
    return;
  }

  if (req.url.startsWith("/native-icons/braft-icons.woff")) {
    sendClientBraftIcons(res);
    return;
  }

  if (req.url.startsWith("/vendor/signalr.min.js")) {
    sendSignalRBrowserClient(res);
    return;
  }

  if (req.url.startsWith("/static/emojiSource.cdbf96da.png")) {
    sendClientStaticAsset(res, "static\\emojiSource.cdbf96da.png", "image/png");
    return;
  }

  serveStatic(req, res);
});

function startDatabaseGuard() {
  if (!DATABASE_GUARD_ENABLED) {
    console.log("Database guard: disabled");
    return;
  }
  console.log(`Database guard: checking every ${Math.round(DATABASE_GUARD_INTERVAL_MS / 60000)} minute(s)`);
  setTimeout(() => runDatabaseGuardCheck("startup"), 15000);
  setInterval(() => runDatabaseGuardCheck("timer"), DATABASE_GUARD_INTERVAL_MS);
}

function startCampaignSkillScanner() {
  const state = readCampaignSkillState();
  const active = Boolean(state.settings.globalEnabled && state.settings.enabled);
  console.log(`Campaign skill: global=${Boolean(state.settings.globalEnabled)}, auto=${active ? "enabled" : "disabled"}, checking every ${Math.round(CAMPAIGN_SCAN_INTERVAL_MS / 60000)} minute(s)`);
  if (active) {
    setTimeout(() => runCampaignSkillScan("startup").catch((error) => {
      console.error(`Campaign startup scan failed: ${error.message}`);
    }), 60000);
  }
  setInterval(() => {
    const current = readCampaignSkillState();
    if (!current.settings.globalEnabled || !current.settings.enabled) return;
    runCampaignSkillScan("timer").catch((error) => {
      console.error(`Campaign timer scan failed: ${error.message}`);
    });
  }, CAMPAIGN_SCAN_INTERVAL_MS);
}

function startTaobaoBindGuardScheduler() {
  const status = taobaoBindGuard.getStatus();
  console.log(`Taobao bind guard: enabled=${Boolean(status.settings?.enabled)}, cooldown=${status.settings?.cooldownMinutes || 60}m`);
  setTimeout(() => {
    taobaoBindGuard.sampleOrderPrefixes("startup").catch(() => {});
    taobaoBindGuard.scanRecentContacts("startup").catch(() => {});
  }, 20000);
  setInterval(() => {
    taobaoBindGuard.scanRecentContacts("timer").catch(() => {});
  }, 35000);
  setInterval(() => {
    taobaoBindGuard.sampleOrderPrefixes("timer").catch(() => {});
  }, 4 * 60 * 60 * 1000);
}

server.listen(PORT, () => {
  console.log(`YouChat dev web: http://localhost:${PORT}`);
  console.log(`Proxy target: ${DEFAULT_API_BASE}`);
  startDatabaseGuard();
  startCampaignSkillScanner();
  startTaobaoBindGuardScheduler();
  alimamaBridge.startKeepAliveScheduler();
});

const ALIMAMA_API_LOCAL_HELPER_REWRITES = {
  "/api/orders/query": "/local/alimama/query",
  "/api/orders/diagnose": "/local/alimama/diagnose",
  "/api/orders/render-cert": "/local/alimama/render-cert",
  "/api/accounts/check": "/local/alimama/account-action"
};
const ALIMAMA_API_PUBLIC_BLOCKED_PATHS = new Set([
  "/local/alimama/config",
  "/local/alimama/guard/config",
  "/local/alimama/guard/retry",
  "/local/alimama/guard/clear-cooldown",
  "/local/alimama/guard/scan",
  "/local/alimama/guard/sample-prefixes"
]);
const ALIMAMA_API_PUBLIC_ALLOWED_PATHS = new Set([
  "/local/alimama/status",
  "/local/alimama/query",
  "/local/alimama/diagnose",
  "/local/alimama/render-cert",
  "/local/alimama/account-action",
  "/local/alimama/guard/status"
]);

let alimamaApiServer = null;
if (ALIMAMA_API_PORT > 0 && ALIMAMA_API_PORT !== PORT) {
  alimamaApiServer = http.createServer(async (req, res) => {
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
      });
      res.end();
      return;
    }

    const urlObj = new URL(req.url, `http://localhost:${ALIMAMA_API_PORT}`);
    const pathname = urlObj.pathname;

    if (req.method === "GET" && (pathname === "/health" || pathname === "/api/health")) {
      const st = alimamaBridge.getStatus();
      sendJson(res, 200, {
        ok: true,
        service: "alimama-ai-order-api",
        port: ALIMAMA_API_PORT,
        publicBaseUrl: ALIMAMA_PUBLIC_BASE_URL,
        publicIpv6Url: ALIMAMA_PUBLIC_IPV6_URL,
        mode: st.mode,
        executionEngine: st.executionEngine,
        onlineCount: st.counts?.onlineCount || 0,
        dockerOnlineCount: st.counts?.dockerOnlineCount || 0,
        bridgeKeyConfigured: Boolean(st.bridgeKeyConfigured)
      });
      return;
    }

    let targetPath = pathname;
    if (Object.prototype.hasOwnProperty.call(ALIMAMA_API_LOCAL_HELPER_REWRITES, pathname)) {
      targetPath = ALIMAMA_API_LOCAL_HELPER_REWRITES[pathname];
    } else if (pathname.startsWith("/api/alimama/")) {
      targetPath = `/local/alimama/${pathname.slice("/api/alimama/".length)}`;
    }

    if (ALIMAMA_API_PUBLIC_BLOCKED_PATHS.has(targetPath)) {
      sendJson(res, 403, { success: false, message: "Forbidden: configuration and customer-send mutations are disabled on the public AI order API port" });
      return;
    }

    const isAllowedPath =
      pathname === "/api/accounts"
      || targetPath.startsWith("/local/alimama/bridge/")
      || ALIMAMA_API_PUBLIC_ALLOWED_PATHS.has(targetPath);

    if (!isAllowedPath) {
      sendJson(res, 404, { success: false, message: "Alimama AI order API endpoint not found" });
      return;
    }

    // Dedicated API port enforces bridgeKey across ALL allowed routes when configured.
    const auth = alimamaBridge.verifyBridgeAuth(req, urlObj);
    if (!auth.ok) {
      sendJson(res, 401, { success: false, message: auth.message });
      return;
    }

    if (req.method === "GET" && pathname === "/api/accounts") {
      const probeLocal = urlObj.searchParams.get("probeLocal") === "1";
      const st = await alimamaBridge.getStatusAsync({ probeLocal });
      sendJson(res, 200, {
        success: true,
        mode: st.mode,
        executionEngine: st.executionEngine,
        counts: st.counts,
        accounts: st.accounts
      });
      return;
    }

    if (targetPath !== pathname) {
      req.url = `${targetPath}${urlObj.search || ""}`;
    }

    await handleAlimamaBridge(req, res);
  });

  alimamaApiServer.listen(ALIMAMA_API_PORT, "0.0.0.0", () => {
    console.log(`Alimama AI Order API: http://0.0.0.0:${ALIMAMA_API_PORT}`);
  });
}

// 全局兜底：单个请求 handler 里未捕获的异常/拒绝不应该打崩整个服务，
// 否则会导致全体在线客服同时掉线。这里只记录日志、保持进程存活。
process.on("uncaughtException", (error) => {
  console.error("Uncaught exception (kept alive):", error);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection (kept alive):", reason);
});

process.on("SIGINT", () => {
  alimamaBridge.stopKeepAliveScheduler();
  if (alimamaApiServer) alimamaApiServer.close();
  stopSignalRHubConnections().finally(() => process.exit(0));
});

process.on("SIGTERM", () => {
  alimamaBridge.stopKeepAliveScheduler();
  if (alimamaApiServer) alimamaApiServer.close();
  stopSignalRHubConnections().finally(() => process.exit(0));
});
