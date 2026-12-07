import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "ink-press-offset",
  "name": "Layered Ink-Press Offset",
  "cat": "Shadows",
  "kind": "shadow",
  "orient": "world-light",
  "finishes": [
    {
      "name": "Cyan Press",
      "c1": "#1e293b",
      "c2": "#0284c7"
    },
    {
      "name": "Vermilion Print",
      "c1": "#f0e8dc",
      "c2": "#c23b2b"
    },
    {
      "name": "Indigo Block",
      "c1": "#e6ebf2",
      "c2": "#1e3a8a"
    },
    {
      "name": "Amber Plate",
      "c1": "#1c2129",
      "c2": "#d97706"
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

          ctx.fillStyle = `rgba(${sc[0]},${sc[1]},${sc[2]},${alpha})`;
          ctx.fillRect(bx + 8, by + 8, bw, bh);
          ctx.clearRect(bx, by, bw, bh);
        
  }
};
