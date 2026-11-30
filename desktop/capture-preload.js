const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("YouChatCapture", {
  onInit: (cb) => {
    const listener = (_, payload) => cb(payload);
    ipcRenderer.on("capture:init", listener);
    return () => ipcRenderer.removeListener("capture:init", listener);
  },
  confirmSelection: (rect) => ipcRenderer.send("capture:confirm", rect),
  cancelSelection: () => ipcRenderer.send("capture:cancel")
});
