(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const state = {
    helper: null,
    activeTab: "query",
    selectedQuestion: "订单丢单原因查询",
    lastOrders: [],
    lastQueryMeta: null,
    lastDiagnose: null,
    lastCertResult: null,
    uplinkDrafts: []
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
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.hidden = true;
    }, 3200);
  }

  function extractOrderNumbersClient(text) {
    const stripped = String(text || "").replace(/https?:\/\/[^\s<>"'`]+/gi, " ");
    const matches = stripped.match(/(?<!\d)\d{15,22}(?!\d)/g) || [];
    const seen = new Set();
    return matches.filter((m) => !/^1[3-9]\d{9}$/.test(m) && !seen.has(m) && seen.add(m));
  }

  function formatShortTime(iso) {
    if (!iso) return "--";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "--";
    return d.toLocaleTimeString("zh-CN", { hour12: false });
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

  function renderHeader() {
    const h = state.helper;
    if (!h) return;
    const apiBadge = $("localApiBadge");
    if (h.actualLocalPort) {
      apiBadge.textContent = `本地 API 127.0.0.1:${h.actualLocalPort}`;
      apiBadge.className = "status-pill is-ok";
    } else {
      apiBadge.textContent = `本地 API 失败: ${h.localServerError || "未监听"}`;
      apiBadge.className = "status-pill is-danger";
    }

    const uplinks = h.uplinkTargets || [];
    const enabledUplinks = uplinks.filter((u) => u.enabled);
    const connectedCount = enabledUplinks.filter((u) => u.streamConnected).length;
    const uplinkBadge = $("uplinkSummaryBadge");
    if (!enabledUplinks.length) {
      uplinkBadge.textContent = "未启用容器上报";
      uplinkBadge.className = "status-pill";
    } else if (connectedCount === enabledUplinks.length) {
      uplinkBadge.textContent = `已实时联动 ${connectedCount} 个悠聊/容器`;
      uplinkBadge.className = "status-pill is-ok";
    } else {
      uplinkBadge.textContent = `上报在线 ${connectedCount}/${enabledUplinks.length}`;
      uplinkBadge.className = "status-pill is-warn";
    }

    $("accountCountBadge").textContent = String((h.accounts || []).length);
    $("keepAliveToggle").checked = h.keepAliveEnabled !== false;
    $("keepAliveMeta").textContent = h.keepAliveEnabled !== false ? `每 ${h.keepAliveIntervalMinutes || 10} 分钟` : "已暂停";

    const port = h.actualLocalPort || h.localPort || 18765;
    $("apiDocsPre").textContent = [
      `GET  http://127.0.0.1:${port}/api/health          # 健康检查`,
      `GET  http://127.0.0.1:${port}/api/accounts        # 全部联盟账号登录状态`,
      `POST http://127.0.0.1:${port}/api/accounts/check  # 触发全账号保活检测`,
      `POST http://127.0.0.1:${port}/api/orders/query    # 并发查单 { "orderNo": "..." } 或 { "text": "聊天文本" }`,
      `POST http://127.0.0.1:${port}/api/orders/diagnose # 并发调用官方助手 { "orderNo": "...", "question": "订单丢单原因查询" }`
    ].join("\n");
  }

  function renderAccountList() {
    const listEl = $("accountList");
    const accounts = state.helper?.accounts || [];
    if (!accounts.length) {
      listEl.innerHTML = `<div class="empty-box">暂无淘宝联盟账号。<br/>点击右上角“+ 添加账号”保存账密，然后点击“打开登录”手动完成滑块即可。</div>`;
      return;
    }

    listEl.innerHTML = accounts.map((acc) => {
      const cardClass = acc.status === "needs_slider"
        ? "is-slider"
        : acc.status === "expired"
          ? "is-expired"
          : "";
      const avatarHtml = acc.avatar
        ? `<img class="acc-avatar" src="${escapeHtml(acc.avatar)}" alt="" />`
        : `<div class="acc-avatar">${escapeHtml((acc.label || "盟").slice(0, 1))}</div>`;
      const nickLine = acc.mmNick
        ? `${acc.mmNick} (ID: ${acc.memberId || "--"})`
        : (acc.loginIdMask ? `账号: ${acc.loginIdMask}` : "尚未登录");
      const openBtnLabel = acc.status === "needs_slider"
        ? "打开窗口过滑块"
        : acc.status === "online"
          ? "打开后台窗口"
          : "打开登录窗口";

      return `
        <article class="account-card ${cardClass}" data-account-id="${escapeHtml(acc.id)}">
          <div class="account-top">
            ${avatarHtml}
            <div class="acc-meta">
              <div class="acc-title">${escapeHtml(acc.label)}</div>
              <div class="acc-sub">${escapeHtml(nickLine)} · 保活 ${escapeHtml(formatShortTime(acc.lastKeepAliveAt))}</div>
            </div>
            <span class="acc-badge is-${escapeHtml(acc.status)}">${escapeHtml(acc.statusText)}</span>
          </div>
          ${acc.lastError ? `<div class="muted-text">${escapeHtml(acc.lastError)}</div>` : ""}
          <div class="acc-actions">
            <button class="btn btn-sm ${acc.status === "needs_slider" || acc.status === "expired" ? "btn-accent" : "btn-ghost"}" type="button" data-action="open-login" data-id="${escapeHtml(acc.id)}">${openBtnLabel}</button>
            <button class="btn btn-sm btn-ghost" type="button" data-action="check-account" data-id="${escapeHtml(acc.id)}">检测</button>
            <button class="btn btn-sm btn-ghost" type="button" data-action="edit-account" data-id="${escapeHtml(acc.id)}">编辑</button>
            <button class="btn btn-sm btn-ghost" type="button" data-action="toggle-account" data-id="${escapeHtml(acc.id)}" data-enabled="${acc.enabled ? "1" : "0"}">${acc.enabled ? "停用" : "启用"}</button>
            <button class="btn btn-sm btn-danger" type="button" data-action="delete-account" data-id="${escapeHtml(acc.id)}">删除</button>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderPresetChips() {
    const questions = state.helper?.presetQuestions || [
      { prompt: "订单丢单原因查询" },
      { prompt: "订单无补贴原因" },
      { prompt: "订单佣金差异原因" },
      { prompt: "订单发钱时间查询" },
      { prompt: "订单补贴变低原因" }
    ];
    $("presetQuestionChips").innerHTML = questions.map((q) => `
      <button type="button" class="chip-btn ${state.selectedQuestion === q.prompt ? "is-active" : ""}" data-question="${escapeHtml(q.prompt)}">${escapeHtml(q.prompt)}</button>
    `).join("");
  }

  function renderOrderResults() {
    const summaryEl = $("queryAccountSummary");
    const listEl = $("orderResults");
    const meta = state.lastQueryMeta;
    if (meta && Array.isArray(meta.perAccount)) {
      summaryEl.innerHTML = meta.perAccount.map((item) => `
        <div class="summary-chip ${item.hitCount > 0 ? "is-hit" : ""}">
          <strong>${escapeHtml(item.label || item.mmNick || item.accountId)}</strong>
          <span>${item.status === "online" ? `命中 ${item.hitCount} 条 · ${item.durationMs}ms` : escapeHtml(item.error || item.status)}</span>
          ${item.status === "needs_slider" || item.status === "expired"
            ? `<button class="btn btn-sm btn-accent" type="button" data-action="open-login" data-id="${escapeHtml(item.accountId)}">处理验证</button>`
            : ""}
        </div>
      `).join("");
    } else {
      summaryEl.innerHTML = "";
    }

    const orders = state.lastOrders || [];
    if (!meta) return;

    const summary = meta.summary;
    let summaryHtml = "";
    if (summary && Array.isArray(summary.lines) && summary.lines.length) {
      const hasLostLines = Boolean(summary.diagnosedCount || summary.noRelationCount || summary.invalidCount);
      summaryHtml = `
        <div class="card summary-brief-card">
          <div class="order-head">
            <div class="order-tags">
              <strong>查单结果摘要（一行一单 · 共 ${summary.totalLines} 笔）</strong>
              <span class="tag is-ok">已有 ${summary.foundCount || 0}</span>
              ${summary.diagnosedCount ? `<span class="tag is-warn">已查明原因 ${summary.diagnosedCount}</span>` : ""}
              ${summary.invalidCount ? `<span class="tag is-danger">已失效/维权 ${summary.invalidCount}</span>` : ""}
              ${summary.noRelationCount ? `<span class="tag">无关系 ${summary.noRelationCount}</span>` : ""}
            </div>
            <div class="btn-row">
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
                <div class="summary-line-row ${cls}">
                  <span class="summary-line-text">${escapeHtml(line.plainLine)}</span>
                  <div class="btn-row" style="align-items:center;">
                    ${line.accountLabel ? `<span class="tag is-account">${escapeHtml(line.accountLabel)}</span>` : ""}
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
      listEl.innerHTML = summaryHtml || `<div class="empty-box">未在已在线的淘宝联盟账号中检索到匹配订单。可切换到“官方 AI 查单助手诊断”排查丢单原因。</div>`;
      return;
    }

    listEl.innerHTML = summaryHtml + orders.map((o, idx) => {
      const statusTagClass = Number(o.refundTag) === 1 || Number(o.tkStatus) === 13
        ? "is-danger"
        : Number(o.tkStatus) === 3 || Number(o.tkStatus) === 14
          ? "is-ok"
          : "is-warn";
      const thumb = o.imageUrl
        ? `<img class="order-thumb" src="${escapeHtml(o.imageUrl)}" alt="" />`
        : `<div class="order-thumb">淘</div>`;
      return `
        <article class="order-card">
          ${thumb}
          <div>
            <div class="order-head">
              <div class="order-tags">
                <span class="tag is-account">${escapeHtml(o.accountLabel || o.mmNick || "未知账号")}</span>
                <span class="tag ${statusTagClass}">${escapeHtml(o.status || "未知状态")}</span>
                <span class="tag">${escapeHtml(o.platformName || "淘宝")}</span>
                ${o.siteName ? `<span class="tag">${escapeHtml(o.siteName)} / ${escapeHtml(o.adzoneName || "")}</span>` : ""}
              </div>
              <span class="muted-text">单号: <b>${escapeHtml(o.orderNo)}</b></span>
            </div>
            <div class="order-title">${escapeHtml(o.title || "无商品标题")}</div>
            <div class="order-meta-grid">
              <span>实付：<b>¥${Number(o.amount || 0).toFixed(2)}</b></span>
              <span>预估佣金：<b>¥${Number(o.income || 0).toFixed(2)}</b> (${Number(o.commissionRate || 0)}%)</span>
              <span>结算佣金：<b>¥${Number(o.settledFee || 0).toFixed(2)}</b></span>
              <span>补贴：<b>¥${Number(o.subsidyFee || 0).toFixed(2)}</b></span>
              <span>店铺：${escapeHtml(o.shopTitle || "--")}</span>
              <span>付款时间：${escapeHtml(o.paidAt || o.createdAt || "--")}</span>
            </div>
            <div class="order-foot">
              <span class="muted-text">${escapeHtml(o.marketingType || o.flowSource || "")}</span>
              <div class="btn-row">
                <button class="btn btn-sm btn-ghost" type="button" data-action="copy-order-no" data-order-no="${escapeHtml(o.orderNo)}">复制单号</button>
                <button class="btn btn-sm btn-ghost" type="button" data-action="copy-order-reply" data-idx="${idx}">复制客服话术</button>
                <button class="btn btn-sm btn-accent" type="button" data-action="goto-diagnose" data-order-no="${escapeHtml(o.orderNo)}">官方查单诊断</button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderDiagnoseResults() {
    const el = $("diagnoseResults");
    const data = state.lastDiagnose;
    if (!data) return;
    const results = data.results || [];
    if (!results.length) {
      el.innerHTML = `<div class="empty-box">没有返回诊断结果。</div>`;
      return;
    }

    const summary = data.summary;
    let summaryHtml = "";
    if (summary && Array.isArray(summary.lines) && summary.lines.length) {
      summaryHtml = `
        <div class="card summary-brief-card">
          <div class="order-head">
            <div class="order-tags">
              <strong>诊断核心摘要（一行一单）</strong>
              <span class="tag ${summary.hasUsefulReason ? "is-ok" : "is-warn"}">${summary.hasUsefulReason ? "已筛出有效原因" : "全部账号均无推广关系"}</span>
            </div>
            <div class="btn-row">
              <button class="btn btn-sm btn-accent" type="button" data-action="copy-diag-cert">复制核验截图（隐藏媒体ID）</button>
              <button class="btn btn-sm btn-ghost" type="button" data-action="preview-diag-cert">预览核验图</button>
              ${summary.plainText ? `<button class="btn btn-sm btn-primary" type="button" data-action="copy-diag-plain">复制纯摘要（发给用户）</button>` : ""}
            </div>
          </div>
          <div class="summary-lines">
            ${summary.lines.map((line) => `
              <div class="summary-line-row ${line.state === "diagnosed" ? "is-reason" : "is-empty"}">
                <span class="summary-line-text">${escapeHtml(line.plainLine)}</span>
                ${line.accountLabel ? `<span class="tag is-account">${escapeHtml(line.accountLabel)}</span>` : ""}
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }

    el.innerHTML = summaryHtml + results.map((item, idx) => `
      <article class="diag-card ${item.hasRelation ? "is-hit" : "is-muted"}">
        <div class="order-head">
          <div class="order-tags">
            <span class="tag is-account">${escapeHtml(item.label || item.mmNick || item.accountId)}</span>
            <span class="tag ${item.hasRelation ? "is-ok" : (item.error ? "is-danger" : "")}">${item.hasRelation ? "归属命中 / 有诊断结果" : (item.error ? "异常" : "无推广关系")}</span>
            <span class="muted-text">${item.durationMs || 0}ms</span>
          </div>
          <div class="btn-row">
            ${!item.error && (item.conclusion || item.rawText) ? `<button class="btn btn-sm btn-ghost" type="button" data-action="copy-diag-item-cert" data-idx="${idx}">复制核验图</button>` : ""}
            ${!item.error && (item.conclusion || item.rawText) ? `<button class="btn btn-sm btn-ghost" type="button" data-action="preview-diag-item-cert" data-idx="${idx}">预览</button>` : ""}
            ${item.conclusion ? `<button class="btn btn-sm btn-ghost" type="button" data-action="copy-text" data-text="${escapeHtml(item.conclusion)}">复制结论</button>` : ""}
            ${item.status === "needs_slider" || item.status === "expired"
              ? `<button class="btn btn-sm btn-accent" type="button" data-action="open-login" data-id="${escapeHtml(item.accountId)}">处理验证</button>`
              : ""}
          </div>
        </div>
        <div class="diag-body">${escapeHtml(item.error || item.conclusion || item.rawText || "无返回内容")}</div>
      </article>
    `).join("");
  }

  function renderSettings() {
    const h = state.helper;
    if (!h) return;
    $("settingMachineName").value = h.machineName || "";
    $("settingLocalPort").value = h.localPort || 18765;
    $("settingKeepAliveInterval").value = h.keepAliveIntervalMinutes || 10;
    if ($("settingSyncAuthToUplink")) {
      $("settingSyncAuthToUplink").checked = h.syncAuthToUplink !== false;
    }
    $("settingCloseToTray").checked = h.closeToTray !== false;

    if (!state.uplinkDrafts.length && Array.isArray(h.uplinkTargets)) {
      state.uplinkDrafts = h.uplinkTargets.map((u) => ({
        id: u.id,
        label: u.label,
        url: u.url,
        bridgeKey: "",
        enabled: u.enabled !== false,
        streamConnected: u.streamConnected,
        lastError: u.lastError
      }));
    }
    renderUplinkRows();
  }

  function renderUplinkRows() {
    const listEl = $("uplinkList");
    const liveMap = new Map((state.helper?.uplinkTargets || []).map((u) => [u.id, u]));
    if (!state.uplinkDrafts.length) {
      listEl.innerHTML = `<div class="empty-box">暂未添加上报节点，点击上方按钮添加。</div>`;
      return;
    }
    listEl.innerHTML = state.uplinkDrafts.map((item, idx) => {
      const live = liveMap.get(item.id);
      const statusText = !item.enabled
        ? "已停用"
        : live?.streamConnected
          ? "实时在线"
          : (live?.lastError || "连接中...");
      const statusCls = live?.streamConnected ? "is-online" : (item.enabled ? "is-needs_slider" : "is-disabled");
      return `
        <div class="uplink-row" data-uplink-idx="${idx}">
          <input type="checkbox" data-uplink-field="enabled" ${item.enabled ? "checked" : ""} />
          <input type="text" data-uplink-field="label" value="${escapeHtml(item.label)}" placeholder="节点名称" />
          <input type="text" data-uplink-field="url" value="${escapeHtml(item.url)}" placeholder="http://192.168.9.83:5177" />
          <input type="password" data-uplink-field="bridgeKey" value="${escapeHtml(item.bridgeKey || "")}" placeholder="${live?.bridgeKeyConfigured ? "已设密钥(留空不变)" : "可选桥接密钥"}" />
          <span class="acc-badge ${statusCls}">${escapeHtml(statusText)}</span>
          <button class="btn btn-sm btn-danger" type="button" data-action="remove-uplink" data-idx="${idx}">删除</button>
        </div>
      `;
    }).join("");
  }

  function openAccountModal(account = null) {
    $("accountModalTitle").textContent = account ? "编辑淘宝联盟账号" : "添加淘宝联盟账号";
    $("editAccountId").value = account?.id || "";
    $("editAccountLabel").value = account?.label || "";
    $("editAccountLoginId").value = account?.loginId || "";
    $("editAccountPassword").value = "";
    $("accountModal").hidden = false;
  }

  function closeAccountModal() {
    $("accountModal").hidden = true;
  }

  function closeCertPreviewModal() {
    $("certPreviewModal").hidden = true;
  }

  function collectAccountMemberIds() {
    return (state.helper?.accounts || []).map((a) => a.memberId).filter(Boolean);
  }

  function openCertPreview(certResult) {
    if (!certResult?.dataUrl) return;
    state.lastCertResult = certResult;
    $("certPreviewTitle").textContent = `淘宝 AI 订单诊断（${certResult.model?.orderNo || ""}）`;
    $("certPreviewImg").src = certResult.dataUrl;
    $("certPreviewModal").hidden = false;
  }

  async function copyCertImageResult(certResult, { openModalOnFail = true } = {}) {
    if (!certResult || !window.AlimamaCertCard) return;
    state.lastCertResult = certResult;
    const nativeCopy = typeof window.AlimamaHelper?.copyImageDataUrl === "function"
      ? (dataUrl) => window.AlimamaHelper.copyImageDataUrl(dataUrl)
      : null;
    const copied = await window.AlimamaCertCard.copyCertCardToClipboard(certResult, nativeCopy);
    if (copied.copied) {
      showToast("已复制脱敏盖章核验截图（媒体ID已隐藏），可直接 Ctrl+V 发送给客户");
    } else if (openModalOnFail) {
      openCertPreview(certResult);
      showToast("已生成核验截图，请点击下方下载或在图片上右键复制");
    } else {
      showToast("剪贴板写入受限，请点击下载 PNG 图片");
    }
  }

  async function handleCertAction(sourceType, opts = {}) {
    if (!window.AlimamaCertCard) {
      showToast("核验卡组件未就绪，请按 Ctrl+R 刷新界面");
      return;
    }
    const sensitiveIds = collectAccountMemberIds();
    let modelInput = null;
    if (sourceType === "lookup" && state.lastQueryMeta) {
      modelInput = {
        lookupPayload: state.lastQueryMeta,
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
      showToast("当前没有可生成核验截图的诊断数据");
      return;
    }
    const certResult = window.AlimamaCertCard.renderCertCardToCanvas(modelInput);
    if (opts.previewOnly) {
      openCertPreview(certResult);
    } else {
      await copyCertImageResult(certResult, { openModalOnFail: true });
    }
  }

  async function runQuery(recentMode = false) {
    const rawText = $("orderQueryInput").value.trim();
    const orderNos = recentMode ? [] : extractOrderNumbersClient(rawText);
    if (!recentMode && !orderNos.length) {
      showToast("未识别到有效的 15-22 位淘宝订单号，请检查输入或点击“拉取近7天全部订单”");
      return;
    }
    const btn = recentMode ? $("queryRecentBtn") : $("queryOrdersBtn");
    btn.disabled = true;
    try {
      const params = {
        orderNos,
        queryType: Number($("queryTimeType").value || 2),
        tkStatus: $("queryTkStatus").value,
        daysBack: recentMode ? 7 : 364,
        includeDiagnosis: !recentMode && ($("autoDiagnoseToggle")?.checked !== false)
      };
      if ($("queryStartDate").value) params.startTime = $("queryStartDate").value;
      if ($("queryEndDate").value) params.endTime = $("queryEndDate").value;
      const res = await window.AlimamaHelper.queryOrders(params);
      state.lastOrders = res.orders || [];
      state.lastQueryMeta = res;
      renderOrderResults();
      showToast(`跨账号查询完成：命中 ${state.lastOrders.length} 条订单`);
    } catch (err) {
      showToast(`查单失败：${err.message}`);
    } finally {
      btn.disabled = false;
    }
  }

  async function runDiagnose() {
    const orderNo = extractOrderNumbersClient($("diagnoseOrderInput").value)[0] || $("diagnoseOrderInput").value.trim();
    const question = $("diagnoseQuestionInput").value.trim() || state.selectedQuestion;
    if (!orderNo) {
      showToast("请输入要诊断的淘宝订单号");
      return;
    }
    const btn = $("runDiagnoseBtn");
    btn.disabled = true;
    try {
      const res = await window.AlimamaHelper.diagnoseOrder({ orderNo, question });
      state.lastDiagnose = res;
      renderDiagnoseResults();
      showToast("官方 AI 查单助手诊断完成");
    } catch (err) {
      showToast(`诊断失败：${err.message}`);
    } finally {
      btn.disabled = false;
    }
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
        document.querySelectorAll(".tab-pane").forEach((p) => p.classList.toggle("is-active", p.id === `tab-${state.activeTab}`));
      });
    });

    $("orderQueryInput").addEventListener("input", () => {
      const nos = extractOrderNumbersClient($("orderQueryInput").value);
      $("extractedPreview").textContent = nos.length ? `已识别 ${nos.length} 个单号: ${nos.slice(0, 3).join(", ")}${nos.length > 3 ? "..." : ""}` : "";
    });

    $("addAccountBtn").addEventListener("click", () => openAccountModal(null));
    $("closeAccountModalBtn").addEventListener("click", closeAccountModal);
    $("cancelAccountModalBtn").addEventListener("click", closeAccountModal);
    $("closeCertPreviewBtn").addEventListener("click", closeCertPreviewModal);
    $("copyCertFromModalBtn").addEventListener("click", () => {
      if (state.lastCertResult) {
        copyCertImageResult(state.lastCertResult, { openModalOnFail: false });
      }
    });
    $("downloadCertBtn").addEventListener("click", () => {
      const res = state.lastCertResult;
      if (!res?.dataUrl) return;
      const a = document.createElement("a");
      a.href = res.dataUrl;
      a.download = `taobao-ai-diag-${res.model?.orderNo || "order"}-${res.model?.fileSuffix || Date.now()}.png`;
      a.click();
    });

    $("saveAccountBtn").addEventListener("click", async () => {
      const payload = {
        id: $("editAccountId").value.trim(),
        label: $("editAccountLabel").value.trim(),
        loginId: $("editAccountLoginId").value.trim(),
        password: $("editAccountPassword").value
      };
      if (!payload.label && !payload.loginId) {
        showToast("请至少填写备注名或淘宝登录账号");
        return;
      }
      const res = await window.AlimamaHelper.saveAccount(payload);
      state.helper = res.state;
      renderHeader();
      renderAccountList();
      closeAccountModal();
      showToast("账号已保存（密码已本地加密）");
    });

    $("checkAllBtn").addEventListener("click", async () => {
      $("checkAllBtn").disabled = true;
      try {
        const res = await window.AlimamaHelper.checkAllAccounts();
        state.helper = res.state;
        renderHeader();
        renderAccountList();
        showToast("全账号保活检测完成");
      } finally {
        $("checkAllBtn").disabled = false;
      }
    });

    $("keepAliveToggle").addEventListener("change", async (ev) => {
      const res = await window.AlimamaHelper.saveSettings({ keepAliveEnabled: ev.target.checked });
      state.helper = res.state;
      renderHeader();
    });

    $("queryOrdersBtn").addEventListener("click", () => runQuery(false));
    $("queryRecentBtn").addEventListener("click", () => runQuery(true));
    $("runDiagnoseBtn").addEventListener("click", runDiagnose);

    $("presetQuestionChips").addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-question]");
      if (!btn) return;
      state.selectedQuestion = btn.dataset.question;
      $("diagnoseQuestionInput").value = state.selectedQuestion;
      renderPresetChips();
    });

    const addUplink = (label, url) => {
      state.uplinkDrafts.push({
        id: `uplink-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 6)}`,
        label,
        url,
        bridgeKey: "",
        enabled: true
      });
      renderUplinkRows();
    };
    $("addPresetLocalBtn").addEventListener("click", () => addUplink("本机悠聊 5177", "http://127.0.0.1:5177"));
    $("addPresetFnosBtn").addEventListener("click", () => addUplink("飞牛 Docker 5177", "http://192.168.9.83:5177"));
    $("addPresetPublicBtn").addEventListener("click", () => addUplink("公网工作台", "https://yzkf.444s.cn:8001"));
    $("addUplinkBtn").addEventListener("click", () => addUplink("自定义工作台", "http://"));

    $("uplinkList").addEventListener("input", (ev) => {
      const row = ev.target.closest("[data-uplink-idx]");
      if (!row) return;
      const idx = Number(row.dataset.uplinkIdx);
      const field = ev.target.dataset.uplinkField;
      if (!field || !state.uplinkDrafts[idx]) return;
      state.uplinkDrafts[idx][field] = ev.target.type === "checkbox" ? ev.target.checked : ev.target.value;
    });

    $("uplinkList").addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-action='remove-uplink']");
      if (!btn) return;
      state.uplinkDrafts.splice(Number(btn.dataset.idx), 1);
      renderUplinkRows();
    });

    $("saveSettingsBtn").addEventListener("click", async () => {
      const existingMap = new Map((state.helper?.uplinkTargets || []).map((u) => [u.id, u]));
      const uplinkTargets = state.uplinkDrafts.map((d) => ({
        id: d.id,
        label: d.label,
        url: d.url,
        bridgeKey: d.bridgeKey || (existingMap.get(d.id)?.bridgeKey || ""),
        enabled: d.enabled
      }));
      const res = await window.AlimamaHelper.saveSettings({
        machineName: $("settingMachineName").value.trim(),
        localPort: Number($("settingLocalPort").value || 18765),
        keepAliveIntervalMinutes: Number($("settingKeepAliveInterval").value || 10),
        syncAuthToUplink: $("settingSyncAuthToUplink") ? $("settingSyncAuthToUplink").checked : true,
        closeToTray: $("settingCloseToTray").checked,
        uplinkTargets
      });
      state.helper = res.state;
      state.uplinkDrafts = [];
      renderHeader();
      renderSettings();
      showToast("联动与保活设置已保存");
    });

    $("syncAuthNowBtn")?.addEventListener("click", async () => {
      const btn = $("syncAuthNowBtn");
      btn.disabled = true;
      try {
        const res = await window.AlimamaHelper.syncAuthNow();
        state.helper = res.state || state.helper;
        showToast(`授权同步完成：${res.syncedAccounts || 0} 个在线账号已推送到 ${res.okTargets || 0}/${res.targets || 0} 个容器节点`);
      } catch (err) {
        showToast(`同步失败：${err.message}`);
      } finally {
        btn.disabled = false;
      }
    });

    $("reconnectUplinksBtn").addEventListener("click", async () => {
      const res = await window.AlimamaHelper.reconnectUplinks();
      state.helper = res.state;
      renderHeader();
      renderUplinkRows();
      showToast("已触发重新连接全部上报节点");
    });

    document.body.addEventListener("click", async (ev) => {
      const btn = ev.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;

      if (action === "open-login" && id) {
        await window.AlimamaHelper.openAccountWindow(id, {});
      } else if (action === "check-account" && id) {
        await window.AlimamaHelper.checkAccount(id);
        showToast("已刷新账号登录状态");
      } else if (action === "edit-account" && id) {
        const acc = (state.helper?.accounts || []).find((a) => a.id === id);
        if (acc) openAccountModal(acc);
      } else if (action === "toggle-account" && id) {
        const nextEnabled = btn.dataset.enabled !== "1";
        const res = await window.AlimamaHelper.toggleAccount(id, nextEnabled);
        state.helper = res.state;
        renderHeader();
        renderAccountList();
      } else if (action === "delete-account" && id) {
        const res = await window.AlimamaHelper.deleteAccount(id);
        state.helper = res.state;
        renderHeader();
        renderAccountList();
        showToast("账号已移除");
      } else if (action === "copy-order-no") {
        await navigator.clipboard.writeText(btn.dataset.orderNo || "");
        showToast("已复制订单号");
      } else if (action === "copy-order-reply") {
        const order = state.lastOrders[Number(btn.dataset.idx)];
        if (order) {
          await navigator.clipboard.writeText(buildOrderReply(order));
          showToast("已复制客服解释话术");
        }
      } else if (action === "copy-text") {
        await navigator.clipboard.writeText(btn.dataset.text || "");
        showToast("已复制诊断结论");
      } else if (action === "copy-lookup-plain") {
        const text = state.lastQueryMeta?.summary?.plainText || "";
        if (text) {
          await navigator.clipboard.writeText(text);
          showToast("已复制纯摘要（一行一单）");
        }
      } else if (action === "copy-lookup-detail") {
        const text = state.lastQueryMeta?.summary?.detailText || "";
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
        await handleCertAction("lookup", {});
      } else if (action === "preview-lookup-cert") {
        await handleCertAction("lookup", { previewOnly: true });
      } else if (action === "copy-lookup-line-cert") {
        await handleCertAction("lookup", { orderNo: btn.dataset.orderNo || "" });
      } else if (action === "copy-diag-cert") {
        await handleCertAction("diag", {});
      } else if (action === "preview-diag-cert") {
        await handleCertAction("diag", { previewOnly: true });
      } else if (action === "copy-diag-item-cert") {
        await handleCertAction("diag-item", { idx: btn.dataset.idx });
      } else if (action === "preview-diag-item-cert") {
        await handleCertAction("diag-item", { idx: btn.dataset.idx, previewOnly: true });
      } else if (action === "goto-diagnose") {
        $("diagnoseOrderInput").value = btn.dataset.orderNo || "";
        document.querySelector(".tab-btn[data-tab='diagnose']")?.click();
      }
    });
  }

  async function init() {
    bindEvents();
    renderPresetChips();
    if (!window.AlimamaHelper) return;
    state.helper = await window.AlimamaHelper.getState();
    renderHeader();
    renderAccountList();
    renderSettings();
    window.AlimamaHelper.onStateChanged((next) => {
      state.helper = next;
      renderHeader();
      renderAccountList();
      if (state.activeTab === "settings") renderUplinkRows();
    });
  }

  init();
})();
