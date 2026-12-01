const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const {
  app,
  BrowserWindow,
  clipboard,
  Menu,
  nativeImage,
  Notification,
  Tray,
  ipcMain,
  safeStorage,
  session,
  shell,
  webFrameMain
} = require("electron");
const {
  ALIMAMA_ENDPOINTS,
  ALIMAMA_LOGIN_URL,
  ALIMAMA_ORIGIN,
  ALIMAMA_OVERVIEW_URL,
  ALIMAMA_PRESET_QUESTIONS,
  buildAssistantMessage,
  buildOrderDetailsQueryParams,
  buildOrderLookupSummary,
  classifyAlimamaResponse,
  extractTaobaoOrderNumbers,
  isLoginJumpUrl,
  isLoginOrRedirectFlowUrl,
  isPunishOrSliderUrl,
  normalizeAlimamaOrderRecord,
  parseAssistantSseStream,
  summarizeDiagnoseResults
} = require("./lib/alimama-protocol");

const IS_SMOKE_TEST = process.argv.includes("--smoke-test");
const DEFAULT_LOCAL_PORT = 18765;
const HEARTBEAT_INTERVAL_MS = 20000;

function resolveIconPath() {
  if (app.isPackaged) {
    const unpacked = path.join(process.resourcesPath, "app.asar.unpacked", "assets", "icon.ico");
    if (fs.existsSync(unpacked)) return unpacked;
  }
  return path.join(__dirname, "assets", "icon.ico");
}

const ICON_PATH = resolveIconPath();

let mainWindow = null;
let tray = null;
let localServer = null;
let actualLocalPort = 0;
let localServerError = "";
let isQuitting = false;
let keepAliveTimer = null;

const accountWindows = new Map();
const accountRuntime = new Map();
const uplinkClients = new Map();
const pendingKeepAliveTimers = new Map();

function getConfigPath() {
  return path.join(app.getPath("userData"), "alimama-helper-config.json");
}

function getCliPortOverride() {
  const arg = process.argv.find((item) => item.startsWith("--port="));
  if (!arg) return null;
  const num = Number(arg.slice("--port=".length));
  return Number.isFinite(num) && num >= 0 && num <= 65535 ? Math.trunc(num) : null;
}

function encryptSecret(plainText) {
  const raw = String(plainText || "");
  if (!raw) return "";
  try {
    if (safeStorage && typeof safeStorage.isEncryptionAvailable === "function" && safeStorage.isEncryptionAvailable()) {
      return `dpapi:${safeStorage.encryptString(raw).toString("base64")}`;
    }
  } catch {
    // Fall back to base64 obfuscation if OS keyring is unavailable.
  }
  return `b64:${Buffer.from(raw, "utf8").toString("base64")}`;
}

function decryptSecret(encoded) {
  const str = String(encoded || "");
  if (!str) return "";
  try {
    if (str.startsWith("dpapi:")) {
      const buf = Buffer.from(str.slice(6), "base64");
      return safeStorage.decryptString(buf);
    }
    if (str.startsWith("b64:")) {
      return Buffer.from(str.slice(4), "base64").toString("utf8");
    }
  } catch {
    return "";
  }
  return "";
}

function maskLoginId(value) {
  const str = String(value || "").trim();
  if (!str) return "";
  if (str.length <= 2) return "*".repeat(str.length);
  if (str.length <= 6) return `${str[0]}***${str[str.length - 1]}`;
  return `${str.slice(0, 2)}***${str.slice(-2)}`;
}

