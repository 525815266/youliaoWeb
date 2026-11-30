const DEFAULT_AI_BASE_URL = "https://sub2.sn55.cn/";
const DEFAULT_AI_API_KEY = "";
const DEFAULT_AI_MODEL = "gpt-5.4-mini";
const DEFAULT_AI_PROVIDER = "sub2";
const AI_PROVIDER_STORAGE_KEY = "youchat.ai.provider";
const AI_PROVIDER_SETTINGS_STORAGE_KEY = "youchat.ai.providers";
const AI_PRESETS = {
  sub2: {
    label: "sub2 中转",
    baseUrl: DEFAULT_AI_BASE_URL,
    apiKey: "",
    model: DEFAULT_AI_MODEL,
    authType: "bearer",
    temperature: 0.35
  },
  deepseek: {
    label: "DeepSeek 官方",
    baseUrl: "https://api.deepseek.com",
    apiKey: "",
    model: "deepseek-v4-flash",
    authType: "bearer",
    temperature: 0.35
  },
  codebuddy: {
    label: "CodeBuddy",
    baseUrl: "https://copilot.tencent.com/v2",
    apiKey: "",
    model: "deepseek-v3.1",
    authType: "x-api-key",
    temperature: 0.35
  }
};

const COMPLETED_TRAINING_STATUSES = new Set(["approved", "optimized", "disabled", "overrides_cleared"]);
const TRAINING_AUTO_AUDIT_STORAGE_KEY = "youchat.training.autoAudit";
const TRAINING_AUTO_AUDIT_INTERVAL_MS = 10 * 60 * 1000;
const TRAINING_PLATFORM_LABELS = {
  taobao: "淘宝/天猫",
  jd: "京东",
  pdd: "拼多多",
  douyin: "抖音",
  kuaishou: "快手",
  vip: "唯品会",
  meituan: "美团",
  eleme: "饿了么"
};
const TRAINING_INTENT_LABELS = {
  order_missing: "订单查不到",
  order_waiting: "下单后没提示",
  bind_failed: "绑定失败",
  withdraw_query: "提现相关",
  rebate_status: "到账/饭粒状态",
  manual_service: "转人工",
  general: "通用"
};
const TRAINING_STAGE_LABELS = {
  first_answer: "首次答复",
  customer_followup: "客户追问",
  after_service_reply: "客服补充",
  no_reply_guidance: "未回复引导"
};
const TRAINING_PLATFORM_OPTIONS = [
  ["", "未识别"],
  ["taobao", "淘宝/天猫"],
  ["jd", "京东"],
  ["pdd", "拼多多"],
  ["douyin", "抖音"],
  ["kuaishou", "快手"],
  ["vip", "唯品会"],
  ["meituan", "美团"],
  ["eleme", "饿了么"]
];
const TRAINING_INTENT_OPTIONS = [
  ["general", "通用"],
  ["order_waiting", "订单未提示"],
  ["order_missing", "订单无回馈/查不到"],
  ["bind_failed", "绑定失败"],
  ["withdraw_query", "提现相关"],
  ["rebate_status", "到账/回馈状态"],
  ["manual_service", "转人工"]
];

const state = {
  date: getTodayKey(),
  scope: "today",
  onlyIssues: true,
  autoAudit: localStorage.getItem(TRAINING_AUTO_AUDIT_STORAGE_KEY) === "true",
  autoAuditTimer: null,
  currentIndex: 0,
  items: [],
  summary: null,
  loading: false,
  aiBusy: false,
  aiServerKeyProviders: {},
  promptWorksBusy: false,
  promptWorksPreview: null
};

const el = {};

function $(id) {
  return document.getElementById(id);
}

function init() {
  [
    "toastHost",
    "trainingThemeToggle",
    "trainingDate",
    "onlyIssues",
    "autoAuditTraining",
    "summaryGrid",
    "summaryLines",
    "trainingCount",
    "trainingList",
    "refreshTraining",
    "cleanupTrainingSkills",
    "sampleTraining",
    "aiAuditCurrent",
    "promptWorksContactLimit",
    "promptWorksMessageLimit",
    "promptWorksSampleLimit",
    "previewPromptWorksImport",
    "runPromptWorksImport",
    "promptWorksImportStatus",
    "promptWorksImportResult"
  ].forEach((id) => {
    el[id] = $(id);
  });
  el.trainingDate.value = state.date;
  el.onlyIssues.checked = state.onlyIssues;
  el.autoAuditTraining.checked = state.autoAudit;
  bindEvents();
  loadTrainingAiProviders().catch(() => {});
  loadTraining().finally(() => {
    if (state.autoAudit) sampleTrainingReplies({ silent: true });
    refreshAutoAuditTimer();
  });
}

function bindEvents() {
  el.refreshTraining.addEventListener("click", () => loadTraining({ preserveIndex: true }));
  el.trainingThemeToggle?.addEventListener("click", toggleTrainingTheme);
  el.cleanupTrainingSkills?.addEventListener("click", runTrainingSkillsCleanup);
  el.sampleTraining.addEventListener("click", sampleTrainingReplies);
  el.aiAuditCurrent.addEventListener("click", auditCurrentTrainingItemWithAi);
  el.previewPromptWorksImport.addEventListener("click", () => importPromptWorksTraining({ dryRun: true }));
  el.runPromptWorksImport.addEventListener("click", () => importPromptWorksTraining({ dryRun: false }));
  el.trainingDate.addEventListener("change", () => {
    state.date = el.trainingDate.value || getTodayKey();
    state.currentIndex = 0;
    loadTraining();
  });
  el.onlyIssues.addEventListener("change", () => {
    state.onlyIssues = el.onlyIssues.checked;
    state.currentIndex = 0;
    renderTraining();
  });
  el.autoAuditTraining.addEventListener("change", () => {
    state.autoAudit = el.autoAuditTraining.checked;
    localStorage.setItem(TRAINING_AUTO_AUDIT_STORAGE_KEY, state.autoAudit ? "true" : "false");
    refreshAutoAuditTimer();
    if (state.autoAudit) sampleTrainingReplies({ silent: true });
  });
  document.querySelectorAll("[data-scope]").forEach((button) => {
    button.addEventListener("click", () => {
      state.scope = button.dataset.scope || "today";
      state.currentIndex = 0;
      document.querySelectorAll("[data-scope]").forEach((item) => item.classList.toggle("is-active", item === button));
      loadTraining();
    });
  });
  el.trainingList.addEventListener("click", handleTrainingClick);
  el.trainingList.addEventListener("keydown", handleTrainingListKeydown);
  el.trainingList.addEventListener("focusout", handleTrainingFocusout);
  document.addEventListener("keydown", handleTrainingKeydown);
}

