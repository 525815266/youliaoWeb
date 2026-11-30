const fs = require("fs");
const path = require("path");

const DEFAULT_BASE_URL = "https://3.52youzai.com";
const TB_ORDER_API_PATH = "/api/console/tbOrder/findTbOrderList";
const UNACCOUNTED_STATUSES = [0, 3];
const ALLOWED_TIME_TYPES = new Set(["createdt", "paydt", "accountdt"]);
const UUID_RE = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;

function pad2(n) {
  return String(n).padStart(2, "0");
}

function sleep(ms) {
  if (!(ms > 0)) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Format unix timestamp (seconds) into local YYYY-MM-DD HH:mm:ss string.
 */
function formatLocalDateTimeFromSec(sec) {
  const num = Number(sec);
  if (!Number.isFinite(num) || num <= 0) return "";
  const d = new Date(num * 1000);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

/**
 * Compute start and end unix timestamps (seconds) for a given calendar month.
 */
function getMonthRangeUnixSeconds(year, month) {
  const start = new Date(year, month - 1, 1, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59);
  return {
    startSec: Math.floor(start.getTime() / 1000),
    endSec: Math.floor(end.getTime() / 1000)
  };
}

function normalizeUrlWithBase(url, baseUrl = DEFAULT_BASE_URL) {
  const s = String(url || "").trim();
  if (!s) return "";
  if (s.startsWith("//")) return `https:${s}`;
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("/")) return `${String(baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "")}${s}`;
  return s;
}

function normalizeBaseUrl(value) {
  const raw = String(value || "").trim() || DEFAULT_BASE_URL;
  try {
    const parsed = new URL(raw);
    if (!["http:", "https:"].includes(parsed.protocol)) return DEFAULT_BASE_URL;
    return parsed.origin;
  } catch {
    return DEFAULT_BASE_URL;
  }
}

function maskToken(token) {
  const text = String(token || "").trim();
  if (!text) return "";
  if (text.length < 10) return "****";
  return `${text.slice(0, 4)}****${text.slice(-4)}`;
}

function collectAuthFields(obj, result) {
  if (!obj || typeof obj !== "object") return;
  for (const [key, val] of Object.entries(obj)) {
    const lowerKey = String(key || "").toLowerCase();
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (!trimmed || trimmed === "null" || trimmed === "undefined") continue;
      if (lowerKey === "authorization" && !result.authorization) result.authorization = trimmed;
      else if (lowerKey === "auth" && !result.auth) result.auth = trimmed;
      else if (lowerKey === "appkey" && !result.appkey) result.appkey = trimmed;
      else if (lowerKey === "appname" && !result.appname) result.appname = trimmed;
      else if ((lowerKey === "token" || lowerKey.endsWith("token")) && !result.authorization) {
        const uuidMatch = trimmed.match(UUID_RE);
        result.authorization = uuidMatch ? uuidMatch[0] : trimmed;
      } else if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        try {
          collectAuthFields(JSON.parse(trimmed), result);
        } catch {
          // Ignore malformed nested JSON strings.
        }
      }
    } else if (val && typeof val === "object") {
      collectAuthFields(val, result);
    }
  }
}

/**
 * Extract 3.52youzai.com credentials from a raw token string, HTTP header line,
 * or exported localStorage / request headers JSON object.
 */
function extractAuthConfigFromInput(input) {
  const result = {
    authorization: "",
    auth: "",
    appkey: "",
    appname: ""
  };
  if (!input) return result;

  if (typeof input === "object") {
    collectAuthFields(input, result);
    if (!result.authorization && result.auth) result.authorization = result.auth;
    return result;
  }

  let text = String(input).trim();
  if (!text || text === "null" || text === "undefined") return result;

  if (text.startsWith("{") || text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text);
      collectAuthFields(parsed, result);
      if (result.authorization || result.auth) {
        if (!result.authorization && result.auth) result.authorization = result.auth;
        return result;
      }
    } catch {
      // Fall through to plain-string header/UUID extraction.
    }
  }

  text = text.replace(/^(?:authorization|auth)\s*[:=]\s*/i, "").trim();
  const uuidMatch = text.match(UUID_RE);
  if (uuidMatch && !/^bearer\s+/i.test(text)) {
    result.authorization = uuidMatch[0];
    return result;
  }
  result.authorization = text;
  return result;
}

/**
 * Create a 3.52youzai.com operator bridge managing config persistence and tbOrder queries.
 */
