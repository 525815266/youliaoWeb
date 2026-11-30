const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("ServerConfigBridge", {
  getState: () => ipcRenderer.invoke("desktop:get-server-dialog-state"),
  saveAndConnect: (payload) => ipcRenderer.invoke("desktop:save-custom-server", { ...payload, openInNewWindow: false }),
  openInNewWindow: (payload) => ipcRenderer.invoke("desktop:save-custom-server", { ...payload, openInNewWindow: true }),
  selectServer: (url) => ipcRenderer.invoke("desktop:switch-server", url),
  removeCustomServer: (url) => ipcRenderer.invoke("desktop:remove-custom-server", url),
  close: () => ipcRenderer.send("desktop:close-server-config")
});
