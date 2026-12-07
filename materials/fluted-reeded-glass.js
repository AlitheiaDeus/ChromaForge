import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "fluted-reeded-glass",
  "name": "Fluted Reeded Glass",
  "cat": "Materials",
  "kind": "fx",
  "orient": "world-vertical",
  "patterns": [
    "Fine Reed",
    "Wide Mid-Century",
    "Cross-Reeded"
  ],
  "finishes": [
    {
      "name": "Clear Reed",
      "c1": "#64748b",
      "c2": "#ffffff"
    },
    {
      "name": "Smoked Rib",
      "c1": "#1e293b",
      "c2": "#cbd5e1"
    },
    {
      "name": "Amber Mid-Cen",
      "c1": "#9a4b14",
      "c2": "#fef3c7"
    },
    {
      "name": "Frosted Privacy",
      "c1": "#94a3b8",
      "c2": "#f8fafc"
    }
  ],
  render(ctx, w, h, state, specCtx, hostEl) {
    const { seed } = specCtx;
    const c1 = hexToRgb(state.c1), c2 = hexToRgb(state.c2);
    const con = state.contrast;
    if (hostEl) hostEl.style.backdropFilter = `blur(${Math.round(4 + con * 5)}px) saturate(1.18)`;
Math.round(4 + con * 5)
  }
};