async function loadTraining(options = {}) {
  const previousId = getVisibleItems()[state.currentIndex]?.id || "";
  state.loading = true;
  renderTraining();
  try {
    const response = await fetch(`/local/skill-training?date=${encodeURIComponent(state.date)}&scope=${encodeURIComponent(state.scope)}`, { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok || payload.success === false) throw new Error(payload.message || `HTTP ${response.status}`);
    state.items = Array.isArray(payload.items) ? payload.items : [];
    state.summary = payload.summary || null;
    if (options.preserveIndex && previousId) {
      const nextIndex = getVisibleItems().findIndex((item) => String(item.id) === String(previousId));
      state.currentIndex = nextIndex >= 0 ? nextIndex : Math.min(state.currentIndex, Math.max(0, getVisibleItems().length - 1));
    }
    toast("已整理话术训练项。");
  } catch (error) {
    toast(`训练数据加载失败：${error.message}`, true);
    state.items = [];
    state.summary = null;
  } finally {
    state.loading = false;
    renderTraining();
  }
}

function refreshAutoAuditTimer() {
  if (state.autoAuditTimer) {
    window.clearInterval(state.autoAuditTimer);
    state.autoAuditTimer = null;
  }
  if (!state.autoAudit) return;
  state.autoAuditTimer = window.setInterval(() => {
    sampleTrainingReplies({ silent: true });
  }, TRAINING_AUTO_AUDIT_INTERVAL_MS);
}

async function runTrainingSkillsCleanup() {
  if (!el.cleanupTrainingSkills) return;
  el.cleanupTrainingSkills.disabled = true;
  el.cleanupTrainingSkills.textContent = "清理中...";
  try {
    const response = await fetch("/local/reply-skills/cleanup", { method: "POST" });
    const payload = await response.json();
    if (!response.ok || payload.success === false) throw new Error(payload.message || `HTTP ${response.status}`);
    toast(payload.message || "话术库已完成清理。");
    await loadTraining({ preserveIndex: false });
  } catch (error) {
    toast(`清理失败：${error.message}`, true);
  } finally {
    el.cleanupTrainingSkills.disabled = false;
    el.cleanupTrainingSkills.textContent = "一键清理脏词";
  }
}

async function sampleTrainingReplies(options = {}) {
  const previousId = getVisibleItems()[state.currentIndex]?.id || "";
  el.sampleTraining.disabled = true;
  el.sampleTraining.textContent = "采样中";
  try {
    const response = await fetch("/local/skill-training/sample", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: state.date,
        scope: state.scope,
        contactLimit: 18,
        messageLimit: 80
      })
    });
    const payload = await response.json();
    if (!response.ok || payload.success === false) throw new Error(payload.message || `HTTP ${response.status}`);
    state.items = Array.isArray(payload.items) ? payload.items : [];
    state.summary = payload.summary || state.summary;
    const nextIndex = getVisibleItems().findIndex((item) => String(item.id) === String(previousId));
    state.currentIndex = nextIndex >= 0 ? nextIndex : Math.min(state.currentIndex, Math.max(0, getVisibleItems().length - 1));
    renderTraining();
    const sampled = payload.sampled || {};
    if (!options.silent) toast(`已采样 ${sampled.sampledPairs || 0} 组人工回复，新增 ${sampled.created || 0} 条，更新 ${sampled.updated || 0} 条。`);
  } catch (error) {
    if (!options.silent) toast(`日常回复采样失败：${error.message}`, true);
  } finally {
    el.sampleTraining.disabled = false;
    el.sampleTraining.textContent = "采样日常回复";
  }
}

