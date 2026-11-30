(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.AlimamaCertCard = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatTimestamp(ts) {
    const d = ts ? new Date(ts) : new Date();
    const safe = Number.isNaN(d.getTime()) ? new Date() : d;
    // Always display China Standard Time (UTC+8) regardless of host/container OS timezone
    const cst = new Date(safe.getTime() + 8 * 3600 * 1000);
    const yyyy = cst.getUTCFullYear();
    const mm = pad2(cst.getUTCMonth() + 1);
    const dd = pad2(cst.getUTCDate());
    const hh = pad2(cst.getUTCHours());
    const mi = pad2(cst.getUTCMinutes());
    const ss = pad2(cst.getUTCSeconds());
    return {
      full: `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`,
      stampDate: `${yyyy}.${mm}.${dd}`,
      dateDigits: `${yyyy}${mm}${dd}`,
      compact: `${yyyy}${mm}${dd}-${hh}${mi}${ss}`
    };
  }

  function computeTraceCode(orderNo, dateDigits) {
    let h = 2166136261;
    const seed = `${String(orderNo || "--")}|${String(dateDigits || "")}`;
    for (let i = 0; i < seed.length; i += 1) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const hex = (h >>> 0).toString(16).toUpperCase().padStart(6, "0").slice(-6);
    return `TB-${dateDigits || "20260101"}-${hex}`;
  }

  function escapeRegex(str) {
    return String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  /**
   * Strip internal promoter memberId / pubId and any trailing orphan separators
   * while strictly preserving 15-22 digit Taobao order numbers.
   */
  function redactAlimamaDiagnosticText(rawText, extraSensitiveIds = []) {
    let text = String(rawText || "");
    if (!text) return "";

    // Strip common markdown/boilerplate footer lines that we render cleanly in card footer
    // and avoid exposing internal affiliate brand terminology to customers
    text = text
      .replace(/\*?本工具查询仅供参考[\s\S]*$/g, "")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/淘宝联盟/g, "淘宝")
      .replace(/联盟/g, "平台");

    // Remove "媒体memberId：1756640198；" and common OCR/variant spellings
    text = text.replace(
      /媒体\s*member\s*[I1l]d\s*[：:]\s*[A-Za-z0-9_*-]+\s*[；;，,]?\s*/gi,
      ""
    );
    text = text.replace(
      /(?:member\s*[I1l]d|pubId|媒体\s*ID|推广者\s*ID|媒体编号)\s*[：:]\s*[A-Za-z0-9_*-]+\s*[；;，,]?\s*/gi,
      ""
    );

    // Strip any explicitly passed short promoter IDs (4-14 chars; never touch 15-22 digit order numbers)
    const extraList = Array.isArray(extraSensitiveIds) ? extraSensitiveIds : [];
    for (const rawId of extraList) {
      const cleanId = String(rawId || "").trim();
      if (!cleanId || cleanId.length < 4 || cleanId.length >= 15) continue;
      text = text.replace(new RegExp(`(?<!\\d)${escapeRegex(cleanId)}(?!\\d)`, "g"), "已隐藏");
    }

    // Normalize punctuation gaps left after stripping fields
    text = text
      .replace(/[；;]\s*[；;]+/g, "；")
      .replace(/([，,])\s*[；;]+/g, "$1")
      .replace(/[；;]\s*(?=\r?\n|$)/g, "")
      .replace(/[ \t]+\r?\n/g, "\n")
      .trim();

    return text;
  }

  function isNoRelationConclusion(text) {
    const str = String(text || "").trim();
    if (!str) return true;
    if (/(?:其他淘客|淘礼金|超级红包|比价|自推自买|补贴|佣金|结算|维权|退款|预售|定金|直播|短视频|福利购|秒杀)/.test(str)) {
      return false;
    }
    return /(?:(?:不存在|无|没有|未建立)[^。\n]{0,16}推广关系|与当前账号[^。\n]{0,20}(?:无关|无推广|不存在))/.test(str);
  }

  function parseRawDiagnosticSteps(rawText, extraSensitiveIds = []) {
    const cleaned = redactAlimamaDiagnosticText(rawText, extraSensitiveIds);
    if (!cleaned) return [];

    const rawLines = cleaned.split(/\r?\n/);
    const steps = [];

    for (const line of rawLines) {
      if (!line.trim()) continue;
      const isIndented = /^\s{2,}[+•◦*-]\s+/.test(line);
      const stripped = line.replace(/^\s*[+•◦*-]\s*/, "").trim();
      if (!stripped) continue;

      // Match sub-bullet result line
      const resultMatch = stripped.match(/^(第\d+笔订单诊断结果[：:]\s*)([\s\S]+)$/);
      if (resultMatch) {
        steps.push({
          level: 2,
          isResult: true,
          isNoRelation: isNoRelationConclusion(resultMatch[2]),
          boldPrefix: "",
          bodyText: stripped
        });
        continue;
      }

      // Match main diagnostic phase prefixes
      const prefixMatch = stripped.match(
        /^(开始诊断|用户输入解析中|第\d+笔订单诊断中|诊断完毕)([\s\S]*)$/
      );
      if (prefixMatch) {
        steps.push({
          level: isIndented ? 2 : 1,
          isResult: false,
          boldPrefix: prefixMatch[1],
          bodyText: prefixMatch[2].trim()
        });
        continue;
      }

      // Continuation or generic line: append to previous step if it is wrapped prose
      if (steps.length > 0 && !/^\s*[+•◦*-]/.test(line)) {
        const last = steps[steps.length - 1];
        last.bodyText = `${last.bodyText ? `${last.bodyText}\n` : ""}${stripped}`;
      } else {
        steps.push({
          level: isIndented ? 2 : 1,
          isResult: /诊断结果[：:]/.test(stripped),
          isNoRelation: isNoRelationConclusion(stripped),
          boldPrefix: "",
          bodyText: stripped
        });
      }
    }

    return steps;
  }

  function collectSensitiveIds(options = {}) {
    const set = new Set();
    const add = (val) => {
      const s = String(val || "").trim();
      if (s && s.length >= 4 && s.length < 15) set.add(s);
    };
    if (Array.isArray(options.sensitiveIds)) options.sensitiveIds.forEach(add);
    if (options.diagItem?.memberId) add(options.diagItem.memberId);
    if (Array.isArray(options.diagnosePayload?.results)) {
      options.diagnosePayload.results.forEach((r) => add(r?.memberId));
    }
    if (Array.isArray(options.lookupPayload?.perAccount)) {
      options.lookupPayload.perAccount.forEach((a) => add(a?.memberId));
    }
    return [...set];
  }

  function extractResultHeadline(steps = [], fallbackText = "") {
    const resultSteps = steps.filter((s) => s.isResult && !s.isNoRelation);
    if (resultSteps.length === 1) {
      return resultSteps[0].bodyText.replace(/^第\d+笔订单诊断结果[：:]\s*/, "").trim();
    }
    if (resultSteps.length > 1) {
      return resultSteps
        .map((s) => s.bodyText.replace(/^第\d+笔订单诊断结果[：:]\s*/, "").trim())
        .filter(Boolean)
        .join("；");
    }
    const anyResult = steps.find((s) => s.isResult);
    if (anyResult) {
      return anyResult.bodyText.replace(/^第\d+笔订单诊断结果[：:]\s*/, "").trim();
    }
    return redactAlimamaDiagnosticText(fallbackText);
  }

  function buildStepsFromItems({ orderNo = "", question = "订单丢单原因查询", items = [], noRelationNote = "" }) {
    const cleanOrderNo = String(orderNo || "").trim() || "--";
    const cleanQuestion = String(question || "订单丢单原因查询").trim();
    const steps = [
      { level: 1, isResult: false, boldPrefix: "开始诊断", bodyText: "" },
      {
        level: 1,
        isResult: false,
        boldPrefix: "用户输入解析中",
        bodyText: `，订单号：${cleanOrderNo}；问题：${cleanQuestion}`
      }
    ];

    if (items.length > 0) {
      items.forEach((item, idx) => {
        const subNo = String(item.subOrderNo || item.orderNo || cleanOrderNo).trim();
        const itemQ = String(item.question || cleanQuestion).trim();
        const rawReason = redactAlimamaDiagnosticText(item.rawResult || item.shortReason || item.reason || "");
        const resultBody = rawReason.startsWith("第") && /诊断结果[：:]/.test(rawReason)
          ? rawReason
          : `第${idx + 1}笔订单诊断结果：${rawReason || "该订单存在异常归因"}`;
        steps.push({
          level: 1,
          isResult: false,
          boldPrefix: `第${idx + 1}笔订单诊断中`,
          bodyText: `，当前处理的子订单号：${subNo}；咨询的具体问题：${itemQ}`
        });
        steps.push({
          level: 2,
          isResult: true,
          isNoRelation: Boolean(item.isNoRelation) || isNoRelationConclusion(rawReason),
          boldPrefix: "",
          bodyText: resultBody
        });
      });
    } else {
      steps.push({
        level: 1,
        isResult: false,
        boldPrefix: "第1笔订单诊断中",
        bodyText: `，当前处理的子订单号：${cleanOrderNo}；咨询的具体问题：${cleanQuestion}`
      });
      steps.push({
        level: 2,
        isResult: true,
        isNoRelation: true,
        boldPrefix: "",
        bodyText: `第1笔订单诊断结果：${noRelationNote || "经系统核查未检测到该订单的跟单记录。"}`
      });
    }

    steps.push({ level: 1, isResult: false, boldPrefix: "诊断完毕", bodyText: "" });
    return steps;
  }

  /**
   * Build a redacted, customer-safe diagnostic verification card model from:
   * - { diagItem }
   * - { diagnosePayload, targetOrderNo }
   * - { lookupPayload, targetOrderNo }
   */
  function buildCertCardModel(options = {}) {
    const ts = formatTimestamp(options.timestamp);
    const sensitiveIds = collectSensitiveIds(options);
    const targetOrderNo = String(options.targetOrderNo || options.orderNo || "").trim();
    const defaultQuestion = String(
      options.question
      || options.diagnosePayload?.question
      || "订单丢单原因查询"
    ).trim();

    let orderNo = targetOrderNo;
    let steps = [];
    let hasAttributionReason = false;
    let fallbackConclusion = "";

    // Case 1: Single account raw diagnostic card
    if (options.diagItem) {
      const d = options.diagItem;
      orderNo = orderNo || String(d.orderNo || "").trim();
      if (d.rawText && /诊断/.test(d.rawText)) {
        const parsedSteps = parseRawDiagnosticSteps(d.rawText, sensitiveIds);
        if (parsedSteps.length) {
          steps = parsedSteps;
        }
      }
      if (!steps.length) {
        const conclusion = redactAlimamaDiagnosticText(d.conclusion || d.error || d.rawText || "", sensitiveIds);
        steps = buildStepsFromItems({
          orderNo,
          question: defaultQuestion,
          items: conclusion
            ? [{ subOrderNo: orderNo, rawResult: conclusion, isNoRelation: d.hasRelation === false || isNoRelationConclusion(conclusion) }]
            : []
        });
      }
      hasAttributionReason = Boolean(d.hasRelation) && steps.some((s) => s.isResult && !s.isNoRelation);
      fallbackConclusion = d.conclusion || d.rawText || "";
    } else if (options.diagnosePayload) {
      // Case 2: Multi-account concurrent diagnosis payload
      const payload = options.diagnosePayload;
      orderNo = orderNo || String(payload.orderNo || "").trim();
      const results = Array.isArray(payload.results) ? payload.results : [];
      const hittingResults = results.filter((r) => r && !r.error && r.hasRelation);

      if (hittingResults.length === 1 && hittingResults[0].rawText) {
        const single = hittingResults[0];
        const usefulCount = Array.isArray(single.usefulItems) ? single.usefulItems.length : 0;
        const totalItems = Array.isArray(single.items) ? single.items.length : 0;
        // If single item or all items are useful (or targetOrderNo is parent), use clean raw stream directly;
        // if mixed parent order with noisy sibling no-relation items, rebuild clean useful-only steps
        if (totalItems <= 1 || usefulCount === totalItems) {
          steps = parseRawDiagnosticSteps(single.rawText, sensitiveIds);
        } else {
          steps = buildStepsFromItems({
            orderNo,
            question: defaultQuestion,
            items: single.usefulItems.filter((it) => !targetOrderNo || it.subOrderNo === targetOrderNo || orderNo === payload.orderNo)
          });
        }
      } else if (hittingResults.length > 0) {
        const mergedItems = [];
        const seenSub = new Set();
        for (const r of hittingResults) {
          const list = Array.isArray(r.usefulItems) && r.usefulItems.length
            ? r.usefulItems
            : [{ subOrderNo: r.orderNo || orderNo, rawResult: r.conclusion || r.shortSummary }];
          for (const it of list) {
            const subNo = String(it.subOrderNo || orderNo).trim();
            if (targetOrderNo && targetOrderNo !== payload.orderNo && subNo !== targetOrderNo) continue;
            if (subNo && seenSub.has(subNo)) continue;
            if (subNo) seenSub.add(subNo);
            mergedItems.push(it);
          }
        }
        steps = buildStepsFromItems({ orderNo, question: defaultQuestion, items: mergedItems });
      } else {
        steps = buildStepsFromItems({
          orderNo,
          question: defaultQuestion,
          items: [],
          noRelationNote: "经淘宝 AI 系统核查，未查到该订单的跟单记录，该订单未通过返利链接成交。"
        });
      }
      hasAttributionReason = steps.some((s) => s.isResult && !s.isNoRelation);
      fallbackConclusion = payload.summary?.brief || "";
    } else if (options.lookupPayload) {
      // Case 3: Multi-account quick lookup payload (with diagnoseMap & summary)
      const lookup = options.lookupPayload;
      const allLines = Array.isArray(lookup.summary?.lines) ? lookup.summary.lines : [];
      let candidateLines = allLines;
      if (targetOrderNo) {
        const matched = allLines.filter((l) => l.orderNo === targetOrderNo || l.parentOrderNo === targetOrderNo);
        if (matched.length) candidateLines = matched;
      } else {
        const nonFound = allLines.filter((l) => l.state === "lost_reason" || l.state === "no_relation" || l.state === "invalid");
        if (nonFound.length) candidateLines = nonFound;
      }

      // Focus specifically on lost/untracked/invalid lines unless caller explicitly picked a single found order
      const lostOrDiagnosedLines = candidateLines.filter((l) => l.state !== "found");
      const effectiveLines = lostOrDiagnosedLines.length ? lostOrDiagnosedLines : candidateLines;

      orderNo = orderNo || effectiveLines[0]?.parentOrderNo || effectiveLines[0]?.orderNo || lookup.queriedOrderNos?.[0] || "";

      // Try to enrich with full rawResult from lookup.diagnoseMap
      const rawResultBySub = new Map();
      const diagMap = lookup.diagnoseMap && typeof lookup.diagnoseMap === "object" ? lookup.diagnoseMap : {};
      for (const diagPayload of Object.values(diagMap)) {
        const results = Array.isArray(diagPayload?.results) ? diagPayload.results : [];
        for (const res of results) {
          if (!res || res.error || !res.hasRelation) continue;
          const items = Array.isArray(res.usefulItems) ? res.usefulItems : [];
          for (const it of items) {
            const k = String(it.subOrderNo || "").trim();
            if (k && it.rawResult && !rawResultBySub.has(k)) {
              rawResultBySub.set(k, it.rawResult);
            }
          }
        }
      }

      const items = effectiveLines.map((line) => {
        const rawFromMap = rawResultBySub.get(line.orderNo);
        if (line.state === "lost_reason") {
          return {
            subOrderNo: line.orderNo,
            question: defaultQuestion,
            rawResult: rawFromMap || `该订单属于${line.reason}`,
            isNoRelation: false
          };
        }
        if (line.state === "invalid") {
          return {
            subOrderNo: line.orderNo,
            question: "订单状态异常核查",
            rawResult: `系统核实该订单当前状态为【${line.reason}】，已失效或存在退款维权记录，因此无法产生返利。`,
            isNoRelation: false
          };
        }
        if (line.state === "found") {
          return {
            subOrderNo: line.orderNo,
            question: "订单跟单核查",
            rawResult: "系统核实该订单已正常跟单，处于正常返利待结算状态。",
            isNoRelation: false
          };
        }
        return {
          subOrderNo: line.orderNo,
          question: defaultQuestion,
          rawResult: "经系统核查未找到该订单的跟单绑定记录，可能未通过返利链接下单。",
          isNoRelation: true
        };
      });

      steps = buildStepsFromItems({
        orderNo,
        question: defaultQuestion,
        items
      });
      hasAttributionReason = steps.some((s) => s.isResult && !s.isNoRelation);
      fallbackConclusion = effectiveLines.map((l) => l.reason).filter(Boolean).join("；");
    }

    const headlineConclusion = extractResultHeadline(steps, fallbackConclusion) || "已完成淘宝 AI 订单诊断核验";

    return {
      orderNo: String(orderNo || "").trim() || "--",
      question: defaultQuestion,
      timestampText: ts.full,
      dateStampText: ts.stampDate,
      traceCode: computeTraceCode(orderNo, ts.dateDigits),
      fileSuffix: ts.compact,
      hasAttributionReason,
      headlineConclusion,
      steps,
      disclaimer: "*本工具查询仅供参考，如有疑问以客服核实为准"
    };
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function wrapStyledRuns(ctx, runs, maxWidth, fontBold, fontRegular) {
    const wrappedLines = [];
    let currentLine = [];
    let currentWidth = 0;

    const pushCurrent = () => {
      wrappedLines.push(currentLine);
      currentLine = [];
      currentWidth = 0;
    };

    for (const run of runs) {
      const font = run.bold ? fontBold : fontRegular;
      ctx.font = font;
      const parts = String(run.text || "").split("\n");
      for (let p = 0; p < parts.length; p += 1) {
        if (p > 0) pushCurrent();
        const chars = Array.from(parts[p]);
        for (const ch of chars) {
          const w = ctx.measureText(ch).width;
          if (currentLine.length > 0 && currentWidth + w > maxWidth) {
            pushCurrent();
          }
          const prev = currentLine[currentLine.length - 1];
          if (prev && prev.bold === run.bold && prev.color === run.color) {
            prev.text += ch;
          } else {
            currentLine.push({ text: ch, bold: run.bold, color: run.color });
          }
          currentWidth += w;
        }
      }
    }
    if (currentLine.length > 0 || wrappedLines.length === 0) {
      wrappedLines.push(currentLine);
    }
    return wrappedLines;
  }

  function drawAssistantAvatar(ctx, x, y, size) {
    ctx.save();
    // Soft badge container
    drawRoundedRectPath(ctx, x, y, size, size, 13);
    const bgGrad = ctx.createLinearGradient(x, y, x + size, y + size);
    bgGrad.addColorStop(0, "#eff6ff");
    bgGrad.addColorStop(1, "#e0e7ff");
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.strokeStyle = "#c7d2fe";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Cute robot assistant head (echoing the Alimama assistant avatar)
    const cx = x + size / 2;
    const cy = y + size / 2 + 2;
    ctx.strokeStyle = "#4f46e5";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 5, y + 6);
    ctx.lineTo(cx - 2, y + 11);
    ctx.moveTo(cx + 5, y + 6);
    ctx.lineTo(cx + 2, y + 11);
    ctx.stroke();

    const headGrad = ctx.createLinearGradient(cx - 12, cy - 9, cx + 12, cy + 10);
    headGrad.addColorStop(0, "#38bdf8");
    headGrad.addColorStop(1, "#4f46e5");
    drawRoundedRectPath(ctx, cx - 12, cy - 8, 24, 18, 8);
    ctx.fillStyle = headGrad;
    ctx.fill();

    // Visor
    drawRoundedRectPath(ctx, cx - 8.5, cy - 4, 17, 9, 4.5);
    ctx.fillStyle = "#1e1b4b";
    ctx.fill();

    // Glowing eyes
    ctx.fillStyle = "#67e8f9";
    ctx.beginPath();
    ctx.arc(cx - 3.6, cy + 0.5, 1.8, 0, Math.PI * 2);
    ctx.arc(cx + 3.6, cy + 0.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Place curved text proportionally by actual character pixel width + tracking
   * so mixed CJK / ASCII glyphs never squeeze or overlap, and bottom arc reads
   * upright left-to-right.
   */
  function drawProportionalArcText(ctx, text, radius, trackingPx = 1.6, isTop = true) {
    const chars = Array.from(String(text || ""));
    if (!chars.length) return;
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const totalLinear = widths.reduce((sum, w) => sum + w, 0) + trackingPx * Math.max(0, chars.length - 1);
    let cursor = -totalLinear / 2;

    for (let i = 0; i < chars.length; i += 1) {
      const w = widths[i];
      const charCenter = cursor + w / 2;
      const phi = charCenter / radius;
      const angle = isTop ? phi : -phi;
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(0, isTop ? -radius : radius);
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
      cursor += w + trackingPx;
    }
  }

  /**
   * Draw a sharp, high-DPI non-impersonating verification graphic stamp
   * ("淘宝AI诊断·订单实时核验" / upright proportional date + shield checkmark).
   */
  function drawVerificationStamp(ctx, cx, cy, model) {
    const ink = "rgba(214, 31, 58, 0.88)";
    const inkSoft = "rgba(214, 31, 58, 0.11)";

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((-12 * Math.PI) / 180);

    // Subtle crisp paper backing inside stamp circle
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
    ctx.fill();

    // Outer thick ring
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 55, 0, Math.PI * 2);
    ctx.stroke();

    // Inner thin double rings
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, 49.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 32.5, 0, Math.PI * 2);
    ctx.stroke();

    // Curved top ring label (proportional advance prevents CJK squeeze)
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 9.5px "Microsoft YaHei UI", "PingFang SC", "WenQuanYi Zen Hei", "Noto Sans CJK SC", "Segoe UI", sans-serif';
    drawProportionalArcText(ctx, "淘宝AI诊断·订单实时核验", 41, 1.5, true);

    // Curved bottom date (upright left-to-right, wide spacing, zero overlap)
    ctx.font = '700 9.5px "Consolas", "Segoe UI", "Microsoft YaHei UI", "WenQuanYi Zen Hei", monospace';
    drawProportionalArcText(ctx, `· ${model.dateStampText} ·`, 41, 1.8, false);

    // Center shield + checkmark emblem (never a corporate five-pointed star)
    ctx.save();
    ctx.translate(0, -16);
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(7.5, -5.5);
    ctx.lineTo(7, 2);
    ctx.quadraticCurveTo(4.5, 6.8, 0, 9.2);
    ctx.quadraticCurveTo(-4.5, 6.8, -7, 2);
    ctx.lineTo(-7.5, -5.5);
    ctx.closePath();
    ctx.fillStyle = inkSoft;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.45;
    ctx.stroke();

    // Checkmark inside shield
    ctx.beginPath();
    ctx.moveTo(-3.4, 0.2);
    ctx.lineTo(-0.8, 2.8);
    ctx.lineTo(3.8, -2.4);
    ctx.lineWidth = 1.65;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();

    // Center crisp banner box: 已核验
    drawRoundedRectPath(ctx, -27, -3.5, 54, 17.5, 4);
    ctx.fillStyle = "rgba(255, 245, 246, 0.96)";
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.font = '700 12px "Microsoft YaHei UI", "PingFang SC", "WenQuanYi Zen Hei", "Noto Sans CJK SC", sans-serif';
    ctx.fillText("已 核 验", 0, 5.5);

    // Sub-tag cleanly inside inner circle with comfortable bottom margin
    ctx.font = '600 7.2px "Microsoft YaHei UI", "WenQuanYi Zen Hei", "Noto Sans CJK SC", "Segoe UI", sans-serif';
    ctx.fillText("系统诊断回执", 0, 21);

    ctx.restore();
  }

  /**
   * Render a crisp @2.5x native-style "淘宝 AI 订单诊断" dialogue screenshot card
   * with user query bubble, security receipt footer, and non-overlapping stamp.
   */
  function renderCertCardToCanvas(input, renderOptions = {}) {
    const createCanvasFn = typeof renderOptions.createCanvas === "function"
      ? renderOptions.createCanvas
      : (typeof document !== "undefined"
        ? (w, h) => {
            const c = document.createElement("canvas");
            c.width = w;
            c.height = h;
            return c;
          }
        : null);
    if (!createCanvasFn) {
      throw new Error("Canvas rendering requires a browser/DOM environment or custom createCanvas");
    }

    const model = input && Array.isArray(input.steps) && input.timestampText
      ? input
      : buildCertCardModel(input);

    const scale = Number(renderOptions.scale || 2.5);
    const width = Number(renderOptions.width || 740);
    const navH = 42;
    const outerPadX = 20;
    const outerPadY = 14;
    const avatarSize = 40;
    const avatarGap = 12;
    const bubbleX = outerPadX + avatarSize + avatarGap;
    const bubbleW = width - bubbleX - outerPadX;
    const bubblePadX = 22;
    const headerH = 42;
    const lineHeight = 22;
    const fontFamily = '"Microsoft YaHei UI", "PingFang SC", "WenQuanYi Zen Hei", "Noto Sans CJK SC", "Segoe UI", system-ui, sans-serif';
    const fontRegular = `14px ${fontFamily}`;
    const fontBold = `700 14px ${fontFamily}`;

    const measureCanvas = createCanvasFn(16, 16);
    const mCtx = measureCanvas.getContext("2d");

    // Pre-layout top user query pill bubble
    const userQueryText = `${model.question}（订单号：${model.orderNo}）`;
    const userBubbleMaxW = bubbleW - 60;
    const userFont = `600 13px ${fontFamily}`;
    const userWrapped = wrapStyledRuns(
      mCtx,
      [{ text: userQueryText, bold: false, color: "#ffffff" }],
      userBubbleMaxW - 28,
      userFont,
      userFont
    );
    mCtx.font = userFont;
    const userLongestLineW = userWrapped.reduce((max, ln) => {
      const w = ln.reduce((s, sp) => s + mCtx.measureText(sp.text).width, 0);
      return Math.max(max, w);
    }, 0);
    const userBubbleW = Math.min(userBubbleMaxW, Math.max(180, Math.ceil(userLongestLineW) + 28));
    const userBubbleH = userWrapped.length * 19 + 16;
    const userBubbleY = navH + outerPadY;
    const bubbleY = userBubbleY + userBubbleH + 12;

    // Pre-layout each diagnostic step to compute exact dynamic card height
    const laidOutSteps = model.steps.map((step) => {
      const indent = step.level === 2 ? 22 : 0;
      const bulletOffset = 18;
      const boxPadX = step.isResult ? 12 : 0;
      const boxPadY = step.isResult ? 9 : 0;
      const textMaxW = bubbleW - bubblePadX * 2 - indent - bulletOffset - boxPadX * 2;

      const runs = [];
      if (step.boldPrefix) {
        runs.push({ text: step.boldPrefix, bold: true, color: "#0f172a" });
      }
      if (step.bodyText) {
        runs.push({
          text: step.bodyText,
          bold: Boolean(step.isResult),
          color: step.isResult
            ? (step.isNoRelation ? "#991b1b" : "#9a3412")
            : "#334155"
        });
      }

      const wrapped = wrapStyledRuns(mCtx, runs, textMaxW, fontBold, fontRegular);
      const blockH = wrapped.length * lineHeight + (step.isResult ? boxPadY * 2 + 4 : 6);
      return { step, indent, bulletOffset, boxPadX, boxPadY, wrapped, blockH };
    });

    const contentTop = bubbleY + headerH + 14;
    const stepsTotalH = laidOutSteps.reduce((sum, s) => sum + s.blockH, 0);
    const footerH = 114;
    const bubbleH = Math.max(220, headerH + 14 + stepsTotalH + 12 + footerH);
    const chipsBarH = 48;
    const height = bubbleY + bubbleH + 12 + chipsBarH;
    const maxEdge = Number(renderOptions.maxEdge || 0);
    const effectiveScale = maxEdge > 0 ? Math.min(scale, maxEdge / Math.max(width, height)) : scale;

    const canvas = createCanvasFn(Math.round(width * effectiveScale), Math.round(height * effectiveScale));
    const ctx = canvas.getContext("2d");
    ctx.scale(effectiveScale, effectiveScale);

    // 1. Soft light UI background canvas
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, "#f6f7fb");
    bgGrad.addColorStop(1, "#eff2f7");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Native-style slim header bar
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, navH);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, navH);
    ctx.lineTo(width, navH);
    ctx.stroke();

    // Back arrow on top-left
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(24, 15);
    ctx.lineTo(17, 21);
    ctx.lineTo(24, 27);
    ctx.stroke();

    // Centered header title
    ctx.fillStyle = "#0f172a";
    ctx.font = `700 14.5px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("订单智能诊断", width / 2, navH / 2 + 0.5);

    // Online indicator on top-right
    ctx.textAlign = "right";
    ctx.fillStyle = "#16a34a";
    ctx.font = `600 11px ${fontFamily}`;
    ctx.fillText("智能核验引擎在线", width - 20, navH / 2 + 0.5);
    const onlineTextW = ctx.measureText("智能核验引擎在线").width;
    ctx.beginPath();
    ctx.arc(width - 20 - onlineTextW - 8, navH / 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = "left";

    // 3. Top-right Taobao orange user question bubble
    const userBubbleX = width - outerPadX - userBubbleW;
    ctx.save();
    ctx.shadowColor = "rgba(234, 88, 12, 0.18)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    drawRoundedRectPath(ctx, userBubbleX, userBubbleY, userBubbleW, userBubbleH, 12);
    const userGrad = ctx.createLinearGradient(userBubbleX, userBubbleY, userBubbleX + userBubbleW, userBubbleY + userBubbleH);
    userGrad.addColorStop(0, "#ff8a00");
    userGrad.addColorStop(1, "#ff5500");
    ctx.fillStyle = userGrad;
    ctx.fill();
    ctx.restore();

    for (let li = 0; li < userWrapped.length; li += 1) {
      let tx = userBubbleX + 14;
      const ty = userBubbleY + 8 + li * 19 + 9.5;
      for (const span of userWrapped[li]) {
        ctx.font = userFont;
        ctx.fillStyle = "#ffffff";
        ctx.textBaseline = "middle";
        ctx.fillText(span.text, tx, ty);
        tx += ctx.measureText(span.text).width;
      }
    }

    // 4. Assistant robot icon at left of AI bubble
    drawAssistantAvatar(ctx, outerPadX, bubbleY + 2, avatarSize);

    // 5. White dialogue bubble with subtle shadow
    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.07)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 5;
    drawRoundedRectPath(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 14);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();

    drawRoundedRectPath(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 14);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Subtle top orange bar + faint diagonal receipt security watermark inside card
    ctx.save();
    drawRoundedRectPath(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 14);
    ctx.clip();
    const topBarGrad = ctx.createLinearGradient(bubbleX, bubbleY, bubbleX + bubbleW, bubbleY);
    topBarGrad.addColorStop(0, "#ff6a00");
    topBarGrad.addColorStop(1, "#f97316");
    ctx.fillStyle = topBarGrad;
    ctx.fillRect(bubbleX, bubbleY, bubbleW, 3.5);

    ctx.save();
    ctx.translate(bubbleX + bubbleW / 2, bubbleY + bubbleH / 2);
    ctx.rotate((-22 * Math.PI) / 180);
    ctx.fillStyle = "rgba(15, 23, 42, 0.022)";
    ctx.font = `700 11px ${fontFamily}`;
    ctx.textAlign = "center";
    const wmText = `AI ORDER DIAGNOSIS · ${model.traceCode}`;
    const wmStepX = Math.max(290, Math.ceil(ctx.measureText(wmText).width) + 70);
    for (let wy = -bubbleH; wy <= bubbleH; wy += 68) {
      for (let wx = -bubbleW; wx <= bubbleW; wx += wmStepX) {
        ctx.fillText(wmText, wx, wy);
      }
    }
    ctx.restore();
    ctx.restore();

    // 6. Bubble top header bar + AI pill
    const hdrY = bubbleY + 24;
    ctx.fillStyle = "#ea580c";
    ctx.beginPath();
    ctx.arc(bubbleX + bubblePadX + 4, hdrY - 1, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.font = `700 13.5px ${fontFamily}`;
    ctx.textBaseline = "middle";
    ctx.fillText("淘宝 AI 订单诊断", bubbleX + bubblePadX + 15, hdrY);

    const badgeText = "AI 实时核验";
    ctx.font = `600 11px ${fontFamily}`;
    const badgeW = Math.ceil(ctx.measureText(badgeText).width) + 20;
    const badgeX = bubbleX + bubbleW - bubblePadX - badgeW;
    const badgeY = hdrY - 11;
    drawRoundedRectPath(ctx, badgeX, badgeY, badgeW, 22, 11);
    ctx.fillStyle = "#f0fdf4";
    ctx.fill();
    ctx.strokeStyle = "#bbf7d0";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#15803d";
    ctx.textAlign = "center";
    ctx.fillText(badgeText, badgeX + badgeW / 2, hdrY + 0.5);
    ctx.textAlign = "left";

    // Header divider
    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bubbleX + bubblePadX, bubbleY + headerH);
    ctx.lineTo(bubbleX + bubbleW - bubblePadX, bubbleY + headerH);
    ctx.stroke();

    // 7. Diagnostic bullet rows
    let cursorY = contentTop;
    for (const row of laidOutSteps) {
      const { step, indent, bulletOffset, boxPadX, boxPadY, wrapped, blockH } = row;
      const startX = bubbleX + bubblePadX + indent;

      if (step.isResult) {
        const boxX = startX - 4;
        const boxY = cursorY - 2;
        const boxW = bubbleW - bubblePadX * 2 - indent + 4;
        const boxH = wrapped.length * lineHeight + boxPadY * 2 - 2;
        drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 8);
        ctx.fillStyle = step.isNoRelation ? "#fef2f2" : "#fff7ed";
        ctx.fill();
        ctx.strokeStyle = step.isNoRelation ? "#fecaca" : "#fed7aa";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      const firstLineCenterY = cursorY + (step.isResult ? boxPadY : 0) + lineHeight / 2;

      ctx.beginPath();
      ctx.arc(startX + (step.isResult ? 10 : 5), firstLineCenterY, 2.7, 0, Math.PI * 2);
      if (step.level === 2) {
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = step.isResult ? (step.isNoRelation ? "#b91c1c" : "#c2410c") : "#475569";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else {
        ctx.fillStyle = "#0f172a";
        ctx.fill();
      }

      for (let li = 0; li < wrapped.length; li += 1) {
        let tx = startX + bulletOffset + (step.isResult ? boxPadX - 2 : 0);
        const ty = cursorY + (step.isResult ? boxPadY : 0) + li * lineHeight + lineHeight / 2;
        for (const span of wrapped[li]) {
          ctx.font = span.bold ? fontBold : fontRegular;
          ctx.fillStyle = span.color;
          ctx.textBaseline = "middle";
          ctx.fillText(span.text, tx, ty);
          tx += ctx.measureText(span.text).width;
        }
      }

      cursorY += blockH;
    }

    // 8. Dedicated receipt footer with safe right margin so metadata NEVER collides with stamp
    const footerTop = bubbleY + bubbleH - footerH;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bubbleX + bubblePadX, footerTop);
    ctx.lineTo(bubbleX + bubbleW - bubblePadX, footerTop);
    ctx.stroke();
    ctx.restore();

    const metaX = bubbleX + bubblePadX;
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#475569";
    ctx.font = `600 11.5px ${fontFamily}`;
    ctx.fillText(`核验单号：${model.orderNo}`, metaX, footerTop + 22);
    ctx.fillText(`诊断流水：${model.traceCode}`, metaX, footerTop + 43);
    ctx.fillText(`核验时间：${model.timestampText}`, metaX, footerTop + 64);

    ctx.fillStyle = "#94a3b8";
    ctx.font = `11px ${fontFamily}`;
    ctx.fillText(model.disclaimer, metaX, footerTop + 89);

    // 9. Stamp placed inside dedicated right footer zone (zero collision with text)
    const stampCx = bubbleX + bubbleW - 76;
    const stampCy = footerTop + footerH / 2;
    drawVerificationStamp(ctx, stampCx, stampCy, model);

    // 10. Bottom quick-action suggestion chips bar (matching native assistant UI)
    const chipsY = bubbleY + bubbleH + 12;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, chipsY, width, chipsBarH);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, chipsY);
    ctx.lineTo(width, chipsY);
    ctx.stroke();

    const presetLabels = ["丢单原因查询", "订单无补贴原因", "佣金差异查询", "结算时间查询"];
    let chipX = outerPadX;
    const chipMidY = chipsY + chipsBarH / 2;
    ctx.font = `600 11.5px ${fontFamily}`;
    for (let i = 0; i < presetLabels.length; i += 1) {
      const label = presetLabels[i];
      const cw = Math.ceil(ctx.measureText(label).width) + 22;
      const isHighlighted = model.question.includes(label.slice(0, 4)) || i === 0;
      drawRoundedRectPath(ctx, chipX, chipMidY - 13, cw, 26, 13);
      ctx.fillStyle = isHighlighted ? "#fff7ed" : "#f8fafc";
      ctx.fill();
      ctx.strokeStyle = isHighlighted ? "#fdba74" : "#e2e8f0";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = isHighlighted ? "#c2410c" : "#64748b";
      ctx.textAlign = "center";
      ctx.fillText(label, chipX + cw / 2, chipMidY + 0.5);
      chipX += cw + 10;
    }
    ctx.textAlign = "left";

    const mimeType = renderOptions.mimeType === "image/jpeg" ? "image/jpeg" : "image/png";
    const quality = Number.isFinite(Number(renderOptions.quality))
      ? Math.min(1, Math.max(0.4, Number(renderOptions.quality)))
      : 0.92;
    const dataUrl = typeof renderOptions.encodeDataUrl === "function"
      ? renderOptions.encodeDataUrl(canvas, mimeType, quality)
      : (mimeType === "image/jpeg"
        ? canvas.toDataURL("image/jpeg", quality)
        : canvas.toDataURL("image/png"));
    return {
      canvas,
      dataUrl,
      mimeType,
      width,
      height,
      pixelWidth: canvas.width,
      pixelHeight: canvas.height,
      scale: effectiveScale,
      model
    };
  }

  function canvasToPngBlob(canvas) {
    return new Promise((resolve, reject) => {
      if (!canvas || typeof canvas.toBlob !== "function") {
        reject(new Error("Canvas not available"));
        return;
      }
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to encode PNG blob"));
      }, "image/png");
    });
  }

  async function copyCertCardToClipboard(renderResult, nativeCopyDataUrlFn) {
    if (!renderResult?.dataUrl) {
      return { copied: false, reason: "empty_image" };
    }
    if (typeof nativeCopyDataUrlFn === "function") {
      try {
        const res = await nativeCopyDataUrlFn(renderResult.dataUrl);
        if (res && res.success) {
          return { copied: true, method: "electron" };
        }
      } catch {
        // Fall through to web clipboard API
      }
    }
    if (
      typeof navigator !== "undefined"
      && navigator.clipboard
      && typeof navigator.clipboard.write === "function"
      && typeof ClipboardItem !== "undefined"
      && renderResult.canvas
    ) {
      try {
        const blob = await canvasToPngBlob(renderResult.canvas);
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        return { copied: true, method: "web-clipboard" };
      } catch (err) {
        return { copied: false, reason: err?.message || "clipboard_blocked" };
      }
    }
    return { copied: false, reason: "clipboard_unsupported" };
  }

  return {
    redactAlimamaDiagnosticText,
    parseRawDiagnosticSteps,
    buildCertCardModel,
    renderCertCardToCanvas,
    canvasToPngBlob,
    copyCertCardToClipboard
  };
});