function createOperatorBridge(options = {}) {
  const configFile = String(options.configFile || "").trim();
  const fetchImpl = typeof options.fetchImpl === "function" ? options.fetchImpl : (...args) => global.fetch(...args);
  const nowFn = typeof options.now === "function" ? options.now : () => new Date();

  let memoryConfig = {
    baseUrl: DEFAULT_BASE_URL,
    timeType: "createdt",
    authorization: "",
    auth: "",
    appkey: "",
    appname: "",
    updatedAt: ""
  };

  function normalizeStoredConfig(raw = {}) {
    return {
      baseUrl: normalizeBaseUrl(raw.baseUrl),
      timeType: ALLOWED_TIME_TYPES.has(String(raw.timeType || "")) ? String(raw.timeType) : "createdt",
      authorization: String(raw.authorization || "").trim(),
      auth: String(raw.auth || "").trim(),
      appkey: String(raw.appkey || "").trim(),
      appname: String(raw.appname || "").trim(),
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
    fs.writeFileSync(tmpFile, JSON.stringify(normalized, null, 2), "utf8");
    fs.renameSync(tmpFile, configFile);
    return normalized;
  }

  function saveConfig(patch = {}) {
    const current = readConfig();
    if (patch.clear) {
      return writeConfig({
        ...current,
        baseUrl: patch.baseUrl ? normalizeBaseUrl(patch.baseUrl) : current.baseUrl,
        timeType: patch.timeType && ALLOWED_TIME_TYPES.has(patch.timeType) ? patch.timeType : current.timeType,
        authorization: "",
        auth: "",
        appkey: "",
        appname: "",
        updatedAt: nowFn().toISOString()
      });
    }

    const next = { ...current };
    if (patch.baseUrl !== undefined) next.baseUrl = normalizeBaseUrl(patch.baseUrl);
    if (patch.timeType !== undefined && ALLOWED_TIME_TYPES.has(String(patch.timeType))) {
      next.timeType = String(patch.timeType);
    }
    if (patch.token !== undefined && String(patch.token).trim() !== "") {
      const extracted = extractAuthConfigFromInput(patch.token);
      if (!extracted.authorization && !extracted.auth) {
        throw new Error("未识别到有效的 3.52youzai Token");
      }
      next.authorization = extracted.authorization || next.authorization;
      if (extracted.auth) next.auth = extracted.auth;
      if (extracted.appkey) next.appkey = extracted.appkey;
      if (extracted.appname) next.appname = extracted.appname;
    }
    if (patch.authorization !== undefined && typeof patch.authorization === "string") {
      next.authorization = patch.authorization.trim();
    }
    if (patch.auth !== undefined && typeof patch.auth === "string") {
      next.auth = patch.auth.trim();
    }
    next.updatedAt = nowFn().toISOString();
    return writeConfig(next);
  }

  function getStatus() {
    const cfg = readConfig();
    const rawToken = cfg.authorization || cfg.auth || "";
    const configured = Boolean(rawToken);
    return {
      success: true,
      provider: "3.52youzai.com",
      label: "悠哉运营商后台",
      configured,
      tokenMask: maskToken(rawToken),
      baseUrl: cfg.baseUrl,
      timeType: cfg.timeType,
      updatedAt: cfg.updatedAt,
      capabilities: ["tbOrderLookup", "unaccountedScan", "csvExport"],
      note: configured
        ? "已接入 3.52youzai.com 运营商 Token，可在订单面板深度扫描未入账与维权订单。"
        : "未配置 3.52youzai.com Token，当前默认扫描客服端订单接口；配置后可联合拉取未入账与维权明细。"
    };
  }

  async function postTbOrderPage(url, headers, payload) {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: {
        "content-type": "application/json;charset=UTF-8",
        accept: "application/json, text/plain, */*",
        ...headers
      },
      body: JSON.stringify(payload)
    });
    const text = await response.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(`3.52youzai 接口返回非 JSON（HTTP ${response.status}）`);
    }
    if (!response.ok) {
      throw new Error(`3.52youzai HTTP ${response.status}: ${json?.msg || json?.message || "请求失败"}`);
    }
    if (!json || Number(json.code) !== 200 || !json.data) {
      throw new Error(json?.msg || json?.message || "3.52youzai 接口返回异常（Token 可能已过期）");
    }
    return json.data;
  }

  function mapTbOrderRecord(r, baseUrl, ym, fallbackStatus) {
    const rawStatus = r?.status ?? fallbackStatus ?? "";
    const detailLink = normalizeUrlWithBase(r?.link || r?.detailLink || "", baseUrl);
    const imageUrl = normalizeUrlWithBase(r?.imageUrl || r?.imgUrl || r?.picUrl || r?.itemImg || r?.mainPic || "", baseUrl);
    const statusName = String(r?.statusName || "").trim();
    const defaultStatusLabel = Number(rawStatus) === 3 ? "订单失效/维权" : Number(rawStatus) === 0 ? "未入账" : "";
    return {
      ...r,
      orderNo: r?.parentOrderNo || r?.childOrderNo || r?.orderNo || "",
      parentOrderNo: r?.parentOrderNo || "",
      childOrderNo: r?.childOrderNo || "",
      rawStatus,
      status: statusName || defaultStatusLabel || rawStatus,
      statusName,
      statusStr: statusName || defaultStatusLabel,
      title: r?.title || "",
      payment: r?.payment ?? "",
      reUserBal: r?.reUserBal ?? "",
      nickName: r?.nickName || "",
      createdt: r?.createdt || 0,
      paydt: r?.paydt || 0,
      accountdt: r?.accountdt || 0,
      createdAt: formatLocalDateTimeFromSec(r?.createdt),
      paidAt: formatLocalDateTimeFromSec(r?.paydt),
      flowAt: formatLocalDateTimeFromSec(r?.accountdt || r?.refundFinishTime || r?.refundCreateTime),
      imageUrl,
      detailLink,
      ym,
      orderType: 0,
      platformKey: "taobao",
      platformName: "淘宝",
      source: "youzai_console"
    };
  }

  /**
   * Port of tb-orders.js findTbOrderList multi-month paginated scan.
   */
  async function queryTbOrders(params = {}) {
    const cfg = readConfig();
    const tokenOverride = params.token ? extractAuthConfigFromInput(params.token) : null;
    const authorization = tokenOverride?.authorization || cfg.authorization || cfg.auth;
    if (!authorization) {
      throw new Error("未配置 3.52youzai.com 运营商 Token，请先点击“配3.52Token”填入鉴权令牌。");
    }

    const userId = String(params.userId || "").trim();
    if (!userId || !/^\d{3,24}$/.test(userId)) {
      throw new Error("缺少有效的用户数字 UserId（无法查询 3.52youzai 淘宝订单）。");
    }

    const currentDate = nowFn();
    const curYear = currentDate.getFullYear();
    const curMonth = currentDate.getMonth() + 1;
    const rawYear = Number(params.year || curYear);
    const year = Math.min(curYear, Math.max(2020, Number.isFinite(rawYear) ? Math.trunc(rawYear) : curYear));
    const timeType = ALLOWED_TIME_TYPES.has(String(params.timeType || "")) ? String(params.timeType) : cfg.timeType;
    const unaccountedOnly = params.unaccountedOnly !== false;
    const size = Math.min(100, Math.max(1, Math.trunc(Number(params.size || 100) || 100)));
    const maxPagesPerMonth = Math.min(20, Math.max(1, Math.trunc(Number(params.maxPagesPerMonth || 5) || 5)));
    const requestIntervalMs = params.requestIntervalMs !== undefined ? Math.max(0, Number(params.requestIntervalMs) || 0) : 120;

    let startMonth = Math.min(12, Math.max(1, Math.trunc(Number(params.startMonth || 1) || 1)));
    let endMonth = Math.min(12, Math.max(1, Math.trunc(Number(params.endMonth || (year === curYear ? curMonth : 12)) || 12)));
    if (year === curYear && endMonth > curMonth) {
      endMonth = curMonth;
    }
    if (startMonth > endMonth) startMonth = endMonth;

    const baseUrl = normalizeBaseUrl(params.baseUrl || cfg.baseUrl);
    const apiUrl = `${baseUrl}${TB_ORDER_API_PATH}`;
    const headers = {
      authorization,
      ...(cfg.auth ? { auth: cfg.auth } : {}),
      ...(cfg.appkey ? { appkey: cfg.appkey } : {}),
      ...(cfg.appname ? { appname: cfg.appname } : {})
    };
    const statusPasses = unaccountedOnly ? UNACCOUNTED_STATUSES : [undefined];
    const records = [];
    let requestsMade = 0;

    // Scan newest months first so recent blocking refund/unsettled orders appear fastest.
    for (let m = endMonth; m >= startMonth; m -= 1) {
      const { startSec, endSec } = getMonthRangeUnixSeconds(year, m);
      const ym = `${year}-${pad2(m)}`;
      for (const st of statusPasses) {
        let current = 1;
        let pages = 1;
        while (current <= pages && current <= maxPagesPerMonth) {
          const payload = {
            size: String(size),
            current: String(current),
            userId,
            parentOrderNo: String(params.parentOrderNo || ""),
            queryTimeType: timeType,
            queryStartTime: String(startSec),
            queryEndTime: String(endSec)
          };
          if (typeof st === "number") payload.status = st;

          if (requestsMade > 0 && requestIntervalMs > 0) {
            await sleep(requestIntervalMs);
          }
          requestsMade += 1;
          const data = await postTbOrderPage(apiUrl, headers, payload);
          const pageRows = Array.isArray(data.records) ? data.records : [];
          pages = Math.max(1, parseInt(data.pages, 10) || 1);
          pageRows.forEach((row) => {
            records.push(mapTbOrderRecord(row, baseUrl, ym, st));
          });
          current += 1;
        }
      }
    }

    return {
      userId,
      year,
      startMonth,
      endMonth,
      timeType,
      unaccountedOnly,
      requestsMade,
      total: records.length,
      records
    };
  }

  return {
    getStatus,
    saveConfig,
    queryTbOrders,
    extractAuthConfigFromInput,
    getMonthRangeUnixSeconds,
    formatLocalDateTimeFromSec,
    maskToken
  };
}

module.exports = {
  createOperatorBridge,
  extractAuthConfigFromInput,
  getMonthRangeUnixSeconds,
  formatLocalDateTimeFromSec,
  maskToken
};
