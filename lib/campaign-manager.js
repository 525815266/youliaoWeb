const TITLE_STOPWORDS = new Set([
  "预售", "定金", "付定", "付定金", "尾款", "加购", "抢购", "限时", "官方", "正品",
  "旗舰店", "天猫", "淘宝", "双11", "双12", "618", "大促", "补贴", "到手", "包邮",
  "组合", "套装", "同款", "直播间", "交个朋友"
]);

function firstNonEmpty(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function clampNumber(value, minimum, maximum, fallback) {
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) return fallback;
  return Math.min(maximum, Math.max(minimum, numberValue));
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

function defaultCampaignSettings() {
  return {
    globalEnabled: false,
    enabled: false,
    autoSend: false,
    providerId: "sub2",
    model: "gpt-6-luna",
    recentDays: 7,
    contactPageSize: 50,
    maxContactPages: 6,
    maxCandidateContacts: 24,
    maxAiReviewsPerRun: 12,
    maxAutoSendsPerRun: 1,
    pendingConfidence: 0.68,
    autoSendConfidence: 0.92,
    includeGuideImage: true
  };
}

function normalizeCampaignSettings(settings = {}) {
  const defaults = defaultCampaignSettings();
  // Master switch: defaults strictly to false unless explicitly enabled as true
  const globalEnabled = settings.globalEnabled === true;
  return {
    globalEnabled,
    enabled: globalEnabled ? normalizeBoolean(settings.enabled, false) : false,
    autoSend: globalEnabled ? normalizeBoolean(settings.autoSend, false) : false,
    providerId: String(settings.providerId || defaults.providerId).trim() || defaults.providerId,
    model: String(settings.model || defaults.model).trim() || defaults.model,
    recentDays: clampNumber(settings.recentDays, 1, 30, defaults.recentDays),
    contactPageSize: Math.round(clampNumber(settings.contactPageSize, 10, 100, defaults.contactPageSize)),
    maxContactPages: Math.round(clampNumber(settings.maxContactPages, 1, 30, defaults.maxContactPages)),
    maxCandidateContacts: Math.round(clampNumber(settings.maxCandidateContacts, 1, 100, defaults.maxCandidateContacts)),
    maxAiReviewsPerRun: Math.round(clampNumber(settings.maxAiReviewsPerRun, 1, 50, defaults.maxAiReviewsPerRun)),
    maxAutoSendsPerRun: Math.round(clampNumber(settings.maxAutoSendsPerRun, 0, 5, defaults.maxAutoSendsPerRun)),
    pendingConfidence: clampNumber(settings.pendingConfidence, 0.5, 0.95, defaults.pendingConfidence),
    autoSendConfidence: clampNumber(settings.autoSendConfidence, 0.75, 0.99, defaults.autoSendConfidence),
    includeGuideImage: normalizeBoolean(settings.includeGuideImage, defaults.includeGuideImage)
  };
}

function campaignTimestamp(value) {
  const numberValue = Number(value);
  if (Number.isFinite(numberValue) && numberValue > 0) return numberValue < 100000000000 ? numberValue * 1000 : numberValue;
  const parsed = Date.parse(String(value || ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function getMessageTime(message) {
  return campaignTimestamp(firstNonEmpty(message?.createDate, message?.sendTime, message?.createTime, message?.time));
}

function getMessageText(message) {
  return String(firstNonEmpty(message?.content, message?.msg, message?.message, message?.text, "") || "").trim();
}

function getMessageSource(message) {
  return String(firstNonEmpty(message?.source, message?.msgSource, message?.fromType, message?.direction, "") || "").toLowerCase();
}

function isManualOutgoing(message) {
  const source = getMessageSource(message);
  return source === "2" || source === "service" || source === "outgoing" || message?.isCustomerService === true;
}

function extractTitleTokens(title) {
  const cleaned = String(title || "")
    .replace(/【[^】]*】/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/[^\u4e00-\u9fa5A-Za-z0-9]+/g, " ")
    .trim();
  const tokens = new Set();
  for (const part of cleaned.split(/\s+/)) {
    if (!part || TITLE_STOPWORDS.has(part)) continue;
    if (/^[A-Za-z0-9]{2,}$/.test(part)) {
      tokens.add(part.toLowerCase());
      continue;
    }
    const cjk = part.replace(/[^\u4e00-\u9fa5]/g, "");
    if (cjk.length >= 2) {
      for (let i = 0; i <= cjk.length - 2; i += 1) {
        const gram = cjk.slice(i, i + 2);
        if (!TITLE_STOPWORDS.has(gram)) tokens.add(gram);
      }
    }
  }
  return tokens;
}

function computeTitleOverlap(orderTitle, messageText) {
  const orderTokens = extractTitleTokens(orderTitle);
  const msgTokens = extractTitleTokens(messageText);
  if (!orderTokens.size || !msgTokens.size) return { overlapCount: 0, dice: 0 };
  let overlapCount = 0;
  for (const token of orderTokens) {
    if (msgTokens.has(token)) overlapCount += 1;
  }
  const dice = (2 * overlapCount) / (orderTokens.size + msgTokens.size);
  return { overlapCount, dice };
}

function scoreOrderMessageCorrelation(entry, order = {}) {
  const text = String(entry?.text || "");
  const orderNo = String(firstNonEmpty(order?.parentOrderNo, order?.orderNo, order?.orderId, order?.id, "") || "").trim();
  const orderTitle = String(order?.title || order?.goodsName || "").trim();
  const payment = Number(order?.payment ?? order?.amount ?? order?.orderAmount ?? 0);
  const orderTime = campaignTimestamp(firstNonEmpty(order?.paydt, order?.createdt, order?.payTime, order?.createTime, order?.createdAt));
  const msgTime = Number(entry?.time || 0);

  if (orderNo && text.includes(orderNo)) {
    return { matched: true, matchedBy: "orderNo", strength: 3 };
  }

  if (orderTitle) {
    const { overlapCount, dice } = computeTitleOverlap(orderTitle, text);
    if (overlapCount >= 2 || dice >= 0.35) {
      return { matched: true, matchedBy: "title", strength: 2 };
    }
  }

  if (payment > 0) {
    const entryAmounts = [entry?.deposit, entry?.amount].filter((val) => Number.isFinite(val) && val > 0);
    const amountMatch = entryAmounts.some((amt) => Math.abs(amt - payment) <= 0.05);
    const timeClose = !orderTime || !msgTime
      ? false
      : (msgTime >= orderTime - 30 * 60 * 1000 && msgTime <= orderTime + 10 * 60 * 1000);
    if (amountMatch && timeClose) {
      return { matched: true, matchedBy: "amount", strength: 1 };
    }
  }

  return { matched: false, matchedBy: "none", strength: 0 };
}

function correlateCampaignEvidence(messages = [], order = {}) {
  const sorted = [...messages].sort((a, b) => getMessageTime(a) - getMessageTime(b));
  const orderTime = campaignTimestamp(firstNonEmpty(order?.paydt, order?.createdt, order?.payTime, order?.createTime, order?.createdAt));
  const expected = [];
  const notices = [];
  const questions = [];
  const explanations = [];

  for (const message of sorted) {
    const text = getMessageText(message);
    if (!text) continue;
    const time = getMessageTime(message);

    for (const match of text.matchAll(/(?:原|原价)\s*[:：]\s*(\d+(?:\.\d+)?)[\s\S]{0,28}?(?:补|圤|反|返)\s*[:：]\s*(\d+(?:\.\d+)?)/g)) {
      const candidate = { amount: Number(match[1]), rebate: Number(match[2]), text, time };
      const corr = scoreOrderMessageCorrelation(candidate, order);
      if (corr.matched) expected.push({ ...candidate, ...corr });
    }

    for (const match of text.matchAll(/(?:付|符|驸)\s*[:：]\s*(\d+(?:\.\d+)?)[\s\S]{0,36}?若\s*(\d+(?:\.\d+)?)\s*成交[\s\S]{0,28}?(?:补|圤|反|返)\s*[:：]\s*(\d+(?:\.\d+)?)/g)) {
      const candidate = { deposit: Number(match[1]), amount: Number(match[2]), rebate: Number(match[3]), text, time };
      const corr = scoreOrderMessageCorrelation(candidate, order);
      if (corr.matched) notices.push({ ...candidate, ...corr });
    }

    if (/(为什么|怎么|咋|相差|差好多|不一样|只有|这么少|没正常|没反|没返).{0,28}(返|反|圤|回馈|订单|佣金)|(?:返|反|圤|回馈).{0,28}(为什么|怎么|相差|少)/i.test(text)) {
      questions.push({ text, time });
    }

    if (isManualOutgoing(message) && /(达人|直播间|橱窗|主播)/.test(text) && /(保底|0\.1|导致|最后点|不能正常|只有)/.test(text)) {
      explanations.push({ text, time });
    }
  }

  const pickBest = (items) => items.slice().sort((a, b) => {
    if ((b.strength || 0) !== (a.strength || 0)) return (b.strength || 0) - (a.strength || 0);
    if (!orderTime) return b.time - a.time;
    return Math.abs(a.time - orderTime) - Math.abs(b.time - orderTime);
  })[0] || null;

  const noticeMatch = pickBest(notices);
  const expectedPool = noticeMatch?.amount
    ? expected.filter((item) => Math.abs(item.amount - noticeMatch.amount) <= Math.max(1, noticeMatch.amount * 0.02))
    : expected;
  const expectedMatch = pickBest(expectedPool);
  const latestQuestion = questions[questions.length - 1] || null;
  const explainedAfterOrder = explanations.find((item) => !orderTime || item.time >= orderTime) || null;

  const matchedBy = noticeMatch?.matchedBy || expectedMatch?.matchedBy || "none";
  return {
    matchedBy,
    expectedAmount: Number(noticeMatch?.amount || expectedMatch?.amount || 0),
    expectedRebate: Number(expectedMatch?.rebate || 0),
    depositAmount: Number(noticeMatch?.deposit || order?.payment || 0),
    noticeRebate: Number(noticeMatch?.rebate || order?.reUserBal || 0),
    queryText: expectedMatch?.text || "",
    noticeText: noticeMatch?.text || "",
    questionText: latestQuestion?.text || "",
    alreadyExplained: Boolean(explainedAfterOrder),
    explanationText: explainedAfterOrder?.text || "",
    recentMessages: sorted.slice(-36).map((message) => ({
      source: getMessageSource(message),
      time: getMessageTime(message),
      text: getMessageText(message).slice(0, 500)
    }))
  };
}

function resolveCampaignSendPayload(finding = {}, options = {}) {
  const customMessage = String(options.customMessage || "").trim();
  const previewMessage = String(finding.customerMessage || "").trim();
  const includeGuideImage = options.includeGuideImage !== undefined
    ? Boolean(options.includeGuideImage)
    : finding.includeGuideImage !== false;

  if (customMessage) {
    return {
      texts: [customMessage],
      includeGuideImage
    };
  }
  if (previewMessage) {
    return {
      texts: [previewMessage],
      includeGuideImage
    };
  }
  const orderNos = Array.isArray(options.orderNos) && options.orderNos.length
    ? options.orderNos
    : [finding.orderNo].filter(Boolean);
  const intro = `亲，AI巡检发现以下订单可能触发了达人渠道保底：${orderNos.join("、")}。`;
  const explanation = "从订单佣金率和下单链路看，可能是在查询后又进入了达人直播间或橱窗，订单最终只按平台 0.1% 的保底佣金结算，所以没有按查询时的金额正常回馈。下次请先加购物车，转链后直接从购物车下单，期间不要再点达人或直播间链接。";
  return {
    texts: [intro, explanation],
    includeGuideImage
  };
}

module.exports = {
  defaultCampaignSettings,
  normalizeCampaignSettings,
  extractTitleTokens,
  computeTitleOverlap,
  correlateCampaignEvidence,
  resolveCampaignSendPayload
};