async function importPromptWorksTraining({ dryRun }) {
  if (state.promptWorksBusy) return;
  if (!dryRun && !state.promptWorksPreview) {
    const ok = window.confirm("还没有预览真实样本，确定直接导入 PromptWorks 吗？");
    if (!ok) return;
  }

  state.promptWorksBusy = true;
  setPromptWorksBusy(true, dryRun ? "正在采集真实样本..." : "正在导入 PromptWorks...");
  try {
    const body = {
      dryRun,
      contactLimit: clampNumber(el.promptWorksContactLimit.value, 1, 80, 18),
      messageLimit: clampNumber(el.promptWorksMessageLimit.value, 20, 180, 80),
      sampleLimit: clampNumber(el.promptWorksSampleLimit.value, 1, 500, 80),
      previewLimit: 5
    };
    const response = await fetch("/local/promptworks/import-training", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const payload = await response.json();
    if (!response.ok || payload.success === false) throw new Error(payload.message || `HTTP ${response.status}`);
    state.promptWorksPreview = payload.result || null;
    renderPromptWorksImportResult(state.promptWorksPreview);
    toast(dryRun ? "已预览真实人工回复样本。" : "已导入 PromptWorks 训练台。");
  } catch (error) {
    el.promptWorksImportResult.innerHTML = `<p class="promptworks-import-error">${escapeHtml(error.message)}</p>`;
    toast(`PromptWorks 导入失败：${error.message}`, true);
  } finally {
    state.promptWorksBusy = false;
    setPromptWorksBusy(false);
  }
}

function setPromptWorksBusy(busy, text = "") {
  [el.previewPromptWorksImport, el.runPromptWorksImport, el.promptWorksContactLimit, el.promptWorksMessageLimit, el.promptWorksSampleLimit].forEach((node) => {
    if (node) node.disabled = busy;
  });
  if (el.promptWorksImportStatus) {
    el.promptWorksImportStatus.textContent = busy ? text : "先预览真实样本，再确认导入旁路训练台。";
  }
}

function renderPromptWorksImportResult(result) {
  if (!result) {
    el.promptWorksImportResult.innerHTML = "";
    return;
  }
  const summary = result.summary || {};
  const promptWorksBase = getPromptWorksFrontendBase(result.apiBase);
  const promptUrl = result.prompt?.id ? `${promptWorksBase}/prompts/${encodeURIComponent(result.prompt.id)}` : promptWorksBase;
  const taskUrl = result.task?.id ? `${promptWorksBase}/tests/tasks/${encodeURIComponent(result.task.id)}/result` : promptWorksBase;
  const chips = [
    `样本 ${summary.total || 0}`,
    `联系人 ${result.sampledContacts || 0}`,
    `配对 ${result.sampledPairs || 0}`,
    result.dryRun ? "仅预览" : "已导入"
  ];
  const preview = Array.isArray(result.preview) ? result.preview.slice(0, 5) : [];
  el.promptWorksImportResult.innerHTML = `
    <div class="promptworks-import-meta">
      ${chips.map((chip) => `<span>${escapeHtml(chip)}</span>`).join("")}
      ${result.dryRun ? "" : `<a href="${escapeAttr(taskUrl)}" target="_blank" rel="noreferrer">打开任务</a><a href="${escapeAttr(promptUrl)}" target="_blank" rel="noreferrer">打开 Prompt</a>`}
    </div>
    <div class="promptworks-import-breakdown">
      ${renderPromptWorksBreakdown("意图", summary.byIntent)}
      ${renderPromptWorksBreakdown("平台", summary.byPlatform)}
      ${renderPromptWorksBreakdown("阶段", summary.byStage)}
    </div>
    ${preview.length ? `
      <div class="promptworks-import-preview">
        ${preview.map(renderPromptWorksPreviewItem).join("")}
      </div>
    ` : '<p class="promptworks-import-empty">暂未采集到可导入样本。</p>'}
    ${Array.isArray(result.errors) && result.errors.length ? `<p class="promptworks-import-warning">部分会话采集失败：${escapeHtml(result.errors.join("；"))}</p>` : ""}
  `;
}

function renderPromptWorksBreakdown(label, data = {}) {
  const entries = Object.entries(data || {}).slice(0, 5);
  if (!entries.length) return "";
  return `
    <div>
      <strong>${escapeHtml(label)}</strong>
      ${entries.map(([key, value]) => `<span>${escapeHtml(key || "unknown")} ${escapeHtml(value)}</span>`).join("")}
    </div>
  `;
}

function renderPromptWorksPreviewItem(item) {
  return `
    <article class="promptworks-preview-item">
      <header>
        <span>${escapeHtml(item.platform_key || "unknown")} / ${escapeHtml(item.intent_key || "general")}</span>
        <time>${escapeHtml(formatDateTime(item.reply_at || item.customer_at || ""))}</time>
      </header>
      <p><b>客户：</b>${escapeHtml(compactText(item.customer_message || "", 100))}</p>
      <p><b>人工：</b>${escapeHtml(compactText(item.manual_reply || "[图片回复]", 140))}</p>
    </article>
  `;
}

function getPromptWorksFrontendBase(apiBase) {
  const value = String(apiBase || "http://192.168.9.83:5188/api/v1").replace(/\/+$/, "");
  return value.replace(/\/api\/v1$/i, "") || "http://192.168.9.83:5188";
}

function renderTraining() {
  renderSummary();
  const items = getVisibleItems();
  clampCurrentIndex(items);
  el.trainingCount.textContent = state.loading
    ? "加载中"
    : items.length
      ? `第 ${state.currentIndex + 1} / ${items.length} 条`
      : "0 条";

  if (state.loading) {
    el.trainingList.innerHTML = renderSkeleton();
    return;
  }

  if (!items.length) {
    el.trainingList.innerHTML = '<div class="training-empty">当前没有需要复核的话术。切到“全部”可以查看已批准或较早的学习记录。</div>';
    return;
  }

  const item = items[state.currentIndex];
  el.trainingList.innerHTML = `
    <div class="training-queue">
      <div class="training-queue-bar">
        <div>
          <strong>${escapeHtml(item.title || "未命名话术")}</strong>
          <span>${escapeHtml(buildQueueMeta(item, items.length))}</span>
        </div>
        <div class="training-queue-actions">
          <button class="mini-action" type="button" data-local-action="prev-item" ${state.currentIndex <= 0 ? "disabled" : ""}>上一条</button>
          <button class="mini-action" type="button" data-local-action="next-item" ${state.currentIndex >= items.length - 1 ? "disabled" : ""}>下一条</button>
        </div>
      </div>
      ${renderQueueRail(items)}
      ${renderTrainingItem(item)}
    </div>
  `;
}

function renderSummary() {
  const summary = state.summary || {};
  const cards = [
    ["待审", summary.total || 0],
    ["需复核", summary.issueCount || 0],
    ["疑似脏学习", summary.dirtyCount || 0],
    ["学习覆盖", summary.overrideCount || 0],
    ["带图片", summary.imageCount || 0]
  ];
  el.summaryGrid.innerHTML = cards.map(([label, value]) => `
    <div class="training-stat">
      <strong>${escapeHtml(value)}</strong>
      <span>${escapeHtml(label)}</span>
    </div>
  `).join("");
  const lines = Array.isArray(summary.lines) && summary.lines.length
    ? summary.lines
    : ["还没有生成总结。"];
  el.summaryLines.innerHTML = lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("");
}

function getVisibleItems() {
  if (!state.onlyIssues) return state.items;
  return state.items.filter((item) => isIssueItem(item));
}

function isCompletedItem(item) {
  return COMPLETED_TRAINING_STATUSES.has(String(item.trainingStatus || ""));
}

function isIssueItem(item) {
  if (isCompletedItem(item)) return false;
  if (item.trainingStatus === "needs_optimization" || item.learningMode === "review_queue") return true;
  return (item.reasons || []).some((reason) => ["danger", "warn"].includes(reason.level));
}

function clampCurrentIndex(items = getVisibleItems()) {
  if (!items.length) {
    state.currentIndex = 0;
    return;
  }
  state.currentIndex = Math.max(0, Math.min(state.currentIndex, items.length - 1));
}

function buildQueueMeta(item, total) {
  return [
    `第 ${state.currentIndex + 1} / ${total} 条`,
    item.manualOverrideCount ? `相似样本 ${item.manualOverrideCount}` : "",
    item.replyVariants?.length ? `话术变体 ${item.replyVariants.length}` : "",
    item.latestAt ? `最近 ${formatDateTime(item.latestAt)}` : ""
  ].filter(Boolean).join(" · ");
}

function renderQueueRail(items) {
  const maxDots = 16;
  const start = Math.max(0, Math.min(state.currentIndex - 7, Math.max(0, items.length - maxDots)));
  const visible = items.slice(start, start + maxDots);
  return `
    <div class="training-queue-rail" aria-label="训练进度">
      ${start > 0 ? '<span class="queue-ellipsis">...</span>' : ""}
      ${visible.map((item, offset) => {
        const index = start + offset;
        const status = item.reasons?.some((reason) => reason.level === "danger")
          ? "danger"
          : item.reasons?.some((reason) => reason.level === "warn") ? "warn" : "ok";
        return `<button class="queue-dot ${status} ${index === state.currentIndex ? "is-active" : ""}" type="button" data-local-action="go-item" data-index="${index}" title="${escapeAttr(item.title || "")}"></button>`;
      }).join("")}
      ${start + visible.length < items.length ? '<span class="queue-ellipsis">...</span>' : ""}
    </div>
  `;
}

function renderTrainingItem(item) {
  const latestOverride = item.latestOverride || null;
  const imageUrls = Array.isArray(item.imageUrls) ? item.imageUrls : [];
  const latestReplyText = latestOverride
    ? (latestOverride.reply || (latestOverride.imageUrls?.length ? "[图片回复]" : "-"))
    : "-";
  const classes = [
    "training-card",
    item.enabled === false ? "is-disabled" : "",
    item.reasons?.some((reason) => reason.level === "danger") ? "has-danger" : "",
    item.trainingStatus === "needs_optimization" ? "needs-review" : ""
  ].filter(Boolean).join(" ");
  return `
    <article class="${classes}" data-skill-id="${escapeAttr(item.id)}">
      <header class="training-card-head">
        <div>
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(formatMetaLine(item))}</span>
        </div>
        <div class="training-chip-row">
          ${renderTrainingLabelChips(item)}
          ${(item.reasons || []).map((reason) => `<span class="training-chip ${escapeAttr(reason.level)}">${escapeHtml(reason.label)}</span>`).join("")}
        </div>
      </header>

      <div class="training-card-grid">
        <section class="training-block training-cluster">
          <h3>客户场景</h3>
          <dl class="training-kv">
            <div><dt>关键词</dt><dd>${renderReadonlyTags(item.keywords, item)}</dd></div>
            <div><dt>样本</dt><dd>${escapeHtml((item.samples || []).slice(0, 5).join(" / ") || "-")}</dd></div>
            <div><dt>阶段</dt><dd>${escapeHtml((item.stageLabels || []).join(" / ") || "-")}</dd></div>
            <div><dt>最近</dt><dd>${latestOverride ? escapeHtml(latestOverride.prompt || "-") : "-"}</dd></div>
          </dl>
          ${renderPromptVariants(item.promptVariants)}
          ${latestOverride ? `
            <div class="training-override">
              <span>最近人工回复</span>
              <p>${escapeHtml(latestReplyText)}</p>
              ${latestOverride.imageUrls?.length ? renderImageStrip(latestOverride.imageUrls) : ""}
            </div>
          ` : ""}
        </section>

        <section class="training-block">
          <h3>当前入库</h3>
          <pre>${escapeHtml(item.currentText || "无文字话术")}</pre>
          ${imageUrls.length ? renderImageStrip(imageUrls) : ""}
          ${renderReplyVariants(item.replyVariants)}
        </section>

        <section class="training-block training-editor">
          <h3>人工标记</h3>
          <div class="training-ai-review">
            <strong>${escapeHtml(buildReviewTitle(item))}</strong>
            <span>${escapeHtml(item.recommendation || "请核对关键词、回复文案和图片后再入库。")}</span>
          </div>
          <div class="training-editor-row">
            <label>
              <span>标题</span>
              <input data-field="title" value="${escapeAttr(item.title)}" />
            </label>
            <label>
              <span>平台</span>
              ${renderTrainingSelect("platformKey", item.platformKey || "", TRAINING_PLATFORM_OPTIONS)}
            </label>
            <label>
              <span>回复类型</span>
              ${renderTrainingSelect("intentKey", item.intentKey || "general", TRAINING_INTENT_OPTIONS)}
            </label>
          </div>
          ${renderKeywordEditor(item.keywords, item)}
          <label>
            <span>样本问题</span>
            <textarea data-field="samples" rows="2" placeholder="每行或空格分隔一个样本">${escapeHtml((item.samples || []).join("\n"))}</textarea>
          </label>
          <label>
            <span>回复文案</span>
            <textarea data-field="replyText" rows="6" placeholder="留空后保存优化会变成仅图片或空话术">${escapeHtml(item.proposedText || "")}</textarea>
          </label>
          <label>
            <span>图片 URL</span>
            <textarea data-field="imageUrls" rows="3" placeholder="每行一个可发送图片 URL">${escapeHtml(imageUrls.join("\n"))}</textarea>
          </label>
          <label>
            <span>备注</span>
            <input data-field="note" value="${escapeAttr(item.trainingNote || "")}" placeholder="这次为什么批准或优化" />
          </label>
          <div class="training-toggles">
            <label><input data-field="allowAutoReply" type="checkbox" ${item.allowAutoReply ? "checked" : ""}> 可自动回复</label>
            <label><input data-field="noReply" type="checkbox" ${item.noReply ? "checked" : ""}> 无需回复</label>
          </div>
        </section>
      </div>

      <footer class="training-card-actions">
        <button class="mini-action" type="button" data-local-action="use-current">用入库话术</button>
        ${latestOverride ? '<button class="mini-action" type="button" data-local-action="use-override">用最近人工回复</button>' : ""}
        ${latestOverride?.imageUrls?.length ? '<button class="mini-action" type="button" data-local-action="use-override-images">用最近图片</button>' : ""}
        <button class="mini-action" type="button" data-local-action="ai-organize">AI 审核整理</button>
        <span class="training-action-spacer"></span>
        <button class="mini-action ghost" type="button" data-training-action="needs-review">继续人工处理</button>
        <button class="mini-action" type="button" data-training-action="approve">保存并启用</button>
        <button class="mini-action primary" type="button" data-training-action="optimize">保存修改</button>
        ${item.manualOverrideCount ? '<button class="mini-action ghost" type="button" data-training-action="clear-overrides">清空误学样本</button>' : ""}
        <button class="mini-action danger" type="button" data-training-action="disable">不再使用</button>
        <button class="mini-action danger ghost" type="button" data-training-action="delete">删除记录</button>
      </footer>
    </article>
  `;
}

function getTrainingPlatformLabel(key) {
  const value = String(key || "").trim();
  return TRAINING_PLATFORM_LABELS[value] || value;
}

function getTrainingIntentLabel(key) {
  const value = String(key || "").trim();
  return TRAINING_INTENT_LABELS[value] || value;
}

function getTrainingStageLabel(key) {
  const value = String(key || "").trim();
  return TRAINING_STAGE_LABELS[value] || value;
}

function renderTrainingLabelChips(item) {
  const chips = [
    item.platformKey ? { level: "info", label: getTrainingPlatformLabel(item.platformKey) } : null,
    item.intentKey ? { level: "info", label: getTrainingIntentLabel(item.intentKey) } : null,
    item.learningStage ? { level: "muted", label: getTrainingStageLabel(item.learningStage) || item.learningStage } : null
  ].filter(Boolean);
  return chips.map((chip) => `<span class="training-chip ${escapeAttr(chip.level)}">${escapeHtml(chip.label)}</span>`).join("");
}

function renderTrainingSelect(field, value, options) {
  return `
    <select data-field="${escapeAttr(field)}">
      ${options.map(([optionValue, label]) => `
        <option value="${escapeAttr(optionValue)}" ${String(optionValue) === String(value || "") ? "selected" : ""}>${escapeHtml(label)}</option>
      `).join("")}
    </select>
  `;
}

function buildReviewTitle(item) {
  if (item.reasons?.some((reason) => reason.level === "danger")) return "需要你判断：这条可能学错了";
  if (item.reasons?.some((reason) => reason.level === "warn")) return "建议复核：确认后再入库";
  return "可入库候选：检查无误后保存";
}

function renderReadonlyTags(values = [], item = null) {
  const tags = normalizeKeywordList(values, item);
  if (!tags.length) return "-";
  return `<span class="keyword-readonly-row">${tags.map((tag) => `<span class="keyword-chip readonly">${escapeHtml(tag)}</span>`).join("")}</span>`;
}

function renderKeywordEditor(values = [], item = null) {
  const keywords = normalizeKeywordList(values, item);
  return `
    <label class="training-keyword-field">
      <span>关键词标签</span>
      <div class="keyword-editor" data-keyword-editor>
        <input data-field="keywords" type="hidden" value="${escapeAttr(keywords.join(" "))}" />
        <div class="keyword-tags" data-keyword-list>${renderKeywordChips(keywords)}</div>
        <input class="keyword-entry" data-keyword-entry type="text" placeholder="输入后回车添加" />
      </div>
    </label>
  `;
}

function renderKeywordChips(values = []) {
  const keywords = normalizeKeywordList(values);
  if (!keywords.length) return '<span class="keyword-empty">还没有关键词</span>';
  return keywords.map((keyword, index) => `
    <span class="keyword-chip">
      <span>${escapeHtml(keyword)}</span>
      <button type="button" data-keyword-remove="${index}" aria-label="删除关键词 ${escapeAttr(keyword)}">×</button>
    </span>
  `).join("");
}

function renderPromptVariants(prompts = []) {
  const values = Array.isArray(prompts) ? prompts.slice(0, 5) : [];
  if (!values.length) return "";
  return `
    <div class="training-mini-list">
      <span>相似问法</span>
      ${values.map((text) => `<p>${escapeHtml(text)}</p>`).join("")}
    </div>
  `;
}

function renderReplyVariants(variants = []) {
  const values = Array.isArray(variants) ? variants.slice(0, 4) : [];
  if (!values.length) return "";
  return `
    <div class="training-variants">
      <span>人工回复变体</span>
      ${values.map((variant, index) => `
        <div class="training-variant">
          <button class="variant-fill" type="button" data-local-action="use-variant" data-index="${index}">填入</button>
          <strong>${Number(variant.count || 1)} 次</strong>
          <p>${escapeHtml(variant.reply || (variant.imageUrls?.length ? "[图片回复]" : "-"))}</p>
          ${variant.imageUrls?.length ? renderImageStrip(variant.imageUrls.slice(0, 4)) : ""}
        </div>
      `).join("")}
    </div>
  `;
}

function formatMetaLine(item) {
  return [
    item.source === "learned" ? "自动学习" : item.source === "manual" ? "手动沉淀" : item.source || "内置",
    item.learningMode === "review_queue" ? "候选池" : "",
    item.platformKey ? `平台 ${item.platformKey}` : "",
    item.intentKey ? `意图 ${item.intentKey}` : "",
    item.learningBucketKey ? `分组 ${compactText(item.learningBucketKey, 36)}` : "",
    item.latestAt ? `最近 ${formatDateTime(item.latestAt)}` : ""
  ].filter(Boolean).join(" / ");
}

function renderImageStrip(urls) {
  const values = Array.isArray(urls) ? urls.filter(Boolean) : [];
  if (!values.length) return "";
  return `
    <div class="training-images">
      ${values.map((url, index) => `
        <a href="${escapeAttr(url)}" target="_blank" rel="noreferrer" title="打开图片 ${index + 1}">
          <img src="${escapeAttr(getDisplayMediaUrl(url))}" alt="话术图片 ${index + 1}" loading="lazy" />
        </a>
      `).join("")}
    </div>
  `;
}

function getDisplayMediaUrl(value) {
  const url = String(value || "").trim();
  if (!url) return "";
  if (/^(data:|blob:|https:)/i.test(url)) return url;
  if (url.startsWith("//")) return "https:" + url;
  if (/^http:\/\//i.test(url) && window.location.protocol === "https:") {
    return "/local/media-proxy?url=" + encodeURIComponent(url);
  }
  return url;
}

function renderSkeleton() {
  return `
    <article class="training-card training-skeleton">
      <div></div><div></div><div></div>
    </article>
  `;
}

function splitKeywordValue(value) {
  if (Array.isArray(value)) return value.flatMap(splitKeywordValue);
  return String(value || "")
    .split(/[\s,，、;；|/]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function isLikelyTrainingOrderKeyword(value) {
  const text = String(value || "").trim().replace(/[^\dA-Za-z-]/g, "");
  return /^\d{8}-\d{4,}$/.test(text) || /^\d{10,24}$/.test(text) || /^5\d{18}$/.test(text);
}

function getSemanticKeywordFallback(item) {
  if (!item) return [];
  return [
    item.platformKey ? `${getTrainingPlatformLabel(item.platformKey)}订单` : "订单号",
    item.intentKey ? getTrainingIntentLabel(item.intentKey) : "订单未提示",
    item.learningStage ? getTrainingStageLabel(item.learningStage) || item.learningStage : "",
    "客户发订单号"
  ].filter(Boolean);
}

function normalizeKeywordList(values = [], item = null) {
  const seen = new Set();
  const result = [];
  let hadOrderKeyword = false;
  splitKeywordValue(values).forEach((keyword) => {
    if (isLikelyTrainingOrderKeyword(keyword)) {
      hadOrderKeyword = true;
      return;
    }
    const key = keyword.toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    result.push(keyword);
  });
  if (hadOrderKeyword) {
    getSemanticKeywordFallback(item).forEach((keyword) => {
      const key = keyword.toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      result.push(keyword);
    });
  }
  return result.slice(0, 24);
}

function getKeywordEditorValues(editor, options = {}) {
  const hidden = editor?.querySelector('[data-field="keywords"]');
  const entry = editor?.querySelector("[data-keyword-entry]");
  const card = editor?.closest("[data-skill-id]");
  const item = card ? {
    platformKey: card.querySelector('[data-field="platformKey"]')?.value || "",
    intentKey: card.querySelector('[data-field="intentKey"]')?.value || "",
    learningStage: state.items.find((entryItem) => String(entryItem.id) === String(card.dataset.skillId))?.learningStage || ""
  } : null;
  const values = normalizeKeywordList([
    hidden?.value || "",
    options.includeEntry ? (entry?.value || "") : ""
  ], item);
  return values;
}

function getTrainingItemForCard(card) {
  return state.items.find((entryItem) => String(entryItem.id) === String(card?.dataset.skillId)) || null;
}

function setKeywordEditorValues(editor, values = []) {
  if (!editor) return;
  const card = editor.closest("[data-skill-id]");
  const sourceItem = getTrainingItemForCard(card);
  const item = card ? {
    platformKey: card.querySelector('[data-field="platformKey"]')?.value || sourceItem?.platformKey || "",
    intentKey: card.querySelector('[data-field="intentKey"]')?.value || sourceItem?.intentKey || "",
    learningStage: sourceItem?.learningStage || ""
  } : null;
  const keywords = normalizeKeywordList(values, item);
  const hidden = editor.querySelector('[data-field="keywords"]');
  const list = editor.querySelector("[data-keyword-list]");
  if (hidden) hidden.value = keywords.join(" ");
  if (list) list.innerHTML = renderKeywordChips(keywords);
}

function commitKeywordEntry(input) {
  const editor = input?.closest("[data-keyword-editor]");
  if (!editor) return;
  const next = getKeywordEditorValues(editor, { includeEntry: true });
  setKeywordEditorValues(editor, next);
  input.value = "";
}

function syncAllKeywordEditors(root) {
  root?.querySelectorAll?.("[data-keyword-editor]").forEach((editor) => {
    const entry = editor.querySelector("[data-keyword-entry]");
    if (entry?.value.trim()) commitKeywordEntry(entry);
    else setKeywordEditorValues(editor, getKeywordEditorValues(editor));
  });
}

async function handleTrainingClick(event) {
  const keywordRemove = event.target.closest("[data-keyword-remove]");
  if (keywordRemove) {
    event.preventDefault();
    const editor = keywordRemove.closest("[data-keyword-editor]");
    const values = getKeywordEditorValues(editor);
    values.splice(Number(keywordRemove.dataset.keywordRemove || 0), 1);
    setKeywordEditorValues(editor, values);
    editor?.querySelector("[data-keyword-entry]")?.focus();
    return;
  }

  const localAction = event.target.closest("[data-local-action]");
  if (localAction) {
    await applyLocalAction(localAction);
    return;
  }

  const actionTarget = event.target.closest("[data-training-action]");
  if (!actionTarget) return;
  const card = actionTarget.closest("[data-skill-id]");
  if (!card) return;
  const action = actionTarget.dataset.trainingAction;
  if (["delete", "disable", "clear-overrides"].includes(action)) {
    const ok = window.confirm(action === "delete" ? "确定彻底删除这条学习记录吗？" : action === "disable" ? "确定标记为不再使用吗？" : "确定清空这条话术的误学样本吗？");
    if (!ok) return;
  }
  await submitTrainingAction(card, action);
}

function handleTrainingListKeydown(event) {
  const input = event.target.closest?.("[data-keyword-entry]");
  if (!input) return;
  if (event.key === "Enter") {
    event.preventDefault();
    commitKeywordEntry(input);
    return;
  }
  if (event.key === "Backspace" && !input.value) {
    const editor = input.closest("[data-keyword-editor]");
    const values = getKeywordEditorValues(editor);
    if (!values.length) return;
    values.pop();
    setKeywordEditorValues(editor, values);
  }
}

function handleTrainingFocusout(event) {
  const input = event.target.closest?.("[data-keyword-entry]");
  if (!input || !input.value.trim()) return;
  commitKeywordEntry(input);
}

function handleTrainingKeydown(event) {
  if (event.target && ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveQueue(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    moveQueue(1);
  }
}

async function applyLocalAction(button) {
  const action = button.dataset.localAction;
  if (action === "prev-item") return moveQueue(-1);
  if (action === "next-item") return moveQueue(1);
  if (action === "go-item") {
    state.currentIndex = Number(button.dataset.index || 0);
    renderTraining();
    return;
  }

  const card = button.closest("[data-skill-id]");
  const item = state.items.find((entry) => String(entry.id) === String(card?.dataset.skillId));
  if (!card || !item) return;
  const replyTextarea = card.querySelector('[data-field="replyText"]');
  const imageTextarea = card.querySelector('[data-field="imageUrls"]');
  const latestOverride = item.latestOverride || null;

  if (action === "use-current") {
    if (replyTextarea) replyTextarea.value = item.currentText || "";
    if (imageTextarea) imageTextarea.value = (item.storedImageUrls || item.imageUrls || []).join("\n");
    replyTextarea?.focus();
  } else if (action === "use-override") {
    if (replyTextarea) replyTextarea.value = latestOverride?.reply || "";
    if (imageTextarea && latestOverride?.imageUrls?.length) imageTextarea.value = latestOverride.imageUrls.join("\n");
    replyTextarea?.focus();
  } else if (action === "use-override-images") {
    if (imageTextarea) imageTextarea.value = (latestOverride?.imageUrls || []).join("\n");
    imageTextarea?.focus();
  } else if (action === "use-variant") {
    const variant = item.replyVariants?.[Number(button.dataset.index || 0)];
    if (!variant) return;
    if (replyTextarea) replyTextarea.value = variant.reply || "";
    if (imageTextarea) imageTextarea.value = (variant.imageUrls || []).join("\n");
    replyTextarea?.focus();
  } else if (action === "ai-organize") {
    await organizeTrainingItemWithAi(card, item);
  }
}

async function auditCurrentTrainingItemWithAi() {
  const item = getVisibleItems()[state.currentIndex];
  const card = el.trainingList.querySelector("[data-skill-id]");
  if (!item || !card) {
    toast("当前没有可初审的训练项。", true);
    return;
  }
  await organizeTrainingItemWithAi(card, item);
}

function moveQueue(delta) {
  const items = getVisibleItems();
  if (!items.length) return;
  state.currentIndex = Math.max(0, Math.min(items.length - 1, state.currentIndex + delta));
  renderTraining();
}

async function submitTrainingAction(card, action) {
  const skillId = card.dataset.skillId;
  const oldIndex = state.currentIndex;
  const patch = collectPatch(card);
  setCardBusy(card, true);
  try {
    const response = await fetch("/local/skill-training", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        skillId,
        date: state.date,
        scope: state.scope,
        patch
      })
    });
    const payload = await response.json();
    if (!response.ok || payload.success === false) throw new Error(payload.message || `HTTP ${response.status}`);
    state.items = Array.isArray(payload.items) ? payload.items : [];
    state.summary = payload.summary || state.summary;
    advanceAfterAction(skillId, oldIndex);
    renderTraining();
    toast(actionLabel(action));
  } catch (error) {
    toast(`训练保存失败：${error.message}`, true);
    setCardBusy(card, false);
  }
}

function advanceAfterAction(skillId, oldIndex) {
  const items = getVisibleItems();
  if (!items.length) {
    state.currentIndex = 0;
    return;
  }
  const sameIndex = items.findIndex((item) => String(item.id) === String(skillId));
  if (sameIndex >= 0) {
    state.currentIndex = Math.min(sameIndex + 1, items.length - 1);
    return;
  }
  state.currentIndex = Math.min(oldIndex, items.length - 1);
}

function collectPatch(card) {
  syncAllKeywordEditors(card);
  return {
    title: card.querySelector('[data-field="title"]')?.value || "",
    platformKey: card.querySelector('[data-field="platformKey"]')?.value || "",
    intentKey: card.querySelector('[data-field="intentKey"]')?.value || "",
    keywords: card.querySelector('[data-field="keywords"]')?.value || "",
    samples: card.querySelector('[data-field="samples"]')?.value || "",
    replyText: card.querySelector('[data-field="replyText"]')?.value || "",
    imageUrls: card.querySelector('[data-field="imageUrls"]')?.value || "",
    note: card.querySelector('[data-field="note"]')?.value || "",
    allowAutoReply: Boolean(card.querySelector('[data-field="allowAutoReply"]')?.checked),
    noReply: Boolean(card.querySelector('[data-field="noReply"]')?.checked)
  };
}

async function organizeTrainingItemWithAi(card, item) {
  if (state.aiBusy) return;
  const aiConfig = getTrainingAiConfig();
  const hasServerKey = Boolean(state.aiServerKeyProviders?.[aiConfig.providerId]);
  if (!aiConfig.apiKey && !hasServerKey) {
    toast("AI 密钥为空，先在工作台右上角 AI 设置里配置。", true);
    return;
  }

  state.aiBusy = true;
  setCardBusy(card, true);
  const controller = new AbortController();
  const timeoutTimer = window.setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch("/ai/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        ...aiConfig,
        messages: [
          {
            role: "system",
            content: [
              "你是悠聊客服话术库训练助手。",
              "请把相似客户问题、人工回复变体和当前入库话术整理成一条精准稳定的标准话术。",
              "不要编造订单、余额、返利状态或后台查询结果。",
              "客户只发订单号时，不要把订单号本身作为关键词；要识别平台和回复类型，例如 抖音订单、订单未提示、客户发订单号。",
              "疑似广告、无关推广、客服礼貌性短回复，不应启用为话术，可以设置 noReply 或在 note 里说明建议删除。",
              "如果这是后续追问，不要覆盖首次答复流程；把建议写成适合当前阶段的引导。",
              "只返回 JSON 对象，字段为 title、platformKey、intentKey、keywords、samples、replyText、note、allowAutoReply、noReply。keywords 和 samples 返回数组。"
            ].join("\n")
          },
          {
            role: "user",
            content: buildAiTrainingPrompt(item, collectPatch(card))
          }
        ]
      })
    });
    const text = await response.text();
    const payload = parsePayload(text);
    if (!response.ok) throw new Error(getMessage(payload) || `HTTP ${response.status}`);
    const patch = parseAiTrainingPatch(getAiMessageText(payload));
    if (!patch) throw new Error("AI 没有返回可识别的整理结果");
    applyAiTrainingPatch(card, patch);
    toast("AI 已整理为候选话术，请确认后保存。");
  } catch (error) {
    const msg = error?.name === "AbortError"
      ? "AI 整理请求超时，请稍后重试"
      : (getMessage(error) || String(error?.message || "请求失败"));
    toast(`AI 整理失败：${msg}`, true);
  } finally {
    window.clearTimeout(timeoutTimer);
    state.aiBusy = false;
    setCardBusy(card, false);
  }
}

