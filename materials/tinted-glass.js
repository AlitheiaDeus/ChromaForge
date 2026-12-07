import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "tinted-glass",
  "name": "Tinted Glass",
  "cat": "Materials",
  "kind": "fx",
  "orient": "free",
  "finishes": [
    {
      "name": "Cobalt Optic",
      "c1": "#1d4ed8",
      "c2": "#93c5fd"
    },
    {
      "name": "Bottle Emerald",
      "c1": "#047857",
      "c2": "#6ee7b7"
    },
    {
      "name": "Amber Dichroic",
      "c1": "#b45309",
      "c2": "#fde68a"
    },
    {
      "name": "Glacier Cyan",
      "c1": "#0369a1",
      "c2": "#bae6fd"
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
