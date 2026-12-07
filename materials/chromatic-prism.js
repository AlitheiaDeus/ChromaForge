import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "chromatic-prism",
  "name": "Chromatic Prism Fringe",
  "cat": "Materials",
  "kind": "fx",
  "orient": "path-tangent",
  "finishes": [
    {
      "name": "Crystal Prism",
      "c1": "#334155",
      "c2": "#38bdf8"
    },
    {
      "name": "Opaline",
      "c1": "#cbd5e1",
      "c2": "#f472b6"
    },
    {
      "name": "Solar Flare",
      "c1": "#292524",
      "c2": "#fbbf24"
    },
    {
      "name": "Cyan Spectrum",
      "c1": "#0f172a",
      "c2": "#22d3ee"
    }
  ],
  render(ctx, w, h, state, specCtx, hostEl) {
    const { seed } = specCtx;
    const c1 = hexToRgb(state.c1), c2 = hexToRgb(state.c2);
    const con = state.contrast;
    if (hostEl) hostEl.style.backdropFilter = "none";

          ctx.fillStyle = `rgba(${c1[0]},${c1[1]},${c1[2]},0.36)`; ctx.fillRect(0, 0, w, h);
        
  }
};