function buildAiTrainingPrompt(item, currentPatch) {
  return JSON.stringify({
    title: item.title,
    platformKey: item.platformKey,
    intentKey: item.intentKey,
    learningStage: item.learningStage,
    stageLabels: item.stageLabels || [],
    keywords: item.keywords || [],
    currentEditorKeywords: splitKeywordValue(currentPatch.keywords),
    samples: item.samples || [],
    promptVariants: item.promptVariants || [],
    currentStoredReply: item.currentText || "",
    currentEditorReply: currentPatch.replyText || "",
    currentImages: splitLines(currentPatch.imageUrls),
    replyVariants: (item.replyVariants || []).map((variant) => ({
      count: variant.count,
      reply: variant.reply,
      prompts: variant.prompts || [],
      imageCount: Array.isArray(variant.imageUrls) ? variant.imageUrls.length : 0,
      learningStage: variant.learningStage || ""
    }))
  }, null, 2);
}

function applyAiTrainingPatch(card, patch) {
  const setValue = (field, value) => {
    if (field === "keywords") {
      const editor = card.querySelector("[data-keyword-editor]");
      if (editor) {
        setKeywordEditorValues(editor, value);
        return;
      }
    }
    const node = card.querySelector(`[data-field="${field}"]`);
    if (!node || value === undefined || value === null) return;
    node.value = Array.isArray(value) ? value.join(field === "samples" ? "\n" : " ") : String(value);
  };
  setValue("title", patch.title);
  setValue("platformKey", patch.platformKey);
  setValue("intentKey", patch.intentKey);
  setValue("keywords", patch.keywords);
  setValue("samples", patch.samples);
  setValue("replyText", patch.replyText);
  setValue("note", patch.note);
  const allow = card.querySelector('[data-field="allowAutoReply"]');
  const noReply = card.querySelector('[data-field="noReply"]');
  if (allow && typeof patch.allowAutoReply === "boolean") allow.checked = patch.allowAutoReply;
  if (noReply && typeof patch.noReply === "boolean") noReply.checked = patch.noReply;
}