function normalizeHttpUrl(value) {
  const raw = String(value || "").trim().replace(/\/+$/, "");
  if (!raw) return "";
  let candidate = raw;
  if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(candidate)) {
    const isPrivate = /^(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/i.test(candidate);
    candidate = `${isPrivate ? "http" : "https"}://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return `${parsed.origin}${parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, "")}`;
  } catch {
    return "";
  }
}

function createDefaultConfig() {
  return {
    workerId: `win-${os.hostname()}-${crypto.randomBytes(3).toString("hex")}`.replace(/[^a-zA-Z0-9_-]/g, "_"),
    machineName: os.hostname() || "Windows 桌面助手",
    localPort: DEFAULT_LOCAL_PORT,
    keepAliveEnabled: true,
    keepAliveIntervalMinutes: 10,
    syncAuthToUplink: true,
    closeToTray: true,
    uplinkTargets: [
      {
        id: "public-ai-ipv4",
        label: "外网 AI 查单 IPv4 (ai.444s.cn:8001)",
        url: "https://ai.444s.cn:8001",
        bridgeKey: "",
        enabled: true
      },
      {
        id: "public-ai-ipv6",
        label: "外网 AI 查单 IPv6 (ai.xmmhsj.cn:8001)",
        url: "https://ai.xmmhsj.cn:8001",
        bridgeKey: "",
        enabled: false
      },
      {
        id: "fnos-youchat-primary",
        label: "内网飞牛第一套 (192.168.9.83:5177)",
        url: "http://192.168.9.83:5177",
        bridgeKey: "",
        enabled: false
      },
      {
        id: "local-youchat",
        label: "本机悠聊服务 (127.0.0.1:5177)",
        url: "http://127.0.0.1:5177",
        bridgeKey: "",
        enabled: false
      }
    ],
    accounts: []
  };
}

function readConfig() {
  const defaults = createDefaultConfig();
  try {
    const filePath = getConfigPath();
    if (!fs.existsSync(filePath)) {
      return defaults;
    }
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const accounts = Array.isArray(raw.accounts)
      ? raw.accounts.map((acc, idx) => ({
          id: String(acc.id || `acc-${idx + 1}`).trim(),
          label: String(acc.label || acc.mmNick || `联盟账号 ${idx + 1}`).trim(),
          loginId: String(acc.loginId || "").trim(),
          encryptedPassword: String(acc.encryptedPassword || ""),
          enabled: acc.enabled !== false,
          mmNick: String(acc.mmNick || "").trim(),
          tbNickName: String(acc.tbNickName || "").trim(),
          memberId: String(acc.memberId || "").trim(),
          avatar: String(acc.avatar || "").trim(),
          lastKeepAliveAt: String(acc.lastKeepAliveAt || ""),
          lastCheckAt: String(acc.lastCheckAt || "")
        })).filter((a) => a.id)
      : [];

    const uplinkTargets = Array.isArray(raw.uplinkTargets)
      ? raw.uplinkTargets.map((t, idx) => ({
          id: String(t.id || `uplink-${idx + 1}`).trim(),
          label: String(t.label || t.url || `上报节点 ${idx + 1}`).trim(),
          url: normalizeHttpUrl(t.url),
          bridgeKey: String(t.bridgeKey || "").trim(),
          enabled: t.enabled !== false
        })).filter((t) => t.url)
      : defaults.uplinkTargets;

    const portNum = Number(raw.localPort);
    return {
      workerId: String(raw.workerId || defaults.workerId),
      machineName: String(raw.machineName || defaults.machineName),
      localPort: Number.isFinite(portNum) && portNum >= 1024 && portNum <= 65535 ? Math.trunc(portNum) : DEFAULT_LOCAL_PORT,
      keepAliveEnabled: raw.keepAliveEnabled !== false,
      keepAliveIntervalMinutes: Math.min(60, Math.max(2, Number(raw.keepAliveIntervalMinutes || 10) || 10)),
      syncAuthToUplink: raw.syncAuthToUplink !== false,
      closeToTray: raw.closeToTray !== false,
      uplinkTargets,
      accounts
    };
  } catch {
    return defaults;
  }
}

function writeConfig(next) {
  try {
    const filePath = getConfigPath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, `${JSON.stringify(next, null, 2)}\n`, "utf8");
    fs.renameSync(tmp, filePath);
  } catch {
    // Ignore non-fatal persistence errors.
  }
}

function getAccountRuntime(accountId) {
  return accountRuntime.get(accountId) || {
    status: "unknown",
    statusText: "待检测",
    lastError: "",
    lastCheckAt: "",
    lastKeepAliveAt: ""
  };
}

function getSanitizedAccounts(cfg = readConfig()) {
  return cfg.accounts.map((acc) => {
    const rt = getAccountRuntime(acc.id);
    const status = acc.enabled === false ? "disabled" : rt.status;
    return {
      id: acc.id,
      label: acc.label,
      loginId: acc.loginId,
      loginIdMask: maskLoginId(acc.loginId),
      hasPassword: Boolean(acc.encryptedPassword),
      enabled: acc.enabled !== false,
      mmNick: acc.mmNick,
      tbNickName: acc.tbNickName,
      memberId: acc.memberId,
      avatar: acc.avatar,
      status,
      statusText: acc.enabled === false ? "已停用" : rt.statusText,
      lastError: acc.enabled === false ? "" : rt.lastError,
      lastCheckAt: rt.lastCheckAt || acc.lastCheckAt || "",
      lastKeepAliveAt: rt.lastKeepAliveAt || acc.lastKeepAliveAt || "",
      windowOpen: Boolean(accountWindows.get(acc.id) && !accountWindows.get(acc.id).isDestroyed() && accountWindows.get(acc.id).isVisible()),
      source: "win_electron"
    };
  });
}

function buildRendererState() {
  const cfg = readConfig();
  const accounts = getSanitizedAccounts(cfg);
  const uplinks = cfg.uplinkTargets.map((target) => {
    const client = uplinkClients.get(target.id);
    return {
      id: target.id,
      label: target.label,
      url: target.url,
      bridgeKeyConfigured: Boolean(target.bridgeKey),
      enabled: target.enabled,
      streamConnected: Boolean(client?.streamConnected),
      lastHeartbeatAt: client?.lastHeartbeatAt || "",
      lastError: client?.lastError || ""
    };
  });
  return {
    workerId: cfg.workerId,
    machineName: cfg.machineName,
    localPort: cfg.localPort,
    actualLocalPort,
    localServerError,
    keepAliveEnabled: cfg.keepAliveEnabled,
    keepAliveIntervalMinutes: cfg.keepAliveIntervalMinutes,
    syncAuthToUplink: cfg.syncAuthToUplink !== false,
    closeToTray: cfg.closeToTray,
    accounts,
    uplinkTargets: uplinks,
    presetQuestions: ALIMAMA_PRESET_QUESTIONS
  };
}

function broadcastStateToRenderer() {
  const state = buildRendererState();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("helper:state-changed", state);
  }
  updateTrayTooltip(state.accounts);
}

function updateTrayTooltip(accounts = []) {
  if (!tray) return;
  const enabled = accounts.filter((a) => a.enabled);
  const online = enabled.filter((a) => a.status === "online").length;
  const slider = enabled.filter((a) => a.status === "needs_slider").length;
  const suffix = slider > 0
    ? ` (${online}/${enabled.length} 在线 · ${slider} 需滑块)`
    : ` (${online}/${enabled.length} 在线)`;
  tray.setToolTip(`淘宝联盟多号查单助手${suffix}`);
}

function notifyAccountAlert(account, state, message) {
  if (IS_SMOKE_TEST || !Notification.isSupported()) return;
  const title = state === "needs_slider"
    ? `【需要手动滑块】${account.label}`
    : `【登录已失效】${account.label}`;
  const note = new Notification({
    title,
    body: message || "请点击打开该账号窗口完成登录或滑块验证",
    icon: ICON_PATH
  });
  note.on("click", () => {
    openAccountWindow(account.id, { forceLogin: state === "expired" }).catch(() => {});
  });
  note.show();
}

function setAccountRuntimeStatus(accountId, nextPatch, { notifyTransition = false } = {}) {
  const prev = getAccountRuntime(accountId);
  const next = { ...prev, ...nextPatch };
  accountRuntime.set(accountId, next);

  if (notifyTransition && prev.status === "online" && (next.status === "needs_slider" || next.status === "expired")) {
    const cfg = readConfig();
    const acc = cfg.accounts.find((a) => a.id === accountId);
    if (acc) notifyAccountAlert(acc, next.status, next.statusText);
  }
  broadcastStateToRenderer();
  if (prev.status !== next.status || prev.statusText !== next.statusText) {
    sendAllUplinkHeartbeats().catch(() => {});
  }
}

function buildCleanChromeUserAgent(ses) {
  const baseUa = ses.getUserAgent() || "";
  return baseUa
    .replace(/\s*Electron\/[\d.]+/gi, "")
    .replace(/\s*alimama-order-helper\/[\d.]+/gi, "")
    .replace(/\s*youchat-desktop\/[\d.]+/gi, "")
    .trim();
}

function buildCredentialFillScript(loginId, password, force = false) {
  const safeId = JSON.stringify(String(loginId || ""));
  const safePwd = JSON.stringify(String(password || ""));
  const safeForce = force ? "true" : "false";
  return `(function() {
    try {
      var forceFill = ${safeForce};
      if (!forceFill && window.__alimamaFilledHref === location.href) return;
      var targetId = ${safeId};
      var targetPwd = ${safePwd};
      var setNative = function(el, val) {
        if (!el || !val) return false;
        var desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        if (desc && typeof desc.set === 'function') {
          desc.set.call(el, val);
        } else {
          el.value = val;
        }
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      };
      var mountBanner = function() {
        if (!document.body || document.getElementById('__alimama_autofill_banner')) return;
        var banner = document.createElement('div');
        banner.id = '__alimama_autofill_banner';
        banner.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#111827;color:#f8fafc;padding:7px 14px;border-radius:999px;font-size:12px;font-family:Microsoft YaHei UI,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.22);display:flex;align-items:center;gap:10px;';
        var text = document.createElement('span');
        text.textContent = '查单助手已填充保存的账密，请手动点击登录并完成滑块/验证';
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = '重填账密';
        btn.style.cssText = 'border:0;background:#ff6a00;color:#fff;padding:3px 9px;border-radius:999px;font-size:11px;cursor:pointer;';
        btn.onclick = function() {
          setNative(document.querySelector('#fm-login-id'), targetId);
          setNative(document.querySelector('#fm-login-password'), targetPwd);
        };
        banner.appendChild(text);
        banner.appendChild(btn);
        document.body.appendChild(banner);
      };
      var attempts = 0;
      var switchedTab = false;
      var tryFill = function() {
        attempts += 1;
        if (!forceFill && window.__alimamaFilledHref === location.href) return;
        var idInput = document.querySelector('#fm-login-id');
        var pwdInput = document.querySelector('#fm-login-password');
        var tab = document.querySelector('.password-login-tab-item, .corner-icon-view.view-type-password .icon-password, .iconfont.icon-password');
        if ((!idInput || idInput.offsetParent === null) && tab && !switchedTab) {
          switchedTab = true;
          tab.click();
          setTimeout(tryFill, 250);
          return;
        }
        if (idInput && idInput.offsetParent !== null) {
          var filledId = setNative(idInput, targetId);
          var filledPwd = setNative(pwdInput, targetPwd);
          if (filledId || filledPwd) {
            window.__alimamaFilledHref = location.href;
            mountBanner();
          }
          return;
        }
        if (attempts < 8 && (idInput || pwdInput || tab || document.querySelector('#login-form'))) {
          setTimeout(tryFill, 250);
        }
      };
      tryFill();
    } catch (e) {}
  })();`;
}

function getAccountPartitionSession(accountId) {
  const ses = session.fromPartition(`persist:alimama-${accountId}`);
  const cleanUa = buildCleanChromeUserAgent(ses);
  if (cleanUa) ses.setUserAgent(cleanUa);
  return ses;
}

function destroyAccountWindow(accountId) {
  const timer = pendingKeepAliveTimers.get(accountId);
  if (timer) {
    clearTimeout(timer);
    pendingKeepAliveTimers.delete(accountId);
  }
  const win = accountWindows.get(accountId);
  if (win && !win.isDestroyed()) {
    win.removeAllListeners("close");
    win.destroy();
  }
  accountWindows.delete(accountId);
}

async function waitForPageSettle(win, timeoutMs = 12000) {
  if (!win || win.isDestroyed()) throw new Error("账号窗口已关闭");
  if (!win.webContents.isLoadingMainFrame()) return;
  await new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      win.webContents.removeListener("did-finish-load", finish);
      win.webContents.removeListener("did-fail-load", finish);
      resolve();
    };
    const timer = setTimeout(finish, timeoutMs);
    win.webContents.on("did-finish-load", finish);
    win.webContents.on("did-fail-load", finish);
  });
}

function fillCredentialsInLoginFrames(win, account, force = false) {
  if (!win || win.isDestroyed() || !account) return;
  const loginId = account.loginId || "";
  const password = decryptSecret(account.encryptedPassword);
  if (!loginId && !password) return;
  try {
    const frames = win.webContents.mainFrame?.framesInSubtree || [];
    for (const frame of frames) {
      const fUrl = frame?.url || "";
      if (/^https:\/\/login\.(?:m\.)?taobao\.com\//i.test(fUrl)) {
        frame.executeJavaScript(buildCredentialFillScript(loginId, password, force)).catch(() => {});
      }
    }
  } catch {
    // Ignore disposed frames.
  }
}

async function ensureAccountBrowserWindow(account, { show = false, reload = false } = {}) {
  const existing = accountWindows.get(account.id);
  if (existing && !existing.isDestroyed()) {
    if (show) {
      if (existing.isMinimized()) existing.restore();
      existing.show();
      existing.focus();
      const existingUrl = existing.webContents.getURL();
      if (reload || !existingUrl || existingUrl === "about:blank") {
        await existing.loadURL(ALIMAMA_OVERVIEW_URL).catch(() => {});
      } else if (/^https:\/\/login\.(?:m\.)?taobao\.com\//i.test(existingUrl)) {
        const latest = readConfig().accounts.find((a) => a.id === account.id) || account;
        fillCredentialsInLoginFrames(existing, latest, false);
      }
      broadcastStateToRenderer();
    }
    return existing;
  }

  const ses = getAccountPartitionSession(account.id);
  const win = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 900,
    minHeight: 620,
    show: Boolean(show && !IS_SMOKE_TEST),
    title: `淘宝联盟会话 - ${account.label}`,
    icon: ICON_PATH,
    backgroundColor: "#ffffff",
    webPreferences: {
      preload: path.join(__dirname, "account-preload.js"),
      session: ses,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  accountWindows.set(account.id, win);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\/(?:[^/]*\.)?(?:alimama\.com|taobao\.com|tmall\.com|alicdn\.com|alipay\.com)\//i.test(url)) {
      win.loadURL(url).catch(() => {});
    }
    return { action: "deny" };
  });

  // Safe credential autofill ONLY inside login.taobao.com frames; never touches sliders/captchas.
  win.webContents.on("did-frame-finish-load", (_event, _isMainFrame, frameProcessId, frameRoutingId) => {
    try {
      const frame = webFrameMain.fromId(frameProcessId, frameRoutingId);
      const frameUrl = frame?.url || "";
      if (!/^https:\/\/login\.(?:m\.)?taobao\.com\//i.test(frameUrl)) return;
      const cfg = readConfig();
      const latest = cfg.accounts.find((a) => a.id === account.id);
      if (!latest) return;
      const loginId = latest.loginId || "";
      const password = decryptSecret(latest.encryptedPassword);
      if (!loginId && !password) return;
      frame.executeJavaScript(buildCredentialFillScript(loginId, password, false)).catch(() => {});
    } catch {
      // Ignore disposed frame errors.
    }
  });

  win.webContents.on("did-navigate", (_event, url) => {
    const isPortalUrl = /^https:\/\/pub\.alimama\.com\/portal\//i.test(url);
    if (!isPortalUrl) {
      const prevTimer = pendingKeepAliveTimers.get(account.id);
      if (prevTimer) {
        clearTimeout(prevTimer);
        pendingKeepAliveTimers.delete(account.id);
      }
    }

    if (isPunishOrSliderUrl(url)) {
      setAccountRuntimeStatus(account.id, {
        status: "needs_slider",
        statusText: "触发安全滑块验证，请手动滑动完成",
        lastCheckAt: new Date().toISOString(),
        lastError: "触发滑块验证"
      }, { notifyTransition: true });
      return;
    }

    if (isLoginOrRedirectFlowUrl(url)) {
      if (/^https?:\/\/login\.(?:m\.)?taobao\.com\//i.test(url)) {
        setAccountRuntimeStatus(account.id, {
          status: "expired",
          statusText: "等待手动点击登录/验证",
          lastCheckAt: new Date().toISOString(),
          lastError: ""
        });
      }
      return;
    }

    if (isPortalUrl) {
      const prevTimer = pendingKeepAliveTimers.get(account.id);
      if (prevTimer) clearTimeout(prevTimer);
      const t = setTimeout(() => {
        pendingKeepAliveTimers.delete(account.id);
        checkAccountSession(account.id, { passiveOnly: true }).catch(() => {});
      }, 2200);
      pendingKeepAliveTimers.set(account.id, t);
    }
  });

  win.on("show", () => broadcastStateToRenderer());
  win.on("hide", () => broadcastStateToRenderer());
  win.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      win.hide();
      broadcastStateToRenderer();
    }
  });
  win.on("closed", () => {
    if (accountWindows.get(account.id) === win) {
      accountWindows.delete(account.id);
    }
    broadcastStateToRenderer();
  });

  await win.loadURL(ALIMAMA_OVERVIEW_URL).catch(() => {});
  return win;
}

async function openAccountWindow(accountId, options = {}) {
  const cfg = readConfig();
  const account = cfg.accounts.find((a) => a.id === accountId);
  if (!account) throw new Error("未找到对应淘宝联盟账号");
  await ensureAccountBrowserWindow(account, { show: true, reload: Boolean(options.reload) });
  return { success: true, accountId, windowOpen: true };
}

async function ensureOnPubAlimama(account) {
  const win = await ensureAccountBrowserWindow(account, { show: false });
  await waitForPageSettle(win, 10000);
  const currentUrl = win.webContents.getURL();
  if (isPunishOrSliderUrl(currentUrl)) {
    return { ready: false, state: "needs_slider", message: "当前窗口停留在滑块验证页，请打开窗口手动滑动", win };
  }
  if (isLoginOrRedirectFlowUrl(currentUrl)) {
    return { ready: false, state: "expired", message: "当前窗口停留在登录页，请打开窗口手动登录", win };
  }
  if (!currentUrl.startsWith(ALIMAMA_ORIGIN)) {
    await win.loadURL(ALIMAMA_OVERVIEW_URL).catch(() => {});
    await waitForPageSettle(win, 12000);
    const afterUrl = win.webContents.getURL();
    if (isPunishOrSliderUrl(afterUrl)) {
      return { ready: false, state: "needs_slider", message: "触发淘宝安全滑块验证，请打开窗口手动滑动", win };
    }
    if (isLoginOrRedirectFlowUrl(afterUrl)) {
      return { ready: false, state: "expired", message: "淘宝联盟登录已失效，请打开窗口重新登录", win };
    }
  }
  return { ready: true, win };
}

async function execAlimamaFetchInWindow(win, url, fetchOptions = {}) {
  const payload = JSON.stringify({
    url,
    method: fetchOptions.method || "GET",
    headers: fetchOptions.headers || {},
    body: fetchOptions.body || null
  });
  return win.webContents.executeJavaScript(`(async function() {
    var opts = ${payload};
    var match = document.cookie.match(/(?:^|;\\s*)_tb_token_=([^;]+)/);
    var tbToken = match ? decodeURIComponent(match[1]) : 'test';
    var hasSlider = Boolean(document.querySelector('.baxia-dialog:not([style*="display: none"]), #nc_1_n1z'));
    var reqUrl = opts.url.replace('__TB_TOKEN__', encodeURIComponent(tbToken));
    var res = await fetch(reqUrl, {
      method: opts.method,
      credentials: 'include',
      headers: opts.headers,
      body: opts.body
    });
    var text = await res.text();
    return { status: res.status, url: res.url, text: text, tbToken: tbToken, hasSliderDom: hasSlider };
  })()`);
}

async function checkAccountSession(accountId, { passiveOnly = false } = {}) {
  const cfg = readConfig();
  const account = cfg.accounts.find((a) => a.id === accountId);
  if (!account) throw new Error("未找到对应账号");
  if (account.enabled === false) {
    return { accountId, status: "disabled", statusText: "已停用" };
  }

  setAccountRuntimeStatus(accountId, { status: "checking", statusText: "检测会话中..." });
  try {
    const win = await ensureAccountBrowserWindow(account, { show: false });
    await waitForPageSettle(win, 10000);
    let curUrl = win.webContents.getURL();

    if (isPunishOrSliderUrl(curUrl)) {
      setAccountRuntimeStatus(accountId, {
        status: "needs_slider",
        statusText: "触发淘宝安全滑块验证，请打开窗口手动滑块",
        lastCheckAt: new Date().toISOString(),
        lastError: "触发滑块验证"
      }, { notifyTransition: true });
      return { accountId, status: "needs_slider" };
    }

    if (isLoginOrRedirectFlowUrl(curUrl)) {
      if (isLoginJumpUrl(curUrl) || /^https?:\/\/pass\./i.test(curUrl)) {
        return { accountId, status: getAccountRuntime(accountId).status || "checking" };
      }
      setAccountRuntimeStatus(accountId, {
        status: "expired",
        statusText: "未登录，请打开窗口手动登录",
        lastCheckAt: new Date().toISOString(),
        lastError: ""
      }, { notifyTransition: true });
      return { accountId, status: "expired" };
    }

    if ((passiveOnly || win.isVisible()) && !/^https:\/\/pub\.alimama\.com\/portal\//i.test(curUrl)) {
      return { accountId, status: getAccountRuntime(accountId).status || "unknown" };
    }

    if (!passiveOnly && !win.isVisible() && (!curUrl || curUrl === "about:blank")) {
      await win.loadURL(ALIMAMA_OVERVIEW_URL).catch(() => {});
      await waitForPageSettle(win, 12000);
      curUrl = win.webContents.getURL();
      if (isPunishOrSliderUrl(curUrl)) {
        setAccountRuntimeStatus(accountId, {
          status: "needs_slider",
          statusText: "触发淘宝安全滑块验证，请打开窗口手动滑块",
          lastCheckAt: new Date().toISOString(),
          lastError: "触发滑块验证"
        }, { notifyTransition: true });
        return { accountId, status: "needs_slider" };
      }
      if (isLoginOrRedirectFlowUrl(curUrl)) {
        setAccountRuntimeStatus(accountId, {
          status: "expired",
          statusText: "未登录，请打开窗口手动登录",
          lastCheckAt: new Date().toISOString(),
          lastError: ""
        }, { notifyTransition: true });
        return { accountId, status: "expired" };
      }
    }

    if (!curUrl.startsWith(ALIMAMA_ORIGIN) || isLoginOrRedirectFlowUrl(curUrl)) {
      setAccountRuntimeStatus(accountId, {
        status: "expired",
        statusText: "未登录，请打开窗口手动登录",
        lastCheckAt: new Date().toISOString(),
        lastError: ""
      });
      return { accountId, status: "expired" };
    }

    const res = await execAlimamaFetchInWindow(win, ALIMAMA_ENDPOINTS.userLoginInfo, {
      headers: { "x-requested-with": "XMLHttpRequest", "content-type": "application/json" }
    });
    if (res.hasSliderDom) {
      setAccountRuntimeStatus(accountId, {
        status: "needs_slider",
        statusText: "页面弹出滑块验证，请打开窗口手动滑块",
        lastCheckAt: new Date().toISOString(),
        lastError: "检测到页面滑块弹窗"
      }, { notifyTransition: true });
      return { accountId, status: "needs_slider" };
    }

    let json = null;
    try {
      json = JSON.parse(res.text);
    } catch {
      json = null;
    }
    const verdict = classifyAlimamaResponse(json, res.status, res.url);
    if (verdict.state !== "ok" || !json?.success || !json?.model?.memberId) {
      const ctxRes = await execAlimamaFetchInWindow(win, ALIMAMA_ENDPOINTS.contextInfo, {
        headers: { "x-requested-with": "XMLHttpRequest" }
      });
      let ctxJson = null;
      try {
        ctxJson = JSON.parse(ctxRes.text);
      } catch {
        ctxJson = null;
      }
      const ctxVerdict = classifyAlimamaResponse(ctxJson, ctxRes.status, ctxRes.url);
      if (ctxVerdict.state === "needs_slider" || verdict.state === "needs_slider") {
        setAccountRuntimeStatus(accountId, {
          status: "needs_slider",
          statusText: "触发滑块验证，请打开窗口手动完成",
          lastCheckAt: new Date().toISOString(),
          lastError: verdict.message || ctxVerdict.message
        }, { notifyTransition: true });
        return { accountId, status: "needs_slider" };
      }
      if (ctxJson?.data?.memberid) {
        const d = ctxJson.data;
        const nowIso = new Date().toISOString();
        persistAccountProfile(accountId, {
          mmNick: d.mmNick || account.mmNick,
          memberId: String(d.memberid),
          avatar: d.avatar ? (d.avatar.startsWith("//") ? `https:${d.avatar}` : d.avatar) : account.avatar,
          lastKeepAliveAt: nowIso,
          lastCheckAt: nowIso
        });
        setAccountRuntimeStatus(accountId, {
          status: "online",
          statusText: "在线保活中",
          lastCheckAt: nowIso,
          lastKeepAliveAt: nowIso,
          lastError: ""
        });
        return { accountId, status: "online", mmNick: d.mmNick || "" };
      }
      setAccountRuntimeStatus(accountId, {
        status: "expired",
        statusText: "登录已失效，请打开窗口手动登录",
        lastCheckAt: new Date().toISOString(),
        lastError: verdict.message || ctxVerdict.message || "未检测到登录态"
      }, { notifyTransition: true });
      return { accountId, status: "expired" };
    }

    const model = json.model;
    const nowIso = new Date().toISOString();
    persistAccountProfile(accountId, {
      mmNick: String(model.memberNickName || model.tbNickName || account.mmNick || ""),
      tbNickName: String(model.tbNickName || account.tbNickName || ""),
      memberId: String(model.memberId || account.memberId || ""),
      avatar: String(model.avatar || account.avatar || ""),
      lastKeepAliveAt: nowIso,
      lastCheckAt: nowIso
    });
    setAccountRuntimeStatus(accountId, {
      status: "online",
      statusText: "在线保活中",
      lastCheckAt: nowIso,
      lastKeepAliveAt: nowIso,
      lastError: ""
    });
    return { accountId, status: "online", mmNick: model.memberNickName || "" };
  } catch (err) {
    setAccountRuntimeStatus(accountId, {
      status: "error",
      statusText: `检测异常: ${err.message}`,
      lastCheckAt: new Date().toISOString(),
      lastError: err.message
    });
    return { accountId, status: "error", error: err.message };
  }
}

function persistAccountProfile(accountId, patch) {
  const cfg = readConfig();
  const idx = cfg.accounts.findIndex((a) => a.id === accountId);
  if (idx === -1) return;
  cfg.accounts[idx] = { ...cfg.accounts[idx], ...patch };
  writeConfig(cfg);
}

async function checkAllAccounts() {
  const cfg = readConfig();
  const enabled = cfg.accounts.filter((a) => a.enabled !== false);
  const results = [];
  for (const acc of enabled) {
    results.push(await checkAccountSession(acc.id));
  }
  await sendAllUplinkHeartbeats().catch(() => {});
  return { success: true, results, state: buildRendererState() };
}

async function queryOrdersForAccount(account, params, orderNos) {
  const started = Date.now();
  const gate = await ensureOnPubAlimama(account);
  if (!gate.ready) {
    setAccountRuntimeStatus(account.id, {
      status: gate.state,
      statusText: gate.message,
      lastCheckAt: new Date().toISOString(),
      lastError: gate.message
    }, { notifyTransition: true });
    return {
      accountId: account.id,
      label: account.label,
      mmNick: account.mmNick,
      memberId: account.memberId,
      status: gate.state,
      hitCount: 0,
      orders: [],
      durationMs: Date.now() - started,
      error: gate.message
    };
  }

  const win = gate.win;
  const collected = [];
  let finalStatus = "online";
  let errorMsg = "";

  for (const orderNo of orderNos) {
    const qTypes = orderNo ? [Number(params.queryType || 2), 1] : [Number(params.queryType || 2)];
    for (const qt of [...new Set(qTypes)]) {
      const qs = new URLSearchParams(buildOrderDetailsQueryParams({
        ...params,
        orderNo,
        queryType: qt,
        tbToken: "__TB_TOKEN__"
      })).toString();
      const res = await execAlimamaFetchInWindow(win, `${ALIMAMA_ENDPOINTS.orderDetails}?${qs}`, {
        headers: {
          "x-requested-with": "XMLHttpRequest",
          "content-type": "application/x-www-form-urlencoded; charset=UTF-8"
        }
      });
      if (res.hasSliderDom) {
        finalStatus = "needs_slider";
        errorMsg = "页面弹出滑块验证，请打开窗口手动滑块";
        break;
      }
      let json = null;
      try {
        json = JSON.parse(res.text);
      } catch {
        json = null;
      }
      const verdict = classifyAlimamaResponse(json, res.status, res.url);
      if (verdict.state !== "ok") {
        finalStatus = verdict.state;
        errorMsg = verdict.message;
        break;
      }
      const rows = Array.isArray(json?.data?.result) ? json.data.result : [];
      if (rows.length > 0) {
        rows.forEach((row) => collected.push(normalizeAlimamaOrderRecord(row, account)));
        break;
      }
    }
    if (finalStatus !== "online") break;
  }

  const nowIso = new Date().toISOString();
  if (finalStatus === "online") {
    persistAccountProfile(account.id, { lastKeepAliveAt: nowIso, lastCheckAt: nowIso });
    setAccountRuntimeStatus(account.id, {
      status: "online",
      statusText: "在线保活中",
      lastKeepAliveAt: nowIso,
      lastCheckAt: nowIso,
      lastError: ""
    });
  } else {
    setAccountRuntimeStatus(account.id, {
      status: finalStatus,
      statusText: errorMsg,
      lastCheckAt: nowIso,
      lastError: errorMsg
    }, { notifyTransition: true });
  }

  return {
    accountId: account.id,
    label: account.label,
    mmNick: account.mmNick,
    memberId: account.memberId,
    status: finalStatus,
    hitCount: collected.length,
    orders: collected,
    durationMs: Date.now() - started,
    error: errorMsg
  };
}

async function queryOrdersAcrossAccounts(params = {}) {
  const cfg = readConfig();
  const idSet = Array.isArray(params.accountIds) && params.accountIds.length
    ? new Set(params.accountIds.map(String))
    : null;
  const targets = cfg.accounts.filter((acc) => acc.enabled !== false && (!idSet || idSet.has(acc.id)));
  if (!targets.length) {
    throw new Error("请先在桌面助手中添加并启用至少一个淘宝联盟账号");
  }

  const extracted = params.orderNo
    ? [String(params.orderNo).trim()]
    : Array.isArray(params.orderNos) && params.orderNos.length
      ? params.orderNos.map((x) => String(x).trim()).filter(Boolean)
      : params.text
        ? extractTaobaoOrderNumbers(params.text)
        : [];
  const orderNos = extracted.length ? extracted : [""];

  const settled = await Promise.allSettled(targets.map((acc) => queryOrdersForAccount(acc, params, orderNos)));
  const allOrders = [];
  const perAccount = [];

  settled.forEach((item, idx) => {
    const acc = targets[idx];
    if (item.status === "fulfilled") {
      allOrders.push(...item.value.orders);
      const { orders: _omit, ...meta } = item.value;
      perAccount.push(meta);
    } else {
      perAccount.push({
        accountId: acc.id,
        label: acc.label,
        mmNick: acc.mmNick,
        memberId: acc.memberId,
        status: "error",
        hitCount: 0,
        durationMs: 0,
        error: item.reason?.message || "查询失败"
      });
    }
  });

  const queriedOrderNos = orderNos.filter(Boolean);
  let diagnoseMap = {};
  if (queriedOrderNos.length > 0 && queriedOrderNos.length <= 5 && params.includeDiagnosis !== false) {
    const needDiagNos = queriedOrderNos.filter((qNo) => {
      if (params.forceDiagnose) return true;
      const hits = allOrders.filter(
        (o) => String(o.parentOrderNo || "") === qNo || String(o.childOrderNo || "") === qNo || String(o.orderNo || "") === qNo
      );
      if (!hits.length) return true;
      // If a queried ID is a parent order with child orders, check official assistant to catch any lost sibling sub-orders.
      return hits.some((o) => String(o.parentOrderNo || "") === qNo && String(o.childOrderNo || "") && String(o.childOrderNo) !== qNo);
    });
    if (needDiagNos.length > 0) {
      const diagSettled = await Promise.allSettled(
        needDiagNos.map((qNo) => diagnoseOrderAcrossAccounts({
          orderNo: qNo,
          question: params.diagnoseQuestion || "订单丢单原因查询",
          accountIds: params.accountIds
        }))
      );
      diagSettled.forEach((item, idx) => {
        if (item.status === "fulfilled" && item.value) {
          diagnoseMap[needDiagNos[idx]] = item.value;
        }
      });
    }
  }

  const summary = queriedOrderNos.length
    ? buildOrderLookupSummary({ queriedOrderNos, orders: allOrders, diagnoseMap })
    : null;

  return {
    success: true,
    source: "win_electron",
    queriedOrderNos,
    orders: allOrders,
    total: allOrders.length,
    perAccount,
    summary,
    diagnoseMap
  };
}

async function diagnoseOrderForAccount(account, orderNo, question) {
  const started = Date.now();
  const gate = await ensureOnPubAlimama(account);
  if (!gate.ready) {
    setAccountRuntimeStatus(account.id, {
      status: gate.state,
      statusText: gate.message,
      lastCheckAt: new Date().toISOString(),
      lastError: gate.message
    }, { notifyTransition: true });
    return {
      accountId: account.id,
      label: account.label,
      mmNick: account.mmNick,
      memberId: account.memberId,
      orderNo,
      status: gate.state,
      hasRelation: false,
      error: gate.message,
      durationMs: Date.now() - started
    };
  }

  const message = buildAssistantMessage(question, orderNo);
  const res = await execAlimamaFetchInWindow(gate.win, ALIMAMA_ENDPOINTS.assistantChat, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "text/event-stream"
    },
    body: JSON.stringify({ message })
  });
  if (res.hasSliderDom) {
    setAccountRuntimeStatus(account.id, {
      status: "needs_slider",
      statusText: "触发滑块验证，请打开窗口手动完成",
      lastCheckAt: new Date().toISOString(),
      lastError: "触发滑块验证"
    }, { notifyTransition: true });
    return {
      accountId: account.id,
      label: account.label,
      mmNick: account.mmNick,
      memberId: account.memberId,
      orderNo,
      status: "needs_slider",
      hasRelation: false,
      error: "触发滑块验证",
      durationMs: Date.now() - started
    };
  }

  let json = null;
  try {
    json = JSON.parse(res.text);
  } catch {
    json = null;
  }
  const verdict = classifyAlimamaResponse(json, res.status, res.url);
  if (verdict.state !== "ok") {
    setAccountRuntimeStatus(account.id, {
      status: verdict.state,
      statusText: verdict.message,
      lastCheckAt: new Date().toISOString(),
      lastError: verdict.message
    }, { notifyTransition: true });
    return {
      accountId: account.id,
      label: account.label,
      mmNick: account.mmNick,
      memberId: account.memberId,
      orderNo,
      status: verdict.state,
      hasRelation: false,
      error: verdict.message,
      durationMs: Date.now() - started
    };
  }

  const parsed = parseAssistantSseStream(res.text);
  return {
    accountId: account.id,
    label: account.label,
    mmNick: account.mmNick,
    memberId: account.memberId,
    orderNo,
    status: "online",
    hasRelation: parsed.hasRelation,
    conclusion: parsed.conclusion,
    shortSummary: parsed.shortSummary,
    parentOrderNo: parsed.parentOrderNo,
    subOrderIds: parsed.subOrderIds,
    items: parsed.items,
    usefulItems: parsed.usefulItems,
    rawText: parsed.rawText,
    error: parsed.error,
    durationMs: Date.now() - started
  };
}

async function diagnoseOrderAcrossAccounts(params = {}) {
  const orderNo = String(params.orderNo || "").trim() || extractTaobaoOrderNumbers(params.text || "")[0] || "";
  if (!orderNo) {
    throw new Error("请提供要诊断的淘宝订单号");
  }
  const question = String(params.question || ALIMAMA_PRESET_QUESTIONS[0].prompt).trim();
  const cfg = readConfig();
  const idSet = Array.isArray(params.accountIds) && params.accountIds.length
    ? new Set(params.accountIds.map(String))
    : null;
  const targets = cfg.accounts.filter((acc) => acc.enabled !== false && (!idSet || idSet.has(acc.id)));
  if (!targets.length) {
    throw new Error("请先添加并启用至少一个淘宝联盟账号");
  }

  const settled = await Promise.allSettled(targets.map((acc) => diagnoseOrderForAccount(acc, orderNo, question)));
  const results = settled.map((item, idx) => {
    const acc = targets[idx];
    if (item.status === "fulfilled") return item.value;
    return {
      accountId: acc.id,
      label: acc.label,
      mmNick: acc.mmNick,
      memberId: acc.memberId,
      orderNo,
      status: "error",
      hasRelation: false,
      error: item.reason?.message || "诊断失败",
      durationMs: 0
    };
  });

  results.sort((a, b) => Number(b.hasRelation) - Number(a.hasRelation));
  const summary = summarizeDiagnoseResults({ orderNo, results });
  return {
    success: true,
    source: "win_electron",
    orderNo,
    question,
    summary,
    results
  };
}

async function renderCertCardInMainWindow(payload = {}) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    throw new Error("主界面未就绪，无法渲染核验图");
  }
  const input = payload && typeof payload === "object" ? payload : {};
  const mimeType = input.mimeType === "image/png" ? "image/png" : "image/jpeg";
  const quality = Number.isFinite(Number(input.quality)) ? Number(input.quality) : 0.92;
  const scale = Number.isFinite(Number(input.scale)) ? Number(input.scale) : 2.5;
  const cfg = readConfig();
  const memberIds = Array.isArray(input.sensitiveIds) && input.sensitiveIds.length
    ? input.sensitiveIds
    : cfg.accounts.map((a) => a.memberId).filter(Boolean);
  const modelArg = JSON.stringify({
    ...input,
    sensitiveIds: memberIds
  });
  const optsArg = JSON.stringify({ scale, mimeType, quality });
  const rendered = await mainWindow.webContents.executeJavaScript(`
    (function() {
      if (!window.AlimamaCertCard || typeof window.AlimamaCertCard.renderCertCardToCanvas !== "function") {
        throw new Error("AlimamaCertCard 未加载");
      }
      var res = window.AlimamaCertCard.renderCertCardToCanvas(${modelArg}, ${optsArg});
      return {
        success: true,
        dataUrl: res.dataUrl,
        mimeType: res.mimeType || "image/jpeg",
        width: res.width,
        height: res.height,
        model: res.model
      };
    })();
  `);
  return rendered;
}

function restartKeepAliveScheduler() {
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
  if (IS_SMOKE_TEST) return;
  const cfg = readConfig();
  if (!cfg.keepAliveEnabled) return;
  const intervalMs = Math.max(2, cfg.keepAliveIntervalMinutes) * 60 * 1000;
  keepAliveTimer = setInterval(() => {
    const jitter = Math.floor(Math.random() * 15000);
    setTimeout(() => {
      checkAllAccounts().catch(() => {});
    }, jitter);
  }, intervalMs);
}

function readHttpBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > 2 * 1024 * 1024) {
        reject(new Error("Request body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function sendHttpJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload, null, 2));
}

function startLocalHttpApi() {
  const cfg = readConfig();
  const targetPort = IS_SMOKE_TEST ? 0 : (getCliPortOverride() ?? cfg.localPort);

  return new Promise((resolve) => {
    localServer = http.createServer(async (req, res) => {
      if (req.method === "OPTIONS") {
        res.writeHead(204, {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "*",
          "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
        });
        res.end();
        return;
      }

      const urlObj = new URL(req.url, "http://127.0.0.1");
      const pathname = urlObj.pathname;

      try {
        if (req.method === "GET" && pathname === "/api/health") {
          const state = buildRendererState();
          sendHttpJson(res, 200, {
            ok: true,
            workerId: state.workerId,
            machineName: state.machineName,
            port: actualLocalPort,
            accountsCount: state.accounts.length,
            onlineCount: state.accounts.filter((a) => a.status === "online").length
          });
          return;
        }

        if (req.method === "GET" && pathname === "/api/accounts") {
          const state = buildRendererState();
          sendHttpJson(res, 200, {
            success: true,
            helper: {
              workerId: state.workerId,
              machineName: state.machineName,
              port: actualLocalPort
            },
            accounts: state.accounts
          });
          return;
        }

        const rawBody = req.method === "POST" ? await readHttpBody(req) : "";
        const body = rawBody ? JSON.parse(rawBody) : {};

        if (req.method === "POST" && pathname === "/api/accounts/check") {
          if (body.accountId) {
            const single = await checkAccountSession(String(body.accountId));
            sendHttpJson(res, 200, { success: true, result: single, accounts: getSanitizedAccounts() });
          } else {
            const multi = await checkAllAccounts();
            sendHttpJson(res, 200, { success: true, results: multi.results, accounts: getSanitizedAccounts() });
          }
          return;
        }

        if (req.method === "POST" && pathname === "/api/accounts/open-login") {
          const result = await openAccountWindow(String(body.accountId || ""), { forceLogin: Boolean(body.forceLogin) });
          sendHttpJson(res, 200, result);
          return;
        }

        if (req.method === "POST" && pathname === "/api/orders/query") {
          const result = await queryOrdersAcrossAccounts(body);
          sendHttpJson(res, 200, result);
          return;
        }

        if (req.method === "POST" && pathname === "/api/orders/diagnose") {
          const result = await diagnoseOrderAcrossAccounts(body);
          sendHttpJson(res, 200, result);
          return;
        }

        if (req.method === "POST" && pathname === "/api/orders/render-cert") {
          const result = await renderCertCardInMainWindow(body);
          sendHttpJson(res, 200, result);
          return;
        }

        sendHttpJson(res, 404, { success: false, message: "API endpoint not found" });
      } catch (err) {
        sendHttpJson(res, 500, { success: false, message: err?.message || String(err) });
      }
    });

    localServer.on("error", (err) => {
      localServerError = err?.message || String(err);
      actualLocalPort = 0;
      broadcastStateToRenderer();
      resolve();
    });

    localServer.listen(targetPort, "127.0.0.1", () => {
      const addr = localServer.address();
      actualLocalPort = typeof addr === "object" && addr ? addr.port : targetPort;
      localServerError = "";
      broadcastStateToRenderer();
      resolve();
    });
  });
}

async function collectOnlineAuthAccounts(cfg = readConfig(), { force = false } = {}) {
  const out = [];
  for (const acc of cfg.accounts || []) {
    if (acc.enabled === false) continue;
    const rt = getAccountRuntime(acc.id);
    if (!force && rt.status !== "online") continue;
    try {
      const ses = getAccountPartitionSession(acc.id);
      const urlCookies = await ses.cookies.get({ url: "https://pub.alimama.com/" });
      const domainCookies = urlCookies.length ? urlCookies : await ses.cookies.get({ domain: ".alimama.com" });
      const jar = new Map();
      for (const c of domainCookies) {
        if (c?.name && c?.value !== undefined) {
          jar.set(c.name, `${c.name}=${c.value}`);
        }
      }
      const cookieStr = [...jar.values()].join("; ");
      if (!cookieStr || (!jar.has("_tb_token_") && !jar.has("cookie2"))) {
        continue;
      }
      out.push({
        id: acc.id,
        label: acc.label,
        loginIdMask: maskLoginId(acc.loginId),
        mmNick: acc.mmNick || "",
        tbNickName: acc.tbNickName || "",
        memberId: acc.memberId || "",
        avatar: acc.avatar || "",
        enabled: acc.enabled !== false,
        cookie: cookieStr,
        userAgent: buildCleanChromeUserAgent(ses),
        lastKeepAliveAt: rt.lastKeepAliveAt || acc.lastKeepAliveAt || "",
        lastCheckAt: rt.lastCheckAt || acc.lastCheckAt || ""
      });
    } catch {
      // Ignore single-account cookie export error.
    }
  }
  return out;
}

async function syncAuthToTarget(target, authAccounts) {
  const cfg = readConfig();
  const list = Array.isArray(authAccounts) ? authAccounts : await collectOnlineAuthAccounts(cfg, { force: true });
  if (!list.length) return { success: true, syncedCount: 0 };
  const headers = {
    "content-type": "application/json",
    ...(target.bridgeKey ? { "x-alimama-bridge-key": target.bridgeKey } : {})
  };
  const res = await fetch(`${target.url}/local/alimama/bridge/sync-auth`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      workerId: cfg.workerId,
      machineName: cfg.machineName,
      authAccounts: list
    }),
    signal: AbortSignal.timeout(10000)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function syncAuthToAllTargets({ force = true } = {}) {
  if (IS_SMOKE_TEST) return { syncedCount: 0, targets: 0 };
  const cfg = readConfig();
  const authAccounts = await collectOnlineAuthAccounts(cfg, { force });
  const targets = cfg.uplinkTargets.filter((t) => t.enabled);
  const settled = await Promise.allSettled(targets.map((t) => syncAuthToTarget(t, authAccounts)));
  return {
    success: true,
    syncedAccounts: authAccounts.length,
    targets: targets.length,
    okTargets: settled.filter((s) => s.status === "fulfilled").length
  };
}

async function sendTargetHeartbeat(target) {
  const cfg = readConfig();
  const client = uplinkClients.get(target.id) || {};
  const headers = {
    "content-type": "application/json",
    ...(target.bridgeKey ? { "x-alimama-bridge-key": target.bridgeKey } : {})
  };
  const authAccounts = cfg.syncAuthToUplink !== false
    ? await collectOnlineAuthAccounts(cfg, { force: false })
    : [];
  const payload = {
    workerId: cfg.workerId,
    machineName: cfg.machineName,
    version: app.getVersion(),
    localPort: actualLocalPort,
    keepAliveEnabled: cfg.keepAliveEnabled,
    accounts: getSanitizedAccounts(cfg),
    ...(authAccounts.length ? { authAccounts } : {})
  };
  try {
    const res = await fetch(`${target.url}/local/alimama/bridge/heartbeat`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    uplinkClients.set(target.id, {
      ...client,
      lastHeartbeatAt: new Date().toISOString(),
      lastError: ""
    });
  } catch (err) {
    uplinkClients.set(target.id, {
      ...client,
      lastError: err?.message || "心跳上报失败"
    });
  }
  broadcastStateToRenderer();
}

async function sendAllUplinkHeartbeats() {
  if (IS_SMOKE_TEST) return;
  const cfg = readConfig();
  const targets = cfg.uplinkTargets.filter((t) => t.enabled);
  await Promise.allSettled(targets.map((t) => sendTargetHeartbeat(t)));
}

async function executeWorkerTask(target, task) {
  const { taskId, type, payload } = task || {};
  if (!taskId) return;
  let ok = true;
  let result = null;
  let error = "";

  try {
    if (type === "query_orders") {
      result = await queryOrdersAcrossAccounts(payload || {});
    } else if (type === "diagnose_order") {
      result = await diagnoseOrderAcrossAccounts(payload || {});
    } else if (type === "render_cert") {
      result = await renderCertCardInMainWindow(payload || {});
    } else if (type === "check_accounts") {
      result = payload?.accountId
        ? await checkAccountSession(String(payload.accountId))
        : await checkAllAccounts();
    } else if (type === "open_login") {
      result = await openAccountWindow(String(payload?.accountId || ""), { forceLogin: Boolean(payload?.forceLogin) });
    } else if (type === "sync_auth") {
      result = await syncAuthToAllTargets({ force: payload?.force !== false });
    } else {
      throw new Error(`未知任务类型: ${type}`);
    }
  } catch (err) {
    ok = false;
    error = err?.message || String(err);
  }

  const headers = {
    "content-type": "application/json",
    ...(target.bridgeKey ? { "x-alimama-bridge-key": target.bridgeKey } : {})
  };
  await fetch(`${target.url}/local/alimama/bridge/task-result`, {
    method: "POST",
    headers,
    body: JSON.stringify({ taskId, ok, result, error }),
    signal: AbortSignal.timeout(10000)
  }).catch(() => {});
}

function stopAllUplinkStreams() {
  for (const client of uplinkClients.values()) {
    client.stopped = true;
    if (client.reconnectTimer) clearTimeout(client.reconnectTimer);
    if (client.heartbeatTimer) clearInterval(client.heartbeatTimer);
    if (client.abortController) client.abortController.abort();
  }
  uplinkClients.clear();
}

function connectUplinkTarget(target) {
  if (IS_SMOKE_TEST || !target.enabled || !target.url) return;
  const cfg = readConfig();
  const state = {
    targetId: target.id,
    stopped: false,
    streamConnected: false,
    lastHeartbeatAt: "",
    lastError: "",
    backoffMs: 2000,
    abortController: null,
    reconnectTimer: null,
    heartbeatTimer: null
  };
  uplinkClients.set(target.id, state);

  state.heartbeatTimer = setInterval(() => {
    if (!state.stopped) sendTargetHeartbeat(target).catch(() => {});
  }, HEARTBEAT_INTERVAL_MS);

  const pumpStream = async () => {
    if (state.stopped) return;
    state.abortController = new AbortController();
    const streamUrl = `${target.url}/local/alimama/bridge/worker-stream?workerId=${encodeURIComponent(cfg.workerId)}&machineName=${encodeURIComponent(cfg.machineName)}`;
    const headers = {
      accept: "text/event-stream",
      ...(target.bridgeKey ? { "x-alimama-bridge-key": target.bridgeKey } : {})
    };
    try {
      const response = await fetch(streamUrl, {
        method: "GET",
        headers,
        signal: state.abortController.signal
      });
      if (!response.ok || !response.body) {
        throw new Error(`Stream HTTP ${response.status}`);
      }
      state.streamConnected = true;
      state.backoffMs = 2000;
      state.lastError = "";
      broadcastStateToRenderer();
      await sendTargetHeartbeat(target);

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let currentEvent = "message";
      let dataLines = [];

      while (!state.stopped) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (line === "") {
            if (dataLines.length) {
              const rawData = dataLines.join("\n");
              if (currentEvent === "task") {
                try {
                  const taskObj = JSON.parse(rawData);
                  executeWorkerTask(target, taskObj).catch(() => {});
                } catch {
                  // Ignore malformed SSE task frame.
                }
              }
            }
            currentEvent = "message";
            dataLines = [];
            continue;
          }
          if (line.startsWith(":")) continue;
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            dataLines.push(line.slice(5).trim());
          }
        }
      }
    } catch (err) {
      if (!state.stopped) {
        state.lastError = err?.message || "连接断开";
      }
    } finally {
      state.streamConnected = false;
      broadcastStateToRenderer();
      if (!state.stopped) {
        const waitMs = state.backoffMs;
        state.backoffMs = Math.min(30000, Math.round(state.backoffMs * 1.6));
        state.reconnectTimer = setTimeout(pumpStream, waitMs);
      }
    }
  };

  pumpStream().catch(() => {});
}

function restartAllUplinks() {
  stopAllUplinkStreams();
  if (IS_SMOKE_TEST) return;
  const cfg = readConfig();
  for (const target of cfg.uplinkTargets) {
    if (target.enabled) connectUplinkTarget(target);
  }
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 980,
    minHeight: 660,
    show: !IS_SMOKE_TEST,
    title: "淘宝联盟多号查单与保活助手",
    icon: ICON_PATH,
    backgroundColor: "#f3f5f9",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.once("ready-to-show", () => {
    if (!IS_SMOKE_TEST) {
      showMainWindow();
    }
  });

  if (IS_SMOKE_TEST) {
    let finished = false;
    const smokeTimer = setTimeout(() => {
      if (finished) return;
      finished = true;
      console.error("ALIMAMA_HELPER_SMOKE_FAIL timeout");
      isQuitting = true;
      app.exit(1);
    }, 15000);

    mainWindow.webContents.once("did-finish-load", async () => {
      try {
        const probe = await mainWindow.webContents.executeJavaScript(
          "({ title: document.title, hasBridge: typeof window.AlimamaHelper === 'object', hasCertCard: typeof window.AlimamaCertCard === 'object', hasRoot: Boolean(document.querySelector('#appShell')) })"
        );
        const healthRes = await fetch(`http://127.0.0.1:${actualLocalPort}/api/health`);
        const healthJson = await healthRes.json();
        if (finished) return;
        finished = true;
        clearTimeout(smokeTimer);
        if (!probe.hasBridge || !probe.hasCertCard || !probe.hasRoot || !healthJson?.ok) {
          console.error("ALIMAMA_HELPER_SMOKE_FAIL invalid probe", JSON.stringify({ probe, healthJson }));
          isQuitting = true;
          app.exit(1);
          return;
        }
        console.log("ALIMAMA_HELPER_SMOKE_OK", JSON.stringify({ probe, healthPort: actualLocalPort }));
        isQuitting = true;
        app.exit(0);
      } catch (err) {
        if (finished) return;
        finished = true;
        clearTimeout(smokeTimer);
        console.error("ALIMAMA_HELPER_SMOKE_FAIL", err?.message || err);
        isQuitting = true;
        app.exit(1);
      }
    });
  }

  mainWindow.on("close", (event) => {
    const cfg = readConfig();
    if (!IS_SMOKE_TEST && !isQuitting && cfg.closeToTray !== false) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.loadFile(path.join(__dirname, "index.html"));
}

function setupTrayAndMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: "助手",
      submenu: [
        { label: "打开主界面", click: () => showMainWindow() },
        { label: "立即全账号保活检测", click: () => checkAllAccounts().catch(() => {}) },
        { type: "separator" },
        {
          label: "彻底退出",
          click: () => {
            isQuitting = true;
            app.quit();
          }
        }
      ]
    },
    {
      label: "视图",
      submenu: [
        { role: "reload", label: "刷新界面" },
        { role: "toggleDevTools", label: "开发者工具" }
      ]
    }
  ]));

  if (fs.existsSync(ICON_PATH)) {
    tray = new Tray(ICON_PATH);
    tray.setToolTip("淘宝联盟多号查单助手");
    tray.on("click", () => showMainWindow());
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: "打开查单助手", click: () => showMainWindow() },
      { label: "全账号保活巡检", click: () => checkAllAccounts().catch(() => {}) },
      { type: "separator" },
      {
        label: "彻底退出",
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ]));
  }
}

