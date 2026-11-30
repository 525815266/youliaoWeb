const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("AlimamaHelper", {
  getState: () => ipcRenderer.invoke("helper:get-state"),
  saveAccount: (payload) => ipcRenderer.invoke("helper:save-account", payload),
  deleteAccount: (accountId) => ipcRenderer.invoke("helper:delete-account", accountId),
  toggleAccount: (accountId, enabled) => ipcRenderer.invoke("helper:toggle-account", accountId, enabled),
  openAccountWindow: (accountId, opts) => ipcRenderer.invoke("helper:open-account-window", accountId, opts),
  checkAccount: (accountId) => ipcRenderer.invoke("helper:check-account", accountId),
  checkAllAccounts: () => ipcRenderer.invoke("helper:check-all-accounts"),
  queryOrders: (params) => ipcRenderer.invoke("helper:query-orders", params),
  diagnoseOrder: (params) => ipcRenderer.invoke("helper:diagnose-order", params),
  saveSettings: (patch) => ipcRenderer.invoke("helper:save-settings", patch),
  reconnectUplinks: () => ipcRenderer.invoke("helper:reconnect-uplinks"),
  syncAuthNow: () => ipcRenderer.invoke("helper:sync-auth-now"),
  openExternal: (url) => ipcRenderer.invoke("helper:open-external", url),
  copyImageDataUrl: (dataUrl) => ipcRenderer.invoke("helper:copy-image-data-url", dataUrl),
  onStateChanged: (callback) => {
    if (typeof callback !== "function") return () => {};
    const handler = (_ev, state) => callback(state);
    ipcRenderer.on("helper:state-changed", handler);
    return () => ipcRenderer.removeListener("helper:state-changed", handler);
  }
});
