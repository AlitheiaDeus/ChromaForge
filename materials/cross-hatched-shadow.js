import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "cross-hatched-shadow",
  "name": "Cross-Hatched Etching Shadow",
  "cat": "Shadows",
  "kind": "shadow",
  "orient": "world-light",
  "finishes": [
    {
      "name": "Etching Ink",
      "c1": "#ece6da",
      "c2": "#1c1917"
    },
    {
      "name": "Blueprint Pen",
      "c1": "#17253b",
      "c2": "#60a5fa"
    },
    {
      "name": "Sanguine Pen",
      "c1": "#f0e3dc",
      "c2": "#7c2d12"
    },
    {
      "name": "Silverpoint",
      "c1": "#1e242e",
      "c2": "#94a3b8"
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

          const off = 14;
          ctx.save();
          ctx.beginPath(); ctx.roundRect(bx + off, by + off, bw, bh, 8); ctx.roundRect(bx, by, bw, bh, 8); ctx.clip("evenodd");
          ctx.strokeStyle = `rgba(${sc[0]},${sc[1]},${sc[2]},${alpha})`; ctx.lineWidth = 1.15;
          const sp = clamp(5 / state.density, 3, 9);
          for (let d = -bh; d < bw + bh + off * 2; d += sp) {
            ctx.beginPath(); ctx.moveTo(bx + d, by); ctx.lineTo(bx + d - (bh + off), by + bh + off); ctx.stroke();
          }
          ctx.beginPath(); ctx.roundRect(bx + 7, by + 7, bw, bh, 8); ctx.roundRect(bx, by, bw, bh, 8); ctx.clip("evenodd");
          for (let d = -bh; d < bw + bh + off * 2; d += sp * 1.3) {
            ctx.beginPath(); ctx.moveTo(bx + d, by); ctx.lineTo(bx + d + (bh + off), by + bh + off); ctx.stroke();
          }
          ctx.restore();
        
  }
};
