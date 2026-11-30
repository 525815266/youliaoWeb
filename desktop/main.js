const fs = require("node:fs");
const path = require("node:path");
const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  Notification,
  clipboard,
  desktopCapturer,
  globalShortcut,
  ipcMain,
  nativeImage,
  screen,
  shell
} = require("electron");

function resolveIconPath() {
  if (app.isPackaged) {
    const unpacked = path.join(process.resourcesPath, "app.asar.unpacked", "assets", "icon.ico");
    if (fs.existsSync(unpacked)) return unpacked;
  }
  return path.join(__dirname, "assets", "icon.ico");
}

const ICON_PATH = resolveIconPath();
const DEFAULT_SERVERS = [
  { id: "primary-ipv4", label: "主工作台 IPv4 (yzkf.444s.cn:8001)", url: "https://yzkf.444s.cn:8001", builtin: true },
  { id: "primary-ipv6", label: "主工作台 IPv6 (yzkf.xmmhsj.cn:8001)", url: "https://yzkf.xmmhsj.cn:8001", builtin: true }
];
const LEGACY_LAN_URLS = new Set([
  "http://192.168.9.83:5177",
  "http://192.168.9.83:5178",
  "http://127.0.0.1:5177"
]);

let mainWindow = null;
let serverConfigWindow = null;
let tray = null;
let captureWindow = null;
let isQuitting = false;
let unreadCount = 0;
const secondaryWindows = new Map();
const IS_SMOKE_TEST = process.argv.includes("--smoke-test");

