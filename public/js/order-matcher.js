(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === "object") {
    root.YouChatOrderMatcher = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PLATFORM_KEY_TO_ORDER_TYPE = {
    taobao: 0,
    jd: 1,
    pdd: 2,
    vip: 3,
    meituan: 4,
    eleme: 5,
    douyin: 11,
    kuaishou: 12
  };

  const ORDER_TYPE_TO_PLATFORM_KEY = {
    0: "taobao",
    1: "jd",
    2: "pdd",
    3: "vip",
    4: "meituan",
    5: "eleme",
    11: "douyin",
    12: "kuaishou"
  };

  const PLATFORM_LABELS = {
    taobao: "淘宝",
    jd: "京东",
    pdd: "拼多多",
    vip: "唯品会",
    meituan: "美团",
    eleme: "饿了么",
    douyin: "抖音",
    kuaishou: "快手"
  };

  const PLATFORM_CONTEXT_RULES = [
    {
      key: "taobao",
      strongRe: /(?:淘宝|天猫|聚划算|淘特|taobao\.com|tmall\.com|e\.tb\.cn|m\.tb\.cn|s\.click\.taobao\.com|tb\.cn|tbopen|alicdn|淘口令|喵口令)/i,
      softRe: /(?:￥[A-Za-z0-9]{8,12}￥|₴[A-Za-z0-9]{8,12}₴|手淘|淘宝搜索|天猫超市)/i
    },
    {
      key: "douyin",
      strongRe: /(?:抖音|抖店|抖音小店|抖音商城|精选联盟|douyin\.com|v\.douyin\.com|iesdouyin\.com|haohuo\.jinritemai\.com|jinritemai)/i,
      softRe: /(?:直播间|抖in)/i
    },
    {
      key: "pdd",
      strongRe: /(?:拼多多|yangkeduo\.com|pinduoduo\.com|mobile\.yangkeduo\.com|pdd)/i,
      softRe: /(?:多多|百亿补贴|拼单)/i
    },
    {
      key: "jd",
      strongRe: /(?:京东|jd\.com|u\.jd\.com|3\.cn|jdmobile|京喜|jingxi)/i,
      softRe: /(?:plus会员|自营)/i
    },
    {
      key: "vip",
      strongRe: /(?:唯品会|vip\.com|vipshop)/i,
      softRe: /(?:特卖会)/i
    },
    {
      key: "meituan",
      strongRe: /(?:美团|meituan\.com|dpurl\.cn|dianping\.com|美团外卖|美团优选)/i,
      softRe: /(?:大众点评|神券)/i
    },
    {
      key: "eleme",
      strongRe: /(?:饿了么|ele\.me|eleme|tb\.ele\.me|淘宝闪购)/i,
      softRe: /(?:外卖红包|蜂鸟)/i
    },
    {
      key: "kuaishou",
      strongRe: /(?:快手|kuaishou\.com|ksurl\.cn|gifshow|kwai|快分销)/i,
      softRe: /(?:老铁|磁力)/i
    }
  ];

  const ALL_PLATFORM_KEYS = Object.keys(PLATFORM_KEY_TO_ORDER_TYPE);
  const DEFAULT_PROBE_ORDER = ["taobao", "douyin", "pdd", "jd", "vip", "kuaishou", "meituan", "eleme"];

  const WITHDRAWAL_EXCLUSION_RE = /(?:提现|已到支付宝|已到账[^。\n]{0,8}支付宝|申请的\s*\d|等待财务处理|财务处理|提现审核|发红包|红包领取|转账成功)/i;
  const PAYMENT_CUE_RE = /(?:付款成功|下单成功|跟单成功|追踪到|已为您追踪|有订单|订单已同步|预估返利|预计返利|实付|付款金额|返利金额|订单状态|确认收货|已结算|已返利|已退款|维权|下单已返|付\s*[:：]\s*[¥￥]?\d|补\s*[:：]\s*[¥￥]?\d)/i;
  const STRONG_PAYMENT_SUCCESS_RE = /(?:付款成功|下单成功|跟单成功|已为您追踪到订单|追踪到[^。\n]{0,12}订单|下单已返|订单已同步)/i;

  const RECLAIMED_RE = /(?:回收|扣回|扣款|扣除|冲正|追回|处罚|反作弊|违规)/i;
  const RIGHTS_RE = /(?:维权|申诉|纠纷|介入)/i;
  const REFUNDED_RE = /(?:退款|退货|仅退款|退货退款|售后)/i;
  const INVALID_RE = /(?:失效|关闭|取消|作废|失败|未通过)/i;
  const SETTLED_RE = /(?:已结算|已入账|已返利|返利成功|订单结算|结算成功|已到账)/i;
  const RECEIVED_RE = /(?:确认收货|已收货|交易成功|已完成)/i;
  const PAID_RE = /(?:订单付款|已付款|付款成功|待收货|待返利|待结算|未入账|下单成功)/i;

  const PROMO_NOISE_RE = /(?:包邮|现货|旗舰店|官方|正品|新款|同款|券后|到手|拍下|立减|热销|爆款|限时|秒杀|特价|精选|推荐|男女|通用)/g;
  const PLATFORM_TAG_SKIP_RE = /^(?:淘宝|天猫|京东|拼多多|抖音|抖店|快手|唯品会|美团|饿了么|通知|提醒|公告|活动|优惠|返利|补贴|红包|官方)$/;

  function normalizeOrderNo(value) {
    return String(value || "").trim().replace(/[^\dA-Za-z-]/g, "");
  }

  function isChineseMobileNumber(value) {
    return /^1[3-9]\d{9}$/.test(String(value || "").trim());
  }

  function parseTimestampMs(value) {
    if (value === undefined || value === null || value === "") return 0;
    if (typeof value === "number" && Number.isFinite(value)) {
      if (value <= 0) return 0;
      return value < 1e12 ? value * 1000 : value;
    }
    const text = String(value).trim();
    if (!text) return 0;
    if (/^\d+$/.test(text)) {
      const num = Number(text);
      if (!Number.isFinite(num) || num <= 0) return 0;
      return num < 1e12 ? num * 1000 : num;
    }
    const normalized = text.replace(/\//g, "-").replace(" ", "T");
    const parsed = Date.parse(normalized);
    if (!Number.isNaN(parsed)) return parsed;
    const rawParsed = Date.parse(text);
    return Number.isNaN(rawParsed) ? 0 : rawParsed;
  }

  function getMessageTimestampMs(message = {}) {
    return parseTimestampMs(
      message.sortTime
      || message.sendTime
      || message.createTime
      || message.createDate
      || message.time
      || 0
    );
  }

  function getOrderTimestampMs(order = {}) {
    return parseTimestampMs(
      order.sortTimestamp
      || order.paydt
      || order.payTime
      || order.paymentTime
      || order.createdt
      || order.createTime
      || order.createdAt
      || order.paidAt
      || order.orderTime
      || 0
    );
  }

  function collectMessageSearchText(message = {}) {
    return [
      message.content,
      message.text,
      message.msg,
      message.message,
      message.cardTitle,
      message.cardDesc,
      message.cardUrl,
      message.url,
      message.miniProTitle,
      message.miniProUrl,
      message.displayName
    ]
      .filter((item) => item !== undefined && item !== null && String(item).trim() !== "")
      .join(" ");
  }

  function extractOrderNumbersFromText(text) {
    const src = String(text || "");
    if (!src) return [];
    const urlRanges = [];
    const urlRe = /https?:\/\/[^\s<>"'`]+/gi;
    let urlMatch;
    while ((urlMatch = urlRe.exec(src))) {
      urlRanges.push({ start: urlMatch.index, end: urlMatch.index + urlMatch[0].length });
    }

    const hits = [];
    const tokenRe = /(\d{6,8}-\d{10,16}|\d{11,24})/g;
    let match;
    while ((match = tokenRe.exec(src))) {
      const raw = match[1];
      const start = match.index;
      const end = start + match[0].length;
      if (urlRanges.some((r) => start >= r.start && start < r.end)) continue;
      const prevChar = start > 0 ? src[start - 1] : "";
      const nextChar = end < src.length ? src[end] : "";
      if (prevChar && /[0-9A-Za-z._/=-]/.test(prevChar)) continue;
      if (nextChar && /[0-9A-Za-z-]/.test(nextChar)) continue;
      if (nextChar === "." && end + 1 < src.length && /\d/.test(src[end + 1])) continue;
      if (isChineseMobileNumber(raw)) continue;
      if (raw.length === 11 && !raw.includes("-")) {
        const windowBefore = src.slice(Math.max(0, start - 10), start);
        if (!/(?:订单|单号|编号|jd|京东)/i.test(windowBefore)) continue;
      }
      hits.push({ orderNo: raw, start, end });
    }

    const seen = new Set();
    return hits.filter((hit) => {
      if (seen.has(hit.orderNo)) return false;
      seen.add(hit.orderNo);
      return true;
    }).map((hit) => hit.orderNo);
  }

  let learnedOrderPrefixes = null;

  function normalizeLearnedPrefixSet(raw = {}) {
    if (!raw || typeof raw !== "object") return null;
    const platforms = {};
    const srcPlatforms = raw.platforms && typeof raw.platforms === "object" ? raw.platforms : raw;
    for (const key of ALL_PLATFORM_KEYS) {
      const entry = srcPlatforms[key];
      if (!entry || typeof entry !== "object") continue;
      const prefix3 = new Set(Array.isArray(entry.prefix3) ? entry.prefix3.map(String) : []);
      const prefix2 = new Set(Array.isArray(entry.prefix2) ? entry.prefix2.map(String) : []);
      const lenPrefix2 = new Set(Array.isArray(entry.lenPrefix2) ? entry.lenPrefix2.map(String) : []);
      const lenPrefix3 = new Set(Array.isArray(entry.lenPrefix3) ? entry.lenPrefix3.map(String) : []);
      const lenPrefix4 = new Set(Array.isArray(entry.lenPrefix4) ? entry.lenPrefix4.map(String) : []);
      const rawLengths = Array.isArray(entry.validLengths)
        ? entry.validLengths
        : (Array.isArray(entry.lengths) ? entry.lengths : []);
      const validLengths = new Set(
        rawLengths.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 8 && n <= 30)
      );
      const hasHyphen = typeof entry.hasHyphen === "boolean" ? entry.hasHyphen : null;
      const sampledCount = Math.max(0, Number(entry.sampledCount || 0) || 0);
      if (prefix3.size || prefix2.size || lenPrefix2.size || lenPrefix3.size || lenPrefix4.size || validLengths.size || hasHyphen !== null) {
        platforms[key] = { prefix3, prefix2, lenPrefix2, lenPrefix3, lenPrefix4, validLengths, hasHyphen, sampledCount };
      }
    }
    return Object.keys(platforms).length ? platforms : null;
  }

  function setLearnedOrderPrefixes(profile) {
    learnedOrderPrefixes = normalizeLearnedPrefixSet(profile);
    return getLearnedOrderPrefixes();
  }

  function getLearnedOrderPrefixes() {
    if (!learnedOrderPrefixes) return null;
    const out = {};
    for (const [k, v] of Object.entries(learnedOrderPrefixes)) {
      out[k] = {
        prefix3: [...v.prefix3],
        prefix2: [...v.prefix2],
        lenPrefix2: [...v.lenPrefix2],
        lenPrefix3: [...v.lenPrefix3],
        lenPrefix4: [...v.lenPrefix4],
        validLengths: [...v.validLengths],
        hasHyphen: v.hasHyphen,
        sampledCount: v.sampledCount
      };
    }
    return out;
  }

  function scoreOrderNumberByFormat(orderNo) {
    const clean = normalizeOrderNo(orderNo);
    const scores = {};
    ALL_PLATFORM_KEYS.forEach((key) => {
      scores[key] = 0;
    });
    if (!clean || isChineseMobileNumber(clean)) return scores;

    const hasHyphen = clean.includes("-");
    if (/^\d{6,8}-\d{10,18}$/.test(clean)) {
      scores.pdd += 98;
      ALL_PLATFORM_KEYS.forEach((key) => {
        if (key !== "pdd") scores[key] -= 50;
      });
      return scores;
    }

    if (!/^\d+$/.test(clean)) return scores;

    if (/^69\d{17}$/.test(clean)) {
      scores.douyin += 85;
      scores.taobao += 12;
    } else if (/^68\d{17}$/.test(clean)) {
      scores.douyin += 80;
      scores.taobao += 12;
    } else if (/^5[1-9]\d{17}$/.test(clean)) {
      // Modern Taobao 19-digit orders (e.g. 5127895008008072804)
      scores.taobao += 78;
      scores.douyin += 12;
    } else if (/^50\d{17}$/.test(clean)) {
      // 50* 19-digit orders (502* is commonly Douyin; disambiguated further by sampled lenPrefix2)
      scores.douyin += 50;
      scores.taobao += 38;
    } else if (/^4[89]\d{17}$/.test(clean)) {
      scores.douyin += 55;
      scores.taobao += 28;
      scores.meituan += 22;
    } else if (/^8[01]\d{17,18}$/.test(clean)) {
      scores.eleme += 52;
      scores.taobao += 18;
    } else if (/^(?:330[01]|340[01]|1100)\d{15}$/.test(clean)) {
      // Meituan 19-digit prefixes (3301*, 3401*, 1100*), distinct from Taobao 331*
      scores.meituan += 76;
      scores.taobao += 16;
    } else if (/^(?:[23]\d{17,18}|4[0-7]\d{17})$/.test(clean)) {
      scores.taobao += 72;
      scores.douyin += 14;
      scores.kuaishou += 10;
    } else if (/^1\d{17,18}$/.test(clean)) {
      scores.taobao += 45;
      scores.meituan += 22;
      scores.douyin += 18;
      scores.kuaishou += 16;
    } else if (/^\d{16}$/.test(clean)) {
      // 16-digit orders: modern JD (36*/35*/29*) & Kuaishou (2*); never modern Taobao/Douyin (18-19 digits)
      if (/^3\d{15}$/.test(clean)) {
        scores.jd += 84;
        scores.kuaishou += 18;
      } else if (/^2\d{15}$/.test(clean)) {
        scores.jd += 60;
        scores.kuaishou += 48;
      } else {
        scores.jd += 56;
        scores.kuaishou += 34;
      }
      scores.taobao -= 55;
      scores.douyin -= 55;
    } else if (/^\d{15}$/.test(clean)) {
      if (/^[23]\d{14}$/.test(clean)) {
        scores.jd += 76;
        scores.vip += 28;
      } else {
        scores.jd += 58;
        scores.vip += 30;
      }
      scores.taobao -= 55;
      scores.douyin -= 55;
    } else if (/^\d{14}$/.test(clean)) {
      if (/^2\d{13}$/.test(clean)) {
        scores.vip += 64;
        scores.jd += 52;
      } else {
        scores.jd += 64;
        scores.vip += 34;
      }
      scores.taobao -= 55;
      scores.douyin -= 55;
    } else if (/^\d{11,13}$/.test(clean)) {
      scores.jd += 74;
      scores.taobao -= 60;
      scores.douyin -= 60;
    } else if (/^\d{20,22}$/.test(clean)) {
      scores.eleme += 42;
      scores.meituan += 38;
      scores.taobao -= 40;
      scores.douyin -= 40;
    }

    if (learnedOrderPrefixes && clean.length >= 11) {
      const len = clean.length;
      const p2 = clean.slice(0, 2);
      const p3 = clean.slice(0, 3);
      const p4 = clean.slice(0, 4);
      const lp2 = `${len}:${p2}`;
      const lp3 = `${len}:${p3}`;
      const lp4 = `${len}:${p4}`;
      const anyFineMatch = Object.values(learnedOrderPrefixes).some((rule) => (
        (rule.hasHyphen === null || rule.hasHyphen === hasHyphen)
        && (rule.validLengths.size === 0 || rule.validLengths.has(len))
        && (rule.lenPrefix4.has(lp4) || rule.lenPrefix3.has(lp3) || rule.prefix3.has(lp3))
      ));
      for (const [key, rule] of Object.entries(learnedOrderPrefixes)) {
        if (rule.hasHyphen !== null && rule.hasHyphen !== hasHyphen) {
          scores[key] -= 65;
          continue;
        }
        if (rule.validLengths.size > 0 && !rule.validLengths.has(len)) {
          scores[key] -= 55;
          continue;
        }
        if (rule.lenPrefix4.has(lp4)) scores[key] += 105;
        else if (rule.lenPrefix3.has(lp3) || rule.prefix3.has(lp3)) scores[key] += 95;
        else if (rule.lenPrefix2.has(lp2)) scores[key] += anyFineMatch ? 25 : 75;
        else if (rule.prefix3.has(p3)) scores[key] += 55;
        else if (rule.prefix2.has(p2)) scores[key] += anyFineMatch ? 12 : 35;
      }
    }

    return scores;
  }

  function scoreContextTextPlatforms(text, weight = 1) {
    const src = String(text || "");
    const delta = {};
    if (!src || !weight) return delta;
    for (const rule of PLATFORM_CONTEXT_RULES) {
      let raw = 0;
      if (rule.strongRe.test(src)) raw += 60;
      if (rule.softRe && rule.softRe.test(src)) raw += 22;
      if (raw > 0) delta[rule.key] = Math.round(raw * weight);
    }
    return delta;
  }

  function inferPlatformFromMessageContext(messages = [], index = -1, orderNo = "", options = {}) {
    const list = Array.isArray(messages) ? messages : [];
    const totalScores = {};
    const formatScores = scoreOrderNumberByFormat(orderNo);
    const contextScores = {};
    ALL_PLATFORM_KEYS.forEach((key) => {
      totalScores[key] = formatScores[key] || 0;
      contextScores[key] = 0;
    });

    const knownKey = String(options.knownOrderPlatformKey || "").trim();
    if (knownKey && Object.prototype.hasOwnProperty.call(totalScores, knownKey)) {
      totalScores[knownKey] += 120;
    }

    const explicitKey = String(options.explicitPlatformKey || "").trim();
    if (explicitKey && Object.prototype.hasOwnProperty.call(totalScores, explicitKey)) {
      totalScores[explicitKey] += 55;
      contextScores[explicitKey] += 55;
    }

    const stateKey = String(options.statePlatformKey || "").trim();
    if (stateKey && Object.prototype.hasOwnProperty.call(totalScores, stateKey)) {
      totalScores[stateKey] += 5;
    }

    if (options.inlineText) {
      const inlineDelta = scoreContextTextPlatforms(options.inlineText, 1);
      Object.entries(inlineDelta).forEach(([key, val]) => {
        totalScores[key] += val;
        contextScores[key] += val;
      });
    }

    const targetIndex = Number.isInteger(index) && index >= 0 && index < list.length ? index : -1;
    const centerTime = targetIndex >= 0 ? getMessageTimestampMs(list[targetIndex]) : 0;
    const maxWindowMs = 45 * 60 * 1000;

    if (targetIndex >= 0) {
      const curText = collectMessageSearchText(list[targetIndex]);
      const curDelta = scoreContextTextPlatforms(curText, 1);
      Object.entries(curDelta).forEach(([key, val]) => {
        totalScores[key] += val;
        contextScores[key] += val;
      });

      const minIdx = Math.max(0, targetIndex - 6);
      const maxIdx = Math.min(list.length - 1, targetIndex + 4);
      for (let i = minIdx; i <= maxIdx; i += 1) {
        if (i === targetIndex) continue;
        const msgTime = getMessageTimestampMs(list[i]);
        if (centerTime && msgTime && Math.abs(msgTime - centerTime) > maxWindowMs) continue;
        const distance = Math.abs(i - targetIndex);
        const dirBonus = i < targetIndex ? 1.0 : 0.72;
        const weight = Math.max(0.3, 1 - distance * 0.14) * 0.85 * dirBonus;
        const neighborDelta = scoreContextTextPlatforms(collectMessageSearchText(list[i]), weight);
        Object.entries(neighborDelta).forEach(([key, val]) => {
          totalScores[key] += val;
          contextScores[key] += val;
        });
      }
    }

    const rankOrder = new Map(DEFAULT_PROBE_ORDER.map((k, idx) => [k, idx]));
    const candidates = ALL_PLATFORM_KEYS.map((key) => ({
      platformKey: key,
      orderType: PLATFORM_KEY_TO_ORDER_TYPE[key],
      label: PLATFORM_LABELS[key] || key,
      score: totalScores[key] || 0,
      formatScore: formatScores[key] || 0,
      contextScore: contextScores[key] || 0
    })).sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (rankOrder.get(a.platformKey) ?? 99) - (rankOrder.get(b.platformKey) ?? 99);
    });

    const primary = candidates[0] || { platformKey: "taobao", orderType: 0, label: "淘宝", score: 0 };
    const second = candidates[1] || { score: 0 };
    const margin = primary.score - second.score;
    const confidence = primary.score >= 80 && margin >= 20
      ? "high"
      : primary.score >= 45
        ? "medium"
        : "low";

    const reasons = [];
    if (knownKey === primary.platformKey) reasons.push("已缓存订单命中");
    if ((primary.contextScore || 0) > 0) reasons.push("上下文关键词/域名命中");
    if ((primary.formatScore || 0) >= 50) reasons.push("单号号段特征匹配");
    if (!reasons.length) reasons.push("默认顺序候选");

    return {
      primaryPlatformKey: primary.platformKey,
      primaryOrderType: primary.orderType,
      primaryLabel: primary.label,
      confidence,
      reason: reasons.join(" + "),
      candidates
    };
  }

  function extractMoneyValue(text, patterns) {
    const src = String(text || "");
    if (!src) return null;
    for (const pattern of patterns) {
      const match = src.match(pattern);
      if (!match || !match[1]) continue;
      const num = Number(match[1]);
      if (Number.isFinite(num) && num > 0 && num < 500000) {
        return Math.round(num * 100) / 100;
      }
    }
    return null;
  }

  function extractProductTitleFromMessage(message = {}) {
    const directCard = String(message.cardTitle || message.miniProTitle || "").trim();
    if (directCard && directCard.length >= 3 && !PLATFORM_TAG_SKIP_RE.test(directCard)) {
      return directCard;
    }

    const content = String(message.content || "");
    if (!content) return "";

    const cornerMatch = content.match(/「([^」\n]{3,80})」/);
    if (cornerMatch?.[1] && !PLATFORM_TAG_SKIP_RE.test(cornerMatch[1].trim())) {
      return cornerMatch[1].trim();
    }

    const doubleCornerMatch = content.match(/『([^』\n]{3,80})』/);
    if (doubleCornerMatch?.[1] && !PLATFORM_TAG_SKIP_RE.test(doubleCornerMatch[1].trim())) {
      return doubleCornerMatch[1].trim();
    }

    const labelMatch = content.match(/(?:商品|宝贝|标题|商品名)\s*[:：]\s*([^\n，,。；;]{3,60})/);
    if (labelMatch?.[1] && !PLATFORM_TAG_SKIP_RE.test(labelMatch[1].trim())) {
      return labelMatch[1].trim();
    }

    const bracketRe = /【([^】\n]{4,80})】/g;
    let bMatch;
    while ((bMatch = bracketRe.exec(content))) {
      const candidate = String(bMatch[1] || "").trim();
      if (!candidate || PLATFORM_TAG_SKIP_RE.test(candidate)) continue;
      if (/^(?:点击|淘宝|拼多多|京东|抖音)/.test(candidate) && candidate.length <= 8) continue;
      return candidate;
    }

    return "";
  }

  function extractPaymentSignalFromMessage(message = {}, messages = [], index = -1) {
    const content = String(message.content || "");
    const searchText = collectMessageSearchText(message);
    const orderNos = extractOrderNumbersFromText(content);
    const hasOrderNo = orderNos.length > 0;
    const sortTime = getMessageTimestampMs(message);

    const payAmount = extractMoneyValue(searchText, [
      /(?:实付款|实付金额|付款金额|支付金额|成交价|实付|付款|支付|付)\s*[:：=]?\s*[¥￥]?\s*(\d+(?:\.\d{1,2})?)/i,
      /[¥￥]\s*(\d+(?:\.\d{1,2})?)\s*(?:元)?\s*(?:实付|付款)/i
    ]);
    const rebateAmount = extractMoneyValue(searchText, [
      /(?:预计返利|预估返利|返利金额|预计补贴|补贴金额|返利|返现|补贴|佣金|补)\s*[:：=]?\s*[¥￥]?\s*(\d+(?:\.\d{1,2})?)/i
    ]);

    let productTitle = extractProductTitleFromMessage(message);
    let titleSource = productTitle ? "self" : "";

    const platformHint = inferPlatformFromMessageContext(messages, index, orderNos[0] || "", {
      inlineText: searchText
    });

    if (!productTitle && Array.isArray(messages) && index > 0) {
      const maxLookbackMs = 40 * 60 * 1000;
      const start = Math.max(0, index - 6);
      for (let i = index - 1; i >= start; i -= 1) {
        const candidateMsg = messages[i];
        if (!candidateMsg) continue;
        const candTime = getMessageTimestampMs(candidateMsg);
        if (sortTime && candTime && sortTime - candTime > maxLookbackMs) break;
        const candTitle = extractProductTitleFromMessage(candidateMsg);
        if (!candTitle) continue;
        productTitle = candTitle;
        titleSource = "context";
        break;
      }
    }

    const excludedWithdrawal = !hasOrderNo && WITHDRAWAL_EXCLUSION_RE.test(searchText) && !/订单|单号|跟单|返利订单/.test(searchText);
    const hasCue = PAYMENT_CUE_RE.test(searchText);
    const hasStrongSuccess = STRONG_PAYMENT_SUCCESS_RE.test(searchText);
    const isPaymentNotice = Boolean(
      !excludedWithdrawal
      && (
        ((payAmount !== null || rebateAmount !== null) && (hasCue || hasOrderNo))
        || (hasStrongSuccess && (payAmount !== null || rebateAmount !== null || Boolean(productTitle)))
      )
    );

    return {
      hasOrderNo,
      orderNos,
      isPaymentNotice,
      isOrderNumberFreePayment: !hasOrderNo && isPaymentNotice,
      payAmount,
      rebateAmount,
      productTitle,
      titleSource,
      sortTime,
      platformHint
    };
  }

  function parseNumericStatus(order = {}) {
    const candidates = [order.rawStatus, order.statusCode, order.status];
    for (const value of candidates) {
      if (value === undefined || value === null) continue;
      if (typeof value === "number" && Number.isFinite(value)) return value;
      const text = String(value).trim();
      if (/^-?\d+$/.test(text)) return Number(text);
    }
    return null;
  }

  function hasValidTimestamp(value) {
    if (value === undefined || value === null) return false;
    const text = String(value).trim();
    if (!text || text === "0" || text === "-") return false;
    const num = Number(text);
    if (Number.isFinite(num)) return num > 0;
    return true;
  }

  function classifyOrderLifecycle(order = {}) {
    const statusText = [
      order.statusStr,
      order.reStatusStr,
      order.statusName,
      typeof order.status === "string" && !/^-?\d+$/.test(order.status.trim()) ? order.status : "",
      order.remark,
      order.note
    ].filter((v) => v !== undefined && v !== null && String(v).trim() !== "").join(" ");

    const numericStatus = parseNumericStatus(order);
    const hasRefundTime = hasValidTimestamp(order.refundCreateTime) || hasValidTimestamp(order.refundFinishTime);
    const hasAccountDt = hasValidTimestamp(order.accountdt);
    const hasPayDt = hasValidTimestamp(order.paydt || order.payTime || order.paymentTime || order.paidAt);

    if (RECLAIMED_RE.test(statusText) || order.source === "tbPunish") {
      return {
        state: "reclaimed",
        label: "已回收/扣回",
        shortLabel: "已回收",
        tone: "purple",
        isFailed: true,
        isSuccess: false,
        detail: statusText || "返利已回收或扣回"
      };
    }

    if (RIGHTS_RE.test(statusText)) {
      return {
        state: "rights",
        label: "维权中",
        shortLabel: "维权中",
        tone: "danger",
        isFailed: true,
        isSuccess: false,
        detail: statusText || "订单维权处理中"
      };
    }

    if (
      REFUNDED_RE.test(statusText)
      || hasRefundTime
      || Number(order.tkStatus) === 13
      || (Number.isFinite(Number(order.refundStatus)) && Number(order.refundStatus) > 0)
    ) {
      return {
        state: "refunded",
        label: "已退款",
        shortLabel: "已退款",
        tone: "danger",
        isFailed: true,
        isSuccess: false,
        detail: statusText || "订单已退款或发生售后"
      };
    }

    if (numericStatus === 3 || INVALID_RE.test(statusText)) {
      return {
        state: "invalid",
        label: "已失效",
        shortLabel: "已失效",
        tone: "muted",
        isFailed: true,
        isSuccess: false,
        detail: statusText || "订单已失效或关闭"
      };
    }

    if (SETTLED_RE.test(statusText) || hasAccountDt) {
      return {
        state: "settled",
        label: "已结算入账",
        shortLabel: "已结算",
        tone: "success",
        isFailed: false,
        isSuccess: true,
        detail: statusText || "订单已结算并入账"
      };
    }

    if (RECEIVED_RE.test(statusText)) {
      return {
        state: "received",
        label: "已确认收货",
        shortLabel: "已收货",
        tone: "teal",
        isFailed: false,
        isSuccess: true,
        detail: statusText || "已确认收货，等待结算"
      };
    }

    if (PAID_RE.test(statusText) || numericStatus === 0 || hasPayDt) {
      return {
        state: "paid",
        label: "已付款·待收货",
        shortLabel: "已付款",
        tone: "info",
        isFailed: false,
        isSuccess: true,
        detail: statusText || "订单已付款，等待收货/结算"
      };
    }

    return {
      state: "unknown",
      label: statusText || "待核对",
      shortLabel: "待核对",
      tone: "neutral",
      isFailed: false,
      isSuccess: false,
      detail: statusText || "已匹配订单，请点查单核对"
    };
  }

  function normalizeTitleForSimilarity(title) {
    return String(title || "")
      .toLowerCase()
      .replace(/【[^】]{1,8}】/g, "")
      .replace(PROMO_NOISE_RE, "")
      .replace(/[\s\-_|/\\.,，。！？!?:：()（）\[\]「」『』【】'"`~@#$%^&*+=<>]/g, "");
  }

  function buildBigrams(text) {
    const out = new Set();
    if (!text) return out;
    if (text.length === 1) {
      out.add(text);
      return out;
    }
    for (let i = 0; i < text.length - 1; i += 1) {
      out.add(text.slice(i, i + 2));
    }
    return out;
  }

  function computeTitleSimilarity(a, b) {
    const normA = normalizeTitleForSimilarity(a);
    const normB = normalizeTitleForSimilarity(b);
    if (!normA || !normB) return 0;
    if (normA === normB) return 1;
    if (normA.includes(normB) || normB.includes(normA)) {
      const ratio = Math.min(normA.length, normB.length) / Math.max(normA.length, normB.length);
      return Math.min(0.95, Math.max(0.55, ratio + 0.25));
    }

    const bgA = buildBigrams(normA);
    const bgB = buildBigrams(normB);
    if (!bgA.size || !bgB.size) return 0;
    let overlap = 0;
    bgA.forEach((gram) => {
      if (bgB.has(gram)) overlap += 1;
    });
    const dice = (2 * overlap) / (bgA.size + bgB.size);

    let maxRun = 0;
    for (let len = Math.min(8, normA.length); len >= 3; len -= 1) {
      let found = false;
      for (let i = 0; i <= normA.length - len; i += 1) {
        if (normB.includes(normA.slice(i, i + len))) {
          maxRun = len;
          found = true;
          break;
        }
      }
      if (found) break;
    }
    const runBonus = maxRun >= 4 ? Math.min(0.28, maxRun * 0.04) : 0;
    return Math.min(1, Math.round((dice + runBonus) * 1000) / 1000);
  }

  function extractSearchKeywordFromTitle(title) {
    const clean = String(title || "")
      .replace(/^【[^】]{1,10}】\s*/g, "")
      .replace(/^[「『【\[](.*?)[」』】\]]$/, "$1")
      .replace(/\s+/g, " ")
      .trim();
    if (!clean) return "";
    const parts = clean
      .replace(/[|｜/\\,，。；;]+/g, " ")
      .split(/\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3 && !PLATFORM_TAG_SKIP_RE.test(s));
    const best = parts.sort((a, b) => Math.abs(a.length - 8) - Math.abs(b.length - 8))[0] || clean;
    return best.slice(0, 14).trim();
  }

  function getOrderPlatformKeySafe(order = {}) {
    if (order.platformKey) return String(order.platformKey).trim();
    const ot = Number(order.orderType ?? order.type);
    if (Number.isFinite(ot) && ORDER_TYPE_TO_PLATFORM_KEY[ot]) return ORDER_TYPE_TO_PLATFORM_KEY[ot];
    return "";
  }

  function getOrderNumericField(order, keys) {
    for (const key of keys) {
      const raw = order?.[key];
      if (raw === undefined || raw === null || raw === "" || raw === "-") continue;
      const num = Number(String(raw).replace(/[¥￥,\s]/g, ""));
      if (Number.isFinite(num) && num >= 0) return num;
    }
    return null;
  }

  function buildOrderUniqueKey(order = {}, idx = 0) {
    const platform = getOrderPlatformKeySafe(order) || "unknown";
    const no = normalizeOrderNo(order.parentOrderNo || order.orderNo || order.orderId || order.id || "");
    const child = normalizeOrderNo(order.childOrderNo || "");
    return no ? `${platform}:${no}:${child}` : `__order_${idx}`;
  }

  function scoreSignalToOrder(signal, order) {
    let score = 0;
    const reasons = [];

    const orderPay = getOrderNumericField(order, ["amount", "payment", "orderAmount", "price"]);
    if (signal.payAmount !== null && orderPay !== null) {
      const diff = Math.abs(signal.payAmount - orderPay);
      if (diff <= 0.05) {
        score += 45;
        reasons.push("实付一致");
      } else if (diff <= 0.5) {
        score += 24;
        reasons.push("实付接近");
      } else if (diff <= 2.0) {
        score += 8;
      } else if (diff > 10 && diff > Math.max(signal.payAmount, orderPay) * 0.2) {
        score -= 25;
      }
    }

    const orderRebate = getOrderNumericField(order, ["buyerRebate", "reUserBal", "rebate", "rebateAmount", "backAmount"]);
    if (signal.rebateAmount !== null && orderRebate !== null) {
      const rDiff = Math.abs(signal.rebateAmount - orderRebate);
      if (rDiff <= 0.05) {
        score += 35;
        reasons.push("返利一致");
      } else if (rDiff <= 0.25) {
        score += 18;
      } else if (rDiff > 2 && rDiff > Math.max(signal.rebateAmount, orderRebate) * 0.35) {
        score -= 15;
      }
    }

    const msgTime = signal.sortTime || 0;
    const orderTime = getOrderTimestampMs(order);
    if (msgTime && orderTime) {
      const deltaMs = msgTime - orderTime;
      const absDeltaMs = Math.abs(deltaMs);
      if (deltaMs >= -5 * 60 * 1000 && deltaMs <= 15 * 60 * 1000) {
        score += 35;
        reasons.push("时间吻合");
      } else if (deltaMs >= -15 * 60 * 1000 && deltaMs <= 45 * 60 * 1000) {
        score += 22;
        reasons.push("时间相近");
      } else if (absDeltaMs <= 3 * 60 * 60 * 1000) {
        score += 10;
      } else if (absDeltaMs > 24 * 60 * 60 * 1000) {
        score -= 35;
      }
    }

    if (signal.productTitle && order.title) {
      const sim = computeTitleSimilarity(signal.productTitle, order.title);
      if (sim >= 0.45) {
        score += 40;
        reasons.push("商品名匹配");
      } else if (sim >= 0.25) {
        score += 25;
        reasons.push("商品名相似");
      } else if (sim >= 0.14) {
        score += 12;
      }
    }

    const orderPlatform = getOrderPlatformKeySafe(order);
    const hint = signal.platformHint;
    if (orderPlatform && hint) {
      if (orderPlatform === hint.primaryPlatformKey && hint.confidence === "high") {
        score += 16;
      } else if (hint.candidates?.some((c) => c.platformKey === orderPlatform && c.score >= 35)) {
        score += 8;
      } else if (hint.confidence === "high" && hint.primaryPlatformKey && orderPlatform !== hint.primaryPlatformKey) {
        score -= 22;
      }
    }

    const minThreshold = (signal.productTitle && order.title && computeTitleSimilarity(signal.productTitle, order.title) >= 0.35)
      ? 36
      : 42;

    return {
      score,
      valid: score >= minThreshold,
      reasons,
      orderTime
    };
  }

  function matchConversationMessagesToOrders(messages = [], orders = [], options = {}) {
    const list = Array.isArray(messages) ? messages : [];
    const orderList = Array.isArray(orders) ? orders : [];
    const getKey = typeof options.getMessageKey === "function"
      ? options.getMessageKey
      : (msg, idx) => String(msg?.id || msg?.msgId || msg?.clientMsgId || `idx:${idx}`);

    const orderRecords = orderList.map((order, idx) => ({
      order,
      key: buildOrderUniqueKey(order, idx),
      numbers: [
        normalizeOrderNo(order.orderNo),
        normalizeOrderNo(order.parentOrderNo),
        normalizeOrderNo(order.childOrderNo)
      ].filter(Boolean),
      lifecycle: classifyOrderLifecycle(order),
      orderTime: getOrderTimestampMs(order)
    }));

    const byMsgKey = {};
    const assignedOrderKeys = new Set();
    const orderBadgesByNo = {};
    const entries = [];

    list.forEach((msg, index) => {
      if (!msg || msg.isSystemNotice || msg.direction === "system") return;
      const msgKey = String(getKey(msg, index));
      const signal = extractPaymentSignalFromMessage(msg, list, index);
      if (!signal.hasOrderNo && !signal.isOrderNumberFreePayment) return;

      const entry = {
        msgKey,
        index,
        signal,
        matchedOrders: [],
        primaryMatch: null,
        matchType: "unmatched",
        confidence: 0,
        reasons: [],
        attemptIndex: 0,
        attemptTotal: 0
      };

      if (signal.hasOrderNo) {
        const hits = [];
        for (const no of signal.orderNos) {
          const cleanNo = normalizeOrderNo(no);
          const rec = orderRecords.find((r) => r.numbers.some((n) => n === cleanNo || n.includes(cleanNo) || cleanNo.includes(n)));
          if (rec) {
            assignedOrderKeys.add(rec.key);
            hits.push({
              orderNo: cleanNo,
              order: rec.order,
              lifecycle: rec.lifecycle,
              confidence: 100,
              matchType: "exact",
              reasons: ["单号精确命中"]
            });
          }
        }
        if (hits.length) {
          entry.matchedOrders = hits;
          entry.primaryMatch = hits[0];
          entry.matchType = "exact";
          entry.confidence = 100;
          entry.reasons = ["单号精确命中"];
        }
      }

      entries.push(entry);
      byMsgKey[msgKey] = entry;
    });

    // Pass 2: Chronological 1-to-1 matching for order-number-free payment messages.
    const freeEntries = entries
      .filter((entry) => entry.signal.isOrderNumberFreePayment && !entry.primaryMatch)
      .sort((a, b) => (a.signal.sortTime || a.index) - (b.signal.sortTime || b.index) || a.index - b.index);

    const remainingOrders = () => orderRecords
      .filter((r) => !assignedOrderKeys.has(r.key))
      .sort((a, b) => (a.orderTime || 0) - (b.orderTime || 0));

    let lastMatchedOrderTime = 0;
    for (const entry of freeEntries) {
      const pool = remainingOrders();
      if (!pool.length) break;
      let best = null;
      for (const rec of pool) {
        const evalRes = scoreSignalToOrder(entry.signal, rec.order);
        if (!evalRes.valid) continue;
        // Monotonic tie-break: when two identical buy/refund orders have equal score,
        // prefer the earliest order after lastMatchedOrderTime.
        let effectiveScore = evalRes.score;
        if (lastMatchedOrderTime && rec.orderTime && rec.orderTime >= lastMatchedOrderTime) {
          effectiveScore += 3;
        }
        const isBetter = !best
          || effectiveScore > best.effectiveScore
          || (effectiveScore === best.effectiveScore && (rec.orderTime || 0) < (best.rec.orderTime || 0));
        if (isBetter) {
          best = { rec, evalRes, effectiveScore };
        }
      }
      if (best) {
        assignedOrderKeys.add(best.rec.key);
        if (best.rec.orderTime) lastMatchedOrderTime = best.rec.orderTime;
        const confidence = Math.max(45, Math.min(96, Math.round((best.evalRes.score / 120) * 100)));
        const matchObj = {
          orderNo: best.rec.order.orderNo || best.rec.order.parentOrderNo || "",
          order: best.rec.order,
          lifecycle: best.rec.lifecycle,
          confidence,
          matchType: "guessed",
          reasons: best.evalRes.reasons
        };
        entry.matchedOrders = [matchObj];
        entry.primaryMatch = matchObj;
        entry.matchType = "guessed";
        entry.confidence = confidence;
        entry.reasons = best.evalRes.reasons;
      }
    }

    // Pass 3: Group related repeated attempts into chains (buy -> refund -> buy -> succeed).
    // Deduplicate consecutive customer-echo + robot-echo of the SAME exact orderNo from inflating attempt count.
    const chainCandidates = [];
    const seenExactOrderNos = new Map();
    for (const entry of entries) {
      if (entry.signal.hasOrderNo && entry.signal.orderNos.length === 1) {
        const no = normalizeOrderNo(entry.signal.orderNos[0]);
        if (seenExactOrderNos.has(no)) {
          // Keep entry's matched badge, but share the attemptIndex with the earlier mention of the same orderNo.
          entry.duplicateOfEntry = seenExactOrderNos.get(no);
          continue;
        }
        seenExactOrderNos.set(no, entry);
      }
      chainCandidates.push(entry);
    }

    const chains = [];
    const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
    for (const entry of chainCandidates) {
      const entryTitle = entry.primaryMatch?.order?.title || entry.signal.productTitle || "";
      const entryPay = entry.signal.payAmount
        ?? (entry.primaryMatch?.order ? getOrderNumericField(entry.primaryMatch.order, ["amount", "payment"]) : null);
      const entryTime = entry.signal.sortTime || entry.primaryMatch?.order?.sortTimestamp || 0;

      let targetChain = null;
      for (let c = chains.length - 1; c >= 0; c -= 1) {
        const last = chains[c][chains[c].length - 1];
        const lastTitle = last.primaryMatch?.order?.title || last.signal.productTitle || "";
        const lastPay = last.signal.payAmount
          ?? (last.primaryMatch?.order ? getOrderNumericField(last.primaryMatch.order, ["amount", "payment"]) : null);
        const lastTime = last.signal.sortTime || last.primaryMatch?.order?.sortTimestamp || 0;

        if (entryTime && lastTime && Math.abs(entryTime - lastTime) > SIX_HOURS_MS) continue;
        const sameTitle = entryTitle && lastTitle && computeTitleSimilarity(entryTitle, lastTitle) >= 0.35;
        const samePay = entryPay !== null && lastPay !== null && Math.abs(entryPay - lastPay) <= 0.05;
        if (sameTitle || samePay) {
          targetChain = chains[c];
          break;
        }
      }
      if (targetChain) targetChain.push(entry);
      else chains.push([entry]);
    }

    chains.forEach((chain) => {
      if (chain.length < 2) return;
      chain.forEach((entry, idx) => {
        entry.attemptIndex = idx + 1;
        entry.attemptTotal = chain.length;
      });
    });

    for (const entry of entries) {
      if (entry.duplicateOfEntry) {
        entry.attemptIndex = entry.duplicateOfEntry.attemptIndex;
        entry.attemptTotal = entry.duplicateOfEntry.attemptTotal;
        delete entry.duplicateOfEntry;
      }
      if (entry.primaryMatch?.orderNo) {
        orderBadgesByNo[entry.primaryMatch.orderNo] = entry.primaryMatch.lifecycle;
      }
    }

    const summary = {
      totalOrderMessages: entries.length,
      matchedCount: 0,
      unmatchedPaymentCount: 0,
      refundedCount: 0,
      rightsCount: 0,
      reclaimedCount: 0,
      invalidCount: 0,
      paidCount: 0,
      receivedCount: 0,
      settledCount: 0,
      primaryPlatformKey: "",
      primaryOrderType: 0
    };

    const seenUniqueMatchedNos = new Set();
    const platformVote = {};
    for (const entry of entries) {
      const hintKey = entry.signal.platformHint?.primaryPlatformKey;
      if (hintKey) platformVote[hintKey] = (platformVote[hintKey] || 0) + 1;
      if (entry.primaryMatch) {
        const orderKey = entry.primaryMatch.orderNo || entry.msgKey;
        if (!seenUniqueMatchedNos.has(orderKey)) {
          seenUniqueMatchedNos.add(orderKey);
          summary.matchedCount += 1;
          const st = entry.primaryMatch.lifecycle?.state;
          if (st === "refunded") summary.refundedCount += 1;
          else if (st === "rights") summary.rightsCount += 1;
          else if (st === "reclaimed") summary.reclaimedCount += 1;
          else if (st === "invalid") summary.invalidCount += 1;
          else if (st === "paid") summary.paidCount += 1;
          else if (st === "received") summary.receivedCount += 1;
          else if (st === "settled") summary.settledCount += 1;
        }
      } else if (entry.signal.isOrderNumberFreePayment) {
        summary.unmatchedPaymentCount += 1;
      }
    }

    const topPlatform = Object.entries(platformVote).sort((a, b) => b[1] - a[1])[0]?.[0] || "taobao";
    summary.primaryPlatformKey = topPlatform;
    summary.primaryOrderType = PLATFORM_KEY_TO_ORDER_TYPE[topPlatform] ?? 0;

    return {
      byMsgKey,
      orderBadgesByNo,
      chains: chains.filter((c) => c.length >= 2),
      summary
    };
  }

  return {
    PLATFORM_KEY_TO_ORDER_TYPE,
    ORDER_TYPE_TO_PLATFORM_KEY,
    PLATFORM_LABELS,
    normalizeOrderNo,
    isChineseMobileNumber,
    extractOrderNumbersFromText,
    setLearnedOrderPrefixes,
    getLearnedOrderPrefixes,
    scoreOrderNumberByFormat,
    inferPlatformFromMessageContext,
    extractProductTitleFromMessage,
    extractPaymentSignalFromMessage,
    classifyOrderLifecycle,
    computeTitleSimilarity,
    extractSearchKeywordFromTitle,
    matchConversationMessagesToOrders
  };
});
