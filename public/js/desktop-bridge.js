(function (root) {
  const CLIENT_ID_STORAGE_KEY = "youchat.session.clientId";

  function isDesktop() {
    return typeof window !== "undefined" && Boolean(window.YouChatDesktop);
  }

  function getClientId() {
    if (typeof sessionStorage === "undefined") return `cli-${Date.now()}`;
    let id = sessionStorage.getItem(CLIENT_ID_STORAGE_KEY);
    if (!id) {
      id = `cli-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(CLIENT_ID_STORAGE_KEY, id);
    }
    return id;
  }

  function getDeviceLabel() {
    if (isDesktop()) return "Windows 桌面端";
    const ua = typeof navigator !== "undefined" ? String(navigator.userAgent || "") : "";
    if (/Edg\//.test(ua)) return "Edge 浏览器";
    if (/Chrome\//.test(ua)) return "Chrome 浏览器";
    if (/Firefox\//.test(ua)) return "Firefox 浏览器";
    if (/Mobile|Android|iPhone/i.test(ua)) return "移动端浏览器";
    return "Web 工作台";
  }

  let audioEl = null;
  let lastSoundAt = 0;

  function playMessageSound({ isRedPoint = false, redSoundEnabled = true, plainSoundEnabled = false } = {}) {
    const shouldPlay = isRedPoint ? redSoundEnabled : plainSoundEnabled;
    if (!shouldPlay) return;
    const now = Date.now();
    if (now - lastSoundAt < 1500) return;
    lastSoundAt = now;
    try {
      if (!audioEl && typeof Audio !== "undefined") {
        audioEl = new Audio("/sound/msg.wav");
        audioEl.volume = 0.7;
      }
      if (audioEl) {
        audioEl.currentTime = 0;
        const promise = audioEl.play();
        if (promise && typeof promise.catch === "function") promise.catch(() => {});
      }
    } catch {
      // Ignore autoplay block prior to first user interaction.
    }
  }

  function syncUnreadCount(totalUnread = 0) {
    const count = Math.max(0, Number(totalUnread || 0));
    if (typeof document !== "undefined") {
      document.title = count > 0 ? `(${count > 99 ? "99+" : count}) 悠聊客服工作台` : "悠聊客服工作台";
    }
    if (isDesktop() && typeof window.YouChatDesktop.setUnreadCount === "function") {
      window.YouChatDesktop.setUnreadCount(count);
    }
  }

  function notifyMessage({ title = "悠聊新消息", body = "", isRedPoint = false } = {}) {
    if (typeof document !== "undefined" && !document.hidden && isDesktop()) {
      // In desktop foreground, sound is sufficient unless explicitly needed
      return;
    }
    if (isDesktop() && typeof window.YouChatDesktop.notify === "function") {
      window.YouChatDesktop.notify({ title, body, urgent: isRedPoint });
      return;
    }
    if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) {
      try {
        new Notification(title, { body });
      } catch {
        // Ignore Notification errors on restricted contexts.
      }
    }
  }

  function createEventStreamManager() {
    let source = null;
    let currentParamsKey = "";

    function disconnect() {
      if (source) {
        try {
          source.close();
        } catch {
          // Ignore close errors.
        }
        source = null;
      }
      currentParamsKey = "";
    }

    function connect({ apiBase, accountId, onEvent, onStatusChange }) {
      if (typeof EventSource === "undefined" || !accountId) return false;
      const clientId = getClientId();
      const deviceLabel = getDeviceLabel();
      const paramsKey = `${apiBase}::${accountId}::${clientId}`;
      if (source && currentParamsKey === paramsKey && source.readyState !== 2) {
        return true;
      }
      disconnect();
      currentParamsKey = paramsKey;
      const query = new URLSearchParams({
        accountId: String(accountId),
        apiBase: String(apiBase || ""),
        clientId,
        deviceLabel
      });
      source = new EventSource(`/local/events?${query.toString()}`);

      const forward = (eventName) => (event) => {
        let data = {};
        try {
          data = event.data ? JSON.parse(event.data) : {};
        } catch {
          data = {};
        }
        if (typeof onEvent === "function") onEvent(eventName, data);
      };

      ["connected", "hub_notice", "contact_read", "session_devices", "campaign_progress", "alimama_status", "alimama_guard_event", "alimama_render_cert_request"].forEach((name) => {
        source.addEventListener(name, forward(name));
      });
      source.onopen = () => {
        if (typeof onStatusChange === "function") onStatusChange("open");
      };
      source.onerror = () => {
        if (typeof onStatusChange === "function") onStatusChange("reconnecting");
      };
      return true;
    }

    return { connect, disconnect, isConnected: () => Boolean(source && source.readyState === 1) };
  }

  const exported = {
    isDesktop,
    getClientId,
    getDeviceLabel,
    playMessageSound,
    syncUnreadCount,
    notifyMessage,
    createEventStreamManager
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  } else {
    root.YouChatDesktopBridge = exported;
  }
})(globalThis);