function registerIpc() {
  ipcMain.handle("helper:get-state", () => buildRendererState());

  ipcMain.handle("helper:save-account", async (_ev, payload = {}) => {
    const cfg = readConfig();
    const id = String(payload.id || "").trim() || `acc-${Date.now().toString(36)}`;
    const idx = cfg.accounts.findIndex((a) => a.id === id);
    const label = String(payload.label || "").trim() || String(payload.loginId || "").trim() || `联盟账号 ${cfg.accounts.length + 1}`;
    const loginId = String(payload.loginId || "").trim();
    const plainPwd = String(payload.password || "");

    if (idx >= 0) {
      const prev = cfg.accounts[idx];
      cfg.accounts[idx] = {
        ...prev,
        label,
        loginId: payload.loginId !== undefined ? loginId : prev.loginId,
        encryptedPassword: plainPwd ? encryptSecret(plainPwd) : prev.encryptedPassword,
        enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : prev.enabled
      };
    } else {
      cfg.accounts.push({
        id,
        label,
        loginId,
        encryptedPassword: plainPwd ? encryptSecret(plainPwd) : "",
        enabled: payload.enabled !== false,
        mmNick: "",
        tbNickName: "",
        memberId: "",
        avatar: "",
        lastKeepAliveAt: "",
        lastCheckAt: ""
      });
    }
    writeConfig(cfg);
    broadcastStateToRenderer();
    sendAllUplinkHeartbeats().catch(() => {});
    return { success: true, accountId: id, state: buildRendererState() };
  });

  ipcMain.handle("helper:delete-account", async (_ev, accountId) => {
    const id = String(accountId || "").trim();
    destroyAccountWindow(id);
    accountRuntime.delete(id);
    const cfg = readConfig();
    cfg.accounts = cfg.accounts.filter((a) => a.id !== id);
    writeConfig(cfg);
    broadcastStateToRenderer();
    sendAllUplinkHeartbeats().catch(() => {});
    return { success: true, state: buildRendererState() };
  });

  ipcMain.handle("helper:toggle-account", async (_ev, accountId, enabled) => {
    const id = String(accountId || "").trim();
    const cfg = readConfig();
    const idx = cfg.accounts.findIndex((a) => a.id === id);
    if (idx >= 0) {
      cfg.accounts[idx].enabled = Boolean(enabled);
      writeConfig(cfg);
      if (!enabled) destroyAccountWindow(id);
    }
    broadcastStateToRenderer();
    sendAllUplinkHeartbeats().catch(() => {});
    return { success: true, state: buildRendererState() };
  });

  ipcMain.handle("helper:open-account-window", (_ev, accountId, opts) => openAccountWindow(accountId, opts));
  ipcMain.handle("helper:check-account", (_ev, accountId) => checkAccountSession(accountId));
  ipcMain.handle("helper:check-all-accounts", () => checkAllAccounts());
  ipcMain.handle("helper:query-orders", (_ev, params) => queryOrdersAcrossAccounts(params));
  ipcMain.handle("helper:diagnose-order", (_ev, params) => diagnoseOrderAcrossAccounts(params));
  ipcMain.handle("helper:reconnect-uplinks", () => {
    restartAllUplinks();
    return { success: true, state: buildRendererState() };
  });
  ipcMain.handle("helper:sync-auth-now", async () => {
    const res = await syncAuthToAllTargets({ force: true });
    return { ...res, state: buildRendererState() };
  });
  ipcMain.handle("helper:open-external", (_ev, url) => {
    const norm = normalizeHttpUrl(url);
    if (norm) shell.openExternal(norm);
    return Boolean(norm);
  });

  ipcMain.handle("helper:copy-image-data-url", (_ev, dataUrl) => {
    const raw = String(dataUrl || "");
    if (!raw.startsWith("data:image/")) {
      return { success: false, message: "无效图片数据" };
    }
    const img = nativeImage.createFromDataURL(raw);
    if (img.isEmpty()) {
      return { success: false, message: "图片解码失败" };
    }
    clipboard.writeImage(img);
    return { success: true };
  });

  ipcMain.handle("helper:save-settings", async (_ev, patch = {}) => {
    const cfg = readConfig();
    if (patch.keepAliveEnabled !== undefined) cfg.keepAliveEnabled = Boolean(patch.keepAliveEnabled);
    if (patch.keepAliveIntervalMinutes !== undefined) {
      cfg.keepAliveIntervalMinutes = Math.min(60, Math.max(2, Number(patch.keepAliveIntervalMinutes) || 10));
    }
    if (patch.syncAuthToUplink !== undefined) cfg.syncAuthToUplink = Boolean(patch.syncAuthToUplink);
    if (patch.closeToTray !== undefined) cfg.closeToTray = Boolean(patch.closeToTray);
    if (patch.machineName !== undefined && String(patch.machineName).trim()) {
      cfg.machineName = String(patch.machineName).trim().slice(0, 60);
    }
    if (patch.localPort !== undefined) {
      const p = Math.trunc(Number(patch.localPort));
      if (Number.isFinite(p) && p >= 1024 && p <= 65535) cfg.localPort = p;
    }
    if (Array.isArray(patch.uplinkTargets)) {
      const prevKeyMap = new Map(cfg.uplinkTargets.map((item) => [item.id, item.bridgeKey || ""]));
      cfg.uplinkTargets = patch.uplinkTargets.map((t, idx) => {
        const id = String(t.id || `uplink-${Date.now().toString(36)}-${idx}`);
        const incomingKey = String(t.bridgeKey || "").trim();
        const bridgeKey = t.clearBridgeKey ? "" : (incomingKey || prevKeyMap.get(id) || "");
        return {
          id,
          label: String(t.label || t.url || `上报节点 ${idx + 1}`).trim(),
          url: normalizeHttpUrl(t.url),
          bridgeKey,
          enabled: t.enabled !== false
        };
      }).filter((t) => t.url);
    }
    writeConfig(cfg);
    restartKeepAliveScheduler();
    restartAllUplinks();
    broadcastStateToRenderer();
    return { success: true, state: buildRendererState() };
  });

  ipcMain.handle("account-win:refill", async (event) => {
    const senderWc = event.sender;
    for (const [accountId, win] of accountWindows.entries()) {
      if (!win.isDestroyed() && win.webContents.id === senderWc.id) {
        const acc = readConfig().accounts.find((a) => a.id === accountId);
        if (!acc) return false;
        fillCredentialsInLoginFrames(win, acc, true);
        return true;
      }
    }
    return false;
  });

  ipcMain.handle("account-win:recheck", async (event) => {
    const senderWc = event.sender;
    for (const [accountId, win] of accountWindows.entries()) {
      if (!win.isDestroyed() && win.webContents.id === senderWc.id) {
        return checkAccountSession(accountId);
      }
    }
    return null;
  });
}

const gotLock = IS_SMOKE_TEST ? true : app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => showMainWindow());

  app.whenReady().then(async () => {
    if (process.platform === "win32") {
      app.setAppUserModelId("com.youchat.alimamahelper");
    }
    registerIpc();
    await startLocalHttpApi();
    createMainWindow();
    if (!IS_SMOKE_TEST) {
      setupTrayAndMenu();
      restartKeepAliveScheduler();
      restartAllUplinks();
      setTimeout(() => {
        checkAllAccounts().catch(() => {});
      }, 3500);
    }
  });

  app.on("before-quit", () => {
    isQuitting = true;
    stopAllUplinkStreams();
    if (keepAliveTimer) clearInterval(keepAliveTimer);
    if (localServer) {
      try {
        localServer.close();
      } catch {
        // Ignore close error.
      }
    }
    for (const id of [...accountWindows.keys()]) {
      destroyAccountWindow(id);
    }
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin" && isQuitting) {
      app.quit();
    }
  });
}
