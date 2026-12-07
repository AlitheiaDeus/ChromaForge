import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "soft-elevation",
  "name": "Soft Elevation / Tinted Umbra",
  "cat": "Shadows",
  "kind": "shadow",
  "orient": "world-light",
  "finishes": [
    {
      "name": "Cobalt Umbra",
      "c1": "#1e293b",
      "c2": "#09152b"
    },
    {
      "name": "Warm Sepia",
      "c1": "#ebe2d3",
      "c2": "#4a2c18"
    },
    {
      "name": "Emerald Tint",
      "c1": "#142e27",
      "c2": "#061c16"
    },
    {
      "name": "Rose Shadow",
      "c1": "#f2e4e6",
      "c2": "#5c1f2b"
    }
  ],
  render(shadowCanvas, w, h, state, specCtx) {
    if (!shadowCanvas) return;
    const dpr = window.devicePixelRatio || 1;
    const sw = Math.round((w + 68) * dpr), sh = Math.round((h + 68) * dpr);
    if (shadowCanvas.width !== sw || shadowCanvas.height !== sh) { shadowCanvas.width = sw; shadowCanvas.height = sh; }
    const ctx = shadowCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w + 68, h + 68);
    const rng = mulberry32(specCtx.seed);
    const sc = hexToRgb(state.c2);
    const pad = 34, bx = pad, by = pad, bw = w, bh = h;
    const alpha = clamp(0.75 * state.contrast, 0.2, 0.95);

          ctx.save(); ctx.shadowColor = `rgba(${sc[0]},${sc[1]},${sc[2]},${alpha})`;
          ctx.shadowBlur = 24; ctx.shadowOffsetX = 4; ctx.shadowOffsetY = 12;
          ctx.fillStyle = `rgba(${sc[0]},${sc[1]},${sc[2]},0.9)`;
          ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.fill(); ctx.restore();
          ctx.clearRect(bx, by, bw, bh);
        
  }
};