function getConfigPath() {
  return path.join(app.getPath("userData"), "desktop-config.json");
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeServerUrl(input) {
  const raw = String(input || "").trim().replace(/\/+$/, "");
  if (!raw) return "";
  let candidate = raw;
  if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(candidate)) {
    const isPrivateOrLocal = /^(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/i.test(candidate);
    candidate = `${isPrivateOrLocal ? "http" : "https"}://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.host) {
      return "";
    }
    const cleanPath = parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return "";
  }
}

function isAllowedHttpUrl(value) {
  return Boolean(normalizeServerUrl(value));
}

function getBuiltinUrlSet() {
  return new Set(DEFAULT_SERVERS.map((s) => s.url));
}

function sanitizeCustomServers(list) {
  if (!Array.isArray(list)) return [];
  const builtinSet = getBuiltinUrlSet();
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const normUrl = normalizeServerUrl(item?.url);
    if (!normUrl || builtinSet.has(normUrl) || seen.has(normUrl)) continue;
    seen.add(normUrl);
    let fallbackHost = normUrl;
    try {
      fallbackHost = new URL(normUrl).host || normUrl;
    } catch {
      // Keep raw URL as label fallback.
    }
    const rawLabel = String(item?.label || "").trim().slice(0, 60);
    out.push({
      id: String(item?.id || `custom-${out.length + 1}`),
      label: rawLabel || fallbackHost,
      url: normUrl,
      builtin: false
    });
    if (out.length >= 20) break;
  }
  return out;
}

function getAllServers(cfg = readConfig()) {
  return [...DEFAULT_SERVERS, ...sanitizeCustomServers(cfg?.customServers)];
}

function readConfig() {
  const defaults = {
    serverUrl: DEFAULT_SERVERS[0].url,
    customServers: [],
    closeToTray: true,
    bounds: { width: 1440, height: 900 }
  };
  try {
    const filePath = getConfigPath();
    if (!fs.existsSync(filePath)) return defaults;
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const customServers = sanitizeCustomServers(raw?.customServers);
    const customUrlSet = new Set(customServers.map((s) => s.url));
    let serverUrl = normalizeServerUrl(raw?.serverUrl) || defaults.serverUrl;
    if (LEGACY_LAN_URLS.has(serverUrl) && !customUrlSet.has(serverUrl)) {
      serverUrl = defaults.serverUrl;
    }
    return {
      ...defaults,
      ...raw,
      serverUrl,
      customServers,
      closeToTray: raw?.closeToTray !== false,
      bounds: { ...defaults.bounds, ...(raw?.bounds || {}) }
    };
  } catch {
    return defaults;
  }
}

function writeConfig(next) {
  try {
    const filePath = getConfigPath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  } catch {
    // Ignore non-fatal config persistence errors.
  }
}

function getCliServerOverride() {
  const arg = process.argv.find((item) => item.startsWith("--server="));
  if (!arg) return "";
  return normalizeServerUrl(arg.slice("--server=".length));
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
  mainWindow.flashFrame(false);
}

function loadMainWindowUrl(url) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const targetUrl = String(url || DEFAULT_SERVERS[0].url);
  mainWindow.loadURL(targetUrl).catch((err) => {
    if (IS_SMOKE_TEST) return;
    const ipv6Url = DEFAULT_SERVERS[1].url;
    const safeUrl = escapeHtml(targetUrl);
    const safeErr = escapeHtml(err?.message || "连接超时或服务器不可达");
    mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(`<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8" /><title>连接失败 - 悠聊客服工作台</title></head>
<body style="font-family:'Microsoft YaHei UI','Microsoft YaHei',sans-serif;padding:48px;background:#f3f5f9;color:#111827;margin:0">
  <div style="max-width:560px;margin:32px auto;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:28px;box-shadow:0 8px 24px rgba(15,23,42,.06)">
    <h2 style="margin:0 0 10px;font-size:20px">无法连接到工作台服务</h2>
    <p style="margin:0 0 8px;color:#475569;font-size:14px">目标地址：<code style="background:#f1f5f9;padding:2px 6px;border-radius:6px">${safeUrl}</code></p>
    <p style="margin:0 0 20px;color:#64748b;font-size:13px">失败原因：${safeErr}</p>
    <div style="display:flex;flex-wrap:wrap;gap:10px">
      <button type="button" onclick="window.YouChatDesktop?.switchServer(${JSON.stringify(targetUrl)})" style="border:0;background:#4f46e5;color:#fff;padding:9px 16px;border-radius:8px;font-weight:600;cursor:pointer">重试连接</button>
      <button type="button" onclick="window.YouChatDesktop?.switchServer(${JSON.stringify(ipv6Url)})" style="border:1px solid #cbd5e1;background:#fff;color:#111827;padding:9px 14px;border-radius:8px;font-weight:600;cursor:pointer">切换 IPv6 节点</button>
      <button type="button" onclick="window.YouChatDesktop?.openServerConfig()" style="border:1px solid #cbd5e1;background:#fff;color:#111827;padding:9px 14px;border-radius:8px;font-weight:600;cursor:pointer">自定义登录地址</button>
    </div>
  </div>
</body>
</html>`)}`);
  });
}

function switchServerUrl(url) {
  const norm = normalizeServerUrl(url);
  if (!norm) return false;
  const cfg = readConfig();
  cfg.serverUrl = norm;
  writeConfig(cfg);
  rebuildMenus();
  loadMainWindowUrl(cfg.serverUrl);
  return true;
}

