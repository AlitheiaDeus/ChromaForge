import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "phosphor-grain",
  "name": "Phosphor Aperture Grain",
  "cat": "Materials",
  "kind": "fx",
  "orient": "free",
  "finishes": [
    {
      "name": "P31 Green",
      "c1": "#0f2419",
      "c2": "#4ade80"
    },
    {
      "name": "Amber CRT",
      "c1": "#26190a",
      "c2": "#fbbf24"
    },
    {
      "name": "Trinitron Blue",
      "c1": "#121d2e",
      "c2": "#38bdf8"
    },
    {
      "name": "White P4",
      "c1": "#1b2028",
      "c2": "#e2e8f0"
    }
  ],
  render(ctx, w, h, state, specCtx, hostEl) {
    const { seed } = specCtx;
    const c1 = hexToRgb(state.c1), c2 = hexToRgb(state.c2);
    const con = state.contrast;
    if (hostEl) hostEl.style.backdropFilter = "none";

          ctx.fillStyle = `rgba(${c1[0]},${c1[1]},${c1[2]},0.76)`; ctx.fillRect(0, 0, w, h);
          const sp = Math.max(2, Math.round(3 * state.scale));
          for (let y = 0; y < h; y += sp) { ctx.fillStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${0.11 * con})`; ctx.fillRect(0, y, w, 1); }
        
  }
};
