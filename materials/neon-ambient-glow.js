import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "neon-ambient-glow",
  "name": "Neon Ambient Glow",
  "cat": "Shadows",
  "kind": "glow",
  "orient": "free",
  "finishes": [
    {
      "name": "Sky Pulse",
      "c1": "#131c29",
      "c2": "#38bdf8"
    },
    {
      "name": "Magma Core",
      "c1": "#241412",
      "c2": "#f97316"
    },
    {
      "name": "Violet Neon",
      "c1": "#1c142e",
      "c2": "#a855f7"
    },
    {
      "name": "Emerald Glow",
      "c1": "#0f241c",
      "c2": "#10b981"
    }
  ],
  render(ctx, w, h, state, specCtx, hostEl, shadowCanvas) {
    const con = state.contrast;
    if (hostEl) hostEl.style.backdropFilter = "none";

          ctx.fillStyle = state.c1; ctx.fillRect(0, 0, w, h);
          if (shadowCanvas) {
            const dpr = window.devicePixelRatio || 1;
            const sw = Math.round((w + 68) * dpr), sh = Math.round((h + 68) * dpr);
            if (shadowCanvas.width !== sw || shadowCanvas.height !== sh) { shadowCanvas.width = sw; shadowCanvas.height = sh; }
            const sctx = shadowCanvas.getContext("2d");
            sctx.setTransform(dpr, 0, 0, dpr, 0, 0); sctx.clearRect(0, 0, w + 68, h + 68);
            sctx.save(); sctx.shadowColor = state.c2; sctx.shadowBlur = 28 * con; sctx.fillStyle = state.c2;
            sctx.beginPath(); sctx.roundRect(34, 34, w, h, 8); sctx.fill(); sctx.restore();
          }
        
  }
};
