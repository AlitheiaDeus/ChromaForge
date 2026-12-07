import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "frosted-glass",
  "name": "Frosted Glass",
  "cat": "Materials",
  "kind": "fx",
  "orient": "free",
  "finishes": [
    {
      "name": "Ice Mist",
      "c1": "#94a3b8",
      "c2": "#f8fafc"
    },
    {
      "name": "Arctic Cyan",
      "c1": "#38bdf8",
      "c2": "#e0f2fe"
    },
    {
      "name": "Warm Quartz",
      "c1": "#d6c8b8",
      "c2": "#fffbeb"
    },
    {
      "name": "Smoked Frost",
      "c1": "#334155",
      "c2": "#cbd5e1"
    }
  ],
  render(ctx, w, h, state, specCtx, hostEl) {
    const { seed } = specCtx;
    const c1 = hexToRgb(state.c1), c2 = hexToRgb(state.c2);
    const con = state.contrast;
    if (hostEl) hostEl.style.backdropFilter = `blur(${Math.round(4 + con * 5)}px) saturate(1.18)`;
const isMirror = false;
Math.round(4 + con * 5)
  }
};
