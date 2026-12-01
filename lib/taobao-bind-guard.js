const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const orderMatcher = require("../public/js/order-matcher");
const {
  extractTaobaoOrderNumbers,
  sanitizeAlimamaText
} = require("./alimama-protocol");

const DEFAULT_TRIGGER_MARKER = "1e67c16aab15424eb6a8776443087c88.png";

const DEFAULT_REPLY_TEMPLATE = [
  "[随机表情]亲，刚为您通过淘宝 AI 核查到订单 {orderNo} 未绑定原因：{reason}",
  "-----[随机字符|5]-----",
  "如仍有疑问，请回复：人工 ~"
].join("\n");

const RANDOM_EMOJI_POOL = [
  "📣", "🍒", "🌛", "🎁", "🌸", "✨", "🍀", "🎈",
  "🌷", "🌟", "🍓", "🔔", "🎀", "💐", "🌈", "🌻",
  "🍉", "🍊", "🍑", "🌺", "🎉", "💫", "🍬", "🌼"
];
const RANDOM_ALNUM_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

function generateRandomChars(length = 5) {
  const count = Math.min(32, Math.max(1, Number.isFinite(Number(length)) ? Math.trunc(Number(length)) : 5));
  const bytes = crypto.randomBytes(count);
  let out = "";
  for (let i = 0; i < count; i += 1) {
    out += RANDOM_ALNUM_CHARS[bytes[i] % RANDOM_ALNUM_CHARS.length];
  }
  return out;
}

function expandReplyTemplateMacros(text) {
  return String(text || "")
    .replace(/\[随机表情\]/g, () => RANDOM_EMOJI_POOL[crypto.randomInt(RANDOM_EMOJI_POOL.length)])
    .replace(/\[随机字符(?:\|(\d+))?\]/g, (_match, lenStr) => generateRandomChars(lenStr ? Number(lenStr) : 5));
}

const ALL_PLATFORMS = [...orderMatcher.ALL_PLATFORM_KEYS || Object.keys(orderMatcher.PLATFORM_KEY_TO_ORDER_TYPE)];

const MAX_OBSERVATIONS_PER_PLATFORM = 400;
const MAX_OBSERVATIONS_PER_BUCKET = 80;

const BASELINE_PROFILES = {
  taobao: {
    validLengths: [19, 18],
    hasHyphen: false,
    prefix2: ["51", "52", "53", "33", "32", "31", "29", "28", "25", "40", "41", "42", "43", "44", "45"],
    lenPrefix2: [
      "19:51", "19:52", "19:53",
      "19:33", "19:32", "19:31", "19:29", "19:28", "19:25",
      "18:40", "18:41", "18:42", "18:43", "18:44", "18:45",
      "18:33", "18:29"
    ],
    prefix3: ["512", "511", "513", "331", "332"],
    lenPrefix3: ["19:512", "19:511", "19:513", "19:520", "19:331", "19:332", "19:329"]
  },
  douyin: {
    validLengths: [19],
    hasHyphen: false,
    prefix2: ["69", "68", "50"],
    lenPrefix2: ["19:69", "19:68", "19:50"],
    prefix3: ["691", "692", "693", "694", "695", "501", "502", "504", "680"],
    lenPrefix3: ["19:691", "19:692", "19:693", "19:694", "19:695", "19:501", "19:502", "19:504", "19:680"]
  },
  jd: {
    validLengths: [16, 15, 12, 13, 14],
    hasHyphen: false,
    prefix2: ["36", "35", "34", "33", "32", "31", "30", "29", "28"],
    lenPrefix2: [
      "16:36", "16:35", "16:34", "16:33", "16:32", "16:31", "16:30", "16:29", "16:28",
      "15:33", "15:32", "15:31", "15:30", "15:29", "15:28",
      "12:29", "12:28"
    ],
    prefix3: [],
    lenPrefix3: []
  },
  pdd: {
    validLengths: [22, 21, 23],
    hasHyphen: true,
    prefix2: [],
    lenPrefix2: ["hyphen:6-15", "hyphen:6-14", "hyphen:6-16"],
    prefix3: [],
    lenPrefix3: []
  },
  vip: {
    validLengths: [14, 15],
    hasHyphen: false,
    prefix2: ["26", "25", "24", "23"],
    lenPrefix2: ["14:26", "14:25", "14:24", "14:23"],
    prefix3: [],
    lenPrefix3: []
  },
  kuaishou: {
    validLengths: [16, 17, 19],
    hasHyphen: false,
    prefix2: ["26", "25", "24", "21"],
    lenPrefix2: ["16:26", "16:25", "16:24", "16:21"],
    prefix3: [],
    lenPrefix3: []
  },
  meituan: {
    validLengths: [19, 18, 17, 20],
    hasHyphen: false,
    prefix2: ["48", "49", "90", "34", "11", "12", "58"],
    lenPrefix2: ["18:90", "19:34", "19:11", "18:12", "17:58", "19:48", "19:49"],
    prefix3: ["330", "340", "110", "900", "120", "583"],
    lenPrefix3: ["19:330", "19:340", "19:110", "18:900", "18:120", "17:583"]
  },
  eleme: {
    validLengths: [19, 20, 21],
    hasHyphen: false,
    prefix2: ["80", "81", "40", "21", "30"],
    lenPrefix2: ["19:80", "19:81", "19:40", "20:80", "21:21"],
    prefix3: ["800", "803", "804", "404"],
    lenPrefix3: ["19:800", "19:803", "19:804", "19:404"]
  }
};

function createEmptyObservations() {
  const obj = {};
  ALL_PLATFORMS.forEach((p) => {
    obj[p] = [];
  });
  return obj;
}

function extractOrderFeatures(rawNo) {
  const clean = orderMatcher.normalizeOrderNo(rawNo);
  if (!clean || orderMatcher.isChineseMobileNumber(clean)) return null;
  const isHyphen = /^\d{6,8}-\d{10,18}$/.test(clean);
  const isPureDigits = /^\d{11,24}$/.test(clean);
  if (!isHyphen && !isPureDigits) return null;
  const len = clean.length;
  if (isHyphen) {
    const parts = clean.split("-");
    const shape = `hyphen:${parts[0].length}-${parts[1].length}`;
    return {
      orderNo: clean,
      len,
      hasHyphen: true,
      p2: "",
      p3: "",
      p4: "",
      lp2: shape,
      lp3: `${shape}:${parts[0].slice(0, 2)}`,
      lp4: `${shape}:${parts[0].slice(0, 3)}`
    };
  }
  const p2 = clean.slice(0, 2);
  const p3 = clean.slice(0, 3);
  const p4 = clean.slice(0, 4);
  return {
    orderNo: clean,
    len,
    hasHyphen: false,
    p2,
    p3,
    p4,
    lp2: `${len}:${p2}`,
    lp3: `${len}:${p3}`,
    lp4: `${len}:${p4}`
  };
}

/**
 * Retain up to maxTotal observations while capping each len:prefix3 bucket so bursts never evict rarer active shards.
 */
function capObservationsWithStratification(items = [], maxTotal = MAX_OBSERVATIONS_PER_PLATFORM, maxPerBucket = MAX_OBSERVATIONS_PER_BUCKET) {
  const bucketCounts = new Map();
  const kept = [];
  for (const item of items) {
    if (!item || !item.orderNo) continue;
    const feat = item.lp4 ? item : { ...(extractOrderFeatures(item.orderNo) || {}), ...item };
    const bucket = feat.lp3 || feat.lp2 || String(feat.len || "misc");
    const c = bucketCounts.get(bucket) || 0;
    if (c >= maxPerBucket) continue;
    bucketCounts.set(bucket, c + 1);
    kept.push(feat);
    if (kept.length >= maxTotal) break;
  }
  return kept;
}

function defaultGuardSettings() {
  return {
    enabled: true,
    replyMode: "text",
    sendReasonText: true,
    sendCertImage: false,
    replyTemplate: DEFAULT_REPLY_TEMPLATE,
    cooldownMinutes: 60,
    triggerLookbackMinutes: 15,
    orderSearchWindowMinutes: 25,
    sampleIntervalHours: 4,
    skipIfHumanRepliedAfter: true,
    triggerMarkers: [DEFAULT_TRIGGER_MARKER]
  };
}

