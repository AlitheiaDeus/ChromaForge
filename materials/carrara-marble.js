import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "carrara-marble",
  "name": "Carrara Marble",
  "cat": "Materials",
  "kind": "surface",
  "orient": "major-axis",
  "patterns": [
    "Bianco Carrara",
    "Calacatta Gold"
  ],
  "finishes": [
    {
      "name": "Bianco Carrara",
      "c1": "#eceef0",
      "c2": "#76808e"
    },
    {
      "name": "Nero Marquina",
      "c1": "#14171c",
      "c2": "#cbd5e1"
    },
    {
      "name": "Verde Alpi",
      "c1": "#143026",
      "c2": "#87b5a1"
    },
    {
      "name": "Calacatta Gold",
      "c1": "#f0ece4",
      "c2": "#b58b45"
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
              const [rx, ry] = rotCoord((px + ox) * sc, (py + oy) * sc, rad);
              const cA = fbm2D(rx * 0.008, ry * 0.008, 4, seed + 19);
              const cB = fbm2D(rx * 0.018 + cA * 2.2, ry * 0.018 - cA * 1.8, 3, seed + 55);
              const greyClouds = smooth(clamp((cA * 0.55 + cB * 0.45 - 0.22) * 1.45, 0, 1)) * (pat === 1 ? 0.18 : 0.48);
              const q = fbm2D(rx * 0.012, ry * 0.012, 4, seed) * 14 * (0.4 + vari * 0.8);
              const veinP = Math.pow(Math.max(0, 1 - Math.abs(Math.sin(rx * 0.018 * den + ry * 0.009 + q)) * (pat === 1 ? 3.2 : 4.5)), 2.4);
              const veinF = Math.pow(Math.max(0, 1 - Math.abs(Math.sin(rx * 0.032 * den - ry * 0.021 + q * 1.4)) * 7.8), 2.0) * 0.42;
              return mixRgb(c1, c2, clamp((greyClouds + veinP * 0.7 + veinF) * con, 0, 0.86));
            });
  }
};