function openServerConfigWindow() {
  if (serverConfigWindow && !serverConfigWindow.isDestroyed()) {
    if (serverConfigWindow.isMinimized()) serverConfigWindow.restore();
    serverConfigWindow.show();
    serverConfigWindow.focus();
    return serverConfigWindow;
  }
  const hasParent = Boolean(mainWindow && !mainWindow.isDestroyed());
  serverConfigWindow = new BrowserWindow({
    width: 540,
    height: 520,
    resizable: false,
    minimizable: false,
    maximizable: false,
    autoHideMenuBar: true,
    title: "自定义登录地址 - 悠聊客服工作台",
    icon: ICON_PATH,
    parent: hasParent ? mainWindow : undefined,
    modal: hasParent,
    backgroundColor: "#f4f6fb",
    webPreferences: {
      preload: path.join(__dirname, "server-config-preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  serverConfigWindow.setMenuBarVisibility(false);
  serverConfigWindow.on("closed", () => {
    serverConfigWindow = null;
  });
  serverConfigWindow.loadFile(path.join(__dirname, "server-config.html"));
  return serverConfigWindow;
}

function saveCustomServer(payload = {}) {
  const normUrl = normalizeServerUrl(payload?.url);
  if (!normUrl) {
    return { ok: false, error: "请输入有效的 http:// 或 https:// 地址（例如 https://yzkf.444s.cn:8001）" };
  }
  const cfg = readConfig();
  const builtin = DEFAULT_SERVERS.find((s) => s.url === normUrl);
  let targetServer = builtin;
  if (!builtin) {
    let fallbackHost = normUrl;
    try {
      fallbackHost = new URL(normUrl).host || normUrl;
    } catch {
      // Keep URL fallback.
    }
    const cleanLabel = String(payload?.label || "").trim().slice(0, 60) || fallbackHost;
    const existingList = sanitizeCustomServers(cfg.customServers).filter((item) => item.url !== normUrl);
    targetServer = {
      id: `custom-${Date.now().toString(36)}`,
      label: cleanLabel,
      url: normUrl,
      builtin: false
    };
    cfg.customServers = [targetServer, ...existingList].slice(0, 20);
  }
  if (!payload?.openInNewWindow) {
    cfg.serverUrl = normUrl;
  }
  writeConfig(cfg);
  rebuildMenus();

  if (payload?.openInNewWindow) {
    openSecondaryServerWindow(targetServer || { label: normUrl, url: normUrl });
  } else {
    loadMainWindowUrl(normUrl);
  }
  if (serverConfigWindow && !serverConfigWindow.isDestroyed()) {
    serverConfigWindow.close();
  }
  return { ok: true, url: normUrl, server: targetServer };
}

function removeCustomServer(url) {
  const normUrl = normalizeServerUrl(url);
  if (!normUrl) return { ok: false };
  const cfg = readConfig();
  cfg.customServers = sanitizeCustomServers(cfg.customServers).filter((item) => item.url !== normUrl);
  let switchedToDefault = false;
  if (cfg.serverUrl === normUrl) {
    cfg.serverUrl = DEFAULT_SERVERS[0].url;
    switchedToDefault = true;
  }
  writeConfig(cfg);
  rebuildMenus();
  if (switchedToDefault) {
    loadMainWindowUrl(cfg.serverUrl);
  }
  return { ok: true, serverUrl: cfg.serverUrl };
}

function attachPopupWindowHandler(win) {
  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const currentOrigin = new URL(win.webContents.getURL()).origin;
      const targetOrigin = new URL(url).origin;
      if (targetOrigin === currentOrigin) {
        return {
          action: "allow",
          overrideBrowserWindowOptions: {
            width: 1200,
            height: 800,
            icon: ICON_PATH,
            webPreferences: {
              preload: path.join(__dirname, "preload.js"),
              contextIsolation: true,
              nodeIntegration: false,
              sandbox: true
            }
          }
        };
      }
    } catch {
      // Fall through to external handling.
    }
    if (isAllowedHttpUrl(url)) shell.openExternal(url);
    return { action: "deny" };
  });
}

function openSecondaryServerWindow(srv = {}) {
  const url = String(srv.url || "").trim().replace(/\/+$/, "");
  if (!isAllowedHttpUrl(url)) return null;
  const key = String(srv.id || url);
  const existing = secondaryWindows.get(key);
  if (existing && !existing.isDestroyed()) {
    if (existing.isMinimized()) existing.restore();
    existing.show();
    existing.focus();
    return existing;
  }

  const label = String(srv.label || url);
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 980,
    minHeight: 640,
    title: `悠聊客服工作台 - ${label}`,
    icon: ICON_PATH,
    backgroundColor: "#0b1120",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      partition: `persist:node-${key.replace(/[^a-zA-Z0-9_-]/g, "_")}`,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  secondaryWindows.set(key, win);
  win.on("closed", () => {
    if (secondaryWindows.get(key) === win) secondaryWindows.delete(key);
  });
  attachPopupWindowHandler(win);
  win.loadURL(url).catch(() => {});
  return win;
}

function buildMenuTemplate() {
  const cfg = readConfig();
  const servers = getAllServers(cfg);
  return [
    {
      label: "工作台",
      submenu: [
        { label: "打开主窗口", click: () => showMainWindow() },
        { label: "区域截图 (Alt+A)", click: () => triggerInteractiveScreenshot({ sendEventToMain: true }) },
        { type: "separator" },
        {
          label: "关闭窗口时最小化到托盘",
          type: "checkbox",
          checked: cfg.closeToTray !== false,
          click: (menuItem) => {
            const latest = readConfig();
            latest.closeToTray = Boolean(menuItem.checked);
            writeConfig(latest);
            rebuildMenus();
          }
        },
        { type: "separator" },
        {
          label: "退出悠聊工作台",
          click: () => {
            isQuitting = true;
            app.quit();
          }
        }
      ]
    },
    {
      label: "切换服务器",
      submenu: [
        ...servers.map((srv) => ({
          label: srv.label,
          type: "radio",
          checked: cfg.serverUrl === srv.url,
          click: () => switchServerUrl(srv.url)
        })),
        { type: "separator" },
        {
          label: "在新窗口打开节点",
          submenu: servers.map((srv) => ({
            label: srv.label,
            click: () => openSecondaryServerWindow(srv)
          }))
        },
        { type: "separator" },
        {
          label: "自定义登录地址...",
          accelerator: "CommandOrControl+Shift+L",
          click: () => openServerConfigWindow()
        }
      ]
    },
    {
      label: "视图",
      submenu: [
        { role: "reload", label: "刷新页面" },
        { role: "forceReload", label: "强制刷新" },
        { role: "toggleDevTools", label: "开发者工具" },
        { type: "separator" },
        { role: "resetZoom", label: "重置缩放" },
        { role: "zoomIn", label: "放大" },
        { role: "zoomOut", label: "缩小" }
      ]
    }
  ];
}

function rebuildMenus() {
  Menu.setApplicationMenu(Menu.buildFromTemplate(buildMenuTemplate()));
  if (!tray) return;
  const cfg = readConfig();
  const servers = getAllServers(cfg);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "打开工作台", click: () => showMainWindow() },
      { label: "区域截图 (Alt+A)", click: () => triggerInteractiveScreenshot({ sendEventToMain: true }) },
      { type: "separator" },
      ...servers.map((srv) => ({
        label: `切换到 ${srv.label}`,
        type: "radio",
        checked: cfg.serverUrl === srv.url,
        click: () => switchServerUrl(srv.url)
      })),
      {
        label: "在新窗口打开节点",
        submenu: servers.map((srv) => ({
          label: srv.label,
          click: () => openSecondaryServerWindow(srv)
        }))
      },
      {
        label: "自定义登录地址...",
        click: () => openServerConfigWindow()
      },
      { type: "separator" },
      {
        label: "彻底退出",
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ])
  );
}