function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function resolveReplyModeAndFlags(raw = {}, d = defaultGuardSettings()) {
  const explicitMode = String(raw.replyMode || "").trim().toLowerCase();
  if (explicitMode === "text" || explicitMode === "image" || explicitMode === "both") {
    return {
      replyMode: explicitMode,
      sendReasonText: explicitMode !== "image",
      sendCertImage: explicitMode !== "text"
    };
  }
  const sendReasonText = raw.sendReasonText === undefined ? d.sendReasonText : Boolean(raw.sendReasonText);
  const sendCertImage = raw.sendCertImage === undefined ? d.sendCertImage : Boolean(raw.sendCertImage);
  const replyMode = sendCertImage ? (sendReasonText ? "both" : "image") : "text";
  return { replyMode, sendReasonText, sendCertImage };
}

function normalizeSettings(raw = {}) {
  const d = defaultGuardSettings();
  const markers = Array.isArray(raw.triggerMarkers)
    ? raw.triggerMarkers.map((s) => String(s || "").trim()).filter(Boolean)
    : d.triggerMarkers;
  const { replyMode, sendReasonText, sendCertImage } = resolveReplyModeAndFlags(raw, d);
  const rawTpl = typeof raw.replyTemplate === "string" ? raw.replyTemplate.trim() : "";
  return {
    enabled: raw.enabled === undefined ? d.enabled : Boolean(raw.enabled),
    replyMode,
    sendReasonText,
    sendCertImage,
    replyTemplate: rawTpl ? rawTpl.slice(0, 1200) : d.replyTemplate,
    cooldownMinutes: Math.round(clampNumber(raw.cooldownMinutes, 1, 1440, d.cooldownMinutes)),
    triggerLookbackMinutes: Math.round(clampNumber(raw.triggerLookbackMinutes, 2, 120, d.triggerLookbackMinutes)),
    orderSearchWindowMinutes: Math.round(clampNumber(raw.orderSearchWindowMinutes, 5, 180, d.orderSearchWindowMinutes)),
    sampleIntervalHours: Math.round(clampNumber(raw.sampleIntervalHours, 1, 48, d.sampleIntervalHours)),
    skipIfHumanRepliedAfter: raw.skipIfHumanRepliedAfter === undefined ? d.skipIfHumanRepliedAfter : Boolean(raw.skipIfHumanRepliedAfter),
    triggerMarkers: markers.length ? [...new Set(markers)].slice(0, 10) : [...d.triggerMarkers]
  };
}

