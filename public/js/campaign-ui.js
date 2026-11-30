(function (root) {
  function isGlobalEnabled(campaignData) {
    return Boolean(campaignData?.settings?.globalEnabled === true);
  }

  function formatMatchProvenance(evidence = {}) {
    const by = String(evidence?.matchedBy || "");
    if (by === "orderNo") return "订单号精确匹配";
    if (by === "title") return "商品标题匹配";
    if (by === "amount") return "金额+时间匹配";
    return "规则命中";
  }

  function getStatusMeta(status) {
    const map = {
      pending: { label: "待确认", className: "warn" },
      pending_review: { label: "待 AI 复核", className: "warn" },
      low_confidence: { label: "证据不足", className: "muted" },
      dismissed: { label: "AI 已排除", className: "muted" },
      resolved: { label: "已人工解释", className: "ok" },
      sent: { label: "已通知", className: "ok" },
      ignored: { label: "已忽略", className: "muted" },
      send_error: { label: "发送失败", className: "danger" }
    };
    return map[String(status || "")] || { label: String(status || "未知"), className: "muted" };
  }

  function filterFindingsByStatus(findings = [], statusFilter = "actionable") {
    const list = Array.isArray(findings) ? findings : [];
    if (statusFilter === "all") return list;
    if (statusFilter === "actionable") {
      return list.filter((f) => ["pending", "pending_review", "low_confidence", "send_error"].includes(f.status));
    }
    if (statusFilter === "sent") {
      return list.filter((f) => f.status === "sent");
    }
    if (statusFilter === "resolved") {
      return list.filter((f) => f.status === "resolved");
    }
    if (statusFilter === "dismissed") {
      return list.filter((f) => f.status === "dismissed" || f.status === "ignored");
    }
    return list;
  }

  function renderPanel(options = {}) {
    const {
      data,
      loading = false,
      scanning = false,
      saving = false,
      statusFilter = "actionable",
      configOpen = false,
      activeContactId = "",
      aiModels = ["gpt-6-luna", "gpt-5.4-mini", "gpt-4.1"],
      escapeHtml = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
      formatMoney = (v) => Number(v || 0).toFixed(2),
      formatShortDateTime = (v) => String(v || "").slice(5, 16).replace("T", " ")
    } = options;

    if (loading && !data) {
      return '<div class="panel-empty">正在读取大促巡检配置...</div>';
    }

    const settings = data?.settings || {};
    const globalOn = isGlobalEnabled(data);
    const runtime = data?.runtime || {};
    const progress = runtime.progress || {};
    const isBusy = Boolean(scanning || runtime.running);
    const allFindings = Array.isArray(data?.findings) ? [...data.findings] : [];
    const actionableSet = new Set(["pending", "pending_review", "low_confidence", "send_error"]);
    allFindings.sort((a, b) => {
      const aAct = String(a.contactId || "") === String(activeContactId);
      const bAct = String(b.contactId || "") === String(activeContactId);
      if (aAct !== bAct) return aAct ? -1 : 1;
      const aNeed = actionableSet.has(a.status);
      const bNeed = actionableSet.has(b.status);
      if (aNeed !== bNeed) return aNeed ? -1 : 1;
      return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
    });

    const filtered = filterFindingsByStatus(allFindings, statusFilter);
    const pendingCount = allFindings.filter((f) => actionableSet.has(f.status)).length;
    const sentCount = allFindings.filter((f) => f.status === "sent").length;
    const resolvedCount = allFindings.filter((f) => f.status === "resolved").length;
    const dismissedCount = allFindings.filter((f) => f.status === "dismissed" || f.status === "ignored").length;
    const lastScan = data?.stats?.lastScanAt ? formatShortDateTime(data.stats.lastScanAt) : "尚未巡检";

    const progressStageText = {
      collecting: "正在筛选近期联系人",
      scanning_orders: `正在采集订单与聊天 (${progress.scannedContacts || 0}/${progress.totalContacts || 0})`,
      ai_review: `AI 复核候选单 (${progress.reviewedCount || 0}/${progress.totalToReview || 0})`,
      done: "本轮巡检完成",
      error: "巡检异常"
    }[progress.stage || ""] || "正在巡检...";

    const modelList = [...new Set([settings.model || "gpt-6-luna", ...aiModels].filter(Boolean))];

    return `
      <div class="campaign-panel ${globalOn ? "" : "is-global-off"}">
        <header class="campaign-header">
          <div class="campaign-header-top">
            <div class="campaign-title-group">
              <strong>大促巡检</strong>
              <span class="badge ${globalOn ? "badge-primary" : "badge-muted"}">${globalOn ? "大促模式已开启" : "日常已关闭"}</span>
            </div>
            <label class="switch-control" title="非大促期间建议保持关闭，关闭后后端停止扫描并隐藏大促入口">
              <input type="checkbox" data-action="toggle-campaign-global" ${globalOn ? "checked" : ""} ${saving ? "disabled" : ""} />
              <span>总开关</span>
            </label>
          </div>
          ${globalOn ? `
            <div class="campaign-switches-row">
              <label class="check-inline"><input type="checkbox" data-action="toggle-campaign-enabled" ${settings.enabled ? "checked" : ""} ${saving ? "disabled" : ""} /> 定时巡检(15m)</label>
              <label class="check-inline danger-hint" title="开启后仅高置信度自动发给客户，请谨慎启用"><input type="checkbox" data-action="toggle-campaign-auto" ${settings.autoSend ? "checked" : ""} ${saving ? "disabled" : ""} /> 高置信自动通知</label>
              <button class="btn-ghost btn-xs" type="button" data-action="toggle-campaign-config">${configOpen ? "收起参数" : "巡检参数"}</button>
            </div>
          ` : `
            <p class="campaign-off-note">大促巡检总开关已关闭。非大促期间不执行定时扫描，不消耗 AI 配额。</p>
          `}
        </header>

        ${globalOn && configOpen ? `
          <div class="campaign-config-box">
            <label>
              <span>回溯天数</span>
              <input type="number" min="1" max="30" data-campaign-setting="recentDays" value="${escapeHtml(settings.recentDays || 7)}" />
            </label>
            <label>
              <span>复核模型</span>
              <select data-campaign-setting="model">
                ${modelList.map((m) => `<option value="${escapeHtml(m)}" ${m === settings.model ? "selected" : ""}>${escapeHtml(m)}</option>`).join("")}
              </select>
            </label>
            <label>
              <span>待确认阈值</span>
              <input type="number" min="0.5" max="0.95" step="0.02" data-campaign-setting="pendingConfidence" value="${escapeHtml(settings.pendingConfidence ?? 0.68)}" />
            </label>
            <label class="check-inline">
              <input type="checkbox" data-campaign-setting="includeGuideImage" ${settings.includeGuideImage !== false ? "checked" : ""} /> 默认附带避坑图
            </label>
            <div class="campaign-config-actions">
              <button class="btn-primary btn-xs" type="button" data-action="save-campaign-config" ${saving ? "disabled" : ""}>保存参数</button>
            </div>
          </div>
        ` : ""}

        ${globalOn ? `
          <div class="campaign-toolbar">
            <span class="campaign-meta">${escapeHtml(settings.model || "gpt-6-luna")} · ${escapeHtml(lastScan)}</span>
            <div class="campaign-toolbar-btns">
              <button class="btn-secondary btn-xs" type="button" data-action="scan-campaign-current" ${isBusy ? "disabled" : ""}>巡检当前</button>
              <button class="btn-primary btn-xs" type="button" data-action="scan-campaign-recent" ${isBusy ? "disabled" : ""}>${isBusy ? "巡检中..." : "巡检近期"}</button>
            </div>
          </div>

          ${isBusy ? `
            <div class="campaign-progress-card">
              <div class="campaign-progress-row">
                <span>${escapeHtml(progressStageText)}</span>
                <b>${Math.round(Number(progress.percent || 0))}%</b>
              </div>
              <div class="campaign-progress-track">
                <div class="campaign-progress-fill" style="width:${Math.max(4, Math.min(100, Number(progress.percent || 0)))}%"></div>
              </div>
            </div>
          ` : ""}

          <div class="campaign-filter-bar">
            <button class="filter-chip ${statusFilter === "actionable" ? "is-active" : ""}" type="button" data-campaign-filter="actionable">待处理 (${pendingCount})</button>
            <button class="filter-chip ${statusFilter === "sent" ? "is-active" : ""}" type="button" data-campaign-filter="sent">已通知 (${sentCount})</button>
            <button class="filter-chip ${statusFilter === "resolved" ? "is-active" : ""}" type="button" data-campaign-filter="resolved">已解释 (${resolvedCount})</button>
            <button class="filter-chip ${statusFilter === "dismissed" ? "is-active" : ""}" type="button" data-campaign-filter="dismissed">已排除 (${dismissedCount})</button>
            <button class="filter-chip ${statusFilter === "all" ? "is-active" : ""}" type="button" data-campaign-filter="all">全部 (${allFindings.length})</button>
            ${pendingCount > 0 ? `<button class="btn-ghost btn-xs campaign-bulk-ignore" type="button" data-action="ignore-all-campaign" ${saving ? "disabled" : ""}>全部忽略</button>` : ""}
          </div>

          <div class="campaign-list">
            ${filtered.length ? filtered.map((finding) => {
              const status = getStatusMeta(finding.status);
              const canAct = actionableSet.has(finding.status);
              const provenance = formatMatchProvenance(finding.evidence);
              const expected = Number(finding.expectedRebate || 0);
              const actual = Number(finding.actualRebate || 0);
              const defaultPreview = String(finding.customerMessage || "").trim()
                || `亲，核实到订单 ${finding.orderNo || ""} 实际按达人渠道 0.1% 保底佣金结算${actual > 0 ? `（回馈 ¥${formatMoney(actual)}）` : ""}，可能是查券后点过达人直播间或橱窗导致，下次加购后直接从购物车下单可避免掉佣。`;
              return `
                <article class="campaign-card" data-campaign-card="${escapeHtml(finding.key)}">
                  <div class="campaign-card-head">
                    <div class="campaign-card-title">
                      <button class="copy-link" type="button" data-copy="${escapeHtml(finding.orderNo || "")}">${escapeHtml(finding.orderNo || "无单号")}</button>
                      <span class="status-tag ${status.className}">${escapeHtml(status.label)}</span>
                      <span class="provenance-tag">${escapeHtml(provenance)}</span>
                    </div>
                    <span class="confidence-pill">${Math.round(Number(finding.confidence || 0) * 100)}%</span>
                  </div>
                  <div class="campaign-card-meta">
                    <b>${escapeHtml(finding.nickName || finding.userName || `客户 ${finding.contactId}`)}</b>
                    <span>实付 ¥${formatMoney(finding.payment)}${expected > 0 ? ` · 预计 ¥${formatMoney(expected)}` : ""} · 实际 ¥${formatMoney(actual)}</span>
                  </div>
                  ${finding.title ? `<p class="campaign-card-goods">${escapeHtml(finding.title)}</p>` : ""}
                  <p class="campaign-card-reason">${escapeHtml(finding.reason || "")}</p>
                  ${canAct ? `
                    <div class="campaign-preview-editor">
                      <div class="campaign-preview-head">
                        <span>拟发送内容（所见即所发）</span>
                        <label class="check-inline"><input type="checkbox" data-campaign-guide="${escapeHtml(finding.key)}" ${settings.includeGuideImage !== false ? "checked" : ""} /> 附避坑图</label>
                      </div>
                      <textarea rows="3" data-campaign-message="${escapeHtml(finding.key)}">${escapeHtml(defaultPreview)}</textarea>
                    </div>
                  ` : ""}
                  <div class="campaign-card-actions">
                    <button class="btn-ghost btn-xs" type="button" data-campaign-open="${escapeHtml(finding.key)}">定位会话</button>
                    ${canAct ? `<button class="btn-primary btn-xs" type="button" data-campaign-action="send" data-campaign-key="${escapeHtml(finding.key)}" ${saving ? "disabled" : ""}>发送通知</button>` : ""}
                    ${canAct ? `<button class="btn-ghost btn-xs" type="button" data-campaign-action="ignore" data-campaign-key="${escapeHtml(finding.key)}" ${saving ? "disabled" : ""}>忽略</button>` : ""}
                  </div>
                </article>
              `;
            }).join("") : '<div class="panel-empty">当前筛选下没有大促异常订单记录。</div>'}
          </div>
        ` : ""}
      </div>
    `;
  }

  const exported = {
    isGlobalEnabled,
    formatMatchProvenance,
    getStatusMeta,
    filterFindingsByStatus,
    renderPanel
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  } else {
    root.YouChatCampaignUI = exported;
  }
})(globalThis);
