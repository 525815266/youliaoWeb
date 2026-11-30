const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("AlimamaAccountWin", {
  refillCredentials: () => ipcRenderer.invoke("account-win:refill"),
  recheckStatus: () => ipcRenderer.invoke("account-win:recheck")
});
