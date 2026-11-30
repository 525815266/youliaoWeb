(function (root) {
  const PLATFORM_DEFS = [
    { key: "taobao", label: "淘宝/天猫", aliases: ["淘宝", "天猫", "taobao", "tmall", "手淘", "淘口令"] },
    { key: "jd", label: "京东", aliases: ["京东", "jd", "京喜", "京粉", "超红"] },
    { key: "pdd", label: "拼多多", aliases: ["拼多多", "pdd", "多多", "拼夕夕"] },
    { key: "douyin", label: "抖音", aliases: ["抖音", "douyin", "抖店"] },
    { key: "kuaishou", label: "快手", aliases: ["快手", "kuaishou", "快分销"] },
    { key: "vip", label: "唯品会", aliases: ["唯品会", "vip"] },
    { key: "meituan", label: "美团", aliases: ["美团", "meituan"] },
    { key: "eleme", label: "饿了么", aliases: ["饿了么", "eleme", "淘宝闪购"] }
  ];

  const INTENT_DEFS = [
    {
      key: "order_missing",
      label: "订单无回馈/查不到",
      keywords: ["查不到", "没同步", "没绑定", "无返利", "没返利", "没有返利", "丢单", "漏单", "订单没有", "没跟上", "为什么没有"]
    },
    {
      key: "order_waiting",
      label: "下单后没提示",
      keywords: ["没提示", "不提示", "没有提示", "还没提示", "没收到提示", "怎么没反应", "不显示", "没显示", "未提示"]
    },
    {
      key: "bind_failed",
      label: "绑定支付宝",
      keywords: ["绑定支付宝", "绑定失败", "未绑定支付宝", "怎么绑定", "能不绑定", "绑定方法", "支付宝账号", "换绑", "解绑"]
    },
    {
      key: "withdraw_query",
      label: "提现异常/风控",
      keywords: ["提现", "零钱", "微信拦截", "风控", "反诈", "提不了", "提现失败", "不能提现", "没到账"]
    },
    {
      key: "rebate_query",
      label: "佣金/返利核算",
      keywords: ["少返", "差好多", "差这么多", "怎么这么少", "为什么只有", "达人", "直播间", "橱窗", "保底", "0.1%", "实付", "佣金"]
    },
    {
      key: "coupon_query",
      label: "查券/转链",
      keywords: ["怎么领券", "转链", "隐藏券", "领券", "怎么下单", "怎么用"]
    },
    {
      key: "manual_service",
      label: "转人工",
      keywords: ["转人工", "人工客服", "找客服", "人工处理"]
    }
  ];

  const WHITELIST_SHORT_KEYWORDS = new Set([
    "jd", "tb", "淘宝", "天猫", "京东", "拼多多", "抖音", "快手", "唯品会", "美团", "饿了么",
    "返利", "提现", "红包", "超红", "定金", "保底", "转链", "退款", "查券", "丢单", "漏单",
    "风控", "反诈", "橱窗", "直播", "达人", "绑定", "人工", "客服", "到账", "少返"
  ]);

  const STOPWORDS = new Set([
    "你好", "您好", "在吗", "在不在", "谢谢", "感谢", "多谢", "好的", "好哒", "嗯", "嗯嗯",
    "哦", "查看", "订单", "余额", "什么原因", "怎么还没有", "还没有", "这个", "那个",
    "帮忙看下", "看一下", "帮我看下", "为什么", "怎么回事", "亲", "请问", "客服", "怎么了"
  ]);

  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[\r\n\t]+/g, " ")
      .replace(/[，。！？、,.!?;；:："'“”‘’（）()【】[\]{}]/g, "")
      .replace(/\s+/g, "");
  }

  function getPlatformLabel(key) {
    return PLATFORM_DEFS.find((item) => item.key === key)?.label || "";
  }

  function getIntentLabel(key) {
    return INTENT_DEFS.find((item) => item.key === key)?.label || "通用";
  }

  function isJunkKeyword(rawToken) {
    const token = String(rawToken || "").trim();
    if (!token) return true;
    const lower = token.toLowerCase();
    const compact = normalizeText(token);
    if (!compact || compact.length < 2) return true;
    if (STOPWORDS.has(compact) || STOPWORDS.has(lower)) return true;

    // Raw order numbers / numeric IDs
    if (/^\d{6,}(?:-\d+)?$/.test(token.replace(/\s+/g, ""))) return true;

    // URLs, domains, URL fragments
    if (/https?:\/\//i.test(token)) return true;
    if (/^(?:www\.|m\.|mobile\.|mcp\.|item\.|detail\.|uland\.)/i.test(lower)) return true;
    if (/\.(?:com|cn|net|top|vip|html)(?:\/|$)/i.test(lower)) return true;
    if (/^(?:com|https|http|mobile|yangkeduo|vip|tb|uland)(?:\/|$)/i.test(lower)) return true;
    if (token.includes("/") && !/(?:淘宝\/天猫|0\.1%|返利\/佣金)/.test(token)) return true;

    // Timestamps / dates
    if (/^\d{1,2}[:/]\d{1,2}(?:am|pm)?$/i.test(lower) || /^:\d{1,2}(?:am|pm)$/i.test(lower)) return true;
    if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(token)) return true;

    // Share code gibberish & short ASCII tokens (except allowed platform codes)
    if (/@/.test(token) && !/\S+@\S+\.\S+/.test(token)) return true;
    if (/^[a-z0-9!@#$%^&*_+\-=:/\\|?~]{1,4}$/i.test(token) && !WHITELIST_SHORT_KEYWORDS.has(lower)) return true;
    if (/[A-Za-z0-9][:/\\@][A-Za-z0-9-]/.test(token) && !/0\.1/.test(token)) return true;

    // Long copied product share titles / marketing banners
    if (token.length > 28) return true;
    if (/【[^】]{4,}】/.test(token) && token.length > 16) return true;

    // Unlisted 2-char ASCII fragments
    if (/^[a-z]{2}$/i.test(lower) && !WHITELIST_SHORT_KEYWORDS.has(lower)) return true;

    return false;
  }

  function sanitizeKeywords(list, limit = 16) {
    const items = Array.isArray(list) ? list : String(list || "").split(/[\n,，、\s]+/);
    const seen = new Set();
    const cleaned = [];
    for (const raw of items) {
      const token = String(raw || "").trim();
      if (!token || isJunkKeyword(token)) continue;
      const key = normalizeText(token);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      cleaned.push(token);
      if (cleaned.length >= limit) break;
    }
    return cleaned;
  }

  function detectPlatformFromText(text) {
    const raw = String(text || "");
    const normalized = normalizeText(raw);
    if (!normalized) return "";

    for (const platform of PLATFORM_DEFS) {
      for (const alias of platform.aliases) {
        const cleanAlias = normalizeText(alias);
        if (!cleanAlias) continue;
        if (cleanAlias === "jd") {
          if (/(?:^|[^a-z])jd(?:[^a-z]|$)/i.test(raw)) return "jd";
          continue;
        }
        if (cleanAlias === "vip") {
          if (/(?:唯品会|(?:^|[^a-z])vip\.com)/i.test(raw)) return "vip";
          continue;
        }
        if (cleanAlias === "pdd") {
          if (/(?:^|[^a-z])pdd(?:[^a-z]|$)/i.test(raw)) return "pdd";
          continue;
        }
        if (normalized.includes(cleanAlias)) return platform.key;
      }
    }

    if (/\b\d{6,8}-\d{10,20}\b/.test(raw) || /yangkeduo\.com/i.test(raw)) return "pdd";
    if (/(?:^|\D)5\d{18}(?:\D|$)/.test(raw) || /douyin\.com/i.test(raw)) return "douyin";
    if (/taobao\.com|tmall\.com|tb\.cn|e\.tb\.cn|uland\.taobao/i.test(raw)) return "taobao";
    if (/jd\.com|3\.cn|jingxi/i.test(raw)) return "jd";
    return "";
  }

  function detectIntentFromText(text) {
    const normalized = normalizeText(text);
    if (!normalized) return "";
    let bestKey = "";
    let bestScore = 0;
    for (const intent of INTENT_DEFS) {
      let score = 0;
      for (const kw of intent.keywords) {
        const cleanKw = normalizeText(kw);
        if (cleanKw && normalized.includes(cleanKw)) {
          score += Math.max(2, cleanKw.length);
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestKey = intent.key;
      }
    }
    return bestKey;
  }

  function bigrams(text) {
    const clean = normalizeText(text);
    if (clean.length < 2) return clean ? [clean] : [];
    const list = [];
    for (let i = 0; i < clean.length - 1; i += 1) {
      list.push(clean.slice(i, i + 2));
    }
    return list;
  }

  function textDiceSimilarity(a, b) {
    const listA = bigrams(a);
    const listB = bigrams(b);
    if (!listA.length || !listB.length) return 0;
    const setB = new Map();
    for (const gram of listB) {
      setB.set(gram, (setB.get(gram) || 0) + 1);
    }
    let overlap = 0;
    for (const gram of listA) {
      const count = setB.get(gram) || 0;
      if (count > 0) {
        overlap += 1;
        setB.set(gram, count - 1);
      }
    }
    return (2 * overlap) / (listA.length + listB.length);
  }

  function getEntryPlatforms(entry) {
    const keys = [];
    if (entry?.platformKey) keys.push(String(entry.platformKey).trim().toLowerCase());
    if (Array.isArray(entry?.platformKeys)) {
      entry.platformKeys.forEach((k) => {
        const val = String(k || "").trim().toLowerCase();
        if (val && !keys.includes(val)) keys.push(val);
      });
    }
    return keys.filter(Boolean);
  }

  function getEntryIntents(entry) {
    const keys = [];
    if (entry?.intentKey && entry.intentKey !== "general") keys.push(String(entry.intentKey).trim().toLowerCase());
    if (Array.isArray(entry?.intentKeys)) {
      entry.intentKeys.forEach((k) => {
        const val = String(k || "").trim().toLowerCase();
        if (val && val !== "general" && !keys.includes(val)) keys.push(val);
      });
    }
    return keys;
  }

  function scoreKnowledgeEntry(entry, context = {}) {
    const empty = {
      score: 0,
      confidence: 0,
      platformKey: "",
      intentKey: "",
      matchedCues: [],
      matchKeywords: [],
      matchedOverride: null,
      reason: ""
    };

    if (!entry || entry.enabled === false) return { ...empty, reason: "disabled" };
    if (entry.systemOnly && !context.isSystemNotice) return { ...empty, reason: "system_only" };

    const messageText = String(context.messageText || "").trim();
    const historyText = String(context.historyText || "").trim();
    const normMessage = normalizeText(messageText);
    const normHistory = normalizeText(historyText);
    if (!normMessage && !normHistory) return { ...empty, reason: "empty_context" };

    // Negative keyword hard filter
    const negatives = Array.isArray(entry.negativeKeywords) ? entry.negativeKeywords : [];
    for (const neg of negatives) {
      const cleanNeg = normalizeText(neg);
      if (cleanNeg && normMessage.includes(cleanNeg)) {
        return { ...empty, reason: `negative:${neg}` };
      }
    }

    // Strict platform alignment (NEVER self-match)
    const entryPlatforms = getEntryPlatforms(entry);
    const ctxPlatform = String(context.platformKey || "").trim().toLowerCase()
      || detectPlatformFromText(`${messageText}\n${historyText}`);

    if (entryPlatforms.length && ctxPlatform && !entryPlatforms.includes(ctxPlatform)) {
      return { ...empty, platformKey: ctxPlatform, reason: `platform_mismatch:${ctxPlatform}` };
    }

    const entryIntents = getEntryIntents(entry);
    const ctxIntent = String(context.intentKey || "").trim().toLowerCase()
      || detectIntentFromText(messageText)
      || detectIntentFromText(historyText);

    const matchedCues = [];
    const matchKeywords = [];
    let score = 0;
    let keywordHits = 0;
    let sampleHits = 0;
    let overrideHits = 0;

    if (entryPlatforms.length && ctxPlatform && entryPlatforms.includes(ctxPlatform)) {
      score += 24;
      matchedCues.push(`平台:${getPlatformLabel(ctxPlatform) || ctxPlatform}`);
    }

    const cleanKeywords = sanitizeKeywords(entry.keywords || [], 20);
    for (const kw of cleanKeywords) {
      const cleanKw = normalizeText(kw);
      if (!cleanKw) continue;
      if (normMessage.includes(cleanKw)) {
        keywordHits += 1;
        score += Math.min(24, cleanKw.length * 3.2);
        if (!matchKeywords.includes(kw)) matchKeywords.push(kw);
      } else if (normHistory && normHistory.includes(cleanKw)) {
        keywordHits += 0.5;
        score += Math.min(12, cleanKw.length * 1.5);
        if (!matchKeywords.includes(kw)) matchKeywords.push(kw);
      }
    }

    const samples = Array.isArray(entry.samples) ? entry.samples : [];
    for (const sample of samples) {
      const cleanSample = normalizeText(sample);
      if (!cleanSample || cleanSample.length < 3 || /^\d{6,}/.test(cleanSample)) continue;
      if (normMessage.includes(cleanSample)) {
        sampleHits += 1;
        score += 26;
        if (!matchKeywords.includes(sample)) matchKeywords.push(sample);
      } else {
        const sim = textDiceSimilarity(messageText, sample);
        if (sim >= 0.52) {
          sampleHits += 1;
          score += Math.round(sim * 28);
          if (!matchKeywords.includes(sample)) matchKeywords.push(sample);
        }
      }
    }

    let intentMatched = false;
    if (entryIntents.length && ctxIntent && ctxIntent !== "general") {
      if (entryIntents.includes(ctxIntent)) {
        intentMatched = true;
        score += 18;
        matchedCues.push(`意图:${getIntentLabel(ctxIntent)}`);
      } else {
        score = Math.max(0, score - 14);
      }
    }

    // Similarity-gated override scoring (requires genuine prompt similarity >= 0.38)
    let matchedOverride = null;
    let bestOverrideSim = 0;
    const overrides = Array.isArray(entry.manualOverrides) ? entry.manualOverrides : [];
    for (const ov of overrides) {
      const ovPrompt = String(ov?.prompt || "").trim();
      const ovReply = String(ov?.reply || "").trim();
      if (!ovPrompt || (!ovReply && !(ov?.imageUrls?.length))) continue;
      if (/^\d{6,}$/.test(normalizeText(ovPrompt))) continue;
      const sim = textDiceSimilarity(messageText, ovPrompt);
      if (sim >= 0.38 && sim > bestOverrideSim) {
        bestOverrideSim = sim;
        matchedOverride = ov;
      }
    }
    if (matchedOverride) {
      overrideHits += 1;
      score += Math.round(bestOverrideSim * 22);
      matchedCues.push(`相似历史(${Math.round(bestOverrideSim * 100)}%)`);
    }

    const hasPlatformAndIntentEvidence = Boolean(
      entryPlatforms.length && ctxPlatform && entryPlatforms.includes(ctxPlatform) && intentMatched
    );
    const hasEvidence = keywordHits >= 1 || sampleHits >= 1 || overrideHits >= 1 || hasPlatformAndIntentEvidence;
    if (!hasEvidence) {
      return { ...empty, platformKey: ctxPlatform, intentKey: ctxIntent, reason: "no_evidence" };
    }

    // Mild priority tie-breaker only after genuine evidence exists
    score += Math.min(6, Math.max(0, Number(entry.priority || 0)) / 20);
    const confidence = Math.min(0.99, Math.max(0, Number((score / 72).toFixed(2))));

    return {
      score: Math.round(score * 10) / 10,
      confidence,
      platformKey: ctxPlatform,
      intentKey: ctxIntent,
      matchedCues: [...matchKeywords.slice(0, 4), ...matchedCues],
      matchKeywords,
      matchedOverride,
      reason: "matched"
    };
  }

  function matchKnowledgeEntries(skills, context = {}, options = {}) {
    const limit = Math.max(1, Number(options.limit || 5));
    const minConfidence = Number.isFinite(Number(options.minConfidence)) ? Number(options.minConfidence) : 0.48;
    const onlyNoReply = Boolean(options.onlyNoReply);
    const list = Array.isArray(skills) ? skills : [];
    const results = [];

    for (const entry of list) {
      if (!entry || entry.enabled === false) continue;
      if (onlyNoReply && !entry.noReply) continue;
      const scored = scoreKnowledgeEntry(entry, context);
      if (scored.score <= 0 || scored.confidence < minConfidence) continue;
      results.push({ entry, ...scored });
    }

    results.sort((a, b) => (
      b.confidence - a.confidence
      || b.score - a.score
      || Number(b.entry.priority || 0) - Number(a.entry.priority || 0)
    ));

    return results.slice(0, limit);
  }

  const api = {
    PLATFORM_DEFS,
    INTENT_DEFS,
    normalizeText,
    getPlatformLabel,
    getIntentLabel,
    isJunkKeyword,
    sanitizeKeywords,
    detectPlatformFromText,
    detectIntentFromText,
    textDiceSimilarity,
    scoreKnowledgeEntry,
    matchKnowledgeEntries
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.YouChatKnowledge = api;
  }
})(globalThis);
