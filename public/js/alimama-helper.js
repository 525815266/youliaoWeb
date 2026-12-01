(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const state = {
    status: null,
    guardStatus: null,
    selectedQuestion: "订单丢单原因查询",
    lastOrders: [],
    lastQueryData: null,
    lastDiagnose: null,
    lastCertResult: null
  };

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = String(msg || "");
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      el.hidden = true;
    }, 3200);
  }

  function extractOrderNumbers(text) {
    const stripped = String(text || "").replace(/https?:\/\/[^\s<>"'`]+/gi, " ");
    const matches = stripped.match(/(?<!\d)\d{15,22}(?!\d)/g) || [];
    const seen = new Set();
    return matches.filter((m) => !/^1[3-9]\d{9}$/.test(m) && !seen.has(m) && seen.add(m));
  }

  function buildOrderReply(order) {
    const no = order.orderNo || order.tradeParentId || "";
    const title = order.title ? `（${order.title.slice(0, 22)}${order.title.length > 22 ? "..." : ""}）` : "";
    if (Number(order.refundTag || 0) === 1) {
      return `亲，帮您在后台核实到订单 ${no}${title}当前存在维权/退款记录，平台会在维权完结后再按实际成交状态处理返利哦。`;
    }
    if (Number(order.tkStatus) === 13) {
      return `亲，帮您在后台核实到订单 ${no}${title}当前状态为【${order.tkStatusText || "已失效"}】，该笔订单无法产生返利哦。`;
    }
    if (Number(order.tkStatus) === 3) {
      return `亲，帮您在后台核实到订单 ${no}${title}已结算（实付 ¥${Number(order.amount || 0).toFixed(2)}），请留意账户入账明细哦。`;
    }
    return `亲，帮您在后台核实到订单 ${no}${title}已跟单成功，状态为【${order.status || "已付款"}】，实付 ¥${Number(order.amount || 0).toFixed(2)}，确认收货结算后会自动返利哦。`;
  }

  function renderStatus() {
    const s = state.status;
    if (!s) return;
    const modeMap = {
      "win-uplink": { text: "Win 助手实时联动中", cls: "is-ok" },
      "local-direct": { text: "本机助手直连中", cls: "is-ok" },
      "docker-cookie": { text: "Docker 独立保活直连中", cls: "is-ok" },
      offline: { text: "助手未连接", cls: "is-danger" }
    };
    const activeEngine = s.executionEngine || s.mode;
    const modeInfo = modeMap[activeEngine] || modeMap[s.mode] || modeMap.offline;
    const modePill = $("modePill");
    modePill.textContent = s.preferDockerLookup !== false && activeEngine === "docker-cookie"
      ? "Docker 容器独立查单（Win授权同步）"
      : modeInfo.text;
    modePill.className = `pill ${modeInfo.cls}`;

    const counts = s.counts || {};
    const countPill = $("countPill");
    countPill.textContent = `在线 ${counts.onlineCount || 0}/${counts.enabledCount || 0} · 容器已同步 ${counts.dockerOnlineCount || 0}${counts.sliderCount ? ` · ${counts.sliderCount} 需滑块` : ""}`;
    countPill.className = `pill ${counts.sliderCount ? "is-warn" : ((counts.onlineCount || counts.dockerOnlineCount) ? "is-ok" : "")}`;

    const workers = s.workers || [];
    const dockerSummary = `容器独立保活: ${s.dockerKeepAliveEnabled !== false ? `开启(每${s.dockerKeepAliveIntervalMinutes || 9}分)` : "关闭"} · 已同步授权 ${counts.dockerOnlineCount || 0}/${counts.dockerSyncedCount || 0}`;
    const publicEndpoints = [s.publicApiBaseUrl, s.publicApiIpv6Url].filter(Boolean).join(" / ");
    const publicTag = publicEndpoints ? ` · 外网API: ${publicEndpoints}` : "";
    $("workerMetaText").textContent = workers.length
      ? `${dockerSummary} | Win节点: ${workers.map((w) => `${w.machineName}(${w.streamConnected ? "指令流就绪" : "仅心跳"})`).join("、")}${publicTag}`
      : (s.localDirectOnline ? `${dockerSummary} | 直连: ${s.activeHelperUrl || s.localHelperUrl}${publicTag}` : `${dockerSummary} | Win 桌面未开启，当前由容器独立保活查单${publicTag}`);

    const accounts = s.accounts || [];
    const listEl = $("accountList");
    if (!accounts.length) {
      listEl.innerHTML = `<div class="empty">暂无联盟账号。请在 Windows 查单助手添加账号并开启上报，或点击右上角“容器接入/兜底设置”。</div>`;
    } else {
      listEl.innerHTML = accounts.map((acc) => {
        const cls = acc.status === "needs_slider" ? "is-slider" : (acc.status === "expired" ? "is-expired" : "");
        const canOpenWin = acc.source === "win_electron" || acc.source === "local_helper";
        return `
          <article class="acc-item ${cls}">
            <div class="acc-row">
              <strong>${escapeHtml(acc.label || acc.mmNick || acc.id)}</strong>
              <span class="acc-badge is-${escapeHtml(acc.status)}">${escapeHtml(acc.statusText)}</span>
            </div>
            <div class="muted">${escapeHtml(acc.mmNick ? `${acc.mmNick} (${acc.memberId || "--"})` : (acc.loginIdMask || acc.source))}</div>
            ${acc.lastError ? `<div class="muted" style="color:#b91c1c;">${escapeHtml(acc.lastError)}</div>` : ""}
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-sm btn-ghost" type="button" data-action="check-account" data-id="${escapeHtml(acc.id)}">检测</button>
              ${canOpenWin ? `<button class="btn btn-sm ${acc.status === "needs_slider" || acc.status === "expired" ? "btn-accent" : "btn-ghost"}" type="button" data-action="open-login" data-id="${escapeHtml(acc.id)}">${acc.status === "needs_slider" ? "唤起Win滑块" : "唤起Win窗口"}</button>` : ""}
            </div>
          </article>
        `;
      }).join("");
    }

    renderCloudAccounts();
    renderPresets();
  }

  function renderCloudAccounts() {
    const listEl = $("cloudAccountsList");
    if (!listEl) return;
    const cloud = state.status?.cloudAccounts || [];
    if (!cloud.length) {
      listEl.innerHTML = `<div class="muted">暂无容器兜底 Cookie 账号。</div>`;
      return;
    }
    listEl.innerHTML = cloud.map((acc) => `
      <div class="acc-item">
        <div class="acc-row">
          <strong>${escapeHtml(acc.label)}</strong>
          <span class="acc-badge is-${escapeHtml(acc.status)}">${escapeHtml(acc.statusText)}</span>
        </div>
        <div class="acc-row">
          <span class="muted">${escapeHtml(acc.mmNick || acc.memberId || "已存 Cookie")}</span>
          <button class="btn btn-sm btn-danger" type="button" data-action="remove-cloud" data-id="${escapeHtml(acc.id)}">删除</button>
        </div>
      </div>
    `).join("");
  }

  function renderPresets() {
    const list = state.status?.presetQuestions || [
      { prompt: "订单丢单原因查询" },
      { prompt: "订单无补贴原因" },
      { prompt: "订单佣金差异原因" },
      { prompt: "订单发钱时间查询" },
      { prompt: "订单补贴变低原因" }
    ];
    $("presetChips").innerHTML = list.map((q) => `
      <button type="button" class="chip ${state.selectedQuestion === q.prompt ? "is-active" : ""}" data-question="${escapeHtml(q.prompt)}">${escapeHtml(q.prompt)}</button>
    `).join("");
  }

  function renderOrderResults(data) {
    const stripEl = $("accountSummaryStrip");
    const listEl = $("orderResults");
    if (Array.isArray(data.perAccount)) {
      stripEl.innerHTML = data.perAccount.map((item) => `
        <div class="strip-chip ${item.hitCount > 0 ? "is-hit" : ""}">
          <b>${escapeHtml(item.label || item.mmNick || item.accountId)}</b>：
          ${item.status === "online" ? `命中 ${item.hitCount} 条 (${item.durationMs || 0}ms)` : escapeHtml(item.error || item.status)}
        </div>
      `).join("");
    }
    const orders = data.orders || [];
    state.lastOrders = orders;
    state.lastQueryData = data;
    const summary = data.summary;
    let summaryHtml = "";
    if (summary && Array.isArray(summary.lines) && summary.lines.length) {
      const hasLostLines = Boolean(summary.diagnosedCount || summary.noRelationCount || summary.invalidCount);
      summaryHtml = `
        <div class="card summary-card">
          <div class="card-head" style="margin-bottom:6px;">
            <div class="tags" style="margin:0;">
              <strong>查单结果摘要（一行一单 · 共 ${summary.totalLines} 笔）</strong>
              <span class="tag is-ok">已有 ${summary.foundCount || 0}</span>
              ${summary.diagnosedCount ? `<span class="tag is-warn">已查明原因 ${summary.diagnosedCount}</span>` : ""}
              ${summary.invalidCount ? `<span class="tag is-danger">已失效/维权 ${summary.invalidCount}</span>` : ""}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${hasLostLines ? `<button class="btn btn-sm btn-accent" type="button" data-action="copy-lookup-cert">复制核验截图</button>` : ""}
              ${hasLostLines ? `<button class="btn btn-sm btn-ghost" type="button" data-action="preview-lookup-cert">预览核验图</button>` : ""}
              <button class="btn btn-sm btn-primary" type="button" data-action="copy-lookup-plain">复制纯摘要（发给用户）</button>
              <button class="btn btn-sm btn-ghost" type="button" data-action="copy-lookup-detail">复制带商品名摘要</button>
            </div>
          </div>
          <div class="summary-lines">
            ${summary.lines.map((line) => {
              const cls = line.state === "found"
                ? "is-found"
                : line.state === "lost_reason"
                  ? "is-reason"
                  : line.state === "invalid"
                    ? "is-invalid"
                    : "is-empty";
              const canCertLine = line.state !== "found";
              return `
                <div class="summary-line ${cls}">
                  <span>${escapeHtml(line.plainLine)}</span>
                  <div style="display:flex;gap:6px;align-items:center;">
                    ${line.accountLabel ? `<span class="tag is-acc">${escapeHtml(line.accountLabel)}</span>` : ""}
                    ${canCertLine ? `<button class="btn btn-sm btn-ghost" type="button" data-action="copy-lookup-line-cert" data-order-no="${escapeHtml(line.orderNo)}">核验图</button>` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }
    if (!orders.length) {
      listEl.innerHTML = summaryHtml || `<div class="empty">全部在线联盟账号均未查询到匹配订单。可使用下方“官方 AI 查单助手并发诊断”核实丢单原因。</div>`;
      return;
    }
    listEl.innerHTML = summaryHtml + orders.map((o, idx) => {
      const cls = Number(o.refundTag) === 1 || Number(o.tkStatus) === 13 ? "is-danger" : (Number(o.tkStatus) === 3 || Number(o.tkStatus) === 14 ? "is-ok" : "is-warn");
      return `
        <article class="order-card">
          ${o.imageUrl ? `<img class="order-img" src="${escapeHtml(o.imageUrl)}" alt="" />` : `<div class="order-img">淘</div>`}
          <div>
            <div class="tags">
              <span class="tag is-acc">${escapeHtml(o.accountLabel || o.mmNick || "未知账号")}</span>
              <span class="tag ${cls}">${escapeHtml(o.status || "未知状态")}</span>
              ${o.siteName ? `<span class="tag">${escapeHtml(o.siteName)} / ${escapeHtml(o.adzoneName || "")}</span>` : ""}
              <span class="muted" style="margin-left:auto;">单号: <b>${escapeHtml(o.orderNo)}</b></span>
            </div>
            <div style="font-weight:600;margin-bottom:6px;">${escapeHtml(o.title || "无标题")}</div>
            <div class="muted" style="display:flex;flex-wrap:wrap;gap:6px 14px;">
              <span>实付 <b>¥${Number(o.amount || 0).toFixed(2)}</b></span>
              <span>预估佣金 <b>¥${Number(o.income || 0).toFixed(2)}</b> (${Number(o.commissionRate || 0)}%)</span>
              <span>结算佣金 <b>¥${Number(o.settledFee || 0).toFixed(2)}</b></span>
              <span>补贴 <b>¥${Number(o.subsidyFee || 0).toFixed(2)}</b></span>
              <span>店铺 ${escapeHtml(o.shopTitle || "--")}</span>
              <span>付款 ${escapeHtml(o.paidAt || o.createdAt || "--")}</span>
            </div>
            <div style="display:flex;gap:6px;margin-top:8px;">
              <button class="btn btn-sm btn-ghost" type="button" data-action="copy-no" data-no="${escapeHtml(o.orderNo)}">复制单号</button>
              <button class="btn btn-sm btn-ghost" type="button" data-action="copy-reply" data-idx="${idx}">复制客服话术</button>
              <button class="btn btn-sm btn-accent" type="button" data-action="fill-diag" data-no="${escapeHtml(o.orderNo)}">官方丢单诊断</button>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderDiagnoseResults(data) {
    const el = $("diagnoseResults");
    const list = data.results || [];
    state.lastDiagnose = data;
    if (!list.length) {
      el.innerHTML = `<div class="empty">无诊断返回</div>`;
      return;
    }
    const summary = data.summary;
    let summaryHtml = "";
    if (summary && Array.isArray(summary.lines) && summary.lines.length) {
      summaryHtml = `
        <div class="card summary-card">
          <div class="card-head" style="margin-bottom:6px;">
            <div class="tags" style="margin:0;">
              <strong>诊断核心摘要（一行一单）</strong>
              <span class="tag ${summary.hasUsefulReason ? "is-ok" : "is-warn"}">${summary.hasUsefulReason ? "已筛出有效原因" : "全部账号均无推广关系"}</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-sm btn-accent" type="button" data-action="copy-diag-cert">复制核验截图（隐藏媒体ID）</button>
              <button class="btn btn-sm btn-ghost" type="button" data-action="preview-diag-cert">预览核验图</button>
              ${summary.plainText ? `<button class="btn btn-sm btn-primary" type="button" data-action="copy-diag-plain">复制纯摘要（发给用户）</button>` : ""}
            </div>
          </div>
          <div class="summary-lines">
            ${summary.lines.map((line) => `
              <div class="summary-line ${line.state === "diagnosed" ? "is-reason" : "is-empty"}">
                <span>${escapeHtml(line.plainLine)}</span>
                ${line.accountLabel ? `<span class="tag is-acc">${escapeHtml(line.accountLabel)}</span>` : ""}
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }
    el.innerHTML = summaryHtml + list.map((item, idx) => `
      <article class="diag-card ${item.hasRelation ? "is-hit" : "is-muted"}">
        <div class="acc-row">
          <div class="tags" style="margin:0;">
            <span class="tag is-acc">${escapeHtml(item.label || item.mmNick || item.accountId)}</span>
            <span class="tag ${item.hasRelation ? "is-ok" : (item.error ? "is-danger" : "")}">${item.hasRelation ? "归属命中" : (item.error ? "异常" : "无推广关系")}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${!item.error && (item.conclusion || item.rawText) ? `<button class="btn btn-sm btn-ghost" type="button" data-action="copy-diag-item-cert" data-idx="${idx}">复制核验图</button>` : ""}
            ${!item.error && (item.conclusion || item.rawText) ? `<button class="btn btn-sm btn-ghost" type="button" data-action="preview-diag-item-cert" data-idx="${idx}">预览</button>` : ""}
            ${item.conclusion ? `<button class="btn btn-sm btn-ghost" type="button" data-action="copy-text" data-text="${escapeHtml(item.conclusion)}">复制结论</button>` : ""}
          </div>
        </div>
        <div class="diag-body">${escapeHtml(item.error || item.conclusion || item.rawText || "无返回")}</div>
      </article>
    `).join("");
  }

  async function refreshStatus(probeLocal = true) {
    const [res, guardRes] = await Promise.all([
      fetch(`/local/alimama/status?probeLocal=${probeLocal ? "1" : "0"}`, { cache: "no-store" }),
      fetch("/local/alimama/guard/status", { cache: "no-store" }).catch(() => null)
    ]);
    if (res && res.ok) {
      state.status = await res.json();
      renderStatus();
    }
    if (guardRes && guardRes.ok) {
      state.guardStatus = await guardRes.json();
      renderBindGuardCard();
    }
  }

  function renderBindGuardCard() {
    const el = $("bindGuardSummary");
    if (!el) return;
    const g = state.guardStatus;
    if (!g) {
      el.textContent = "等待同步闭环引擎状态...";
      return;
    }
    const s = g.settings || {};
    const st = g.stats || {};
    const prof = g.prefixProfile || {};
    const tbSummary = prof.taobao?.summaryLabel || "19位 [19:51*, 19:33*]";
    const dySummary = prof.douyin?.summaryLabel || "19位 [19:69*, 19:50*]";
    const jdSummary = prof.jd?.summaryLabel || "16/15位 [16:36*, 16:35*]";
    const pddSummary = prof.pdd?.summaryLabel || "22位 连字符(6-15)";
    const extraCount = ["vip", "kuaishou", "meituan", "eleme"].reduce((sum, k) => sum + Number(prof[k]?.sampledCount || 0), 0);
    const logs = Array.isArray(g.recentLogs) ? g.recentLogs.slice(0, 5) : [];
    el.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:8px 16px;margin-bottom:8px;">
        <span>状态：<b>${s.enabled !== false ? "已启用自动闭环" : "已暂停"}</b>（同单号冷却 ${s.cooldownMinutes || 60} 分钟）</span>
        <span>淘宝特征(${Number(prof.taobao?.sampledCount || 0)})：<b>${escapeHtml(tbSummary)}</b></span>
        <span>抖音(${Number(prof.douyin?.sampledCount || 0)})：<b>${escapeHtml(dySummary)}</b></span>
        <span>京东(${Number(prof.jd?.sampledCount || 0)})：<b>${escapeHtml(jdSummary)}</b></span>
        <span>拼多多(${Number(prof.pdd?.sampledCount || 0)})：<b>${escapeHtml(pddSummary)}</b>${extraCount ? ` · 其余平台样本 ${extraCount}` : ""}</span>
        <span>累计发图：<b>${Number(st.sentImageCount || 0)}</b> · 冷却跳过 ${Number(st.skippedCooldownCount || 0)} · 跳过非淘宝 ${Number(st.skippedNonTaobaoCount || 0)}</span>
      </div>
      ${logs.length ? `
        <div class="summary-lines">
          ${logs.map((item) => `
            <div class="summary-line ${item.status === "sent" ? "is-found" : (item.status === "error" ? "is-invalid" : "is-empty")}">
              <span>[${escapeHtml((item.at || "").slice(11, 19))}] <b>${escapeHtml(item.contactName || "")}</b> ${item.orderNo ? `(${escapeHtml(item.orderNo)})` : ""} · ${escapeHtml(item.detail || item.reason || item.status)}</span>
              <span style="display:inline-flex;gap:6px;align-items:center;">
                ${item.orderNo && item.contactId ? `<button class="btn btn-sm btn-accent" type="button" data-action="guard-retry" data-contact-id="${escapeHtml(item.contactId)}" data-contact-name="${escapeHtml(item.contactName || "")}" data-order-no="${escapeHtml(item.orderNo)}">重发核验图</button>` : ""}
                ${item.imageUrl ? `<a class="btn btn-sm btn-ghost" href="${escapeHtml(item.imageUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">查看发图</a>` : ""}
              </span>
            </div>
          `).join("")}
        </div>
      ` : `<div>暂未触发 1e67c16a... 信号，收到信号后自动完成查单并回传核验图。</div>`}
    `;
  }

  async function runQuery(recent = false) {
    const raw = $("orderInput").value.trim();
    const orderNos = recent ? [] : extractOrderNumbers(raw);
    if (!recent && !orderNos.length) {
      showToast("未识别到有效的 15-22 位淘宝订单号");
      return;
    }
    const btn = recent ? $("queryRecentBtn") : $("queryBtn");
    btn.disabled = true;
    try {
      const res = await fetch("/local/alimama/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNos,
          daysBack: recent ? 7 : 364,
          includeDiagnosis: !recent && ($("autoDiagnoseToggle")?.checked !== false)
        })
      });
      const json = await res.json();
      if (!res.ok || json?.success === false) throw new Error(json?.message || `HTTP ${res.status}`);
      renderOrderResults(json);
      showToast(`查单完成：命中 ${json.total || 0} 条`);
    } catch (err) {
      showToast(`查单失败：${err.message}`);
    } finally {
      btn.disabled = false;
    }
  }

  async function runDiagnose() {
    const orderNo = extractOrderNumbers($("diagOrderInput").value)[0] || $("diagOrderInput").value.trim();
    const question = $("diagQuestionInput").value.trim() || state.selectedQuestion;
    if (!orderNo) {
      showToast("请输入要诊断的订单号");
      return;
    }
    $("diagBtn").disabled = true;
    try {
      const res = await fetch("/local/alimama/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNo, question })
      });
      const json = await res.json();
      if (!res.ok || json?.success === false) throw new Error(json?.message || `HTTP ${res.status}`);
      renderDiagnoseResults(json);
      showToast("官方诊断完成");
    } catch (err) {
      showToast(`诊断失败：${err.message}`);
    } finally {
      $("diagBtn").disabled = false;
    }
  }

  function collectMemberIds() {
    return (state.status?.accounts || []).map((a) => a.memberId).filter(Boolean);
  }

  function openCertModal(certResult) {
    if (!certResult?.dataUrl) return;
    state.lastCertResult = certResult;
    $("certModalTitle").textContent = `淘宝 AI 订单诊断（${certResult.model?.orderNo || ""}）`;
    $("certModalImg").src = certResult.dataUrl;
    $("certModal").hidden = false;
  }

  async function copyOrPreviewCert(certResult, { openModalOnFail = true } = {}) {
    if (!certResult || !window.AlimamaCertCard) return;
    state.lastCertResult = certResult;
    const copied = await window.AlimamaCertCard.copyCertCardToClipboard(certResult, null);
    if (copied.copied) {
      showToast("已复制脱敏盖章核验截图（媒体ID已隐藏）");
    } else if (openModalOnFail) {
      openCertModal(certResult);
      showToast("浏览器当前非 HTTPS 或未授予图片剪贴板权限，请右键图片复制或点击下载 PNG");
    } else {
      showToast("浏览器限制图片写入剪贴板，请右键图片复制或点击下载 PNG");
    }
  }

  async function triggerCertAction(sourceType, opts = {}) {
    if (!window.AlimamaCertCard) {
      showToast("核验截图组件未加载，请刷新页面");
      return;
    }
    const sensitiveIds = collectMemberIds();
    let modelInput = null;
    if (sourceType === "lookup" && state.lastQueryData) {
      modelInput = {
        lookupPayload: state.lastQueryData,
        targetOrderNo: opts.orderNo || "",
        sensitiveIds
      };
    } else if (sourceType === "diag-item" && state.lastDiagnose?.results?.[Number(opts.idx)]) {
      modelInput = {
        diagItem: state.lastDiagnose.results[Number(opts.idx)],
        question: state.lastDiagnose.question,
        sensitiveIds
      };
    } else if (sourceType === "diag" && state.lastDiagnose) {
      modelInput = {
        diagnosePayload: state.lastDiagnose,
        sensitiveIds
      };
    }
    if (!modelInput) {
      showToast("暂无可生成核验图的诊断记录");
      return;
    }
    const certResult = window.AlimamaCertCard.renderCertCardToCanvas(modelInput);
    if (opts.previewOnly) {
      openCertModal(certResult);
    } else {
      await copyOrPreviewCert(certResult, { openModalOnFail: true });
    }
  }

  function bindEvents() {
    $("refreshStatusBtn").addEventListener("click", () => refreshStatus(true));
    $("remoteCheckAllBtn").addEventListener("click", async () => {
      $("remoteCheckAllBtn").disabled = true;
      try {
        const res = await fetch("/local/alimama/account-action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "check_all" })
        });
        const json = await res.json();
        if (!res.ok || json?.success === false) throw new Error(json?.message || "检测失败");
        await refreshStatus(true);
        showToast("已刷新全账号登录状态");
      } catch (err) {
        showToast(err.message);
      } finally {
        $("remoteCheckAllBtn").disabled = false;
      }
    });

    $("queryBtn").addEventListener("click", () => runQuery(false));
    $("queryRecentBtn").addEventListener("click", () => runQuery(true));
    $("diagBtn").addEventListener("click", runDiagnose);
    $("guardSampleBtn")?.addEventListener("click", async () => {
      try {
        const res = await fetch("/local/alimama/guard/sample-prefixes", { method: "POST" });
        const json = await res.json();
        state.guardStatus = json.status || state.guardStatus;
        renderBindGuardCard();
        const byP = json.addedByPlatform || {};
        showToast(`全平台特征采样完成：淘宝+${byP.taobao || 0} 抖音+${byP.douyin || 0} 京东+${byP.jd || 0} 拼多多+${byP.pdd || 0}`);
      } catch (err) {
        showToast(err.message);
      }
    });
    $("guardScanBtn")?.addEventListener("click", async () => {
      try {
        const res = await fetch("/local/alimama/guard/scan", { method: "POST" });
        const json = await res.json();
        state.guardStatus = json.status || state.guardStatus;
        renderBindGuardCard();
        showToast(`巡检完成，扫描 ${json.scannedContacts || 0} 个最近会话`);
      } catch (err) {
        showToast(err.message);
      }
    });
    $("guardClearCooldownBtn")?.addEventListener("click", async () => {
      try {
        const res = await fetch("/local/alimama/guard/clear-cooldown", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
        const json = await res.json();
        state.guardStatus = json.status || state.guardStatus;
        renderBindGuardCard();
        showToast("已清空 1 小时防刷屏冷却，可立即重测");
      } catch (err) {
        showToast(err.message);
      }
    });

    $("orderInput").addEventListener("input", () => {
      const nos = extractOrderNumbers($("orderInput").value);
      $("extractHint").textContent = nos.length ? `已识别 ${nos.length} 个单号: ${nos.slice(0, 3).join(", ")}` : "支持单个/多个订单号，或直接粘贴客户整段聊天记录";
    });

    $("presetChips").addEventListener("click", (ev) => {
      const chip = ev.target.closest("[data-question]");
      if (!chip) return;
      state.selectedQuestion = chip.dataset.question;
      $("diagQuestionInput").value = state.selectedQuestion;
      renderPresets();
    });

    $("openConfigModalBtn").addEventListener("click", () => {
      $("cfgLocalHelperUrl").value = state.status?.localHelperUrl || "http://127.0.0.1:18765";
      $("cfgBridgeKey").value = "";
      if ($("cfgPreferDockerToggle")) {
        $("cfgPreferDockerToggle").checked = state.status?.preferDockerLookup !== false;
      }
      if ($("cfgDockerKeepAliveToggle")) {
        $("cfgDockerKeepAliveToggle").checked = state.status?.dockerKeepAliveEnabled !== false;
      }
      if ($("cfgDockerKeepAliveInterval")) {
        $("cfgDockerKeepAliveInterval").value = state.status?.dockerKeepAliveIntervalMinutes || 9;
      }
      $("configModal").hidden = false;
    });
    $("configModal").addEventListener("click", (event) => {
      const fillBtn = event.target.closest("[data-cfg-fill-url]");
      if (fillBtn) {
        event.preventDefault();
        const input = $("cfgLocalHelperUrl");
        if (input) {
          input.value = fillBtn.dataset.cfgFillUrl || "";
          input.focus();
          if (typeof input.select === "function") input.select();
          showToast("已填入查单接口地址，点击保存生效");
        }
      }
    });
    if ($("cfgGenBridgeKeyBtn")) {
      $("cfgGenBridgeKeyBtn").addEventListener("click", async (event) => {
        event.preventDefault();
        const hex = Array.from({ length: 20 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
        const nextKey = `yc_${hex}`;
        const input = $("cfgBridgeKey");
        if (input) {
          input.value = nextKey;
          input.focus();
          if (typeof input.select === "function") input.select();
        }
        try {
          await navigator.clipboard.writeText(nextKey);
          showToast("已生成随机密钥并复制到剪贴板");
        } catch {
          showToast("已生成随机密钥，请手动复制保存");
        }
      });
    }
    if ($("cfgCopyBridgeKeyBtn")) {
      $("cfgCopyBridgeKeyBtn").addEventListener("click", async (event) => {
        event.preventDefault();
        const val = $("cfgBridgeKey")?.value?.trim() || "";
        if (!val) {
          showToast("密钥输入框为空，请先输入或生成随机密钥");
          return;
        }
        try {
          await navigator.clipboard.writeText(val);
          showToast("已复制当前密钥");
        } catch {
          showToast("复制失败，请手动全选复制");
        }
      });
    }
    $("closeConfigBtn").addEventListener("click", () => {
      $("configModal").hidden = true;
    });
    $("closeCertModalBtn").addEventListener("click", () => {
      $("certModal").hidden = true;
    });
    $("copyCertModalBtn").addEventListener("click", () => {
      if (state.lastCertResult) {
        copyOrPreviewCert(state.lastCertResult, { openModalOnFail: false });
      }
    });
    $("downloadCertModalBtn").addEventListener("click", () => {
      const res = state.lastCertResult;
      if (!res?.dataUrl) return;
      const a = document.createElement("a");
      a.href = res.dataUrl;
      a.download = `taobao-ai-diag-${res.model?.orderNo || "order"}-${res.model?.fileSuffix || Date.now()}.png`;
      a.click();
    });

    $("saveConfigBtn").addEventListener("click", async () => {
      try {
        const payload = {
          localHelperUrl: $("cfgLocalHelperUrl").value.trim(),
          ...(($("cfgPreferDockerToggle") ? { preferDockerLookup: $("cfgPreferDockerToggle").checked } : {})),
          ...(($("cfgDockerKeepAliveToggle") ? { dockerKeepAliveEnabled: $("cfgDockerKeepAliveToggle").checked } : {})),
          ...(($("cfgDockerKeepAliveInterval") ? { dockerKeepAliveIntervalMinutes: Number($("cfgDockerKeepAliveInterval").value || 9) } : {}))
        };
        const key = $("cfgBridgeKey").value.trim();
        if (key) payload.bridgeKey = key;
        const res = await fetch("/local/alimama/config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const json = await res.json();
        if (!res.ok || json?.success === false) throw new Error(json?.message || "保存失败");
        state.status = json;
        renderStatus();
        $("configModal").hidden = true;
        showToast("配置已保存");
      } catch (err) {
        showToast(err.message);
      }
    });

    $("addCloudAccountBtn").addEventListener("click", async () => {
      const label = $("cloudAccLabel").value.trim();
      const cookie = $("cloudAccCookie").value.trim();
      if (!cookie) {
        showToast("请先粘贴完整 Cookie");
        return;
      }
      try {
        const res = await fetch("/local/alimama/config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ upsertCloudAccount: { label: label || "容器账号", cookie } })
        });
        const json = await res.json();
        if (!res.ok || json?.success === false) throw new Error(json?.message || "添加失败");
        state.status = json;
        $("cloudAccLabel").value = "";
        $("cloudAccCookie").value = "";
        renderStatus();
        showToast("已添加容器兜底账号");
      } catch (err) {
        showToast(err.message);
      }
    });

    document.body.addEventListener("click", async (ev) => {
      const btn = ev.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;

      try {
        if (action === "check-account" && id) {
          await fetch("/local/alimama/account-action", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "check", accountId: id })
          });
          await refreshStatus(true);
          showToast("已触发单账号检测");
        } else if (action === "open-login" && id) {
          const res = await fetch("/local/alimama/account-action", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "open_login", accountId: id })
          });
          const json = await res.json();
          if (!res.ok || json?.success === false) throw new Error(json?.message || "唤起失败");
          showToast("已通知 Windows 助手弹出该账号登录/滑块窗口");
        } else if (action === "remove-cloud" && id) {
          const res = await fetch("/local/alimama/config", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ removeCloudAccountId: id })
          });
          state.status = await res.json();
          renderStatus();
          showToast("已删除兜底账号");
        } else if (action === "copy-no") {
          await navigator.clipboard.writeText(btn.dataset.no || "");
          showToast("已复制订单号");
        } else if (action === "copy-reply") {
          const o = state.lastOrders[Number(btn.dataset.idx)];
          if (o) {
            await navigator.clipboard.writeText(buildOrderReply(o));
            showToast("已复制客服解释话术");
          }
        } else if (action === "copy-text") {
          await navigator.clipboard.writeText(btn.dataset.text || "");
          showToast("已复制结论");
        } else if (action === "copy-lookup-plain") {
          const text = state.lastQueryData?.summary?.plainText || "";
          if (text) {
            await navigator.clipboard.writeText(text);
            showToast("已复制纯摘要（一行一单）");
          }
        } else if (action === "copy-lookup-detail") {
          const text = state.lastQueryData?.summary?.detailText || "";
          if (text) {
            await navigator.clipboard.writeText(text);
            showToast("已复制带商品名摘要");
          }
        } else if (action === "copy-diag-plain") {
          const text = state.lastDiagnose?.summary?.plainText || "";
          if (text) {
            await navigator.clipboard.writeText(text);
            showToast("已复制诊断摘要");
          }
        } else if (action === "copy-lookup-cert") {
          await triggerCertAction("lookup", {});
        } else if (action === "preview-lookup-cert") {
          await triggerCertAction("lookup", { previewOnly: true });
        } else if (action === "copy-lookup-line-cert") {
          await triggerCertAction("lookup", { orderNo: btn.dataset.orderNo || "" });
        } else if (action === "copy-diag-cert") {
          await triggerCertAction("diag", {});
        } else if (action === "preview-diag-cert") {
          await triggerCertAction("diag", { previewOnly: true });
        } else if (action === "copy-diag-item-cert") {
          await triggerCertAction("diag-item", { idx: btn.dataset.idx });
        } else if (action === "preview-diag-item-cert") {
          await triggerCertAction("diag-item", { idx: btn.dataset.idx, previewOnly: true });
        } else if (action === "guard-retry") {
          const res = await fetch("/local/alimama/guard/retry", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contactId: btn.dataset.contactId || "",
              contactName: btn.dataset.contactName || "",
              orderNo: btn.dataset.orderNo || ""
            })
          });
          const json = await res.json();
          if (!res.ok || json?.success === false) throw new Error(json?.message || "重发失败");
          if (json.status) state.guardStatus = json.status;
          renderBindGuardCard();
          showToast(`已重发核验图：${json.imageUrl || ""}`);
        } else if (action === "fill-diag") {
          $("diagOrderInput").value = btn.dataset.no || "";
          showToast("已填入待诊断订单号");
        }
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  function subscribeLiveStatus() {
    if (typeof EventSource === "undefined") return;
    try {
      const es = new EventSource("/local/events?accountId=0&clientId=alimama-console");
      es.addEventListener("alimama_status", (ev) => {
        try {
          state.status = JSON.parse(ev.data);
          renderStatus();
        } catch {
          // Ignore malformed event data.
        }
      });
      es.addEventListener("alimama_guard_event", (ev) => {
        try {
          const payload = JSON.parse(ev.data);
          if (payload?.status) {
            state.guardStatus = payload.status;
            renderBindGuardCard();
          }
          if (payload?.type === "bind_guard_sent") {
            showToast(`闭环已发送核验图：${payload.contactName || ""} (${payload.orderNo || ""})`);
          }
        } catch {
          // Ignore malformed event data.
        }
      });
      es.addEventListener("alimama_render_cert_request", async (ev) => {
        try {
          const reqData = JSON.parse(ev.data);
          if (!reqData?.renderTaskId || !window.AlimamaCertCard?.renderCertCardToCanvas) return;
          const rendered = window.AlimamaCertCard.renderCertCardToCanvas(reqData.payload || {}, {
            scale: reqData.payload?.scale || 2.5,
            mimeType: reqData.payload?.mimeType || "image/jpeg",
            quality: reqData.payload?.quality || 0.92
          });
          await fetch("/local/alimama/guard/render-callback", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              renderTaskId: reqData.renderTaskId,
              ok: true,
              dataUrl: rendered.dataUrl,
              mimeType: rendered.mimeType || "image/jpeg",
              model: rendered.model
            })
          });
        } catch {
          // Ignore transient fallback render errors.
        }
      });
    } catch {
      // Ignore EventSource failures in restricted environments.
    }
  }

  bindEvents();
  refreshStatus(true);
  subscribeLiveStatus();
})();