async function loadTrainingAiProviders() {
  try {
    const response = await fetch("/ai/providers", { cache: "no-store" });
    const payload = parsePayload(await response.text());
    if (!response.ok || !payload?.providers) return;
    const serverKeyFlags = {};
    Object.entries(payload.providers).forEach(([id, preset]) => {
      if (!preset || typeof preset !== "object") return;
      serverKeyFlags[id] = Boolean(preset.hasKey);
      if (AI_PRESETS[id]) {
        const { hasKey, apiKey, ...rest } = preset;
        AI_PRESETS[id] = { ...AI_PRESETS[id], ...rest, apiKey: "" };
      }
    });
    state.aiServerKeyProviders = serverKeyFlags;
  } catch {
    // Ignore optional provider probe failure.
  }
}

function getTrainingAiConfig() {
  const providerId = localStorage.getItem(AI_PROVIDER_STORAGE_KEY) || DEFAULT_AI_PROVIDER;
  const storedProviders = parsePayload(localStorage.getItem(AI_PROVIDER_SETTINGS_STORAGE_KEY) || "{}") || {};
  const stored = storedProviders?.[providerId] || {};
  const preset = AI_PRESETS[providerId] || AI_PRESETS.sub2;
  return {
    providerId,
    baseUrl: stored.baseUrl || preset.baseUrl,
    apiKey: stored.apiKey || preset.apiKey || "",
    model: stored.model || preset.model,
    authType: stored.authType || preset.authType,
    temperature: Number.isFinite(Number(stored.temperature)) ? Number(stored.temperature) : preset.temperature
  };
}

