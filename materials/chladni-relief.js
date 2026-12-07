import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "chladni-relief",
  "name": "Chladni Organic Relief",
  "cat": "Materials",
  "kind": "surface",
  "orient": "free",
  "finishes": [
    {
      "name": "Acoustic Sand",
      "c1": "#cfc2ad",
      "c2": "#6b5d49"
    },
    {
      "name": "Basalt Plate",
      "c1": "#1b2029",
      "c2": "#5c6c85"
    },
    {
      "name": "Bronze Plate",
      "c1": "#45301f",
      "c2": "#b0844c"
    },
    {
      "name": "Teal Resonance",
      "c1": "#122b2e",
      "c2": "#469499"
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

            // Recovered v1 harmonic plate nodal contours
            paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
              const [rx, ry] = rotCoord((px + ox) * sc * 0.045 * den, (py + oy) * sc * 0.045 * den, rad);
              const f = Math.cos(3 * rx) * Math.cos(2 * ry) - Math.cos(2 * rx) * Math.cos(3 * ry);
              const ridge = Math.exp(-Math.abs(f) * 4.5);
              return mixRgb(c1, c2, clamp(ridge * 0.82 * con, 0, 0.88));
            });
  }
};
