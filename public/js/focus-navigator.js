(function (root) {
  const DEFAULT_MAX_SEEN_KEYS = 40;
  const DEFAULT_MAX_WATERMARKS = 500;
  const DEFAULT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

  function isTruthyFlag(value) {
    if (value === true || value === 1 || value === "1" || value === "true") return true;
    return false;
  }

  function hasRawRedPoint(message) {
    if (!message || typeof message !== "object") return false;
    return isTruthyFlag(message.isRedPoint)
      || isTruthyFlag(message.isRedpoint)
      || Number(message.redPoint || 0) > 0
      || Number(message.redpoint || 0) > 0;
  }

  function isHumanOutgoingMessage(message) {
    if (!message || typeof message !== "object") return false;
    if (message.isSystemNotice) return false;
    if (message.direction !== "outgoing") return false;
    if (message.isRobot) return false;
    const src = String(message.msgSource ?? message.source ?? "");
    if (src === "1") return false;
    return true;
  }

  function toFiniteNonNeg(value) {
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return num;
  }

  function computeFocusInfo(message, options = {}) {
    if (!message || typeof message !== "object") {
      return { isFocus: false, reason: "" };
    }
    if (message.isFocusMessage === true) {
      return { isFocus: true, reason: String(message.focusReason || "重点消息") };
    }
    if (hasRawRedPoint(message)) {
      const content = String(message.content || "");
      if (/(无法识别|未识别|系统提示|绑定失败|异常)/.test(content)) {
        return { isFocus: true, reason: "系统未识别/异常" };
      }
      return { isFocus: true, reason: "系统红点消息" };
    }
    if (options.rememberedKeys instanceof Set && options.messageKey && options.rememberedKeys.has(options.messageKey)) {
      return { isFocus: true, reason: "重点消息" };
    }
    const isIncoming = message.direction === "incoming" || Number(message.source) === 0;
    if (isIncoming) {
      const content = String(message.content || "").trim();
      if (/(?:^|\s)(?:人工|转人工|怎么还没|查不到|没返|没有返|少返|绑定失败|提现失败|一直没)(?:\s|$|？|\?|！|!)/.test(content)) {
        return { isFocus: true, reason: "重要客诉/未识别" };
      }
    }
    return { isFocus: false, reason: "" };
  }

  function createFocusNavigator(options = {}) {
    const maxSeenKeys = Math.max(1, Number(options.maxSeenKeys) || DEFAULT_MAX_SEEN_KEYS);
    const maxWatermarks = Math.max(1, Number(options.maxWatermarks) || DEFAULT_MAX_WATERMARKS);
    const ttlMs = Math.max(1, Number(options.ttlMs) || DEFAULT_TTL_MS);

    const rememberedByContact = new Map();
    const cursorByContact = new Map();
    const watermarksByContact = new Map();
    const visitSeenByContact = new Map();

    function sanitizeSeenKeys(keys) {
      if (!Array.isArray(keys) || !keys.length) return [];
      const seen = new Set();
      const out = [];
      for (const raw of keys) {
        const key = String(raw ?? "").trim().slice(0, 180);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        out.push(key);
        if (out.length >= maxSeenKeys) break;
      }
      return out;
    }

    function getWatermark(contactId) {
      const cid = String(contactId || "").trim();
      const existing = cid ? watermarksByContact.get(cid) : null;
      if (!existing) {
        return { handledBeforeTime: 0, seenKeys: [], updatedAt: 0 };
      }
      return {
        handledBeforeTime: toFiniteNonNeg(existing.handledBeforeTime),
        seenKeys: [...existing.seenKeys],
        updatedAt: toFiniteNonNeg(existing.updatedAt)
      };
    }

    function mergeWatermark(contactId, incoming, mergeOptions = {}) {
      const cid = String(contactId || "").trim();
      if (!cid || !incoming || typeof incoming !== "object") {
        return { changed: false, watermark: { handledBeforeTime: 0, seenKeys: [], updatedAt: 0 } };
      }
      const prev = watermarksByContact.get(cid) || null;
      const prevTime = toFiniteNonNeg(prev?.handledBeforeTime);
      const inTime = toFiniteNonNeg(incoming.handledBeforeTime);
      const nextTime = Math.max(prevTime, inTime);

      const prevKeys = sanitizeSeenKeys(prev?.seenKeys);
      const inKeys = sanitizeSeenKeys(incoming.seenKeys);
      const prevKeySet = new Set(prevKeys);
      const hasNewKey = inKeys.some((k) => !prevKeySet.has(k));
      const nextKeys = hasNewKey || !prev
        ? sanitizeSeenKeys([...inKeys, ...prevKeys])
        : prevKeys;

      const hasContent = nextTime > 0 || nextKeys.length > 0;
      const changed = Boolean(nextTime > prevTime || hasNewKey || (!prev && hasContent));

      if (prev && !changed) {
        return {
          changed: false,
          watermark: {
            handledBeforeTime: prevTime,
            seenKeys: [...prevKeys],
            updatedAt: toFiniteNonNeg(prev.updatedAt)
          }
        };
      }

      const baseUpdatedAt = Math.max(
        toFiniteNonNeg(prev?.updatedAt),
        toFiniteNonNeg(incoming.updatedAt)
      );
      const fallbackNow = toFiniteNonNeg(mergeOptions.now) || Date.now();
      const nextUpdatedAt = changed
        ? (mergeOptions.preserveUpdatedAt && baseUpdatedAt > 0 ? baseUpdatedAt : Math.max(baseUpdatedAt, fallbackNow))
        : baseUpdatedAt;

      const watermark = {
        handledBeforeTime: nextTime,
        seenKeys: nextKeys,
        updatedAt: nextUpdatedAt
      };
      if (hasContent) {
        watermarksByContact.set(cid, watermark);
      }
      return {
        changed,
        watermark: {
          handledBeforeTime: watermark.handledBeforeTime,
          seenKeys: [...watermark.seenKeys],
          updatedAt: watermark.updatedAt
        }
      };
    }

    function loadWatermarks(contactsMap = {}, loadOptions = {}) {
      if (!contactsMap || typeof contactsMap !== "object") return 0;
      let changedCount = 0;
      for (const [contactId, record] of Object.entries(contactsMap)) {
        const res = mergeWatermark(contactId, record, {
          preserveUpdatedAt: true,
          now: loadOptions.now
        });
        if (res.changed) changedCount += 1;
      }
      return changedCount;
    }

    function exportWatermarks(maxContacts = maxWatermarks, nowMs = Date.now()) {
      const cap = Math.max(1, Number(maxContacts) || maxWatermarks);
      const currentMs = toFiniteNonNeg(nowMs) || Date.now();
      const valid = [];
      for (const [cid, record] of watermarksByContact.entries()) {
        const updatedAt = toFiniteNonNeg(record?.updatedAt);
        if (updatedAt > 0 && currentMs - updatedAt > ttlMs) continue;
        if (!record?.handledBeforeTime && (!record?.seenKeys || !record.seenKeys.length)) continue;
        valid.push([cid, {
          handledBeforeTime: toFiniteNonNeg(record.handledBeforeTime),
          seenKeys: [...record.seenKeys],
          updatedAt
        }]);
      }
      valid.sort((a, b) => toFiniteNonNeg(b[1].updatedAt) - toFiniteNonNeg(a[1].updatedAt));
      return Object.fromEntries(valid.slice(0, cap));
    }

    function clearWatermarks() {
      watermarksByContact.clear();
      visitSeenByContact.clear();
      cursorByContact.clear();
    }

    function markVisitSeen(contactId, msgKey) {
      const cid = String(contactId || "").trim();
      const key = String(msgKey || "").trim();
      if (!cid || !key) return;
      let set = visitSeenByContact.get(cid);
      if (!set) {
        set = new Set();
        visitSeenByContact.set(cid, set);
      }
      set.add(key);
    }

    function getVisitSeenKeys(contactId) {
      const cid = String(contactId || "").trim();
      const set = cid ? visitSeenByContact.get(cid) : null;
      return set ? [...set] : [];
    }

    function clearVisitSeen(contactId) {
      const cid = String(contactId || "").trim();
      if (cid) visitSeenByContact.delete(cid);
    }

    function getRememberedSet(contactId) {
      const key = String(contactId || "");
      if (!key) return null;
      let set = rememberedByContact.get(key);
      if (!set) {
        set = new Set();
        rememberedByContact.set(key, set);
      }
      return set;
    }

    function annotateFocusHandled(contactId, messages = [], getKey = (m, i) => String(m?.id || m?.msgId || i)) {
      const list = Array.isArray(messages) ? messages : [];
      let lastHumanIdx = -1;
      for (let i = list.length - 1; i >= 0; i -= 1) {
        if (isHumanOutgoingMessage(list[i])) {
          lastHumanIdx = i;
          break;
        }
      }
      const watermark = getWatermark(contactId);
      const seenSet = new Set(watermark.seenKeys);

      list.forEach((msg, index) => {
        if (!msg || typeof msg !== "object") return;
        if (!msg.isFocusMessage) {
          msg.isFocusHandled = false;
          return;
        }
        const msgKey = String(getKey(msg, index) || "");
        const sortTime = toFiniteNonNeg(msg.sortTime);
        const handledByHumanReply = lastHumanIdx >= 0 && index < lastHumanIdx;
        const handledBySeenKey = Boolean(msgKey && seenSet.has(msgKey));
        const handledByTime = watermark.handledBeforeTime > 0 && sortTime > 0 && sortTime < watermark.handledBeforeTime;
        msg.isFocusHandled = Boolean(handledByHumanReply || handledBySeenKey || handledByTime);
      });
    }

    function rememberFocusMessages(contactId, messages = [], getKey = (m, i) => String(m?.id || m?.msgId || i)) {
      const set = getRememberedSet(contactId);
      if (!set) return;
      const list = Array.isArray(messages) ? messages : [];
      list.forEach((msg, index) => {
        const msgKey = getKey(msg, index);
        const info = computeFocusInfo(msg, { rememberedKeys: set, messageKey: msgKey });
        if (info.isFocus && msgKey) {
          set.add(msgKey);
          msg.isFocusMessage = true;
          if (!msg.focusReason) msg.focusReason = info.reason;
        }
      });
      annotateFocusHandled(contactId, list, getKey);
    }

    function buildCommitWatermark(contactId, messages = [], getKey = (m, i) => String(m?.id || m?.msgId || i), commitOptions = {}) {
      const cid = String(contactId || "").trim();
      if (!cid) {
        return { changed: false, watermark: { handledBeforeTime: 0, seenKeys: [], updatedAt: 0 } };
      }
      const {
        acknowledgeAll = false,
        extraSeenKeys = [],
        includeLatestMessageTime = false,
        now = Date.now()
      } = commitOptions || {};

      const list = Array.isArray(messages) ? messages : [];
      rememberFocusMessages(cid, list, getKey);

      const focusItems = [];
      list.forEach((msg, index) => {
        if (!msg || typeof msg !== "object" || !msg.isFocusMessage) return;
        const key = String(getKey(msg, index) || "");
        const sortTime = toFiniteNonNeg(msg.sortTime);
        focusItems.push({
          msg,
          index,
          key,
          sortTime,
          isFocusHandled: Boolean(msg.isFocusHandled)
        });
      });

      const prev = getWatermark(cid);

      if (acknowledgeAll) {
        const allFocusKeys = focusItems.map((x) => x.key).filter(Boolean).reverse();
        const maxFocusTime = focusItems.reduce((m, x) => Math.max(m, x.sortTime), 0);
        const latestMsgTime = includeLatestMessageTime
          ? list.reduce((m, msg) => Math.max(m, toFiniteNonNeg(msg?.sortTime)), 0)
          : 0;
        const nextTime = Math.max(prev.handledBeforeTime, maxFocusTime, latestMsgTime);
        if (!allFocusKeys.length && nextTime <= prev.handledBeforeTime) {
          return { changed: false, watermark: prev };
        }
        return mergeWatermark(cid, {
          handledBeforeTime: nextTime,
          seenKeys: allFocusKeys,
          updatedAt: now
        }, { now });
      }

      const targetKeySet = new Set(
        [...getVisitSeenKeys(cid), ...(Array.isArray(extraSeenKeys) ? extraSeenKeys : [])]
          .map((k) => String(k || "").trim())
          .filter(Boolean)
      );
      if (targetKeySet.size === 0) {
        return { changed: false, watermark: prev };
      }

      // Order candidate keys newest-first based on loaded messages, then remaining keys.
      const orderedKeys = [];
      const pushed = new Set();
      for (let i = focusItems.length - 1; i >= 0; i -= 1) {
        const key = focusItems[i].key;
        if (key && targetKeySet.has(key) && !pushed.has(key)) {
          pushed.add(key);
          orderedKeys.push(key);
        }
      }
      for (const key of [...targetKeySet].reverse()) {
        if (!pushed.has(key)) {
          pushed.add(key);
          orderedKeys.push(key);
        }
      }

      const mergedSeenSet = new Set([...orderedKeys, ...prev.seenKeys]);
      const remainingUnseen = focusItems.filter(
        (item) => !item.isFocusHandled && !(item.key && mergedSeenSet.has(item.key))
      );

      let promotedTime = prev.handledBeforeTime;
      if (remainingUnseen.length === 0) {
        const maxCoveredTime = focusItems.reduce((m, x) => Math.max(m, x.sortTime), 0);
        promotedTime = Math.max(prev.handledBeforeTime, maxCoveredTime);
      }

      return mergeWatermark(cid, {
        handledBeforeTime: promotedTime,
        seenKeys: orderedKeys,
        updatedAt: now
      }, { now });
    }

    function isRemembered(contactId, msgKey) {
      const set = rememberedByContact.get(String(contactId || ""));
      return Boolean(set && msgKey && set.has(msgKey));
    }

    function collectFocusKeysFromMessages(contactId, messages = [], getKey = (m, i) => String(m?.id || m?.msgId || i), collectOptions = {}) {
      const onlyPending = Boolean(collectOptions?.onlyPending);
      const set = getRememberedSet(contactId);
      const keys = [];
      (Array.isArray(messages) ? messages : []).forEach((msg, index) => {
        const msgKey = getKey(msg, index);
        const info = computeFocusInfo(msg, { rememberedKeys: set, messageKey: msgKey });
        if (info.isFocus && msgKey) {
          if (onlyPending && msg?.isFocusHandled === true) return;
          keys.push(msgKey);
        }
      });
      // Newest first so index 0 is the most recent focus message
      return keys.reverse();
    }

    function getCursor(contactId) {
      const key = String(contactId || "");
      return cursorByContact.get(key) || { index: -1, total: 0, scope: "pending" };
    }

    function resetCursor(contactId) {
      const key = String(contactId || "");
      if (key) cursorByContact.delete(key);
    }

    // Advances or sets cursor within newest-first list of focus items.
    // mode: "first" (jump to newest), "next" (cycle older), "prev" (cycle newer)
    function resolveTargetIndex(contactId, total, mode = "next", scope = "pending", options = {}) {
      const cid = String(contactId || "");
      if (!cid || total <= 0) return -1;
      const wrap = options?.wrap !== false;
      const prev = cursorByContact.get(cid);
      const scopeChanged = Boolean(prev && prev.scope && prev.scope !== scope);
      let nextIndex = 0;
      if (mode === "first" || !prev || scopeChanged || prev.index < 0 || prev.index >= total) {
        nextIndex = 0;
      } else if (mode === "next") {
        if (!wrap && prev.index >= total - 1) return -1;
        nextIndex = (prev.index + 1) % total;
      } else if (mode === "prev") {
        if (!wrap && prev.index <= 0) return -1;
        nextIndex = (prev.index - 1 + total) % total;
      }
      cursorByContact.set(cid, { index: nextIndex, total, scope });
      return nextIndex;
    }

    function getFocusNodes(messageListEl, scope = "pending") {
      if (!messageListEl || typeof messageListEl.querySelectorAll !== "function") return [];
      // Reverse to newest-first order
      const allNodes = [...messageListEl.querySelectorAll("[data-focus-msg='true']")].reverse();
      if (scope === "all") return allNodes;
      if (scope === "handled") {
        return allNodes.filter((n) => n.getAttribute("data-focus-handled") === "true");
      }
      return allNodes.filter((n) => n.getAttribute("data-focus-handled") !== "true");
    }

    function cycleDomFocus(contactId, messageListEl, mode = "next", cycleOptions = {}) {
      const scope = cycleOptions?.scope || "pending";
      const wrap = cycleOptions?.wrap !== false;
      const allNodes = getFocusNodes(messageListEl, "all");
      const nodes = getFocusNodes(messageListEl, scope);
      if (!nodes.length) {
        return { jumped: false, exhausted: false, index: -1, total: 0, scope, msgKey: "", node: null };
      }
      const targetIndex = resolveTargetIndex(contactId, nodes.length, mode, scope, { wrap });
      if (targetIndex < 0) {
        return {
          jumped: false,
          exhausted: true,
          index: getCursor(contactId).index,
          total: nodes.length,
          scope,
          msgKey: "",
          node: null
        };
      }
      const targetNode = nodes[targetIndex];
      if (!targetNode) return { jumped: false, exhausted: false, index: -1, total: nodes.length, scope, msgKey: "", node: null };

      allNodes.forEach((n) => n.classList.remove("is-focus-current"));
      targetNode.classList.add("is-focus-current", "is-jump-highlight");
      if (typeof targetNode.scrollIntoView === "function") {
        targetNode.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
      }
      if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
        window.setTimeout(() => targetNode.classList.remove("is-jump-highlight"), 1400);
      }
      const msgKey = String(targetNode.getAttribute("data-msg-key") || "");
      if (scope === "pending" && msgKey) {
        markVisitSeen(contactId, msgKey);
      }
      return {
        jumped: true,
        exhausted: false,
        index: targetIndex,
        total: nodes.length,
        scope,
        msgKey,
        reason: targetNode.getAttribute("data-focus-reason") || "重点消息",
        node: targetNode
      };
    }

    function getSummary(contactId, messageListEl) {
      const allNodes = getFocusNodes(messageListEl, "all");
      const pendingNodes = allNodes.filter((n) => n.getAttribute("data-focus-handled") !== "true");
      const pendingTotal = pendingNodes.length;
      const allTotal = allNodes.length;
      const handledTotal = allTotal - pendingTotal;
      const prev = getCursor(contactId);
      let current = 0;
      let scope = "pending";
      if (pendingTotal > 0) {
        current = prev.scope !== "all" && prev.index >= 0 && prev.index < pendingTotal ? prev.index + 1 : 0;
        scope = "pending";
      } else if (allTotal > 0) {
        current = prev.scope === "all" && prev.index >= 0 && prev.index < allTotal ? prev.index + 1 : 0;
        scope = prev.scope === "all" ? "all" : "pending";
      }
      return {
        total: pendingTotal,
        current,
        pendingTotal,
        handledTotal,
        allTotal,
        scope
      };
    }

    return {
      computeFocusInfo,
      rememberFocusMessages,
      isRemembered,
      collectFocusKeysFromMessages,
      getWatermark,
      mergeWatermark,
      loadWatermarks,
      exportWatermarks,
      clearWatermarks,
      markVisitSeen,
      getVisitSeenKeys,
      clearVisitSeen,
      buildCommitWatermark,
      getCursor,
      resetCursor,
      resolveTargetIndex,
      getFocusNodes,
      cycleDomFocus,
      getSummary
    };
  }

  const exported = {
    hasRawRedPoint,
    isHumanOutgoingMessage,
    computeFocusInfo,
    createFocusNavigator
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  } else {
    root.YouChatFocusNavigator = exported;
  }
})(globalThis);
