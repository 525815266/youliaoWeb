(function (root) {
  function compactText(value, max = 180) {
    const text = String(value || "").replace(/\s+/g, " ").trim();
    if (text.length <= max) return text;
    return `${text.slice(0, Math.max(0, max - 1))}…`;
  }

  function formatMessageLine(msg) {
    if (!msg) return "";
    const content = compactText(msg.content || msg.msg || "", 260);
    if (!content) return "";
    const dir = String(msg.direction || "").toLowerCase();
    const isRobot = Boolean(
      msg.isRobot
      || dir === "robot"
      || Number(msg.source) === 1
      || Number(msg.msgSource) === 1
    );
    if (isRobot) return `[机器人自动回复] ${content}`;
    if (dir === "outgoing" || Number(msg.source) === 2) {
      const sender = msg.sender ? `(${msg.sender})` : "";
      return `[人工客服${sender}] ${content}`;
    }
    if (dir === "system" || msg.isSystemNotice) {
      return `[系统提示] ${content}`;
    }
    return `[客户] ${content}`;
  }

  function rankRelevantFaqs(faqs = [], queryText = "", knowledgeApi = null, limit = 3) {
    const list = Array.isArray(faqs) ? faqs : [];
    const query = String(queryText || "").trim();
    if (!list.length) return [];
    const scored = list.map((faq, idx) => {
      const title = String(faq?.title || "");
      const content = String(faq?.content || "");
      const combined = `${title} ${content}`;
      let score = 0;
      if (query && knowledgeApi && typeof knowledgeApi.textDiceSimilarity === "function") {
        score = knowledgeApi.textDiceSimilarity(query, combined);
      } else if (query) {
        const cleanQ = query.toLowerCase();
        if (combined.toLowerCase().includes(cleanQ)) score = 0.7;
      }
      return { faq, score, idx };
    }).filter((item) => item.score >= 0.14)
      .sort((a, b) => b.score - a.score || a.idx - b.idx)
      .slice(0, limit);
    return scored.map((item) => item.faq);
  }

  function formatOrdersSection(orders = []) {
    const list = Array.isArray(orders) ? orders.slice(0, 3) : [];
    if (!list.length) return "暂无近期订单记录";
    return list.map((order) => {
      const orderNo = order.parentOrderNo || order.orderNo || order.orderId || "-";
      const title = compactText(order.title || order.goodsName || "-", 36);
      const pay = order.payment ?? order.amount ?? "-";
      const rebate = order.reUserBal ?? order.rebate ?? "-";
      const rate = order.commissionRate ?? order.rate ?? "-";
      const status = order.statusStr || order.reStatusStr || order.statusName || "-";
      const plat = order.platformName || order.platform || "";
      return `- [${plat || "电商"}] 单号:${orderNo} | ${title} | 实付:¥${pay} | 返利:¥${rebate} | 佣金率:${rate}% | 状态:${status}`;
    }).join("\n");
  }

  function formatLedgerSection(details = []) {
    const list = Array.isArray(details) ? details.slice(0, 3) : [];
    if (!list.length) return "暂无近期流水";
    return list.map((row) => {
      const time = row.createDate || row.createTime || row.addTime || "";
      const amount = row.amount ?? row.money ?? row.changeAmount ?? "-";
      const desc = compactText(row.remark || row.typeName || row.title || row.content || "-", 48);
      return `- ${time} | 金额:${amount} | ${desc}`;
    }).join("\n");
  }

  function buildRichContext(params = {}) {
    const {
      contact = {},
      contactInfo = {},
      messages = [],
      orders = [],
      accountDetails = [],
      withdrawSignal = "",
      matchedKnowledge = [],
      learnedPatterns = "",
      faqs = [],
      knowledgeApi = null
    } = params;

    const recentMessages = (Array.isArray(messages) ? messages : [])
      .filter((item) => item && item.direction !== "ai")
      .slice(-16);
    const chatLines = recentMessages.map(formatMessageLine).filter(Boolean);
    if (!chatLines.length) return "";

    const latestCustomerText = recentMessages
      .filter((item) => item.direction === "incoming")
      .slice(-3)
      .map((item) => item.content || "")
      .join("\n");

    const info = contactInfo || {};
    const vip = info.userTypeName || info.vipName || info.memberType || "-";
    const balance = info.balance ?? info.userBal ?? contact.balance ?? "-";
    const integral = info.integral ?? info.score ?? "-";
    const validOrders = info.validOrderCount ?? info.orderCount ?? "-";
    const remark = info.remark || info.userRemark || contact.remark || contact.userRemark || "-";
    const tags = Array.isArray(info.tags) ? info.tags.join("、") : (info.tagNames || "-");

    const topKnowledge = (Array.isArray(matchedKnowledge) ? matchedKnowledge : []).slice(0, 3);
    const knowledgeText = topKnowledge.length
      ? topKnowledge.map((m) => {
        const entry = m.entry || m;
        const reply = (Array.isArray(entry.replySteps) ? entry.replySteps : [])
          .filter((s) => s && s.type !== "image" && s.content)
          .map((s) => s.content)
          .join(" / ") || entry.fallback || "";
        return `- [${entry.title}] (匹配度 ${Math.round((m.confidence || 0.7) * 100)}%): ${compactText(reply, 200)}`;
      }).join("\n")
      : "无高置信度话术匹配";

    const relevantFaqs = rankRelevantFaqs(faqs, latestCustomerText, knowledgeApi, 3);
    const faqText = relevantFaqs.length
      ? relevantFaqs.map((f) => `- ${f.title || "快捷回复"}: ${compactText(f.content, 160)}`).join("\n")
      : "无直接相关的快捷回复";

    return [
      withdrawSignal ? `【风险感知】${withdrawSignal}` : "",
      `【客户档案】昵称:${contact.userNick || contact.nickName || "-"} | 会员:${vip} | 余额:${balance} | 积分:${integral} | 有效订单:${validOrders} | 备注:${remark} | 标签:${tags}`,
      "",
      "【近期订单】",
      formatOrdersSection(orders),
      "",
      "【近期流水】",
      formatLedgerSection(accountDetails),
      "",
      "【最近对话（含机器人自动回复）】",
      chatLines.join("\n"),
      "",
      "【命中的标准话术库】",
      knowledgeText,
      String(learnedPatterns || "").trim() ? "【已学习的人工回复参考】" : "",
      String(learnedPatterns || "").trim(),
      "",
      "【相关的快捷回复参考】",
      faqText
    ].filter(Boolean).join("\n");
  }

  function buildSystemPrompt(tone = null, options = {}) {
    const toneLine = tone?.instruction ? `本次优先语气：${tone.name}（${tone.instruction}）。` : "";
    const guideLine = options?.onlineServiceUrl
      ? `4. 如果问题确实无法通过当前话术解决，可引导客户发送“客服”或联系在线客服：${options.onlineServiceUrl}。`
      : "";
    return [
      "你是电商返利/导购平台的资深在线客服副驾（支持淘宝、天猫、京东、拼多多、抖音等返利排查、超级红包/达人直播间0.1%保底规则、支付宝绑定格式、微信提现风控与未提示排查）。",
      "请严格基于真实对话历史、机器人已发回复、客户订单和流水数据、以及匹配到的标准话术库来生成回复。",
      "硬性纪律：",
      "1. 绝不编造未出现的订单号、返利金额、余额、或假装已经查到后台结果；数据不足时说明正在核实或引导客户发订单号/截图。",
      "2. 如果上方[机器人自动回复]已经完整告知过某步，不要机械复读，应顺着客户最新追问继续推进解决。",
      "3. 生成 2 到 3 条简短、自然、有温度且可直接发给客户的中文回复，不同候选采用不同侧重点（如“直达解决”、“温和安抚”、“排查引导”）。",
      guideLine,
      toneLine,
      "必须只返回一个合法 JSON 对象（不要输出 Markdown 代码块或分析废话），格式如下：",
      '{"intent":"8字以内客户核心意图","needReply":true,"replies":[{"style":"直达|安抚|引导","text":"回复正文"}]}'
    ].filter(Boolean).join("\n");
  }

  function buildPolishSystemPrompt(tone = null) {
    const toneLine = tone?.instruction ? `重点风格：${tone.name}（${tone.instruction}）。` : "";
    return [
      "你是客服话术润色助手。只优化客服已经在输入框编写的草稿文字，不处理图片，不擅自编造订单或金额事实。",
      "去掉生硬、催促、指责或容易误解的表述，变成温和、清晰、让普通用户一眼看懂的客服口吻。",
      toneLine,
      "只返回 JSON 对象：{\"intent\":\"文案润色\",\"replies\":[{\"style\":\"温和安抚\",\"text\":\"...\"},{\"style\":\"精简直达\",\"text\":\"...\"}]}"
    ].filter(Boolean).join("\n");
  }

  function extractContentText(raw) {
    if (!raw) return "";
    if (typeof raw === "string") return raw.trim();
    if (Array.isArray(raw)) {
      return raw
        .map((block) => (typeof block === "string" ? block : block?.text || block?.content || ""))
        .filter(Boolean)
        .join("\n")
        .trim();
    }
    if (typeof raw === "object") {
      return String(raw.text || raw.content || raw.value || "").trim();
    }
    return "";
  }

  function extractRawContent(payload) {
    if (!payload) return "";
    if (typeof payload === "string") return payload;
    const candidates = [
      payload?.choices?.[0]?.message?.content,
      payload?.data?.choices?.[0]?.message?.content,
      payload?.choices?.[0]?.delta?.content,
      payload?.output_text,
      payload?.message
    ];
    for (const candidate of candidates) {
      const extracted = extractContentText(candidate);
      if (extracted) return extracted;
    }
    return "";
  }

  function stripCodeFence(text) {
    return String(text || "")
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
  }

  function parseCopilotResponse(rawPayload, matchedKnowledge = []) {
    const rawText = stripCodeFence(extractRawContent(rawPayload));
    let intent = "";
    let needReply = true;
    const aiOptions = [];

    const pushReply = (style, text) => {
      const clean = String(text || "").trim();
      if (!clean) return;
      if (aiOptions.some((opt) => opt.content === clean)) return;
      aiOptions.push({
        type: "ai",
        style: String(style || "").trim() || (aiOptions.length === 0 ? "直达" : aiOptions.length === 1 ? "安抚" : "引导"),
        title: `AI 建议 ${aiOptions.length + 1}`,
        content: clean,
        steps: [{ type: "text", content: clean }]
      });
    };

    if (rawText) {
      let parsed = null;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        const objMatch = rawText.match(/\{[\s\S]*\}/);
        const arrMatch = rawText.match(/\[[\s\S]*\]/);
        try {
          if (objMatch) parsed = JSON.parse(objMatch[0]);
          else if (arrMatch) parsed = JSON.parse(arrMatch[0]);
        } catch {
          parsed = null;
        }
      }

      if (parsed && !Array.isArray(parsed) && typeof parsed === "object") {
        intent = String(parsed.intent || "").trim();
        if (parsed.needReply === false) needReply = false;
        const replies = Array.isArray(parsed.replies)
          ? parsed.replies
          : Array.isArray(parsed.suggestions)
            ? parsed.suggestions
            : Array.isArray(parsed.options)
              ? parsed.options
              : Array.isArray(parsed.candidates)
                ? parsed.candidates
                : Array.isArray(parsed.answers)
                  ? parsed.answers
                  : [];
        replies.forEach((item) => {
          if (typeof item === "string") {
            pushReply("", item);
          } else if (item && typeof item === "object") {
            pushReply(
              item.style || item.label || item.tone,
              item.text || item.content || item.reply || item.message
            );
          }
        });
        if (!replies.length) {
          const singleText = parsed.text || parsed.reply || parsed.content || "";
          if (typeof singleText === "string" && singleText.trim()) {
            pushReply(parsed.style || parsed.label || parsed.tone, singleText);
          }
        }
      } else if (Array.isArray(parsed)) {
        parsed.forEach((item) => {
          if (typeof item === "string") {
            pushReply("", item);
          } else if (item && typeof item === "object") {
            pushReply(
              item.style || item.label || item.tone,
              item.text || item.content || item.reply || item.message
            );
          }
        });
      }

      if (!aiOptions.length && parsed === null && !/^\s*[\[{]/.test(rawText)) {
        const lines = rawText
          .split(/\n\s*(?:[1-3][\.、)]|方案[一二三123][:：])\s*/)
          .map((s) => s.trim())
          .filter(Boolean);
        lines.slice(0, 3).forEach((line) => pushReply("", line));
      }
    }

    // Attach top matched knowledge item as an explicit option alongside AI options
    // WITHOUT displacing AI-generated options!
    const topKnowledge = Array.isArray(matchedKnowledge) ? matchedKnowledge[0] : null;
    if (topKnowledge && topKnowledge.entry && !topKnowledge.entry.noReply && Number(topKnowledge.confidence || 0) >= 0.58) {
      const entry = topKnowledge.entry;
      const steps = Array.isArray(entry.replySteps) && entry.replySteps.length
        ? entry.replySteps.map((s) => ({ ...s }))
        : entry.fallback ? [{ type: "text", content: entry.fallback }] : [];
      const textContent = steps.filter((s) => s.type !== "image").map((s) => s.content).filter(Boolean).join("\n\n");
      const imageCount = steps.filter((s) => s.type === "image").length;
      if (textContent || imageCount) {
        aiOptions.push({
          type: "skill",
          skillId: entry.id,
          style: `话术库 · ${Math.round(Number(topKnowledge.confidence || 0) * 100)}%`,
          title: entry.title || "话术库匹配",
          content: textContent || `[图片话术 ${imageCount} 张]`,
          steps,
          imageCount,
          confidence: topKnowledge.confidence
        });
      }
    }

    return {
      intent,
      needReply,
      options: aiOptions.slice(0, 4)
    };
  }

  const exported = {
    buildRichContext,
    buildSystemPrompt,
    buildPolishSystemPrompt,
    parseCopilotResponse,
    rankRelevantFaqs,
    formatMessageLine
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  } else {
    root.YouChatAICopilot = exported;
  }
})(globalThis);
