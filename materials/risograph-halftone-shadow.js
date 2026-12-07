import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "risograph-halftone-shadow",
  "name": "Risograph Halftone Shadow",
  "cat": "Shadows",
  "kind": "shadow",
  "orient": "world-light",
  "finishes": [
    {
      "name": "Soy Charcoal",
      "c1": "#ebe5d8",
      "c2": "#1e242d"
    },
    {
      "name": "Riso Blue",
      "c1": "#e3ecf5",
      "c2": "#1d4ed8"
    },
    {
      "name": "Coral Ink",
      "c1": "#f5eae6",
      "c2": "#dc2626"
    },
    {
      "name": "Electric Mint",
      "c1": "#16202b",
      "c2": "#34d399"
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

          const step = clamp(Math.round(5 / state.density), 3, 8);
          for (let y = by + 8; y < by + bh + 16; y += step) {
            for (let x = bx + 8; x < bx + bw + 16; x += step) {
              const inside = x > bx && x < bx + bw && y > by && y < by + bh;
              if (!inside && rng() < 0.85) {
                ctx.fillStyle = `rgba(${sc[0]},${sc[1]},${sc[2]},${alpha * 0.82})`;
                ctx.beginPath(); ctx.arc(x + (rng() - 0.5) * 1.2 * state.variance, y + (rng() - 0.5) * 1.2 * state.variance, 1.35, 0, Math.PI * 2); ctx.fill();
              }
            }
          }
        
  }
};