function updateUnreadIndicators(nextCount) {
  unreadCount = Math.max(0, Number(nextCount || 0));
  if (tray) {
    tray.setToolTip(unreadCount > 0 ? `悠聊客服工作台 (${unreadCount} 条未读)` : "悠聊客服工作台");
  }
  if (process.platform === "win32" && mainWindow && !mainWindow.isDestroyed()) {
    if (unreadCount > 0) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="8" fill="#dc2626"/><text x="8" y="11" font-family="Arial" font-size="9" font-weight="bold" fill="#fff" text-anchor="middle">${unreadCount > 9 ? "9+" : unreadCount}</text></svg>`;
      const badge = nativeImage.createFromDataURL(`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`);
      mainWindow.setOverlayIcon(badge, `${unreadCount} 条未读消息`);
    } else {
      mainWindow.setOverlayIcon(null, "");
    }
  }
}

async function triggerInteractiveScreenshot({ sendEventToMain = false } = {}) {
  if (captureWindow && !captureWindow.isDestroyed()) {
    captureWindow.focus();
    return null;
  }
  const display = screen.getPrimaryDisplay();
  const { width, height } = display.bounds;
  const scaleFactor = display.scaleFactor || 1;
  const sources = await desktopCapturer.getSources({
    types: ["screen"],
    thumbnailSize: {
      width: Math.max(1, Math.round(width * scaleFactor)),
      height: Math.max(1, Math.round(height * scaleFactor))
    }
  });
  const primarySource = sources[0];
  if (!primarySource) throw new Error("未获取到桌面屏幕源");
  const fullImage = primarySource.thumbnail;
  const fullDataUrl = fullImage.toDataURL();

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (captureWindow && !captureWindow.isDestroyed()) {
        captureWindow.close();
      }
      captureWindow = null;
      showMainWindow();
      if (result?.dataUrl && sendEventToMain && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("desktop:screenshot-ready", result.dataUrl);
      }
      resolve(result);
    };

    captureWindow = new BrowserWindow({
      x: display.bounds.x,
      y: display.bounds.y,
      width,
      height,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      movable: false,
      fullscreenable: false,
      webPreferences: {
        preload: path.join(__dirname, "capture-preload.js"),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    });

    const onConfirm = (_, rect) => {
      try {
        const dpr = Number(rect?.dpr || scaleFactor || 1);
        const cropRect = {
          x: Math.max(0, Math.round(Number(rect.x || 0) * dpr)),
          y: Math.max(0, Math.round(Number(rect.y || 0) * dpr)),
          width: Math.max(1, Math.round(Number(rect.width || 1) * dpr)),
          height: Math.max(1, Math.round(Number(rect.height || 1) * dpr))
        };
        const cropped = fullImage.crop(cropRect);
        clipboard.writeImage(cropped);
        finish({ dataUrl: cropped.toDataURL() });
      } catch {
        finish(null);
      }
    };
    const onCancel = () => finish(null);

    ipcMain.once("capture:confirm", onConfirm);
    ipcMain.once("capture:cancel", onCancel);
    captureWindow.on("closed", () => {
      ipcMain.removeListener("capture:confirm", onConfirm);
      ipcMain.removeListener("capture:cancel", onCancel);
      finish(null);
    });
    captureWindow.loadFile(path.join(__dirname, "capture-overlay.html"));
    captureWindow.webContents.once("did-finish-load", () => {
      captureWindow?.webContents.send("capture:init", { dataUrl: fullDataUrl });
    });
  });
}

function createMainWindow() {
  const cfg = readConfig();
  const targetUrl = getCliServerOverride() || cfg.serverUrl;
  mainWindow = new BrowserWindow({
    width: Math.max(1080, Number(cfg.bounds?.width || 1440)),
    height: Math.max(700, Number(cfg.bounds?.height || 900)),
    minWidth: 1020,
    minHeight: 660,
    show: !IS_SMOKE_TEST,
    title: "悠聊客服工作台",
    icon: ICON_PATH,
    backgroundColor: "#f3f5f9",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  attachPopupWindowHandler(mainWindow);

  if (IS_SMOKE_TEST) {
    let finished = false;
    const smokeTimer = setTimeout(() => {
      if (finished) return;
      finished = true;
      console.error("DESKTOP_SMOKE_FAIL timeout loading", targetUrl);
      isQuitting = true;
      app.exit(1);
    }, 15000);

    mainWindow.webContents.once("did-fail-load", (_ev, code, desc) => {
      if (finished) return;
      finished = true;
      clearTimeout(smokeTimer);
      console.error("DESKTOP_SMOKE_FAIL did-fail-load", code, desc, targetUrl);
      isQuitting = true;
      app.exit(1);
    });

    mainWindow.webContents.once("did-finish-load", async () => {
      try {
        const probe = await mainWindow.webContents.executeJavaScript(
          "({ url: window.location.href, title: document.title, hasDesktopBridge: typeof window.YouChatDesktop === 'object', hasConnectBtn: Boolean(document.querySelector('#connectButton')), connectBtnText: document.querySelector('#connectButton')?.textContent?.trim() || '' })"
        );
        if (finished) return;
        finished = true;
        clearTimeout(smokeTimer);
        if (!probe.hasDesktopBridge || !probe.hasConnectBtn) {
          console.error("DESKTOP_SMOKE_FAIL invalid probe:", JSON.stringify(probe));
          isQuitting = true;
          app.exit(1);
          return;
        }
        console.log("DESKTOP_SMOKE_OK", JSON.stringify(probe));
        isQuitting = true;
        app.exit(0);
      } catch (err) {
        if (finished) return;
        finished = true;
        clearTimeout(smokeTimer);
        console.error("DESKTOP_SMOKE_FAIL eval error:", err?.message || err);
        isQuitting = true;
        app.exit(1);
      }
    });
  }

  mainWindow.on("focus", () => {
    mainWindow?.flashFrame(false);
  });

  mainWindow.on("close", (event) => {
    const latest = readConfig();
    if (!mainWindow.isMaximized() && !mainWindow.isMinimized()) {
      latest.bounds = mainWindow.getBounds();
      writeConfig(latest);
    }
    if (!IS_SMOKE_TEST && !isQuitting && latest.closeToTray !== false) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  loadMainWindowUrl(targetUrl);
}

function registerIpc() {
  ipcMain.on("desktop:set-unread", (_, count) => updateUnreadIndicators(count));
  ipcMain.on("desktop:close-window", () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.hide();
  });
  ipcMain.on("desktop:notify", (_, payload = {}) => {
    if (!Notification.isSupported()) return;
    const note = new Notification({
      title: String(payload.title || "悠聊客服工作台"),
      body: String(payload.body || ""),
      icon: ICON_PATH,
      silent: false
    });
    note.on("click", () => showMainWindow());
    note.show();
    if (payload.urgent && mainWindow && !mainWindow.isDestroyed() && !mainWindow.isFocused()) {
      mainWindow.flashFrame(true);
    }
  });
  ipcMain.handle("desktop:get-config", () => readConfig());
  ipcMain.handle("desktop:switch-server", (_, url) => switchServerUrl(url));
  ipcMain.handle("desktop:open-server-config", () => {
    openServerConfigWindow();
    return true;
  });
  ipcMain.on("desktop:close-server-config", () => {
    if (serverConfigWindow && !serverConfigWindow.isDestroyed()) serverConfigWindow.close();
  });
  ipcMain.handle("desktop:get-server-dialog-state", () => {
    const cfg = readConfig();
    return {
      serverUrl: cfg.serverUrl,
      builtinServers: DEFAULT_SERVERS,
      customServers: cfg.customServers || []
    };
  });
  ipcMain.handle("desktop:save-custom-server", (_, payload) => saveCustomServer(payload));
  ipcMain.handle("desktop:remove-custom-server", (_, url) => removeCustomServer(url));
  ipcMain.handle("desktop:capture-screen", () => triggerInteractiveScreenshot({ sendEventToMain: false }));
}

const gotLock = IS_SMOKE_TEST ? true : app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => showMainWindow());

  app.whenReady().then(() => {
    if (process.platform === "win32") {
      app.setAppUserModelId("com.youchat.workbench");
    }
    registerIpc();
    createMainWindow();
    if (!IS_SMOKE_TEST) {
      if (fs.existsSync(ICON_PATH)) {
        tray = new Tray(ICON_PATH);
        tray.setToolTip("悠聊客服工作台");
        tray.on("click", () => {
          if (!mainWindow) return;
          if (mainWindow.isVisible() && !mainWindow.isMinimized()) mainWindow.focus();
          else showMainWindow();
        });
      }
      rebuildMenus();
      globalShortcut.register("Alt+A", () => {
        triggerInteractiveScreenshot({ sendEventToMain: true }).catch(() => {});
      });
    }
  });

  app.on("will-quit", () => {
    globalShortcut.unregisterAll();
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin" && isQuitting) {
      app.quit();
    }
  });
}
