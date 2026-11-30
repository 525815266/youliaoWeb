(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === "object") {
    root.YouChatOrderAnomaly = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const RIGHTS_REFUND_PATTERN = /(维权|退款|退货|换货|售后|纠纷|申诉|仅退款|退货退款|反作弊|冻结|暂缓|拦截|处罚|违规)/i;
  const INVALID_CLOSED_PATTERN = /(失效|关闭|取消|作废|失败|未通过|扣款|扣除|冲正)/i;
  const UNACCOUNTED_TEXT_PATTERN = /(未入账|待结算|待返利)/i;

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

  function extractStatusText(order = {}) {
    return [
      order.statusStr,
      order.reStatusStr,
      order.statusName,
      typeof order.status === "string" && !/^-?\d+$/.test(order.status.trim()) ? order.status : "",
      order.remark,
      order.note
    ]
      .filter((item) => item !== undefined && item !== null && String(item).trim() !== "")
      .join(" ");
  }

  /**
   * Classify whether an order is abnormal (refund/rights-protection blocking withdrawal,
   * invalid/closed status=3, or unaccounted status=0) with priority ordering.
   */
  function classifyOrderAbnormality(order = {}) {
    const numericStatus = parseNumericStatus(order);
    const statusText = extractStatusText(order);

    const hasRefundTimestamp = Boolean(
      (order.refundCreateTime !== undefined && order.refundCreateTime !== null && String(order.refundCreateTime).trim() !== "" && Number(order.refundCreateTime) !== 0) ||
      (order.refundFinishTime !== undefined && order.refundFinishTime !== null && String(order.refundFinishTime).trim() !== "" && Number(order.refundFinishTime) !== 0)
    );
    const refundStatusNum = Number(order.refundStatus);
    const isRightsRefund =
      RIGHTS_REFUND_PATTERN.test(statusText) ||
      hasRefundTimestamp ||
      Number(order.tkStatus) === 13 ||
      (Number.isFinite(refundStatusNum) && refundStatusNum > 0) ||
      order.source === "tbPunish";

    if (isRightsRefund) {
      return {
        abnormal: true,
        kind: "rights_refund",
        severity: "danger",
        priority: 100,
        badgeLabel: "维权/退款 · 阻碍提现",
        blocksWithdraw: true,
        reason: "存在维权/退款或售后记录，系统风控会暂缓客户提现"
      };
    }

    const isInvalidClosed = numericStatus === 3 || INVALID_CLOSED_PATTERN.test(statusText);
    if (isInvalidClosed) {
      return {
        abnormal: true,
        kind: "invalid_closed",
        severity: "warn",
        priority: 80,
        badgeLabel: "失效/异常关闭",
        blocksWithdraw: true,
        reason: "订单已失效或异常关闭（status=3），可能关联退款/未结算风控"
      };
    }

    const hasAccountDt = Boolean(
      order.accountdt !== undefined &&
      order.accountdt !== null &&
      String(order.accountdt).trim() !== "" &&
      Number(order.accountdt) !== 0
    );
    const isUnaccounted = numericStatus === 0 || (!hasAccountDt && UNACCOUNTED_TEXT_PATTERN.test(statusText));
    if (isUnaccounted) {
      return {
        abnormal: true,
        kind: "unaccounted",
        severity: "notice",
        priority: 60,
        badgeLabel: "未入账待结",
        blocksWithdraw: false,
        reason: "订单尚未入账结算（status=0）"
      };
    }

    return {
      abnormal: false,
      kind: "normal",
      severity: "ok",
      priority: 0,
      badgeLabel: "",
      blocksWithdraw: false,
      reason: ""
    };
  }

  function hasNonEmptyValue(value) {
    return value !== undefined && value !== null && String(value).trim() !== "" && value !== "-";
  }

  function pickPreferred(currentVal, nextVal) {
    return hasNonEmptyValue(nextVal) ? nextVal : currentVal;
  }

  function pickPreferredTitle(currentVal, nextVal) {
    const curValid = hasNonEmptyValue(currentVal);
    const nextValid = hasNonEmptyValue(nextVal);
    if (!curValid) return nextVal;
    if (!nextValid) return currentVal;
    const curLen = String(currentVal).trim().length;
    const nextLen = String(nextVal).trim().length;
    return curLen > nextLen ? currentVal : nextVal;
  }

  function buildOrderDedupKey(order = {}, index = 0) {
    const platform = String(order.platformKey || "tb").trim().toLowerCase() || "tb";
    const parentNo = String(order.parentOrderNo || order.orderNo || order.orderId || order.id || "").trim();
    const childNo = String(order.childOrderNo || "").trim();
    if (!parentNo && !childNo) return `__idx_${index}`;
    return `${platform}:${parentNo}:${childNo}`;
  }

  /**
   * Deduplicate orders across YouChat and 3.52youzai sources while enriching merged fields.
   */
  function dedupAndMergeOrders(orders = []) {
    const mergedMap = new Map();
    const list = Array.isArray(orders) ? orders : [];

    list.forEach((raw, index) => {
      if (!raw || typeof raw !== "object") return;
      const key = buildOrderDedupKey(raw, index);
      const prev = mergedMap.get(key);
      if (!prev) {
        const clone = { ...raw };
        clone.anomaly = classifyOrderAbnormality(clone);
        mergedMap.set(key, clone);
        return;
      }

      const merged = {
        ...prev,
        ...raw,
        title: pickPreferredTitle(prev.title, raw.title),
        status: pickPreferred(prev.status, raw.status),
        statusStr: pickPreferred(prev.statusStr, raw.statusStr),
        reStatusStr: pickPreferred(prev.reStatusStr, raw.reStatusStr),
        statusName: pickPreferred(prev.statusName, raw.statusName),
        rawStatus: prev.rawStatus !== undefined && prev.rawStatus !== null && prev.rawStatus !== "" ? prev.rawStatus : raw.rawStatus,
        detailLink: pickPreferred(prev.detailLink, raw.detailLink),
        imageUrl: pickPreferred(prev.imageUrl, raw.imageUrl),
        refundCreateTime: pickPreferred(prev.refundCreateTime, raw.refundCreateTime),
        refundFinishTime: pickPreferred(prev.refundFinishTime, raw.refundFinishTime),
        accountdt: pickPreferred(prev.accountdt, raw.accountdt),
        ym: pickPreferred(prev.ym, raw.ym),
        createdAt: pickPreferred(prev.createdAt, raw.createdAt),
        paidAt: pickPreferred(prev.paidAt, raw.paidAt),
        flowAt: pickPreferred(prev.flowAt, raw.flowAt),
        amount: pickPreferred(prev.amount, raw.amount),
        buyerRebate: pickPreferred(prev.buyerRebate, raw.buyerRebate),
        sortTimestamp: Math.max(Number(prev.sortTimestamp || 0), Number(raw.sortTimestamp || 0))
      };
      merged.anomaly = classifyOrderAbnormality(merged);
      mergedMap.set(key, merged);
    });

    return [...mergedMap.values()];
  }

  /**
   * Filter and sort abnormal orders (subFilter: "all" | "rights_only" | "unaccounted").
   */
  function filterAbnormalOrders(orders = [], subFilter = "all") {
    const merged = dedupAndMergeOrders(orders);
    const mode = String(subFilter || "all");
    const filtered = merged.filter((item) => {
      const anomaly = item.anomaly || classifyOrderAbnormality(item);
      if (!anomaly.abnormal) return false;
      if (mode === "rights_only") {
        return anomaly.kind === "rights_refund" || anomaly.blocksWithdraw;
      }
      if (mode === "unaccounted") {
        const num = parseNumericStatus(item);
        return num === 0 || num === 3 || anomaly.kind === "unaccounted" || anomaly.kind === "invalid_closed";
      }
      return true;
    });

    return filtered.sort((a, b) => {
      const priDelta = Number(b.anomaly?.priority || 0) - Number(a.anomaly?.priority || 0);
      if (priDelta) return priDelta;
      return Number(b.sortTimestamp || 0) - Number(a.sortTimestamp || 0);
    });
  }

  /**
   * Compute summary counts across scanned orders.
   */
  function summarizeAbnormalOrders(orders = []) {
    const merged = dedupAndMergeOrders(orders);
    let abnormalCount = 0;
    let rightsCount = 0;
    let unaccountedCount = 0;
    let blockingCount = 0;

    merged.forEach((item) => {
      const anomaly = item.anomaly || classifyOrderAbnormality(item);
      if (!anomaly.abnormal) return;
      abnormalCount += 1;
      if (anomaly.kind === "rights_refund") rightsCount += 1;
      if (anomaly.blocksWithdraw) blockingCount += 1;
      const num = parseNumericStatus(item);
      if (num === 0 || num === 3 || anomaly.kind === "unaccounted" || anomaly.kind === "invalid_closed") {
        unaccountedCount += 1;
      }
    });

    return {
      totalScanned: merged.length,
      abnormalCount,
      rightsCount,
      unaccountedCount,
      blockingCount
    };
  }

  /**
   * Order device-type lookup priority from contact robot channel.
   */
  function inferOrderDeviceTypesForContact(contact = {}) {
    const robotType = Number(contact?.robot?.robotType ?? contact?.robotType);
    if (robotType === 2 || robotType === 9) return [1, 0, 2, 3];
    if (robotType === 6) return [2, 3, 0, 1];
    return [0, 1, 2, 3];
  }

  /**
   * Generate a concise customer-facing explanation for an offending abnormal order.
   */
  function buildAbnormalOrderCustomerReply(order = {}) {
    const anomaly = order.anomaly || classifyOrderAbnormality(order);
    const platform = String(order.platformName || "平台").trim() || "平台";
    const orderNo = String(order.parentOrderNo || order.orderNo || "").trim();
    const rawTitle = String(order.title || "").trim();
    const shortTitle = rawTitle.length > 22 ? `${rawTitle.slice(0, 22)}…` : rawTitle;
    const statusText = String(order.status || order.statusStr || anomaly.badgeLabel || "异常/维权中").trim();
    const orderRef = [
      orderNo ? `单号 ${orderNo}` : "",
      shortTitle ? `（${shortTitle}）` : ""
    ]
      .filter(Boolean)
      .join("");

    if (anomaly.blocksWithdraw) {
      return `亲，刚帮您核实到${platform}${orderRef}当前状态为【${statusText}】。由于该笔订单存在维权/退款或异常关闭记录，系统风控会暂时冻结提现通道，需等待售后处理完毕且状态同步（通常约 12 小时内完成更新）后即可正常发起提现哦~`;
    }
    if (anomaly.kind === "unaccounted") {
      return `亲，刚帮您核实到${platform}${orderRef}目前状态为【${statusText}】（暂未入账结算），待交易确认收货并完成结算入账后即可计入可提现余额。`;
    }
    return `亲，刚帮您核实到${platform}${orderRef}当前状态为【${statusText}】，请核对订单是否已确认收货或存在售后变更哦~`;
  }

  function escapeCsvCell(value) {
    const text = String(value ?? "");
    if (/[",\r\n]/.test(text)) {
      return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
  }

  /**
   * Export order rows to UTF-8 BOM CSV compatible with Excel and tb-orders.js columns.
   */
  function buildOrdersCsvContent(orders = []) {
    const headers = [
      "月份",
      "平台",
      "异常判定",
      "阻碍提现",
      "status",
      "订单状态",
      "父订单号",
      "子订单号",
      "商品名",
      "付款金额",
      "买家返利",
      "创建时间",
      "付款时间",
      "入账/退款时间",
      "详情链接"
    ];
    const rows = dedupAndMergeOrders(orders).map((item) => {
      const anomaly = item.anomaly || classifyOrderAbnormality(item);
      const rawStatus = parseNumericStatus(item);
      const statusCell = rawStatus !== null ? rawStatus : item.statusCode ?? "";
      return [
        item.ym || "",
        item.platformName || "淘宝",
        anomaly.abnormal ? anomaly.badgeLabel : "正常",
        anomaly.blocksWithdraw ? "是" : "否",
        statusCell,
        item.status || [item.statusStr, item.reStatusStr].filter(Boolean).join("/") || item.statusName || "",
        item.parentOrderNo || item.orderNo || "",
        item.childOrderNo || "",
        item.title || "",
        item.amount ?? item.payment ?? "",
        item.buyerRebate ?? item.reUserBal ?? "",
        item.createdAt || "",
        item.paidAt || "",
        item.flowAt || item.refundFinishTime || item.refundCreateTime || item.accountdt || "",
        item.detailLink || item.link || ""
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    return "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");
  }

  return {
    classifyOrderAbnormality,
    dedupAndMergeOrders,
    filterAbnormalOrders,
    summarizeAbnormalOrders,
    inferOrderDeviceTypesForContact,
    buildAbnormalOrderCustomerReply,
    buildOrdersCsvContent
  };
});
