const fs = require("node:fs");
const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");
const AlimamaCertCard = require("../public/js/alimama-cert-card");

let fontsRegistered = false;

function ensureCjkFontsRegistered() {
  if (fontsRegistered) return;
  fontsRegistered = true;
  const candidates = [
    { file: "C:\\Windows\\Fonts\\msyh.ttc", family: "Microsoft YaHei UI" },
    { file: "C:\\Windows\\Fonts\\msyhbd.ttc", family: "Microsoft YaHei UI" },
    { file: "C:\\Windows\\Fonts\\simhei.ttf", family: "SimHei" },
    { file: "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc", family: "WenQuanYi Zen Hei" },
    { file: "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc", family: "WenQuanYi Micro Hei" },
    { file: "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", family: "Noto Sans CJK SC" },
    { file: "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", family: "Noto Sans CJK SC" }
  ];
  for (const item of candidates) {
    try {
      if (fs.existsSync(item.file)) {
        GlobalFonts.registerFromPath(item.file, item.family);
      }
    } catch {
      // Ignore individual missing/incompatible system font files.
    }
  }
}

/**
 * Render a redacted customer-facing diagnostic verification card directly inside Node/Docker
 * via @napi-rs/canvas without requiring Windows Electron or any open browser tab.
 */
function renderCertCardInNode(payload = {}) {
  ensureCjkFontsRegistered();
  const input = payload && typeof payload === "object" ? payload : {};
  const mimeType = input.mimeType === "image/png" ? "image/png" : "image/jpeg";
  const quality = Number.isFinite(Number(input.quality))
    ? Math.min(1, Math.max(0.4, Number(input.quality)))
    : 0.86;
  const scale = Number.isFinite(Number(input.scale))
    ? Math.min(4, Math.max(1, Number(input.scale)))
    : 2.0;
  const maxEdge = Number.isFinite(Number(input.maxEdge))
    ? Math.max(0, Number(input.maxEdge))
    : 1600;

  const rendered = AlimamaCertCard.renderCertCardToCanvas(input, {
    scale,
    maxEdge,
    mimeType,
    quality,
    createCanvas: (w, h) => createCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))),
    encodeDataUrl: (canvas, targetMime, targetQuality) => {
      const buf = targetMime === "image/jpeg"
        ? canvas.toBuffer("image/jpeg", Math.round(targetQuality * 100))
        : canvas.toBuffer("image/png");
      return `data:${targetMime};base64,${buf.toString("base64")}`;
    }
  });

  return {
    success: true,
    source: "docker_node_canvas",
    dataUrl: rendered.dataUrl,
    mimeType: rendered.mimeType || mimeType,
    width: rendered.width,
    height: rendered.height,
    pixelWidth: rendered.pixelWidth,
    pixelHeight: rendered.pixelHeight,
    scale: rendered.scale,
    model: rendered.model
  };
}

module.exports = {
  renderCertCardInNode,
  ensureCjkFontsRegistered
};
