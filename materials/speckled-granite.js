import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "speckled-granite",
  "name": "Speckled Granite",
  "cat": "Materials",
  "kind": "surface",
  "orient": "free",
  "finishes": [
    {
      "name": "Salt & Pepper",
      "c1": "#7b8491",
      "c2": "#1d222b"
    },
    {
      "name": "Rosa Porrino",
      "c1": "#b38d86",
      "c2": "#422c28"
    },
    {
      "name": "Labradorite",
      "c1": "#1a2433",
      "c2": "#4ca3cf"
    },
    {
      "name": "Basalt Ash",
      "c1": "#2a2f38",
      "c2": "#6f7a8c"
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

            paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
              const crystal = worley2D(px * 0.22 * sc * den, py * 0.22 * sc * den, seed);
              const id = hash2(crystal.cx, crystal.cy, seed + 13);
              const micaGlint = id > 0.86 ? 0.65 * lint : id < 0.28 ? 0.82 : 0.35;
              return mixRgb(c1, c2, clamp(micaGlint * con, 0, 0.88));
            });
  }
};
