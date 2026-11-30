(function (root) {
  const AVATAR_PALETTES = ["ocean", "violet", "emerald", "amber", "rose", "cyan"];

  function getAvatarPalette(seed) {
    const text = String(seed || "").trim();
    if (!text) return AVATAR_PALETTES[0];
    let hash = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
  }

  function compactText(value, maxLen = 72) {
    const clean = String(value || "").replace(/\s+/g, " ").trim();
    if (clean.length <= maxLen) return clean;
    return `${clean.slice(0, Math.max(0, maxLen - 1))}…`;
  }

  function extractOrderNumbersWithOffsets(text) {
    const src = String(text || "");
    if (!src) return [];
    const urlRanges = [];
    const urlRe = /https?:\/\/[^\s<>"'`]+/gi;
    let urlMatch;
    while ((urlMatch = urlRe.exec(src))) {
      urlRanges.push({
        start: urlMatch.index,
        end: urlMatch.index + urlMatch[0].length
      });
    }

    const hits = [];
    const orderRe = /(\d{6,8}-\d{10,16}|\d{12,24})/g;
    let match;
    while ((match = orderRe.exec(src))) {
      const start = match.index;
      const end = start + match[0].length;
      if (urlRanges.some((r) => start >= r.start && start < r.end)) continue;
      const prevChar = start > 0 ? src[start - 1] : "";
      const nextChar = end < src.length ? src[end] : "";
      if (prevChar && /[0-9A-Za-z._/=-]/.test(prevChar)) continue;
      if (nextChar && /[0-9A-Za-z-]/.test(nextChar)) continue;
      if (nextChar === "." && end + 1 < src.length && /\d/.test(src[end + 1])) continue;
      if (/^1[3-9]\d{9}$/.test(match[1])) continue;
      hits.push({ orderNo: match[1], start, end });
    }
    return hits;
  }

  function extractOrderNumbers(text) {
    const seen = new Set();
    const list = [];
    extractOrderNumbersWithOffsets(text).forEach((item) => {
      if (seen.has(item.orderNo)) return;
      seen.add(item.orderNo);
      list.push(item.orderNo);
    });
    return list;
  }

  function resolveSkillContent(skill) {
    if (!skill || typeof skill !== "object") return "";
    if (Array.isArray(skill.replySteps) && skill.replySteps.length) {
      const text = skill.replySteps
        .filter((s) => s && s.type !== "image" && s.content)
        .map((s) => String(s.content || "").trim())
        .filter(Boolean)
        .join("\n");
      if (text) return text;
    }
    return String(skill.fallback || skill.content || "").trim();
  }

  function scoreQuery(fields, query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return 1;
    const tokens = q.split(/\s+/).filter(Boolean);
    let total = 0;
    for (const token of tokens) {
      let bestTokenScore = 0;
      for (const field of fields) {
        const val = String(field.text || "").toLowerCase();
        if (!val) continue;
        const weight = field.weight || 1;
        if (val === token) {
          bestTokenScore = Math.max(bestTokenScore, 14 * weight);
        } else if (val.startsWith(token)) {
          bestTokenScore = Math.max(bestTokenScore, 9 * weight);
        } else if (val.includes(token)) {
          bestTokenScore = Math.max(bestTokenScore, 5 * weight);
        }
      }
      if (!bestTokenScore) return 0;
      total += bestTokenScore;
    }
    return total;
  }

  function searchSlashItems({ query = "", faqs = [], replySkills = [], limit = 8 } = {}) {
    const cleanQuery = String(query || "").trim().replace(/^\/+/, "");
    const maxItems = Math.max(1, Math.min(24, Number(limit) || 8));
    const candidates = [];

    (Array.isArray(replySkills) ? replySkills : []).forEach((skill, idx) => {
      if (!skill || skill.disabled || skill.noReply) return;
      const content = resolveSkillContent(skill);
      if (!content) return;
      const title = String(skill.title || "").trim() || compactText(content, 24);
      const keywordsText = Array.isArray(skill.keywords) ? skill.keywords.join(" ") : "";
      const score = scoreQuery(
        [
          { text: title, weight: 3 },
          { text: keywordsText, weight: 2.5 },
          { text: content, weight: 1 }
        ],
        cleanQuery
      );
      if (score <= 0) return;
      candidates.push({
        id: `skill:${skill.id || idx}`,
        kind: "skill",
        badge: "话术",
        title,
        preview: compactText(content, 76),
        content,
        score: score + 2,
        order: idx
      });
    });

    (Array.isArray(faqs) ? faqs : []).forEach((faq, idx) => {
      if (!faq) return;
      const content = String(faq.content || "").trim();
      if (!content) return;
      const title = String(faq.title || "").trim() || compactText(content, 24);
      const score = scoreQuery(
        [
          { text: title, weight: 2.6 },
          { text: content, weight: 1 }
        ],
        cleanQuery
      );
      if (score <= 0) return;
      candidates.push({
        id: `faq:${faq.id || idx}`,
        kind: "faq",
        badge: "快捷",
        title,
        preview: compactText(content, 76),
        content,
        score,
        order: 1000 + idx
      });
    });

    candidates.sort((a, b) => b.score - a.score || a.order - b.order);
    return candidates.slice(0, maxItems).map(({ score, order, ...item }) => item);
  }

  function searchCommandPalette({ query = "", contacts = [], faqs = [], replySkills = [], commands = [], limit = 18 } = {}) {
    const cleanQuery = String(query || "").trim();
    const maxItems = Math.max(1, Math.min(36, Number(limit) || 18));
    const scored = [];

    (Array.isArray(commands) ? commands : []).forEach((cmd, idx) => {
      if (!cmd || cmd.hidden) return;
      const score = scoreQuery(
        [
          { text: cmd.title, weight: 3 },
          { text: cmd.keywords || "", weight: 2.2 },
          { text: cmd.subtitle || "", weight: 1.2 }
        ],
        cleanQuery
      );
      if (score <= 0) return;
      scored.push({
        id: String(cmd.id || `cmd-${idx}`),
        group: "快捷指令",
        badge: cmd.badge || "指令",
        title: cmd.title || "",
        subtitle: cmd.subtitle || "",
        shortcut: cmd.shortcut || "",
        action: cmd.action || "",
        payload: cmd.payload,
        score: cleanQuery ? score + 6 : 100 - idx,
        groupOrder: 0,
        order: idx
      });
    });

    (Array.isArray(contacts) ? contacts : []).forEach((contact, idx) => {
      if (!contact) return;
      const contactId = String(contact.id || contact.contactId || contact.userId || "").trim();
      if (!contactId) return;
      const nick = String(contact.userNick || contact.nickName || "").trim();
      const remark = String(contact.userRemark || contact.remark || "").trim();
      const title = nick || remark || String(contact.userName || contactId);
      const preview = String(contact.lastMessage || contact.msg || "").trim();
      const score = scoreQuery(
        [
          { text: nick, weight: 3 },
          { text: remark, weight: 2.8 },
          { text: contact.userName || "", weight: 2 },
          { text: preview, weight: 0.9 }
        ],
        cleanQuery
      );
      if (score <= 0) return;
      scored.push({
        id: `contact:${contactId}`,
        group: "切换会话",
        badge: "会话",
        title,
        subtitle: compactText(remark && remark !== title ? `${remark} · ${preview || "切换会话"}` : (preview || "打开此客户对话"), 54),
        action: "select-contact",
        contactId,
        score: cleanQuery ? score + 3 : 60 - idx,
        groupOrder: 1,
        order: idx
      });
    });

    const slashMatches = searchSlashItems({
      query: cleanQuery,
      faqs,
      replySkills,
      limit: cleanQuery ? 8 : 5
    });
    slashMatches.forEach((item, idx) => {
      scored.push({
        id: `insert:${item.id}`,
        group: "快速插入话术",
        badge: item.badge,
        title: item.title,
        subtitle: item.preview,
        action: "insert-reply",
        content: item.content,
        score: cleanQuery ? 12 - idx : 30 - idx,
        groupOrder: 2,
        order: idx
      });
    });

    scored.sort((a, b) => {
      if (cleanQuery) {
        return b.score - a.score || a.groupOrder - b.groupOrder || a.order - b.order;
      }
      return a.groupOrder - b.groupOrder || a.order - b.order;
    });

    return scored.slice(0, maxItems).map(({ score, groupOrder, order, ...item }) => item);
  }

  const CHANNEL_META = Object.freeze({
    personal: Object.freeze({ key: "personal", label: "个微", shortLabel: "个", className: "is-personal", tone: "emerald" }),
    work: Object.freeze({ key: "work", label: "企微", shortLabel: "企", className: "is-work", tone: "azure" }),
    public: Object.freeze({ key: "public", label: "公众号", shortLabel: "公", className: "is-public", tone: "violet" })
  });

  function getChannelMeta(labelOrType) {
    if (typeof labelOrType === "number" || /^\d+$/.test(String(labelOrType ?? "").trim())) {
      const code = Number(labelOrType);
      if (code === 6) return CHANNEL_META.public;
      if (code === 2 || code === 9) return CHANNEL_META.work;
    }
    const text = String(labelOrType || "").toLowerCase();
    if (text.includes("公众号") || text.includes("public")) return CHANNEL_META.public;
    if (text.includes("企微") || text.includes("work")) return CHANNEL_META.work;
    return CHANNEL_META.personal;
  }

  function formatWaitDuration(minutes) {
    const m = Math.floor(Number(minutes));
    if (!Number.isFinite(m) || m < 1) return "";
    if (m < 60) return `${m}m`;
    if (m < 1440) return `${Math.floor(m / 60)}h`;
    return `${Math.floor(m / 1440)}d`;
  }

  function parseWaitTimestamp(rawValue) {
    if (rawValue === undefined || rawValue === null || rawValue === "") return 0;
    if (typeof rawValue === "number" && Number.isFinite(rawValue)) {
      return rawValue > 1e12 ? rawValue : rawValue > 1e9 ? rawValue * 1000 : 0;
    }
    const str = String(rawValue).trim();
    if (!str) return 0;
    if (/^\d{10,13}$/.test(str)) {
      const n = Number(str);
      return str.length === 10 ? n * 1000 : n;
    }
    const parsed = Date.parse(str);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function computeContactUrgency(contact = {}, insight = null, options = {}) {
    const item = contact && typeof contact === "object" ? contact : {};
    const unread = Math.max(0, Number(options.unread ?? item.unRead ?? item.unread ?? 0) || 0);
    const redDot = Math.max(0, Number(item.redDot ?? 0) || 0);
    const isTodo = Boolean(item.isTodo);
    const isUnreplied = Boolean(options.isUnreplied);
    const focusCount = Math.max(0, Number(options.focusCount ?? 0) || 0);
    const now = Number(options.now || Date.now());
    const insightScore = insight && !insight.dismissed && insight.kind !== "safe"
      ? Number(insight.probability || (insight.kind === "withdraw_refund_block" ? 66 : insight.kind === "customer_urgency" ? 42 : 0))
      : 0;

    const previewText = `${String(item.lastContent || item.lastMessage || "")} ${String(item.userRemark || "")}`;
    const hasCriticalKeyword = /(提现不了|维权|投诉|举报|骗子|卡住|退款失败|阻碍提现)/.test(previewText);
    const hasWarnKeyword = /(提现|退款|售后|人工|不到账|催|急|没到)/.test(previewText);

    let waitMinutes = 0;
    let waitLabel = "";
    if (unread > 0 || redDot > 0 || isUnreplied) {
      const ts = parseWaitTimestamp(item.lastReceiveTime)
        || parseWaitTimestamp(item.updateTime)
        || parseWaitTimestamp(item.sortTime);
      if (ts > 0 && ts <= now && (now - ts) <= 7 * 86400 * 1000) {
        waitMinutes = Math.max(0, Math.floor((now - ts) / 60000));
        waitLabel = formatWaitDuration(waitMinutes);
      }
    }

    let level = "normal";
    let label = "";
    let className = "is-urgency-normal";
    if (
      insightScore >= 82
      || (redDot > 0 && (unread > 0 || hasCriticalKeyword || focusCount > 0))
      || (hasCriticalKeyword && unread > 0)
      || (waitMinutes >= 30 && (unread > 0 || isUnreplied))
    ) {
      level = "critical";
      label = "紧急";
      className = "is-urgency-critical";
    } else if (
      insightScore >= 64
      || redDot > 0
      || unread >= 2
      || (hasWarnKeyword && unread > 0)
      || (waitMinutes >= 10 && (unread > 0 || isUnreplied))
      || (isTodo && unread > 0)
    ) {
      level = "high";
      label = "加急";
      className = "is-urgency-high";
    } else if (insightScore >= 38 || isTodo || unread === 1 || isUnreplied) {
      level = "medium";
      label = isTodo ? "待办" : "待回";
      className = "is-urgency-medium";
    }

    const reasonParts = [];
    if (insight?.copyText && insightScore >= 38) reasonParts.push(compactText(insight.copyText, 64));
    if (redDot > 0) reasonParts.push(`红点 ${redDot}`);
    if (unread > 0) reasonParts.push(`未读 ${unread}`);
    if (waitLabel) reasonParts.push(`已等 ${waitLabel}`);
    if (isTodo) reasonParts.push("待办置顶");
    const reason = reasonParts.join(" · ") || label || "正常接待";

    const score = Math.max(
      insightScore,
      level === "critical" ? 90 : level === "high" ? 70 : level === "medium" ? 45 : 0
    );

    return { level, label, className, reason, score, waitMinutes, waitLabel };
  }

  function classifyTagTone(tag, isMember = false) {
    const s = String(tag || "").trim();
    if (/(维权|退款|投诉|异常|高危|黑名单|风控|受阻)/.test(s)) return "risk";
    if (isMember || /(VIP|超级|会员|达人|团长)/i.test(s)) return "member";
    return "normal";
  }

  function classifyVipTier(vipName) {
    const s = String(vipName || "").trim();
    if (/(超级|钻石|至尊|黑卡|SVIP|合伙)/i.test(s)) return "super";
    if (/(高级|VIP|黄金|达人)/i.test(s) && !s.includes("普通")) return "high";
    return "normal";
  }

  function formatCompactContactTime(timeStr, sortTime, now = Date.now()) {
    const pad2 = (n) => String(n).padStart(2, "0");
    let ts = parseWaitTimestamp(sortTime);
    const rawStr = String(timeStr || "").trim();
    if (!ts && rawStr) {
      ts = parseWaitTimestamp(rawStr);
      if (!ts) {
        const mdMatch = rawStr.match(/^(\d{1,2})[\/-](\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?$/);
        if (mdMatch) {
          const refYear = new Date(Number(now || Date.now())).getFullYear();
          const parsed = new Date(
            refYear,
            Number(mdMatch[1]) - 1,
            Number(mdMatch[2]),
            Number(mdMatch[3] || 0),
            Number(mdMatch[4] || 0)
          );
          if (Number.isFinite(parsed.getTime())) ts = parsed.getTime();
        }
      }
    }
    if (!ts) {
      const mmddTimeMatch = rawStr.match(/^\d{1,2}[\/-]\d{1,2}\s+(\d{1,2}:\d{2})$/);
      return mmddTimeMatch ? mmddTimeMatch[1] : rawStr;
    }
    const target = new Date(ts);
    if (!Number.isFinite(target.getTime())) return rawStr;
    const nowDate = new Date(Number(now || Date.now()));
    const sameDay = (a, b) => a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth()
      && a.getDate() === b.getDate();
    if (sameDay(target, nowDate)) {
      return `${pad2(target.getHours())}:${pad2(target.getMinutes())}`;
    }
    const yesterday = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - 1);
    if (sameDay(target, yesterday)) return "昨天";
    const mmdd = `${pad2(target.getMonth() + 1)}/${pad2(target.getDate())}`;
    if (target.getFullYear() === nowDate.getFullYear()) return mmdd;
    return `${String(target.getFullYear()).slice(-2)}/${mmdd}`;
  }

  function sortContactsByUrgency(contacts = [], getMeta = null) {
    const list = Array.isArray(contacts) ? contacts : [];
    const resolver = typeof getMeta === "function"
      ? getMeta
      : (contact) => {
          const item = contact && typeof contact === "object" ? contact : {};
          const urg = computeContactUrgency(item);
          return {
            score: urg.score,
            unread: Number(item.unRead ?? item.unread ?? 0) || 0,
            isTodo: Boolean(item.isTodo),
            sortTime: Number(item.sortTime || 0) || 0
          };
        };
    return list
      .map((contact, index) => ({ contact, index, meta: resolver(contact) || {} }))
      .sort((a, b) => (
        (Number(b.meta.score || 0) - Number(a.meta.score || 0))
        || (Number(b.meta.unread || 0) - Number(a.meta.unread || 0))
        || (Number(Boolean(b.meta.isTodo)) - Number(Boolean(a.meta.isTodo)))
        || (Number(b.meta.sortTime || 0) - Number(a.meta.sortTime || 0))
        || (a.index - b.index)
      ))
      .map((entry) => entry.contact);
  }

  const api = {
    AVATAR_PALETTES,
    CHANNEL_META,
    getAvatarPalette,
    getChannelMeta,
    formatWaitDuration,
    computeContactUrgency,
    classifyTagTone,
    classifyVipTier,
    formatCompactContactTime,
    sortContactsByUrgency,
    extractOrderNumbersWithOffsets,
    extractOrderNumbers,
    searchSlashItems,
    searchCommandPalette
  };

  root.YouChatWorkbenchUx = api;
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