function parseTimeMs(val) {
  if (!val) return 0;
  if (typeof val === "number" && Number.isFinite(val)) {
    return val > 0 && val < 1e12 ? val * 1000 : val;
  }
  const str = String(val).trim();
  if (!str) return 0;
  if (/^\d+$/.test(str)) {
    const n = Number(str);
    return n > 0 && n < 1e12 ? n * 1000 : n;
  }
  const parsed = Date.parse(str.replace(/\//g, "-").replace(" ", "T"));
  return Number.isNaN(parsed) ? 0 : parsed;
}

function sanitizeRecentLogEntry(entry) {
  if (!entry || typeof entry !== "object") return entry;
  return {
    ...entry,
    ...(entry.reason ? { reason: sanitizeAlimamaText(entry.reason) } : {}),
    ...(entry.detail ? { detail: sanitizeAlimamaText(entry.detail) } : {})
  };
}

function buildCustomerReplyText(summary, orderNo, options = {}) {
  const lines = Array.isArray(summary?.lines) ? summary.lines : [];
  const cleanOrderNo = String(
    (lines.length === 1 && lines[0]?.orderNo) || orderNo || ""
  ).replace(/\s+/g, "").trim();

  let reasonText = "未查到本渠道跟单绑定记录";
  if (lines.length === 1) {
    const line = lines[0];
    const cleanReason = sanitizeAlimamaText(line.reason || "");
    if (line.state === "lost_reason") {
      reasonText = cleanReason || "未查到本渠道跟单绑定记录";
    } else if (line.state === "invalid") {
      reasonText = `当前状态为【${cleanReason || "异常"}】，无法产生返利`;
    } else {
      reasonText = "未检测到本渠道返利跟单关系（可能使用了其他淘客礼金/红包或未通过返利链接下单）";
    }
  } else if (lines.length > 1) {
    const formattedLines = lines.map((l) => (
      l.state === "found"
        ? `${l.orderNo} √ 已有（系统同步中）`
        : `${l.orderNo} × ${sanitizeAlimamaText(l.reason || "")}`
    ));
    reasonText = `该父订单共拆分为 ${lines.length} 笔子订单：\n${formattedLines.join("\n")}`;
  }

  const rawTpl = typeof options.template === "string" && options.template.trim()
    ? options.template.trim()
    : DEFAULT_REPLY_TEMPLATE;

  const rendered = rawTpl
    .replace(/\{\{\s*orderNo\s*\}\}|\{orderNo\}/g, cleanOrderNo)
    .replace(/\{\{\s*reason\s*\}\}|\{reason\}/g, reasonText);

  return sanitizeAlimamaText(expandReplyTemplateMacros(rendered));
}

function resolvePlatformKey(input) {
  if (input === null || input === undefined) return "";
  if (typeof input === "number" || /^\d+$/.test(String(input).trim())) {
    return orderMatcher.ORDER_TYPE_TO_PLATFORM_KEY[Number(input)] || "";
  }
  const key = String(input).trim().toLowerCase();
  return ALL_PLATFORMS.includes(key) ? key : "";
}

function createTaobaoBindGuard(options = {}) {
  const configFile = String(options.configFile || "").trim();
  const alimamaBridge = options.alimamaBridge;
  const listRecentContacts = typeof options.listRecentContacts === "function" ? options.listRecentContacts : null;
  const fetchContactMessages = typeof options.fetchContactMessages === "function" ? options.fetchContactMessages : null;
  const fetchYouChatOrders = typeof options.fetchYouChatOrders === "function" ? options.fetchYouChatOrders : null;
  const uploadChatImage = typeof options.uploadChatImage === "function" ? options.uploadChatImage : null;
  const sendChatMessage = typeof options.sendChatMessage === "function" ? options.sendChatMessage : null;
  const onEvent = typeof options.onEvent === "function" ? options.onEvent : () => {};
  const nowFn = typeof options.now === "function" ? options.now : () => new Date();
  const imageSendDelayMs = Number.isFinite(Number(options.imageSendDelayMs))
    ? Math.max(0, Number(options.imageSendDelayMs))
    : 1500;

  const inFlightOrders = new Set();
  const inFlightTriggers = new Set();
  const platformHandlers = new Map();
  let scanRunning = false;
  let sampleRunning = false;

  function loadInitialState() {
    const defaults = {
      settings: defaultGuardSettings(),
      lastSampleAt: "",
      observations: createEmptyObservations(),
      orderSentMap: {},
      processedTriggers: {},
      stats: {
        triggeredCount: 0,
        sentImageCount: 0,
        sentTextOnlyCount: 0,
        skippedFoundCount: 0,
        skippedCooldownCount: 0,
        skippedNonTaobaoCount: 0,
        lastScanAt: "",
        lastError: ""
      },
      recentLogs: []
    };
    if (!configFile || !fs.existsSync(configFile)) return defaults;
    try {
      const parsed = JSON.parse(fs.readFileSync(configFile, "utf8"));
      const obs = createEmptyObservations();
      ALL_PLATFORMS.forEach((p) => {
        if (Array.isArray(parsed.observations?.[p])) {
          obs[p] = capObservationsWithStratification(parsed.observations[p]);
        }
      });
      return {
        settings: normalizeSettings(parsed.settings || {}),
        lastSampleAt: String(parsed.lastSampleAt || ""),
        observations: obs,
        orderSentMap: parsed.orderSentMap && typeof parsed.orderSentMap === "object" ? parsed.orderSentMap : {},
        processedTriggers: parsed.processedTriggers && typeof parsed.processedTriggers === "object" ? parsed.processedTriggers : {},
        stats: { ...defaults.stats, ...(parsed.stats || {}) },
        recentLogs: Array.isArray(parsed.recentLogs) ? parsed.recentLogs.map(sanitizeRecentLogEntry).slice(0, 60) : []
      };
    } catch {
      return defaults;
    }
  }

  let state = loadInitialState();

  function saveState() {
    if (!configFile) return;
    try {
      const nowMs = nowFn().getTime();
      // Prune stale cooldown entries (> 48h) and trigger cache (> 48h)
      const ttl48h = 48 * 60 * 60 * 1000;
      for (const [k, ts] of Object.entries(state.orderSentMap)) {
        if (!Number.isFinite(Number(ts)) || nowMs - Number(ts) > ttl48h) delete state.orderSentMap[k];
      }
      for (const [k, info] of Object.entries(state.processedTriggers)) {
        const ts = Number(info?.at || 0);
        if (!Number.isFinite(ts) || nowMs - ts > ttl48h) delete state.processedTriggers[k];
      }
      state.recentLogs = state.recentLogs.slice(0, 60);
      fs.mkdirSync(path.dirname(configFile), { recursive: true });
      const tmp = `${configFile}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`, "utf8");
      fs.renameSync(tmp, configFile);
    } catch {
      // Ignore non-fatal disk persistence errors.
    }
  }

  function buildOrderMatcherPrefixProfile() {
    const nowMs = nowFn().getTime();
    const maxAgeMs = 14 * 24 * 60 * 60 * 1000;
    const out = {};
    const countMaps = {};

    for (const platform of ALL_PLATFORMS) {
      const base = BASELINE_PROFILES[platform] || { validLengths: [], hasHyphen: false, prefix2: [], lenPrefix2: [], prefix3: [], lenPrefix3: [] };
      const obs = (state.observations[platform] || []).filter((o) => o && (nowMs - Number(o.seenAt || 0) <= maxAgeMs));
      const p2Counts = new Map();
      const p3Counts = new Map();
      const lp2Counts = new Map();
      const lp3Counts = new Map();
      const lp4Counts = new Map();
      const lenCounts = new Map();

      for (const rawItem of obs) {
        const item = rawItem.lp4 ? rawItem : (extractOrderFeatures(rawItem.orderNo) || rawItem);
        const lenNum = Number(item.len || String(item.orderNo || "").length || 0);
        if (lenNum > 0) lenCounts.set(lenNum, (lenCounts.get(lenNum) || 0) + 1);
        if (item.p2) p2Counts.set(item.p2, (p2Counts.get(item.p2) || 0) + 1);
        if (item.p3) p3Counts.set(item.p3, (p3Counts.get(item.p3) || 0) + 1);
        if (item.lp2) lp2Counts.set(item.lp2, (lp2Counts.get(item.lp2) || 0) + 1);
        if (item.lp3) lp3Counts.set(item.lp3, (lp3Counts.get(item.lp3) || 0) + 1);
        if (item.lp4) lp4Counts.set(item.lp4, (lp4Counts.get(item.lp4) || 0) + 1);
      }

      const observedLengths = [...lenCounts.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
      // Once enough real samples exist (>= 5), trust observed order lengths over static baseline lengths
      const validLengths = obs.length >= 5 && observedLengths.length
        ? observedLengths
        : [...new Set([...observedLengths, ...(base.validLengths || [])])];

      const learnedP2 = [...p2Counts.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
      const learnedP3 = [...p3Counts.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
      const learnedLp2 = [...lp2Counts.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
      const learnedLp3 = [...lp3Counts.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
      const learnedLp4 = [...lp4Counts.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);

      countMaps[platform] = { p2Counts, p3Counts, lp2Counts, lp3Counts, lp4Counts, lenCounts };
      out[platform] = {
        label: orderMatcher.PLATFORM_LABELS[platform] || platform,
        orderType: orderMatcher.PLATFORM_KEY_TO_ORDER_TYPE[platform],
        hasHyphen: Boolean(base.hasHyphen),
        validLengths,
        observedLengths,
        prefix2: [...new Set([...learnedP2, ...(base.prefix2 || [])])].slice(0, 24),
        lenPrefix2: [...new Set([...learnedLp2, ...(base.lenPrefix2 || [])])].slice(0, 36),
        prefix3: [...new Set([...learnedP3, ...(base.prefix3 || [])])].slice(0, 48),
        lenPrefix3: [...new Set([...learnedLp3, ...(base.lenPrefix3 || [])])].slice(0, 48),
        lenPrefix4: learnedLp4.slice(0, 64),
        sampledCount: obs.length
      };
    }

    // Hierarchical disambiguation: disambiguate fine prefixes (lp4, lp3) first; protect coarse lp2/p2 when platform owns finer sub-shards (e.g. taobao 19:331 vs meituan 19:330)
    for (const p of ALL_PLATFORMS) {
      const ownCounts = countMaps[p];
      out[p].lenPrefix4 = out[p].lenPrefix4.filter((tok) => {
        const ownN = ownCounts.lp4Counts.get(tok) || 0;
        for (const other of ALL_PLATFORMS) {
          if (other === p) continue;
          if ((countMaps[other].lp4Counts.get(tok) || 0) > ownN) return false;
        }
        return true;
      });
      out[p].lenPrefix3 = out[p].lenPrefix3.filter((tok) => {
        const ownN = ownCounts.lp3Counts.get(tok) || 0;
        for (const other of ALL_PLATFORMS) {
          if (other === p) continue;
          if ((countMaps[other].lp3Counts.get(tok) || 0) > ownN) return false;
        }
        return true;
      });
    }

    for (const p of ALL_PLATFORMS) {
      const ownCounts = countMaps[p];
      out[p].lenPrefix2 = out[p].lenPrefix2.filter((tok) => {
        const ownN = ownCounts.lp2Counts.get(tok) || 0;
        if (ownN > 0) return true;
        // Keep coarse lp2 (e.g. taobao 19:33) if platform owns any finer 3-digit shard under it (e.g. 19:331)
        const hasFinerSubShard = out[p].lenPrefix3.some((lp3Tok) => lp3Tok.startsWith(tok));
        if (hasFinerSubShard) return true;
        for (const other of ALL_PLATFORMS) {
          if (other === p) continue;
          if ((countMaps[other].lp2Counts.get(tok) || 0) > 0) return false;
        }
        return true;
      });
      out[p].prefix2 = out[p].prefix2.filter((tok) => {
        const ownN = ownCounts.p2Counts.get(tok) || 0;
        if (ownN > 0) return true;
        const hasFinerSubShard = out[p].prefix3.some((p3Tok) => p3Tok.startsWith(tok));
        if (hasFinerSubShard) return true;
        for (const other of ALL_PLATFORMS) {
          if (other === p) continue;
          if ((countMaps[other].p2Counts.get(tok) || 0) > 0) return false;
        }
        return true;
      });

      const lenText = out[p].validLengths.length ? `${out[p].validLengths.join("/")}位` : "--";
      if (out[p].hasHyphen) {
        const shapes = out[p].lenPrefix2.filter((s) => s.startsWith("hyphen:")).slice(0, 3).map((s) => s.replace("hyphen:", ""));
        out[p].summaryLabel = `${lenText} 连字符${shapes.length ? `(${shapes.join(",")})` : ""}`;
      } else {
        const lpPreview = out[p].lenPrefix2.slice(0, 6).map((tok) => {
          const [lenPart, prePart] = tok.split(":");
          return `${lenPart}:${prePart}*`;
        });
        out[p].summaryLabel = lpPreview.length ? `${lenText} [${lpPreview.join(", ")}]` : lenText;
      }
      out[p]._counts = countMaps[p];
    }

    return out;
  }

  function exportPublicPrefixProfile(profile) {
    const clean = {};
    for (const p of ALL_PLATFORMS) {
      if (!profile[p]) continue;
      const { _counts, ...rest } = profile[p];
      clean[p] = rest;
    }
    return clean;
  }

  function syncPrefixProfileToMatcher() {
    const profile = buildOrderMatcherPrefixProfile();
    orderMatcher.setLearnedOrderPrefixes(exportPublicPrefixProfile(profile));
    return profile;
  }

  function recordObservedOrders(platformOrOrderType, rawOrders = []) {
    const platformKey = resolvePlatformKey(platformOrOrderType);
    if (!platformKey) return 0;
    const nowMs = nowFn().getTime();
    const list = Array.isArray(rawOrders) ? rawOrders : [];
    const existing = state.observations[platformKey] || [];
    const seenNos = new Set(existing.map((item) => item.orderNo));
    let added = 0;

    for (const row of list) {
      const no = typeof row === "string"
        ? row.trim()
        : String(row?.parentOrderNo || row?.orderNo || row?.orderId || row?.tradeParentId || "").trim();
      const feat = extractOrderFeatures(no);
      if (!feat) continue;
      if (seenNos.has(feat.orderNo)) continue;
      seenNos.add(feat.orderNo);
      existing.unshift({
        ...feat,
        seenAt: nowMs
      });
      added += 1;
    }

    if (added > 0) {
      state.observations[platformKey] = capObservationsWithStratification(existing);
      syncPrefixProfileToMatcher();
      saveState();
    }
    return added;
  }

  function findStrongerOwnerPlatform(feat, targetPlatform, profile) {
    const targetCounts = profile[targetPlatform]?._counts;
    const targetLp4 = targetCounts?.lp4Counts?.get(feat.lp4) || 0;
    const targetLp3 = targetCounts?.lp3Counts?.get(feat.lp3) || 0;
    const targetLp2 = targetCounts?.lp2Counts?.get(feat.lp2) || 0;
    const targetBaseline = BASELINE_PROFILES[targetPlatform] || {};
    const targetKnowsLp3 = targetLp3 > 0 || (Array.isArray(profile[targetPlatform]?.lenPrefix3) && profile[targetPlatform].lenPrefix3.includes(feat.lp3));

    // Level 1 (finest): 4-digit length:prefix ownership (e.g. 19:3301 Meituan vs 19:3316 Taobao)
    let bestLp4Owner = "";
    let bestLp4Count = targetLp4;
    for (const other of ALL_PLATFORMS) {
      if (other === targetPlatform) continue;
      const c4 = profile[other]?._counts?.lp4Counts?.get(feat.lp4) || 0;
      if (c4 > bestLp4Count && c4 > 0) {
        bestLp4Count = c4;
        bestLp4Owner = other;
      }
    }
    if (bestLp4Owner) return bestLp4Owner;
    if (targetLp4 > 0) return "";

    // Level 2: 3-digit length:prefix ownership (e.g. 19:330 Meituan vs 19:331 Taobao)
    let bestLp3Owner = "";
    let bestLp3Count = targetLp3;
    for (const other of ALL_PLATFORMS) {
      if (other === targetPlatform) continue;
      const oc = profile[other]?._counts;
      const c3 = oc?.lp3Counts?.get(feat.lp3) || 0;
      const baselineKnowsLp3 = Array.isArray(BASELINE_PROFILES[other]?.lenPrefix3) && BASELINE_PROFILES[other].lenPrefix3.includes(feat.lp3);
      if ((c3 > bestLp3Count && c3 > 0) || (!targetKnowsLp3 && baselineKnowsLp3)) {
        bestLp3Count = Math.max(c3, 1);
        bestLp3Owner = other;
      }
    }
    if (bestLp3Owner) return bestLp3Owner;
    if (targetKnowsLp3) return "";

    // Level 3 (coarsest fallback): only transfer ownership on 2-digit lp2 if target has zero baseline/live support AND another platform holds multiple distinct 3-digit sub-shards under that lp2
    const targetHasBaselineLp2 = Array.isArray(targetBaseline.lenPrefix2) && targetBaseline.lenPrefix2.includes(feat.lp2);
    if (targetLp2 > 0 || targetHasBaselineLp2) return "";

    let bestLp2Owner = "";
    let bestLp2Count = 0;
    for (const other of ALL_PLATFORMS) {
      if (other === targetPlatform) continue;
      const c2 = profile[other]?._counts?.lp2Counts?.get(feat.lp2) || 0;
      if (c2 > bestLp2Count && c2 > 0) {
        bestLp2Count = c2;
        bestLp2Owner = other;
      }
    }
    return bestLp2Owner;
  }

  function isTaobaoRolloverNeighbor(feat, tbRule) {
    if (!feat || feat.hasHyphen || !tbRule || !tbRule._counts) return false;
    const p2Num = Number(feat.p2);
    if (!Number.isFinite(p2Num)) return false;
    for (const [obsLp2, count] of tbRule._counts.lp2Counts.entries()) {
      if (count <= 0) continue;
      const [lenStr, p2Str] = String(obsLp2).split(":");
      if (Number(lenStr) !== feat.len) continue;
      const obsP2Num = Number(p2Str);
      if (Number.isFinite(obsP2Num) && Math.abs(obsP2Num - p2Num) <= 1) {
        return true;
      }
    }
    return false;
  }

  /**
   * Classify a candidate order number using multi-platform (length + shape + prefix) sampling + context.
   */
  function classifyCandidateOrder(orderNo, contextMessages = [], msgIndex = -1) {
    const clean = orderMatcher.normalizeOrderNo(orderNo);
    const feat = extractOrderFeatures(clean);
    if (!feat) {
      return { isTaobao: false, platformKey: "invalid", label: "无效号码", reason: "非有效订单号" };
    }

    const profile = syncPrefixProfileToMatcher();
    const inferred = orderMatcher.inferPlatformFromMessageContext(contextMessages, msgIndex, clean);
    const baseResult = {
      isTaobao: false,
      platformKey: inferred.primaryPlatformKey,
      orderType: inferred.primaryOrderType,
      label: inferred.primaryLabel,
      length: feat.len,
      lp2: feat.lp2,
      confidence: inferred.confidence,
      supportedLookup: platformHandlers.has(inferred.primaryPlatformKey)
    };

    if (feat.hasHyphen) {
      return {
        ...baseResult,
        platformKey: "pdd",
        orderType: orderMatcher.PLATFORM_KEY_TO_ORDER_TYPE.pdd,
        label: "拼多多",
        supportedLookup: platformHandlers.has("pdd"),
        reason: `连字符单号（长度 ${feat.len} 位）属于拼多多格式`
      };
    }

    const tbRule = profile.taobao;
    // 1. Strict Taobao length gate (learned from sampled orders, never 15/16/17 or >=20 digits)
    if (!tbRule.validLengths.includes(feat.len)) {
      const altPlatform = inferred.primaryPlatformKey !== "taobao"
        ? inferred.primaryPlatformKey
        : (ALL_PLATFORMS.find((p) => p !== "taobao" && (profile[p].lenPrefix2.includes(feat.lp2) || profile[p].validLengths.includes(feat.len))) || "jd");
      return {
        ...baseResult,
        platformKey: altPlatform,
        orderType: orderMatcher.PLATFORM_KEY_TO_ORDER_TYPE[altPlatform] ?? 1,
        label: orderMatcher.PLATFORM_LABELS[altPlatform] || "非淘宝平台",
        supportedLookup: platformHandlers.has(altPlatform),
        reason: `单号长度 ${feat.len} 位不符合淘宝长度特征（当前淘宝单号为 ${tbRule.validLengths.join("/")} 位）`
      };
    }

    // 2. Check if another sampled platform explicitly owns this (length + prefix) signature
    const strongerOwner = findStrongerOwnerPlatform(feat, "taobao", profile);
    if (strongerOwner) {
      const ownerLabel = orderMatcher.PLATFORM_LABELS[strongerOwner] || strongerOwner;
      return {
        ...baseResult,
        platformKey: strongerOwner,
        orderType: orderMatcher.PLATFORM_KEY_TO_ORDER_TYPE[strongerOwner] ?? inferred.primaryOrderType,
        label: ownerLabel,
        supportedLookup: platformHandlers.has(strongerOwner),
        reason: `特征 ${feat.lp2}* 已由采样样本识别为${ownerLabel}订单`
      };
    }

    // 3. Static / baseline Douyin guard unless context strongly overrides
    const dyRule = profile.douyin;
    const isBaselineDouyin = (dyRule.lenPrefix2.includes(feat.lp2) || dyRule.prefix2.includes(feat.p2))
      && !tbRule.lenPrefix2.includes(feat.lp2)
      && (tbRule._counts?.lp2Counts?.get(feat.lp2) || 0) === 0;
    if (inferred.primaryPlatformKey === "douyin" || (isBaselineDouyin && inferred.primaryPlatformKey !== "taobao")) {
      return {
        ...baseResult,
        platformKey: "douyin",
        orderType: orderMatcher.PLATFORM_KEY_TO_ORDER_TYPE.douyin,
        label: "抖音",
        supportedLookup: platformHandlers.has("douyin"),
        reason: `号段 ${feat.lp2}* / 上下文属于抖音订单`
      };
    }

    if (inferred.primaryPlatformKey !== "taobao") {
      return {
        ...baseResult,
        reason: `推断为 ${inferred.primaryLabel}（${inferred.reason}）`
      };
    }

    // 4. When Taobao has >= 10 sampled orders, require (length + prefix4/3/2) or +1 rollover match
    if (tbRule.sampledCount >= 10) {
      const inTaobaoProfile = (Array.isArray(tbRule.lenPrefix4) && tbRule.lenPrefix4.includes(feat.lp4))
        || (Array.isArray(tbRule.lenPrefix3) && tbRule.lenPrefix3.includes(feat.lp3))
        || tbRule.lenPrefix2.includes(feat.lp2)
        || isTaobaoRolloverNeighbor(feat, tbRule);
      if (!inTaobaoProfile) {
        return {
          ...baseResult,
          platformKey: "unknown_19digit",
          label: "非活跃淘宝号段",
          supportedLookup: false,
          reason: `号段特征 ${feat.lp2}* 不在近期采样淘宝号段内`
        };
      }
    }

    return {
      isTaobao: true,
      platformKey: "taobao",
      orderType: orderMatcher.PLATFORM_KEY_TO_ORDER_TYPE.taobao,
      label: "淘宝",
      length: feat.len,
      lp2: feat.lp2,
      confidence: inferred.confidence,
      supportedLookup: true,
      reason: inferred.reason
    };
  }

  function registerPlatformHandler(platformKey, handlerFn) {
    const key = resolvePlatformKey(platformKey);
    if (!key || typeof handlerFn !== "function") return false;
    platformHandlers.set(key, handlerFn);
    return true;
  }

  function appendLog(entry) {
    state.recentLogs.unshift(sanitizeRecentLogEntry({
      at: nowFn().toISOString(),
      ...entry
    }));
    state.recentLogs = state.recentLogs.slice(0, 60);
  }

  function emitEvent(type, extra = {}) {
    try {
      onEvent({
        type,
        at: nowFn().toISOString(),
        status: getStatus(),
        ...extra
      });
    } catch {
      // Ignore event broadcast failures.
    }
  }

  function messageMatchesTrigger(msg, markers) {
    if (!msg || !markers.length) return "";
    const src = String(msg.msgSource ?? msg.source ?? "").toLowerCase();
    // Ignore customer incoming messages unless robot tag is somehow unset; trigger is sent by robot/system
    if (msg.direction === "incoming" || src === "0") return "";
    const text = [msg.content, msg.msg, msg.message, msg.text, msg.cardUrl, msg.url].filter(Boolean).join(" ");
    if (!text) return "";
    const lower = text.toLowerCase();
    return markers.find((m) => lower.includes(String(m).toLowerCase())) || "";
  }

  function extractOrderCandidatesBeforeTrigger(messages, triggerIdx, triggerTimeMs, lookbackMs) {
    const out = [];
    const seen = new Set();
    for (let i = triggerIdx - 1; i >= 0 && i >= triggerIdx - 25; i -= 1) {
      const m = messages[i];
      if (!m) continue;
      const mTime = parseTimeMs(m.sortTime || m.sendTime || m.createDate || m.createTime || m.time || 0);
      if (triggerTimeMs && mTime && triggerTimeMs - mTime > lookbackMs) break;

      const src = String(m.msgSource ?? m.source ?? "").toLowerCase();
      const isCustomerMsg = m.direction === "incoming" || src === "0";
      if (!isCustomerMsg) continue;

      const text = [m.content, m.msg, m.message, m.text].filter(Boolean).join(" ");
      const nos = extractTaobaoOrderNumbers(text);
      const allNos = orderMatcher.extractOrderNumbersFromText(text);
      for (const no of [...nos, ...allNos]) {
        if (!seen.has(no)) {
          seen.add(no);
          out.push({ orderNo: no, msgIndex: i });
        }
      }
    }
    return out;
  }

  function hasHumanRepliedAfter(messages, triggerIdx, triggerTimeMs) {
    for (let i = triggerIdx + 1; i < messages.length; i += 1) {
      const m = messages[i];
      if (!m) continue;
      const src = String(m.msgSource ?? m.source ?? "");
      const isHumanAgent = (m.direction === "outgoing" || src === "2") && !m.isRobot && src !== "1";
      if (!isHumanAgent) continue;
      const mTime = parseTimeMs(m.sortTime || m.sendTime || m.createDate || m.createTime || m.time || 0);
      if (!triggerTimeMs || !mTime || mTime >= triggerTimeMs - 2000) {
        return true;
      }
    }
    return false;
  }

  async function processSingleTrigger({ contact, messages, triggerIdx, marker }) {
    const nowMs = nowFn().getTime();
    const triggerMsg = messages[triggerIdx];
    const contactId = String(contact?.id || contact?.contactId || triggerMsg?.contactId || "").trim();
    const userName = String(contact?.userName || contact?.wxid || "").trim();
    const accountId = String(contact?.accountId || contact?.accId || contact?.robot?.accountId || "").trim();
    const contactName = String(contact?.nickName || contact?.userNick || contact?.userRemark || userName || contactId);
    const triggerTimeMs = parseTimeMs(triggerMsg.sortTime || triggerMsg.sendTime || triggerMsg.createDate || triggerMsg.createTime || triggerMsg.time || 0) || nowMs;
    const stableTriggerId = String(triggerMsg.msgId || triggerMsg.messageId || triggerMsg.chatContentId || triggerMsg.id || triggerTimeMs);
    const triggerKey = `${contactId}:${stableTriggerId}:${marker}`;

    if (state.processedTriggers[triggerKey] || inFlightTriggers.has(triggerKey)) {
      return { handled: false, status: "already_processed" };
    }

    const prevRetry = state.triggerRetryMap?.[triggerKey];
    if (prevRetry && prevRetry.count < 2 && nowMs - Number(prevRetry.lastAt || 0) < 90 * 1000) {
      return { handled: false, status: "retry_backoff" };
    }

    if (state.settings.skipIfHumanRepliedAfter && hasHumanRepliedAfter(messages, triggerIdx, triggerTimeMs)) {
      state.processedTriggers[triggerKey] = { at: nowMs, status: "skipped_human_replied" };
      saveState();
      return { handled: false, status: "skipped_human_replied" };
    }

    const candidates = extractOrderCandidatesBeforeTrigger(
      messages,
      triggerIdx,
      triggerTimeMs,
      state.settings.orderSearchWindowMinutes * 60 * 1000
    );
    if (!candidates.length) {
      state.processedTriggers[triggerKey] = { at: nowMs, status: "no_order_no" };
      saveState();
      return { handled: false, status: "no_order_no" };
    }

    const primaryCandidate = candidates[0];
    const orderNo = primaryCandidate.orderNo;
    const classification = classifyCandidateOrder(orderNo, messages, primaryCandidate.msgIndex);

    state.stats.triggeredCount = Number(state.stats.triggeredCount || 0) + 1;

    if (!classification.isTaobao) {
      const altHandler = platformHandlers.get(classification.platformKey);
      if (typeof altHandler === "function") {
        inFlightTriggers.add(triggerKey);
        inFlightOrders.add(orderNo);
        try {
          const altRes = await altHandler({
            contactId,
            userName,
            accountId,
            contactName,
            orderNo,
            classification,
            triggerKey
          });
          if (altRes && altRes.handled) {
            state.processedTriggers[triggerKey] = { at: nowMs, status: altRes.status || "handled_alt_platform", orderNo, platform: classification.platformKey };
            saveState();
            return altRes;
          }
        } catch (altErr) {
          state.stats.lastError = altErr?.message || String(altErr);
        } finally {
          inFlightTriggers.delete(triggerKey);
          inFlightOrders.delete(orderNo);
        }
      }

      state.stats.skippedNonTaobaoCount = Number(state.stats.skippedNonTaobaoCount || 0) + 1;
      state.processedTriggers[triggerKey] = { at: nowMs, status: "skipped_non_taobao", orderNo, platform: classification.platformKey };
      appendLog({
        contactId,
        contactName,
        orderNo,
        platformKey: classification.platformKey,
        status: "skipped_non_taobao",
        detail: `${classification.label}单号（${classification.reason}），未调用淘宝查单`
      });
      saveState();
      return { handled: false, status: "skipped_non_taobao", orderNo, classification };
    }

    // Enforce 1-hour (cooldownMinutes) per-order anti-spam lock
    const cooldownMs = state.settings.cooldownMinutes * 60 * 1000;
    const lastSentMs = Number(state.orderSentMap[orderNo] || 0);
    if (lastSentMs > 0 && nowMs - lastSentMs < cooldownMs) {
      state.stats.skippedCooldownCount = Number(state.stats.skippedCooldownCount || 0) + 1;
      state.processedTriggers[triggerKey] = { at: nowMs, status: "skipped_cooldown", orderNo };
      appendLog({
        contactId,
        contactName,
        orderNo,
        platformKey: "taobao",
        status: "skipped_cooldown",
        detail: `单号 ${orderNo} 在 ${state.settings.cooldownMinutes} 分钟冷却期内已发过诊断结果，防刷屏跳过`
      });
      saveState();
      return { handled: false, status: "skipped_cooldown", orderNo };
    }

    if (inFlightOrders.has(orderNo)) {
      return { handled: false, status: "in_flight", orderNo };
    }

    inFlightTriggers.add(triggerKey);
    inFlightOrders.add(orderNo);
    try {
      // Double check YouChat backend order tables across major platforms at t=5min
      if (fetchYouChatOrders && (userName || contactId)) {
        const precheckTypes = [
          { key: "taobao", orderType: 0 },
          { key: "douyin", orderType: 11 },
          { key: "jd", orderType: 1 },
          { key: "pdd", orderType: 2 }
        ];
        const settled = await Promise.allSettled(
          precheckTypes.map((p) => fetchYouChatOrders({ contactId, userName, orderType: p.orderType, keyword: orderNo }))
        );
        const rowsByKey = {};
        precheckTypes.forEach((p, idx) => {
          const item = settled[idx];
          rowsByKey[p.key] = item?.status === "fulfilled" && Array.isArray(item.value) ? item.value : [];
        });

        const nonTaobaoHit = ["douyin", "jd", "pdd"].find((k) => rowsByKey[k].length > 0 && rowsByKey.taobao.length === 0);
        if (nonTaobaoHit) {
          recordObservedOrders(nonTaobaoHit, [orderNo]);
          const hitLabel = orderMatcher.PLATFORM_LABELS[nonTaobaoHit] || nonTaobaoHit;
          state.stats.skippedNonTaobaoCount = Number(state.stats.skippedNonTaobaoCount || 0) + 1;
          state.processedTriggers[triggerKey] = { at: nowMs, status: `skipped_${nonTaobaoHit}_youchat`, orderNo };
          appendLog({
            contactId,
            contactName,
            orderNo,
            platformKey: nonTaobaoHit,
            status: "skipped_non_taobao",
            detail: `悠聊订单库命中${hitLabel}订单（已更新${hitLabel}长度/号段特征），跳过淘宝查单`
          });
          saveState();
          return { handled: false, status: "skipped_non_taobao", orderNo };
        }
        if (rowsByKey.taobao.length > 0) {
          recordObservedOrders("taobao", [orderNo]);
          state.stats.skippedFoundCount = Number(state.stats.skippedFoundCount || 0) + 1;
          state.processedTriggers[triggerKey] = { at: nowMs, status: "skipped_bound_in_youchat", orderNo };
          appendLog({
            contactId,
            contactName,
            orderNo,
            platformKey: "taobao",
            status: "skipped_found",
            detail: "触发后核实悠聊订单库已绑定成功，无需发送丢单图"
          });
          saveState();
          return { handled: false, status: "skipped_found", orderNo };
        }
      }

      if (!alimamaBridge) {
        throw new Error("未挂载查单桥接服务");
      }

      const queryRes = await alimamaBridge.queryOrders({
        orderNos: [orderNo],
        daysBack: 364,
        includeDiagnosis: true,
        diagnoseQuestion: "订单丢单原因查询"
      });
      if (Array.isArray(queryRes?.orders) && queryRes.orders.length) {
        recordObservedOrders("taobao", queryRes.orders);
      }

      const summaryLines = Array.isArray(queryRes?.summary?.lines) ? queryRes.summary.lines : [];
      const lostLines = summaryLines.filter((l) => l.state !== "found");

      // Official Alimama validation veto: NEVER message customer when Alimama reports invalid/wrong order format
      if (queryRes?.summary?.invalidOrderNo || (summaryLines.length > 0 && summaryLines.every((l) => l.state === "invalid_order_no"))) {
        state.stats.skippedNonTaobaoCount = Number(state.stats.skippedNonTaobaoCount || 0) + 1;
        state.processedTriggers[triggerKey] = { at: nowMs, status: "skipped_invalid_order_no", orderNo };
        appendLog({
          contactId,
          contactName,
          orderNo,
          platformKey: "non_taobao",
          status: "skipped_non_taobao",
          detail: "淘宝官方校验单号格式有误（非有效淘宝订单号），已拦截自动回复与发图"
        });
        saveState();
        return { handled: false, status: "skipped_invalid_order_no", orderNo, queryRes };
      }

      if (summaryLines.length > 0 && lostLines.length === 0) {
        recordObservedOrders("taobao", [orderNo]);
        state.stats.skippedFoundCount = Number(state.stats.skippedFoundCount || 0) + 1;
        state.processedTriggers[triggerKey] = { at: nowMs, status: "skipped_found_in_alimama", orderNo };
        appendLog({
          contactId,
          contactName,
          orderNo,
          platformKey: "taobao",
          status: "skipped_found",
          detail: "多号极速查单命中 √ 已有跟单记录（非丢单），未发送丢单图"
        });
        saveState();
        return { handled: false, status: "skipped_found", orderNo, queryRes };
      }

      const mode = state.settings.replyMode || (state.settings.sendCertImage ? (state.settings.sendReasonText ? "both" : "image") : "text");
      const wantImage = mode !== "text";
      const wantText = mode !== "image";
      let imageUrl = "";
      let replyText = "";
      let imageError = "";
      let deliveryStatus = "sent";
      let textOnly = !wantImage;

      if (!wantImage) {
        if (!sendChatMessage) {
          throw new Error("悠聊消息发送回调未配置");
        }
        replyText = buildCustomerReplyText(queryRes?.summary, orderNo, {
          hasImage: false,
          template: state.settings.replyTemplate
        });
        await sendChatMessage({ contactId, accountId, content: replyText, contentType: 0 });
      } else {
        try {
          const rendered = await alimamaBridge.renderCertCard({
            lookupPayload: queryRes,
            targetOrderNo: orderNo,
            question: "订单丢单原因查询",
            mimeType: "image/jpeg",
            quality: 0.84,
            scale: 1.75,
            maxEdge: 1400
          });
          const sentRes = await uploadAndSendRenderedCard({
            contactId,
            accountId,
            orderNo,
            rendered,
            summary: queryRes?.summary,
            imageOnly: !wantText,
            replyTemplate: state.settings.replyTemplate
          });
          imageUrl = sentRes.imageUrl;
          replyText = wantText ? sentRes.replyText : "";
        } catch (imgErr) {
          imageError = imgErr?.message || String(imgErr);
          // Never drop the customer diagnosis silently when image rendering/OSS upload fails in text-enabled mode.
          if (!wantText || !sendChatMessage) {
            throw imgErr;
          }
          replyText = buildCustomerReplyText(queryRes?.summary, orderNo, {
            hasImage: false,
            template: state.settings.replyTemplate
          });
          await sendChatMessage({ contactId, accountId, content: replyText, contentType: 0 });
        }
        deliveryStatus = imageUrl ? "sent" : "sent_text_only";
        textOnly = !imageUrl;
      }

      if (state.triggerRetryMap) delete state.triggerRetryMap[triggerKey];
      state.orderSentMap[orderNo] = nowMs;
      const reasonText = lostLines.map((l) => l.reason).filter(Boolean).join("；") || "未查到推广绑定记录";
      if (imageUrl) {
        state.stats.sentImageCount = Number(state.stats.sentImageCount || 0) + 1;
        state.stats.lastError = "";
      } else {
        state.stats.sentTextOnlyCount = Number(state.stats.sentTextOnlyCount || 0) + 1;
        state.stats.lastError = imageError ? `核验图上传降级纯文字：${imageError}` : "";
      }
      state.processedTriggers[triggerKey] = {
        at: nowMs,
        status: deliveryStatus,
        orderNo,
        ...(imageUrl ? { imageUrl } : (imageError ? { error: imageError } : { textOnly: true }))
      };
      appendLog({
        contactId,
        contactName,
        orderNo,
        platformKey: "taobao",
        status: deliveryStatus,
        ...(imageUrl ? { imageUrl } : {}),
        reason: reasonText,
        detail: imageUrl
          ? `已发送真实原因及核验图：${imageUrl}`
          : (imageError
            ? `核验图发送失败（${imageError}），已降级发送纯文字诊断结果`
            : `已发送文字诊断结果：${reasonText}`)
      });
      saveState();
      emitEvent("bind_guard_sent", {
        contactId,
        contactName,
        orderNo,
        imageUrl,
        textOnly,
        ...(imageError ? { imageError } : {})
      });
      return {
        handled: true,
        status: deliveryStatus,
        textOnly,
        orderNo,
        imageUrl,
        replyText,
        ...(imageError ? { imageError } : {})
      };
    } catch (err) {
      state.stats.lastError = err?.message || String(err);
      if (!state.triggerRetryMap) state.triggerRetryMap = {};
      const nextCount = Number(state.triggerRetryMap[triggerKey]?.count || 0) + 1;
      if (nextCount >= 2) {
        delete state.triggerRetryMap[triggerKey];
        state.processedTriggers[triggerKey] = {
          at: nowMs,
          status: "error_halted",
          orderNo,
          error: state.stats.lastError
        };
      } else {
        state.triggerRetryMap[triggerKey] = { count: nextCount, lastAt: nowMs };
      }
      appendLog({
        contactId,
        contactName,
        orderNo,
        platformKey: "taobao",
        status: "error",
        detail: nextCount >= 2
          ? `自动查单发图连续失败 ${nextCount} 次已暂停重试：${state.stats.lastError}`
          : `自动查单发图失败（将稍后重试 1 次）：${state.stats.lastError}`
      });
      saveState();
      return { handled: false, status: nextCount >= 2 ? "error_halted" : "error", orderNo, error: state.stats.lastError };
    } finally {
      inFlightTriggers.delete(triggerKey);
      inFlightOrders.delete(orderNo);
    }
  }

  /**
   * Inspect a contact's message array (live or fetched) for recent broken-image bind failure signals.
   */
  async function inspectContactMessages(contact = {}, rawMessages = []) {
    if (!state.settings.enabled) return { checked: false, reason: "disabled" };
    const list = Array.isArray(rawMessages) ? [...rawMessages] : [];
    if (!list.length) return { checked: true, triggers: 0 };

    // Ensure chronological oldest -> newest
    list.sort((a, b) => (
      parseTimeMs(a.sortTime || a.sendTime || a.createDate || a.createTime || a.time || 0)
      - parseTimeMs(b.sortTime || b.sendTime || b.createDate || b.createTime || b.time || 0)
    ));

    const nowMs = nowFn().getTime();
    const maxTriggerAgeMs = state.settings.triggerLookbackMinutes * 60 * 1000;
    const markers = state.settings.triggerMarkers;
    const results = [];

    for (let i = list.length - 1; i >= 0 && i >= list.length - 30; i -= 1) {
      const m = list[i];
      const marker = messageMatchesTrigger(m, markers);
      if (!marker) continue;
      const mTime = parseTimeMs(m.sortTime || m.sendTime || m.createDate || m.createTime || m.time || 0);
      if (mTime > 0 && nowMs - mTime > maxTriggerAgeMs) {
        continue;
      }
      const res = await processSingleTrigger({
        contact,
        messages: list,
        triggerIdx: i,
        marker
      });
      results.push(res);
    }

    return { checked: true, triggers: results.length, results };
  }

  async function scanRecentContacts(reason = "timer") {
    if (!state.settings.enabled || scanRunning || !listRecentContacts || !fetchContactMessages) {
      return { skipped: true };
    }
    scanRunning = true;
    try {
      const nowMs = nowFn().getTime();
      const contacts = await listRecentContacts(25);
      const recentCutoffMs = Math.max(state.settings.triggerLookbackMinutes, 30) * 60 * 1000;
      const relevant = (Array.isArray(contacts) ? contacts : []).filter((c) => {
        const t = parseTimeMs(c?.updateTime || c?.lastTime || c?.sendTime || c?.createTime || 0);
        return !t || nowMs - t <= recentCutoffMs;
      }).slice(0, 15);

      const processed = [];
      for (const c of relevant) {
        const contactId = String(c?.id || c?.contactId || "").trim();
        if (!contactId) continue;
        try {
          const msgs = await fetchContactMessages(contactId);
          if (Array.isArray(msgs) && msgs.length) {
            const res = await inspectContactMessages(c, msgs);
            if (res.triggers > 0) processed.push({ contactId, ...res });
          }
        } catch {
          // Ignore transient per-contact fetch errors during polling.
        }
      }

      state.stats.lastScanAt = nowFn().toISOString();
      state.stats.lastScanReason = reason;
      saveState();
      return { skipped: false, scannedContacts: relevant.length, processed };
    } finally {
      scanRunning = false;
    }
  }

  async function sampleOrderPrefixes(reason = "manual") {
    if (sampleRunning) return { busy: true, prefixProfile: exportPublicPrefixProfile(buildOrderMatcherPrefixProfile()) };
    sampleRunning = true;
    const addedByPlatform = {};
    ALL_PLATFORMS.forEach((p) => {
      addedByPlatform[p] = 0;
    });
    try {
      // 1. Sample from active Alimama helper accounts (last 3 days recent orders)
      if (alimamaBridge) {
        try {
          const res = await alimamaBridge.queryOrders({ orderNos: [], daysBack: 3, includeDiagnosis: false });
          if (Array.isArray(res?.orders)) {
            addedByPlatform.taobao += recordObservedOrders("taobao", res.orders);
          }
        } catch {
          // Helper might be offline; keep sampling from YouChat orders.
        }
      }

      // 2. Sample recent orders across all YouChat platforms (0:淘宝, 1:京东, 2:拼多多, 3:唯品会, 4:美团, 5:饿了么, 11:抖音, 12:快手)
      if (listRecentContacts && fetchYouChatOrders) {
        const contacts = await listRecentContacts(24);
        const primaryTargets = ["taobao", "douyin", "jd", "pdd"];
        const secondaryTargets = ["vip", "meituan", "eleme", "kuaishou"];
        const slice = Array.isArray(contacts) ? contacts.slice(0, 16) : [];
        for (let idx = 0; idx < slice.length; idx += 1) {
          const c = slice[idx];
          const contactId = String(c?.id || c?.contactId || "").trim();
          const userName = String(c?.userName || c?.wxid || "").trim();
          if (!contactId && !userName) continue;
          const keysToSample = idx < 8 ? [...primaryTargets, ...secondaryTargets] : (idx < 12 ? primaryTargets : ["taobao"]);
          const settled = await Promise.allSettled(
            keysToSample.map((key) => fetchYouChatOrders({
              contactId,
              userName,
              orderType: orderMatcher.PLATFORM_KEY_TO_ORDER_TYPE[key],
              keyword: ""
            }))
          );
          keysToSample.forEach((key, sIdx) => {
            const item = settled[sIdx];
            if (item?.status === "fulfilled" && Array.isArray(item.value) && item.value.length) {
              addedByPlatform[key] += recordObservedOrders(key, item.value);
            }
          });
        }
      }

      state.lastSampleAt = nowFn().toISOString();
      saveState();
      const prefixProfile = exportPublicPrefixProfile(syncPrefixProfileToMatcher());
      const addedTaobao = addedByPlatform.taobao || 0;
      const addedDouyin = addedByPlatform.douyin || 0;
      const addedTotal = Object.values(addedByPlatform).reduce((sum, n) => sum + Number(n || 0), 0);
      emitEvent("bind_guard_sampled", { reason, addedTaobao, addedDouyin, addedByPlatform, addedTotal });
      return {
        success: true,
        addedTaobao,
        addedDouyin,
        addedByPlatform,
        addedTotal,
        lastSampleAt: state.lastSampleAt,
        prefixProfile
      };
    } finally {
      sampleRunning = false;
    }
  }

  async function uploadAndSendRenderedCard({
    contactId,
    accountId = "",
    orderNo,
    rendered,
    summary = null,
    imageOnly = false,
    replyTemplate = state.settings.replyTemplate
  }) {
    const rawDataUrl = String(rendered?.dataUrl || "");
    const base64 = rawDataUrl.replace(/^data:image\/[a-zA-Z+]+;base64,/, "");
    if (!base64) {
      throw new Error("生成的核验截图内容为空");
    }
    const isPng = rawDataUrl.startsWith("data:image/png");
    const contentType = isPng ? "image/png" : "image/jpeg";
    const fileName = `${crypto.randomBytes(16).toString("hex")}${isPng ? ".png" : ".jpg"}`;
    const buffer = Buffer.from(base64, "base64");

    if (!uploadChatImage || !sendChatMessage) {
      throw new Error("悠聊图片上传或消息发送回调未配置");
    }

    const imageUrl = await uploadChatImage(contactId, fileName, contentType, buffer);
    const replyText = buildCustomerReplyText(summary, orderNo, {
      hasImage: true,
      template: replyTemplate
    });

    if (!imageOnly && state.settings.sendReasonText && replyText) {
      await sendChatMessage({ contactId, accountId, content: replyText, contentType: 0 });
      if (imageSendDelayMs > 0) {
        await new Promise((r) => setTimeout(r, imageSendDelayMs));
      }
    }
    await sendChatMessage({ contactId, accountId, content: imageUrl, contentType: 1 });
    return { imageUrl, replyText };
  }

  function clearCooldown(orderNo = "") {
    const clean = String(orderNo || "").trim();
    if (clean) {
      delete state.orderSentMap[clean];
      for (const [k, info] of Object.entries(state.processedTriggers)) {
        if (String(info?.orderNo || "") === clean) {
          delete state.processedTriggers[k];
        }
      }
      if (state.triggerRetryMap) {
        for (const k of Object.keys(state.triggerRetryMap)) {
          delete state.triggerRetryMap[k];
        }
      }
    } else {
      state.orderSentMap = {};
      state.processedTriggers = {};
      state.triggerRetryMap = {};
    }
    saveState();
    emitEvent("bind_guard_config", { clearedOrderNo: clean || "all" });
    return getStatus();
  }

  async function retryOrderSend(params = {}) {
    const contactId = String(params.contactId || "").trim();
    const orderNo = String(params.orderNo || "").trim();
    if (!contactId || !orderNo) {
      throw new Error("重发核验图需要提供 contactId 和 orderNo");
    }
    const classification = classifyCandidateOrder(orderNo);
    if (!classification.isTaobao && params.force !== true) {
      throw new Error(`单号 ${orderNo} 判定为 ${classification.label}（${classification.reason}），禁止按淘宝单补发`);
    }
    if (!alimamaBridge) {
      throw new Error("未挂载查单桥接服务");
    }
    const imageOnly = Boolean(params.imageOnly);
    const accountId = String(params.accountId || "").trim();
    const contactName = String(params.contactName || contactId).trim();
    const nowMs = nowFn().getTime();

    const queryRes = await alimamaBridge.queryOrders({
      orderNos: [orderNo],
      daysBack: 364,
      includeDiagnosis: true,
      diagnoseQuestion: "订单丢单原因查询"
    });
    if (queryRes?.summary?.invalidOrderNo) {
      throw new Error(`淘宝官方校验单号 ${orderNo} 格式有误（非有效淘宝订单号），已拦截发送`);
    }
    const effectiveMode = imageOnly
      ? "image"
      : (state.settings.replyMode || (state.settings.sendCertImage ? (state.settings.sendReasonText ? "both" : "image") : "text"));
    const shouldSendImage = effectiveMode !== "text";
    const shouldSendText = effectiveMode !== "image";
    let imageUrl = "";
    let replyText = "";
    let imageError = "";
    let deliveryStatus = "sent";
    let textOnly = !shouldSendImage;

    if (!shouldSendImage) {
      if (!sendChatMessage) {
        throw new Error("悠聊消息发送回调未配置");
      }
      replyText = buildCustomerReplyText(queryRes?.summary, orderNo, {
        hasImage: false,
        template: state.settings.replyTemplate
      });
      await sendChatMessage({ contactId, accountId, content: replyText, contentType: 0 });
    } else {
      try {
        const rendered = await alimamaBridge.renderCertCard({
          lookupPayload: queryRes,
          targetOrderNo: orderNo,
          question: "订单丢单原因查询",
          mimeType: "image/jpeg",
          quality: 0.84,
          scale: 1.75,
          maxEdge: 1400
        });
        const sentRes = await uploadAndSendRenderedCard({
          contactId,
          accountId,
          orderNo,
          rendered,
          summary: queryRes?.summary,
          imageOnly: !shouldSendText,
          replyTemplate: state.settings.replyTemplate
        });
        imageUrl = sentRes.imageUrl;
        replyText = shouldSendText ? sentRes.replyText : "";
      } catch (imgErr) {
        imageError = imgErr?.message || String(imgErr);
        if (!shouldSendText || !sendChatMessage) {
          throw imgErr;
        }
        replyText = buildCustomerReplyText(queryRes?.summary, orderNo, {
          hasImage: false,
          template: state.settings.replyTemplate
        });
        await sendChatMessage({ contactId, accountId, content: replyText, contentType: 0 });
      }
      deliveryStatus = imageUrl ? "sent" : "sent_text_only";
      textOnly = !imageUrl;
    }

    const summaryLines = Array.isArray(queryRes?.summary?.lines) ? queryRes.summary.lines : [];
    const lostLines = summaryLines.filter((l) => l.state !== "found");
    const reasonText = lostLines.map((l) => l.reason).filter(Boolean).join("；") || "人工/补发诊断结果";
    state.orderSentMap[orderNo] = nowMs;
    if (imageUrl) {
      state.stats.sentImageCount = Number(state.stats.sentImageCount || 0) + 1;
      state.stats.lastError = "";
    } else {
      state.stats.sentTextOnlyCount = Number(state.stats.sentTextOnlyCount || 0) + 1;
      state.stats.lastError = imageError ? `核验图重发降级纯文字：${imageError}` : "";
    }
    appendLog({
      contactId,
      contactName,
      orderNo,
      platformKey: "taobao",
      status: deliveryStatus,
      ...(imageUrl ? { imageUrl } : {}),
      reason: reasonText,
      detail: imageUrl
        ? `${imageOnly ? "已补发核验图" : "已重发原因及核验图"}：${imageUrl}`
        : (imageError
          ? `重发核验图失败（${imageError}），已降级发送纯文字诊断结果`
          : `已重发文字诊断结果：${reasonText}`)
    });
    saveState();
    emitEvent("bind_guard_sent", {
      contactId,
      contactName,
      orderNo,
      imageUrl,
      textOnly,
      ...(imageError ? { imageError } : {})
    });
    return {
      success: true,
      orderNo,
      contactId,
      imageUrl,
      replyText: imageOnly ? "" : replyText,
      textOnly,
      degradedTextOnly: Boolean(!imageUrl && shouldSendImage),
      ...(imageError ? { imageError } : {}),
      status: getStatus()
    };
  }

  function saveSettings(patch = {}) {
    const cleanPatch = patch && typeof patch === "object" ? { ...patch } : {};
    if (cleanPatch.replyMode === undefined && (cleanPatch.sendReasonText !== undefined || cleanPatch.sendCertImage !== undefined)) {
      const nextText = cleanPatch.sendReasonText === undefined ? state.settings.sendReasonText : Boolean(cleanPatch.sendReasonText);
      const nextImg = cleanPatch.sendCertImage === undefined ? state.settings.sendCertImage : Boolean(cleanPatch.sendCertImage);
      cleanPatch.replyMode = nextImg ? (nextText ? "both" : "image") : "text";
    }
    state.settings = normalizeSettings({ ...state.settings, ...cleanPatch });
    saveState();
    emitEvent("bind_guard_config", {});
    return getStatus();
  }

  function getStatus() {
    return {
      settings: { ...state.settings },
      defaultReplyTemplate: DEFAULT_REPLY_TEMPLATE,
      lastSampleAt: state.lastSampleAt,
      prefixProfile: exportPublicPrefixProfile(buildOrderMatcherPrefixProfile()),
      supportedPlatforms: ALL_PLATFORMS.map((k) => ({
        key: k,
        label: orderMatcher.PLATFORM_LABELS[k] || k,
        orderType: orderMatcher.PLATFORM_KEY_TO_ORDER_TYPE[k],
        bindGuardEnabled: k === "taobao" || platformHandlers.has(k)
      })),
      activeCooldownCount: Object.keys(state.orderSentMap).length,
      stats: { ...state.stats },
      recentLogs: state.recentLogs.slice(0, 20)
    };
  }

  // Hydrate baseline + saved prefixes on startup
  syncPrefixProfileToMatcher();

  return {
    DEFAULT_TRIGGER_MARKER,
    DEFAULT_REPLY_TEMPLATE,
    getStatus,
    saveSettings,
    clearCooldown,
    retryOrderSend,
    registerPlatformHandler,
    recordObservedOrders,
    classifyCandidateOrder,
    inspectContactMessages,
    scanRecentContacts,
    sampleOrderPrefixes
  };
}

module.exports = {
  DEFAULT_TRIGGER_MARKER,
  DEFAULT_REPLY_TEMPLATE,
  expandReplyTemplateMacros,
  buildCustomerReplyText,
  createTaobaoBindGuard
};
