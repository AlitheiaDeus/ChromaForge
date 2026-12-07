import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "rusted-iron",
  "name": "Rusted Iron",
  "cat": "Materials",
  "kind": "surface",
  "orient": "free",
  "finishes": [
    {
      "name": "Corten Patina",
      "c1": "#5e2f16",
      "c2": "#b8632c"
    },
    {
      "name": "Marine Oxide",
      "c1": "#2f3633",
      "c2": "#6d7d75"
    },
    {
      "name": "Ochre Crust",
      "c1": "#704218",
      "c2": "#cc8235"
    },
    {
      "name": "Mill Scale",
      "c1": "#1d2026",
      "c2": "#54473e"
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
              const crust = fbm2D((px + ox) * 0.025 * sc, (py + oy) * 0.025 * sc, 4, seed);
              const pits = worley2D(px * 0.14 * den, py * 0.14 * den, seed + 44);
              const hVal = crust * 0.78 + (pits.d1 < 0.2 ? 0.22 : 0);
              return mixRgb(c1, c2, clamp(hVal * 0.72 * con, 0, 0.82));
            });
  }
};
