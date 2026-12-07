import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "frosted-mirror",
  "name": "Frosted Mirror",
  "cat": "Materials",
  "kind": "fx",
  "orient": "free",
  "finishes": [
    {
      "name": "Mercury Silver",
      "c1": "#64748b",
      "c2": "#ffffff"
    },
    {
      "name": "Champagne",
      "c1": "#8a785c",
      "c2": "#fef3c7"
    },
    {
      "name": "Cobalt Mirror",
      "c1": "#2d4c7a",
      "c2": "#bae6fd"
    },
    {
      "name": "Obsidian Tint",
      "c1": "#1e293b",
      "c2": "#94a3b8"
    }
  ],
  render(ctx, w, h, state, specCtx, hostEl) {
    const { seed } = specCtx;
    const c1 = hexToRgb(state.c1), c2 = hexToRgb(state.c2);
    const con = state.contrast;
    if (hostEl) hostEl.style.backdropFilter = `blur(${Math.round(4 + con * 5)}px) saturate(1.18)`;
const isMirror = true;
Math.round(4 + con * 5)
  }
};
