import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "mdf-board",
  "name": "MDF Board",
  "cat": "Materials",
  "kind": "surface",
  "orient": "free",
  "finishes": [
    {
      "name": "Raw Pine MDF",
      "c1": "#9e8568",
      "c2": "#6e563d"
    },
    {
      "name": "Moisture Green",
      "c1": "#4e6e56",
      "c2": "#2e4534"
    },
    {
      "name": "Tempered Dark",
      "c1": "#3b2f26",
      "c2": "#1f1813"
    },
    {
      "name": "Primed Chalk",
      "c1": "#c4ccd6",
      "c2": "#838d9c"
    }
  ],
  render(ctx, w, h, state, specCtx) {
    const { seed, rad, role } = specCtx;
    const c1 = hexToRgb(state.c1), c2 = hexToRgb(state.c2);
    const rng = mulberry32(seed);
    const sc = 1 / state.scale;
    const den = state.density;
    const con = state.contrast * (role === "button" ? 0.84 : 1.0);
    const vari = state.variance;
    const pat = state.patternIdx;
    const lRad = (state.lightAng * Math.PI) / 180;
    const lx = Math.cos(lRad), ly = Math.sin(lRad);
    const lint = state.lightInt;
    const ox = rng() * 350, oy = rng() * 350;

            // Ultra-fine homogeneous compressed wood flour + resin mottle
            paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
              const mottle = fbm2D((px + ox) * 0.022 * sc, (py + oy) * 0.022 * sc, 3, seed);
              const flour = valueNoise2D(px * 1.45 * den, py * 1.45 * den, seed + 19);
              const bark = hash2(Math.floor(px * 0.9), Math.floor(py * 0.9), seed + 71) > 0.985 ? 0.35 : 0;
              return mixRgb(c1, c2, clamp(((mottle * 0.3 + flour * 0.4 - 0.2) + bark) * 0.44 * con, 0, 0.56));
            });
  }
};