function parseAiTrainingPatch(text) {
  const raw = String(text || "").trim();
  if (!raw) return null;
  const jsonText = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  try {
    const parsed = JSON.parse(jsonText);
    if (parsed && typeof parsed === "object") return parsed;
  } catch {
    const match = jsonText.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]);
        if (parsed && typeof parsed === "object") return parsed;
      } catch {
        return { replyText: raw };
      }
    }
  }
  return { replyText: raw };
}

function toggleTrainingTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("youchat.theme", next);
  if (next === "dark") document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  toast(next === "dark" ? "已切换至星夜极光暗黑主题。" : "已切换至极光琉璃浅色主题。");
}

function getAiMessageText(payload) {
  const raw = payload?.choices?.[0]?.message?.content ?? payload?.choices?.[0]?.delta?.content ?? payload?.output_text ?? payload?.message ?? "";
  if (Array.isArray(raw)) {
    return raw.map((b) => (typeof b === "string" ? b : b?.text || b?.content || "")).filter(Boolean).join("\n");
  }
  return String(raw || "");
}

function splitLines(value) {
  return String(value || "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function setCardBusy(card, busy) {
  card.classList.toggle("is-busy", busy);
  card.querySelectorAll("button, input, textarea").forEach((node) => {
    node.disabled = busy;
  });
}

function actionLabel(action) {
  const map = {
    approve: "已保存并启用这条话术。",
    optimize: "已保存修改，并进入下一条。",
    "needs-review": "已保留在待处理队列，并进入下一条。",
    disable: "已标记为不再使用。",
    delete: "已删除这条学习记录。",
    "clear-overrides": "已清空误学样本。"
  };
  return map[action] || "标记已保存。";
}

function toast(message, isError = false) {
  const item = document.createElement("div");
  item.className = `toast ${isError ? "error" : ""}`;
  item.textContent = message;
  el.toastHost.appendChild(item);
  window.setTimeout(() => item.remove(), isError ? 4200 : 2600);
}

function getTodayKey() {
  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function compactText(value, max = 60) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 3))}...`;
}

function clampNumber(value, min, max, fallback) {
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) return fallback;
  return Math.max(min, Math.min(max, Math.round(numberValue)));
}

function parsePayload(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function getMessage(payload, seen = null) {
  if (!payload) return "";
  if (typeof payload === "string") return payload.trim();
  if (typeof payload !== "object") return "";
  const visited = seen || new Set();
  if (visited.has(payload)) return "";
  visited.add(payload);

  for (const key of ["message", "msg", "error_msg", "detail"]) {
    const val = payload[key];
    if (typeof val === "string" && val.trim()) return val.trim();
    if (val && typeof val === "object") {
      const nested = getMessage(val, visited);
      if (nested) return nested;
    }
  }
  if (payload.error) {
    if (typeof payload.error === "string" && payload.error.trim()) return payload.error.trim();
    if (typeof payload.error === "object") {
      const nested = getMessage(payload.error, visited);
      if (nested) return nested;
      try {
        const serialized = JSON.stringify(payload.error);
        if (serialized && serialized !== "{}" && serialized !== "[]") return serialized.slice(0, 180);
      } catch {
        // Ignore serialization failure.
      }
    }
  }
  if (payload.data && typeof payload.data === "object") {
    for (const key of ["msg", "message", "error_msg", "detail", "error"]) {
      const nested = getMessage(payload.data[key], visited);
      if (nested) return nested;
    }
  }
  return "";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}

document.addEventListener("DOMContentLoaded", init);
