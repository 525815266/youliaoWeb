(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === "object") {
    root.AlimamaProtocol = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const ALIMAMA_ORIGIN = "https://pub.alimama.com";
  const ALIMAMA_OVERVIEW_URL = "https://pub.alimama.com/portal/v2/effect/order/overviewOrder/page/index.htm";
  const ALIMAMA_LOGIN_URL = `https://pub.alimama.com/index.htm?forward=${encodeURIComponent(ALIMAMA_OVERVIEW_URL)}`;

  const ALIMAMA_ENDPOINTS = {
    contextInfo: "https://pub.alimama.com/common/getUnionPubContextInfo.json",
    userLoginInfo: "https://pub.alimama.com/openapi/param2/1/gateway.unionpub/union.userLoginInfo.get",
    orderDetails: "https://pub.alimama.com/openapi/param2/1/gateway.unionpub/report.getTbkOrderDetails.json",
    refundOrderDetails: "https://pub.alimama.com/openapi/param2/1/gateway.unionpub/report.getTbkRefundOrderDetails.json",
    assistantChat: "https://pub.alimama.com/openapi/json2/1/gateway.unionpub/cps/assistant/order/chat.json"
  };

  const ALIMAMA_PRESET_QUESTIONS = [
    { key: "lost_order", label: "订单丢单原因查询", prompt: "订单丢单原因查询" },
    { key: "no_subsidy", label: "订单无补贴原因", prompt: "订单无补贴原因" },
    { key: "commission_diff", label: "订单佣金差异原因", prompt: "订单佣金差异原因" },
    { key: "settlement_time", label: "订单发钱时间查询", prompt: "订单发钱时间查询" },
    { key: "subsidy_down", label: "订单补贴变低原因", prompt: "订单补贴变低原因" }
  ];

  const TK_STATUS_MAP = {
    3: { text: "订单结算", rawStatus: 1 },
    12: { text: "订单付款", rawStatus: 0 },
    13: { text: "订单失效", rawStatus: 3 },
    14: { text: "订单成功", rawStatus: 0 }
  };

  function pad2(num) {
    return String(num).padStart(2, "0");
  }

  function formatShanghaiDate(dateOrMs = Date.now()) {
    const ms = dateOrMs instanceof Date ? dateOrMs.getTime() : Number(dateOrMs);
    const validMs = Number.isFinite(ms) ? ms : Date.now();
    const shanghai = new Date(validMs + 8 * 3600 * 1000);
    return `${shanghai.getUTCFullYear()}-${pad2(shanghai.getUTCMonth() + 1)}-${pad2(shanghai.getUTCDate())}`;
  }

  function getDefaultLookupDateRange(nowMs = Date.now(), daysBack = 364) {
    const endMs = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    const safeDays = Math.min(365, Math.max(0, Math.trunc(Number(daysBack) || 0)));
    const startMs = endMs - safeDays * 86400 * 1000;
    return {
      startTime: formatShanghaiDate(startMs),
      endTime: formatShanghaiDate(endMs)
    };
  }

  function normalizeHttpsUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (raw.startsWith("//")) return `https:${raw}`;
    if (/^http:\/\//i.test(raw)) return raw.replace(/^http:\/\//i, "https://");
    return raw;
  }

  function extractTaobaoOrderNumbers(input) {
    const src = String(input || "");
    if (!src.trim()) return [];
    const stripped = src.replace(/https?:\/\/[^\s<>"'`]+/gi, " ");
    const matches = stripped.match(/(?<!\d)\d{15,22}(?!\d)/g) || [];
    const seen = new Set();
    const result = [];
    for (const token of matches) {
      if (/^1[3-9]\d{9}$/.test(token)) continue;
      if (seen.has(token)) continue;
      seen.add(token);
      result.push(token);
    }
    return result;
  }

  function readCookieValue(cookieStr, name) {
    const raw = String(cookieStr || "");
    if (!raw || !name) return "";
    const parts = raw.split(";");
    for (const part of parts) {
      const idx = part.indexOf("=");
      if (idx === -1) continue;
      const k = part.slice(0, idx).trim();
      if (k === name) return decodeURIComponentSafe(part.slice(idx + 1).trim());
    }
    return "";
  }

  function decodeURIComponentSafe(val) {
    try {
      return decodeURIComponent(val);
    } catch {
      return String(val || "");
    }
  }

  function isLoginJumpUrl(url) {
    return /\/_____tmd_____\/page\/login_jump/i.test(String(url || ""));
  }

  function isLoginOrRedirectFlowUrl(url) {
    const str = String(url || "").trim();
    if (!str) return false;
    return (
      /^https?:\/\/login\.(?:m\.)?taobao\.com\//i.test(str)
      || /^https?:\/\/pass\.(?:alimama|taobao|tmall|fliggy)\./i.test(str)
      || /^https?:\/\/www\.alimama\.com\/(?:member|aso)\//i.test(str)
      || /\/member\/login/i.test(str)
      || isLoginJumpUrl(str)
      || /^https?:\/\/pub\.alimama\.com\/index\.htm(?:\?|\/|$)/i.test(str)
    );
  }

  function isPunishOrSliderUrl(url) {
    const str = String(url || "");
    if (!str || isLoginJumpUrl(str)) return false;
    return /(?:\/_____tmd_____\/punish|sec\.taobao\.com\/.*punish|baxia.*punish|nocaptcha|deny\.html)/i.test(str);
  }

  /**
   * Classify an Alimama response/navigation into ok | needs_slider | expired.
   * Deliberately distinguishes normal `_____tmd_____/page/login_jump` from real `punish` challenges.
   */
  function classifyAlimamaResponse(payload = null, status = 200, url = "") {
    const urlStr = String(url || "");
    const payloadUrl = String(
      payload?.url
      || payload?.data?.url
      || payload?.content?.data?.url
      || ""
    );
    const combinedUrl = `${urlStr} ${payloadUrl}`.trim();

    if (
      payload?.rgv587_flag === "sm"
      || (Array.isArray(payload?.ret) && payload.ret.some((item) => /RGV587|FAIL_SYS_USER_VALIDATE|PUNISH/i.test(String(item))))
      || isPunishOrSliderUrl(urlStr)
      || isPunishOrSliderUrl(payloadUrl)
    ) {
      return {
        state: "needs_slider",
        message: "触发淘宝安全滑块验证，请在桌面助手打开该账号窗口手动完成滑块"
      };
    }

    const msgText = [
      payload?.info?.message,
      payload?.msgInfo,
      payload?.message,
      payload?.errorMessage,
      payload?.msgCode
    ]
      .filter(Boolean)
      .join(" ");

    if (
      Number(status) === 401
      || Number(status) === 403
      || payload?.data?.noLogin === true
      || payload?.msgCode === "NO_LOGIN"
      || (payload?.info && payload.info.ok === false && /登录|login|session|过期|失效/i.test(msgText))
      || /未登录|请登录|not\s*login|nologin|session\s*expired/i.test(msgText)
      || /login\.(?:m\.)?taobao\.com|\/member\/login|\/login\.htm/i.test(combinedUrl)
    ) {
      return {
        state: "expired",
        message: "淘宝联盟登录已失效，请重新登录"
      };
    }

    return {
      state: "ok",
      message: ""
    };
  }

  function buildOrderDetailsQueryParams(options = {}) {
    const nowMs = Number.isFinite(Number(options.nowMs)) ? Number(options.nowMs) : Date.now();
    const orderNo = String(options.orderNo || options.tkTradeId || "").trim();
    const range = orderNo
      ? getDefaultLookupDateRange(nowMs, 364)
      : getDefaultLookupDateRange(nowMs, options.daysBack ?? 7);
    const startTime = String(options.startTime || range.startTime).trim();
    const endTime = String(options.endTime || range.endTime).trim();
    const pageNo = Math.max(1, Math.trunc(Number(options.pageNo || 1) || 1));
    const pageSize = Math.min(40, Math.max(1, Math.trunc(Number(options.pageSize || 20) || 20)));
    const queryType = Number(options.queryType || (orderNo ? 2 : 2));

    const params = {
      t: String(nowMs),
      _tb_token_: String(options.tbToken || "test"),
      pageNo: String(pageNo),
      pageSize: String(pageSize),
      startTime,
      endTime,
      payStatus: String(options.payStatus || ""),
      queryType: String(queryType),
      jumpType: String(options.jumpType ?? 0)
    };
    if (options.tkStatus !== undefined && options.tkStatus !== null && String(options.tkStatus) !== "") {
      params.tkStatus = String(options.tkStatus);
    }
    if (options.memberType !== undefined && options.memberType !== null && String(options.memberType) !== "") {
      params.memberType = String(options.memberType);
    }
    if (options.positionIndex) {
      params.positionIndex = String(options.positionIndex);
    }
    if (orderNo) {
      params.tkTradeId = orderNo;
    }
    return params;
  }

  function buildAssistantMessage(question, orderNo) {
    const cleanOrderNo = String(orderNo || "").trim();
    const rawQuestion = String(question || "").trim() || ALIMAMA_PRESET_QUESTIONS[0].prompt;
    if (!cleanOrderNo) return rawQuestion;
    if (rawQuestion.includes(cleanOrderNo)) return rawQuestion;
    return `问题描述：${rawQuestion}，订单号：${cleanOrderNo}`;
  }

  const POSITIVE_ATTRIBUTION_RE = /(?:其他淘客|淘礼金|超级红包|比价|自推自买|补贴|佣金|结算|维权|退款|预售|定金|直播|短视频|内容场景|福利购|秒杀|百亿补贴)/;
  const NO_RELATION_RE = /(?:(?:不存在|无|没有|未建立)[^。\n]{0,15}推广关系|与当前账号[^。\n]{0,20}(?:无关|无推广|不存在))/;
  const INVALID_ORDER_NO_RE = /(?:用户输入校验不通过|校验不通过|订单号查询有误|订单号格式(?:有误|错误|不正确)|不是有效的订单|请输入正确的订单|订单号不合法|无效的订单号)/;

  /**
   * Remove internal memberId/pubId tokens and affiliate branding before any text reaches customers or logs.
   */
  function sanitizeAlimamaText(rawText) {
    let str = String(rawText || "");
    if (!str) return "";
    return str
      .replace(/\*?本工具查询仅供参考[\s\S]*$/g, "")
      .replace(/\s*\+\s*\*\*诊断完毕\*\*[\s\S]*$/g, "")
      .replace(/淘宝联盟/g, "淘宝")
      .replace(/联盟/g, "平台")
      .replace(/媒体\s*member\s*[I1l]d\s*[：:]\s*[A-Za-z0-9_*-]+\s*[；;，,]?\s*/gi, "")
      .replace(/(?:member\s*[I1l]d|pubId|媒体\s*ID|推广者\s*ID|媒体编号)\s*[：:]\s*[A-Za-z0-9_*-]+\s*[；;，,]?\s*/gi, "")
      .replace(/[；;]\s*[；;]+/g, "；")
      .replace(/([，,])\s*[；;]+/g, "$1")
      .replace(/[；;]\s*(?=\r?\n|$)/g, "")
      .trim();
  }

  function isNoRelationText(text) {
    const str = String(text || "").trim();
    if (!str) return true;
    if (INVALID_ORDER_NO_RE.test(str)) return false;
    if (POSITIVE_ATTRIBUTION_RE.test(str)) return false;
    return NO_RELATION_RE.test(str);
  }

  function isInvalidOrderNoText(text) {
    return INVALID_ORDER_NO_RE.test(String(text || ""));
  }

  function distillShortReason(rawResult) {
    let str = sanitizeAlimamaText(rawResult);
    if (!str) return "";
    str = str
      .replace(/^[\s+*•◦-]+/gm, "")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/^(?:开始诊断|用户输入解析中[^\n]*|第\d+笔订单诊断中[^\n]*|诊断完毕)\s*$/gm, "")
      .trim();
    str = str
      .replace(/^(?:第\d+笔订单)?诊断结果[：:]\s*/, "")
      .replace(/^(?:经核查|经诊断|诊断发现|查询发现|核实发现)[，,：:\s]*/, "")
      .replace(/^该(?:笔)?订单(?:属于|为|是)\s*/, "")
      .replace(/\r?\n+/g, " ")
      .replace(/\s{2,}/g, " ")
      .replace(/[。；;\s]+$/g, "")
      .trim();
    return str;
  }

  function parseAssistantSseStream(rawText) {
    const text = String(rawText || "");
    const lines = text.split(/\r?\n/);
    let fullText = "";
    let error = "";
    const chunks = [];

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith(":") || line.startsWith("comment:")) continue;
      if (!line.startsWith("data:")) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr || jsonStr === "[DONE]") continue;
      try {
        const obj = JSON.parse(jsonStr);
        chunks.push(obj);
        if (obj.error || obj.errorMessage) {
          error = String(obj.errorMessage || obj.error);
        }
        if (typeof obj.content === "string" && (!obj.type || obj.type === "MESSAGE_TEXT")) {
          fullText += obj.content;
        }
      } catch {
        // Ignore partial non-JSON SSE control frames.
      }
    }

    const trimmed = fullText.trim();
    const cleaned = trimmed
      .replace(/\*?本工具查询仅供参考[\s\S]*$/g, "")
      .replace(/\s*\+\s*\*\*诊断完毕\*\*[\s\S]*$/g, "")
      .trim();

    const parentOrderNo = cleaned.match(/输入的订单号\s*(\d{12,24})\s*是父订单号/)?.[1] || "";
    const subArrayMatch = cleaned.match(/分为多个子订单号分别处理\s*\[([^\]]+)\]/);
    const subOrderIds = subArrayMatch ? extractTaobaoOrderNumbers(subArrayMatch[1]) : [];

    const itemSplitRe = /(?=(?:[+•◦*-]\s*)?(?:\*\*)?第\d+笔订单诊断中(?:\*\*)?)/g;
    const rawBlocks = cleaned.split(itemSplitRe).filter((b) => /第\d+笔订单诊断中/.test(b));
    const items = [];

    if (rawBlocks.length > 0) {
      rawBlocks.forEach((block, idx) => {
        const numMatch = block.match(/第(\d+)笔订单诊断中/);
        const subOrderNo = (
          block.match(/子订单号[：:]\s*(\d{12,24})/)
          || block.match(/订单号[：:]\s*(\d{12,24})/)
        )?.[1] || subOrderIds[idx] || "";
        const question = block.match(/咨询的具体问题[：:]\s*([^\n;；]+)/)?.[1]?.trim() || "";
        const resultMatch = block.match(/第\d+笔订单诊断结果[：:]\s*([\s\S]*)$/);
        const rawResult = sanitizeAlimamaText(
          (resultMatch ? resultMatch[1] : "").replace(/[ \t]+\n/g, "\n")
        );
        const isInvalidOrder = isInvalidOrderNoText(rawResult) || isInvalidOrderNoText(block);
        const isNoRelation = !isInvalidOrder && (!rawResult || isNoRelationText(rawResult));
        const isUseful = Boolean(rawResult) && !isNoRelation && !isInvalidOrder && !error;
        const shortReason = isInvalidOrder
          ? "订单号校验不通过（非有效淘宝订单号）"
          : (isNoRelation ? "无推广关系" : distillShortReason(rawResult));
        items.push({
          index: numMatch ? Number(numMatch[1]) : idx + 1,
          subOrderNo,
          question,
          rawResult,
          isInvalidOrder,
          isNoRelation,
          isUseful,
          shortReason
        });
      });
    } else if (cleaned) {
      const subOrderNo = cleaned.match(/(?:子)?订单号[：:]\s*(\d{12,24})/)?.[1] || "";
      const resultMatch = cleaned.match(/诊断结果[：:]\s*([\s\S]*)$/);
      const strippedProgress = cleaned
        .replace(/^\s*[+•◦*-]?\s*\**(?:开始诊断|用户输入解析中[^\n]*|诊断完毕)\**[^\n]*$/gm, "")
        .trim();
      const rawResult = sanitizeAlimamaText(resultMatch ? resultMatch[1] : strippedProgress);
      const isInvalidOrder = isInvalidOrderNoText(cleaned) || isInvalidOrderNoText(rawResult);
      const isNoRelation = !isInvalidOrder && (!rawResult || isNoRelationText(rawResult));
      const hasStructuredDiagnosis = Boolean(resultMatch) || POSITIVE_ATTRIBUTION_RE.test(rawResult);
      const isUseful = Boolean(rawResult) && !isNoRelation && !isInvalidOrder && !error && hasStructuredDiagnosis;
      const shortReason = isInvalidOrder
        ? "订单号校验不通过（非有效淘宝订单号）"
        : (isNoRelation ? "无推广关系" : distillShortReason(rawResult));
      items.push({
        index: 1,
        subOrderNo,
        question: cleaned.match(/(?:咨询的具体)?问题[：:]\s*([^\n;；]+)/)?.[1]?.trim() || "",
        rawResult,
        isInvalidOrder,
        isNoRelation,
        isUseful,
        shortReason
      });
    }

    const usefulItems = items.filter((it) => it.isUseful);
    const hasRelation = usefulItems.length > 0;
    const invalidOrderNo = !hasRelation && (
      items.some((it) => it.isInvalidOrder) || isInvalidOrderNoText(cleaned)
    );
    const shortSummary = [...new Set(usefulItems.map((it) => it.shortReason).filter(Boolean))].join("；");
    const conclusion = hasRelation
      ? (usefulItems.length === 1
        ? usefulItems[0].shortReason
        : usefulItems.map((it) => `${it.subOrderNo ? `${it.subOrderNo}：` : ""}${it.shortReason}`).join("\n"))
      : (invalidOrderNo
        ? "订单号校验不通过（非有效淘宝订单号）"
        : sanitizeAlimamaText(items[0]?.rawResult || cleaned));

    return {
      rawText: sanitizeAlimamaText(trimmed),
      conclusion,
      shortSummary,
      parentOrderNo,
      subOrderIds,
      items,
      usefulItems,
      hasRelation,
      invalidOrderNo,
      error,
      chunksCount: chunks.length
    };
  }

  function summarizeDiagnoseResults({ orderNo = "", results = [] } = {}) {
    const orderedSubIds = [];
    const seenSubIds = new Set();
    const pushSubId = (id) => {
      const clean = String(id || "").trim();
      if (!clean || seenSubIds.has(clean)) return;
      seenSubIds.add(clean);
      orderedSubIds.push(clean);
    };

    const usefulBySub = new Map();
    const fallbackUseful = [];
    let noRelationAccountCount = 0;
    let invalidOrderAccountCount = 0;

    for (const res of results) {
      if (!res || res.error) continue;
      if (Array.isArray(res.subOrderIds)) res.subOrderIds.forEach(pushSubId);
      const items = Array.isArray(res.items) ? res.items : [];
      items.forEach((it) => {
        if (it.subOrderNo) pushSubId(it.subOrderNo);
      });

      const hasInvalidInRes = Boolean(res.invalidOrderNo) || items.some((it) => it.isInvalidOrder);
      if (hasInvalidInRes && !res.hasRelation) {
        invalidOrderAccountCount += 1;
      }

      const useful = Array.isArray(res.usefulItems) && res.usefulItems.length
        ? res.usefulItems
        : (res.hasRelation && !hasInvalidInRes && res.conclusion
          ? [{ subOrderNo: res.orderNo || orderNo, shortReason: distillShortReason(res.conclusion), rawResult: res.conclusion }]
          : []);

      if (!useful.length) {
        if (res.status === "online" && !hasInvalidInRes) noRelationAccountCount += 1;
        continue;
      }

      for (const it of useful) {
        if (it.isInvalidOrder || isInvalidOrderNoText(it.rawResult || it.shortReason)) continue;
        const key = String(it.subOrderNo || "").trim();
        const entry = {
          subOrderNo: key || String(orderNo || ""),
          shortReason: sanitizeAlimamaText(it.shortReason || distillShortReason(it.rawResult)),
          rawResult: sanitizeAlimamaText(it.rawResult || it.shortReason || ""),
          accountLabel: String(res.label || res.mmNick || res.accountId || ""),
          mmNick: String(res.mmNick || ""),
          memberId: String(res.memberId || "")
        };
        if (key) {
          const prev = usefulBySub.get(key);
          if (!prev || entry.shortReason.length > prev.shortReason.length) {
            usefulBySub.set(key, entry);
          }
        } else {
          fallbackUseful.push(entry);
        }
      }
    }

    if (!orderedSubIds.length && orderNo) {
      pushSubId(orderNo);
    }

    const hasUsefulReason = usefulBySub.size > 0 || fallbackUseful.length > 0;
    const isInvalidOrderAll = !hasUsefulReason && invalidOrderAccountCount > 0;

    const lines = orderedSubIds.map((subId) => {
      const hit = usefulBySub.get(subId) || (orderedSubIds.length === 1 ? fallbackUseful[0] : null);
      if (hit && hit.shortReason) {
        return {
          orderNo: subId,
          parentOrderNo: String(orderNo || ""),
          mark: "!",
          state: "diagnosed",
          reason: hit.shortReason,
          plainLine: `${subId} ${hit.shortReason}`,
          accountLabel: hit.accountLabel
        };
      }
      if (isInvalidOrderAll) {
        return {
          orderNo: subId,
          parentOrderNo: String(orderNo || ""),
          mark: "×",
          state: "invalid_order_no",
          reason: "非有效淘宝订单号（官方校验未通过）",
          plainLine: `${subId} × 非有效淘宝订单号（官方校验未通过）`,
          accountLabel: ""
        };
      }
      return {
        orderNo: subId,
        parentOrderNo: String(orderNo || ""),
        mark: "×",
        state: "no_relation",
        reason: "无推广关系",
        plainLine: `${subId} × 未查到（无推广关系）`,
        accountLabel: ""
      };
    });

    const briefList = [...new Set(lines.filter((l) => l.state === "diagnosed").map((l) => l.reason))];
    const brief = briefList.join("；") || (
      isInvalidOrderAll
        ? "非有效淘宝订单号（官方校验未通过）"
        : (hasUsefulReason ? "" : "全部在线账号均无推广关系")
    );

    return {
      orderNo: String(orderNo || ""),
      hasUsefulReason,
      invalidOrderNo: isInvalidOrderAll,
      subOrderCount: orderedSubIds.length,
      noRelationAccountCount,
      invalidOrderAccountCount,
      brief,
      lines,
      plainText: lines.map((l) => l.plainLine).join("\n")
    };
  }

  function buildOrderLookupSummary({ queriedOrderNos = [], orders = [], diagnoseMap = {} } = {}) {
    const queryList = Array.isArray(queriedOrderNos)
      ? queriedOrderNos.map((x) => String(x || "").trim()).filter(Boolean)
      : [];
    const orderList = Array.isArray(orders) ? orders : [];
    const lines = [];

    for (const qNo of queryList) {
      const matchedOrders = orderList.filter(
        (o) => String(o.parentOrderNo || "") === qNo || String(o.childOrderNo || "") === qNo || String(o.orderNo || "") === qNo
      );
      const diagPayload = diagnoseMap && typeof diagnoseMap === "object" ? diagnoseMap[qNo] : null;
      const diagResults = Array.isArray(diagPayload?.results) ? diagPayload.results : [];

      const subIds = [];
      const seen = new Set();
      const addSub = (id) => {
        const clean = String(id || "").trim();
        if (!clean || seen.has(clean)) return;
        seen.add(clean);
        subIds.push(clean);
      };

      diagResults.forEach((res) => {
        if (Array.isArray(res?.subOrderIds)) res.subOrderIds.forEach(addSub);
        if (Array.isArray(res?.items)) res.items.forEach((it) => addSub(it.subOrderNo));
      });
      matchedOrders.forEach((o) => addSub(o.childOrderNo || o.orderNo || o.parentOrderNo));
      if (!subIds.length) addSub(qNo);

      const usefulBySub = new Map();
      const fallbackUseful = [];
      let hasInvalidOrderSignal = false;
      for (const res of diagResults) {
        if (!res || res.error) continue;
        const items = Array.isArray(res.items) ? res.items : [];
        const hasInvalidInRes = Boolean(res.invalidOrderNo) || items.some((it) => it.isInvalidOrder);
        if (hasInvalidInRes && !res.hasRelation) hasInvalidOrderSignal = true;
        const useful = Array.isArray(res.usefulItems) && res.usefulItems.length
          ? res.usefulItems
          : (res.hasRelation && !hasInvalidInRes && res.conclusion
            ? [{ subOrderNo: res.orderNo || qNo, shortReason: distillShortReason(res.conclusion) }]
            : []);
        for (const it of useful) {
          if (it.isInvalidOrder || isInvalidOrderNoText(it.rawResult || it.shortReason)) continue;
          const reason = sanitizeAlimamaText(it.shortReason || distillShortReason(it.rawResult));
          if (!reason) continue;
          const entry = {
            reason,
            accountLabel: String(res.label || res.mmNick || res.accountId || "")
          };
          const key = String(it.subOrderNo || "").trim();
          if (key) {
            const prev = usefulBySub.get(key);
            if (!prev || entry.reason.length > prev.reason.length) {
              usefulBySub.set(key, entry);
            }
          } else {
            fallbackUseful.push(entry);
          }
        }
      }

      for (const subId of subIds) {
        const hit = matchedOrders.find((o) => String(o.childOrderNo || o.orderNo || "") === subId)
          || (subIds.length === 1 && matchedOrders.length === 1 ? matchedOrders[0] : null);

        if (hit) {
          const shortTitle = hit.title ? String(hit.title).slice(0, 18) : "";
          const isInvalid = Number(hit.tkStatus) === 13 || Number(hit.refundTag || 0) === 1;
          const statusLabel = hit.status || (isInvalid ? "已失效" : "已付款");
          const amountStr = `¥${Number(hit.amount || 0).toFixed(2)}`;
          if (isInvalid) {
            lines.push({
              orderNo: subId,
              parentOrderNo: qNo,
              mark: "×",
              state: "invalid",
              reason: `已有但${statusLabel}`,
              plainLine: `${subId} × 已有但${statusLabel}`,
              detailLine: `${subId} × 已有但${statusLabel}（${amountStr}${shortTitle ? ` · ${shortTitle}` : ""}）`,
              accountLabel: String(hit.accountLabel || hit.mmNick || "")
            });
          } else {
            lines.push({
              orderNo: subId,
              parentOrderNo: qNo,
              mark: "√",
              state: "found",
              reason: "已有",
              plainLine: `${subId} √ 已有`,
              detailLine: `${subId} √ 已有（${statusLabel} ${amountStr}${shortTitle ? ` · ${shortTitle}` : ""}）`,
              accountLabel: String(hit.accountLabel || hit.mmNick || "")
            });
          }
          continue;
        }

        const diagHit = usefulBySub.get(subId) || (subIds.length === 1 ? fallbackUseful[0] : null);
        if (diagHit && diagHit.reason) {
          lines.push({
            orderNo: subId,
            parentOrderNo: qNo,
            mark: "×",
            state: "lost_reason",
            reason: diagHit.reason,
            plainLine: `${subId} × ${diagHit.reason}`,
            detailLine: `${subId} × ${diagHit.reason}`,
            accountLabel: diagHit.accountLabel
          });
        } else if (hasInvalidOrderSignal) {
          lines.push({
            orderNo: subId,
            parentOrderNo: qNo,
            mark: "×",
            state: "invalid_order_no",
            reason: "非有效淘宝订单号（官方校验未通过）",
            plainLine: `${subId} × 非有效淘宝订单号`,
            detailLine: `${subId} × 非有效淘宝订单号（官方校验未通过）`,
            accountLabel: ""
          });
        } else {
          lines.push({
            orderNo: subId,
            parentOrderNo: qNo,
            mark: "×",
            state: "no_relation",
            reason: "未查到（无推广关系）",
            plainLine: `${subId} × 未查到（无推广关系）`,
            detailLine: `${subId} × 未查到（无推广关系）`,
            accountLabel: ""
          });
        }
      }
    }

    const invalidOrderCount = lines.filter((l) => l.state === "invalid_order_no").length;
    return {
      totalLines: lines.length,
      foundCount: lines.filter((l) => l.state === "found").length,
      invalidCount: lines.filter((l) => l.state === "invalid").length,
      invalidOrderCount,
      invalidOrderNo: lines.length > 0 && invalidOrderCount === lines.length,
      diagnosedCount: lines.filter((l) => l.state === "lost_reason").length,
      noRelationCount: lines.filter((l) => l.state === "no_relation").length,
      lines,
      plainText: lines.map((l) => l.plainLine).join("\n"),
      detailText: lines.map((l) => l.detailLine).join("\n")
    };
  }

  function normalizeAlimamaOrderRecord(row = {}, accountMeta = {}) {
    const tkStatus = Number(row.tkStatus ?? 0);
    const statusInfo = TK_STATUS_MAP[tkStatus] || { text: String(row.tkStatusText || "未知状态"), rawStatus: 0 };
    const refundTag = Number(row.refundTag || 0);
    const baseStatusText = String(row.tkStatusText || statusInfo.text || "").trim();
    const statusText = refundTag === 1 && !/维权|退款/.test(baseStatusText)
      ? `${baseStatusText || "已付款"} · 维权/退款`
      : baseStatusText;

    const parentOrderNo = String(row.tradeParentId || row.tradeId || row.orderNo || "").trim();
    const childOrderNo = String(row.tradeId || row.tradeParentId || "").trim();
    const amount = Number(row.alipayTotalPrice ?? row.itemPrice ?? 0) || 0;
    const preIncome = Number(row.pubSharePreFee ?? row.pubSharePreFeeForCommission ?? 0) || 0;
    const settledIncome = Number(row.pubShareFee ?? 0) || 0;
    const subsidyFee = Number(row.subsidyFee ?? row.pubSharePreFeeForSdy ?? 0) || 0;
    const commissionRate = Number(row.tkTotalRate ?? row.incomeRate ?? row.totalCommissionRate ?? 0) || 0;

    return {
      accountId: String(accountMeta.id || accountMeta.accountId || ""),
      accountLabel: String(accountMeta.label || accountMeta.mmNick || row.pubId || ""),
      mmNick: String(accountMeta.mmNick || ""),
      memberId: String(accountMeta.memberId || row.pubId || ""),
      orderNo: parentOrderNo,
      parentOrderNo,
      childOrderNo,
      tradeParentId: parentOrderNo,
      tradeId: childOrderNo,
      title: String(row.itemTitle || "").trim(),
      imageUrl: normalizeHttpsUrl(row.itemImg),
      detailLink: normalizeHttpsUrl(row.mktItemLink),
      shopTitle: String(row.sellerShopTitle || row.sellerNick || "").trim(),
      sellerNick: String(row.sellerNick || "").trim(),
      platformKey: "taobao",
      platformName: String(row.itemPlatformTypeText || row.orderType || "淘宝").trim(),
      orderType: 0,
      tkStatus,
      tkStatusText: baseStatusText,
      rawStatus: refundTag === 1 ? 3 : statusInfo.rawStatus,
      status: statusText,
      statusStr: statusText,
      refundTag,
      refundStatus: refundTag,
      amount,
      payment: amount,
      itemPrice: Number(row.itemPrice ?? 0) || 0,
      itemNum: Number(row.itemNum ?? 1) || 1,
      income: preIncome,
      settledFee: settledIncome,
      pubSharePreFee: preIncome,
      pubShareFee: settledIncome,
      subsidyFee,
      subsidyType: String(row.subsidyType || "--"),
      commissionRate,
      adzoneId: row.adzoneId ? String(row.adzoneId) : "",
      adzoneName: String(row.adzoneName || "").trim(),
      siteId: row.siteId ? String(row.siteId) : "",
      siteName: String(row.siteName || "").trim(),
      marketingType: String(row.marketingType || "").trim(),
      flowSource: String(row.flowSource || "").trim(),
      terminalType: String(row.terminalType || "").trim(),
      createdAt: String(row.tkCreateTime || "").trim(),
      paidAt: String(row.tkPaidTime || row.tbPaidTime || "").trim(),
      clickTime: String(row.clickTime || "").trim(),
      flowAt: String(row.tkEarningTime || row.modifiedTime || "").trim(),
      sortTimestamp: Date.parse(String(row.tkPaidTime || row.tkCreateTime || "").replace(" ", "T")) || 0,
      source: "alimama_helper"
    };
  }

  function buildCustomerReplyForAlimamaOrder(order = null, diagnosis = null) {
    if (order && typeof order === "object") {
      const orderNo = order.orderNo || order.tradeParentId || "";
      const title = order.title ? `（${String(order.title).slice(0, 22)}${String(order.title).length > 22 ? "..." : ""}）` : "";
      const tkStatus = Number(order.tkStatus || 0);
      if (Number(order.refundTag || 0) === 1) {
        return `亲，帮您在后台核实到订单 ${orderNo}${title}当前存在维权/退款记录，平台会在维权完结后再按实际成交状态处理返利哦。`;
      }
      if (tkStatus === 13) {
        return `亲，帮您在后台核实到订单 ${orderNo}${title}当前状态为【${order.tkStatusText || "已失效"}】（常见为退款/取消订单或未走活动专场），该笔订单无法产生返利哦。`;
      }
      if (tkStatus === 3) {
        return `亲，帮您在后台核实到订单 ${orderNo}${title}已结算（实付 ¥${Number(order.amount || 0).toFixed(2)}），系统同步入账后即可查看返利明细哦。`;
      }
      if (tkStatus === 14) {
        return `亲，帮您在后台核实到订单 ${orderNo}${title}已确认收货（实付 ¥${Number(order.amount || 0).toFixed(2)}），正等待平台账期结算，请耐心等待一下哦。`;
      }
      return `亲，帮您在后台核实到订单 ${orderNo}${title}已成功跟单，当前状态为【${order.status || "已付款"}】，实付 ¥${Number(order.amount || 0).toFixed(2)}，确认收货并结算后会自动返利给您哦。`;
    }
    if (diagnosis && typeof diagnosis === "object") {
      const orderNo = diagnosis.orderNo || "";
      if (diagnosis.hasRelation === false) {
        return `亲，系统核查暂未查到订单 ${orderNo} 的跟单记录。如果下单时打开过其他比价/红包链接或使用了第三方补贴券，可能导致未绑定本渠道返利哦。`;
      }
      const conclusion = String(diagnosis.conclusion || "").trim();
      if (conclusion) {
        return `亲，淘宝 AI 诊断结果如下：${conclusion}`;
      }
    }
    return "";
  }

  return {
    ALIMAMA_ORIGIN,
    ALIMAMA_OVERVIEW_URL,
    ALIMAMA_LOGIN_URL,
    ALIMAMA_ENDPOINTS,
    ALIMAMA_PRESET_QUESTIONS,
    formatShanghaiDate,
    getDefaultLookupDateRange,
    normalizeHttpsUrl,
    extractTaobaoOrderNumbers,
    readCookieValue,
    isLoginJumpUrl,
    isLoginOrRedirectFlowUrl,
    isPunishOrSliderUrl,
    sanitizeAlimamaText,
    isInvalidOrderNoText,
    isNoRelationText,
    distillShortReason,
    classifyAlimamaResponse,
    buildOrderDetailsQueryParams,
    buildAssistantMessage,
    parseAssistantSseStream,
    summarizeDiagnoseResults,
    buildOrderLookupSummary,
    normalizeAlimamaOrderRecord,
    buildCustomerReplyForAlimamaOrder
  };
});
