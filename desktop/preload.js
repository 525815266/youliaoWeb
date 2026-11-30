const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("YouChatDesktop", {
  isDesktop: true,
  setUnreadCount: (count) => ipcRenderer.send("desktop:set-unread", Number(count || 0)),
  notify: (payload) => ipcRenderer.send("desktop:notify", payload || {}),
  closeWindow: () => ipcRenderer.send("desktop:close-window"),
  captureScreen: () => ipcRenderer.invoke("desktop:capture-screen"),
  getConfig: () => ipcRenderer.invoke("desktop:get-config"),
  switchServer: (url) => ipcRenderer.invoke("desktop:switch-server", url),
  openServerConfig: () => ipcRenderer.invoke("desktop:open-server-config"),
  saveCustomServer: (payload) => ipcRenderer.invoke("desktop:save-custom-server", payload || {}),
  removeCustomServer: (url) => ipcRenderer.invoke("desktop:remove-custom-server", url),
  onScreenshotReady: (callback) => {
    if (typeof callback !== "function") return () => {};
    const listener = (_, dataUrl) => callback(dataUrl);
    ipcRenderer.on("desktop:screenshot-ready", listener);
    return () => ipcRenderer.removeListener("desktop:screenshot-ready", listener);
  }
});
