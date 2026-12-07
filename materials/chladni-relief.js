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

    // Seeded harmonic modes (n !== m) + organic domain warp
    const modes = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [1, 4], [2, 4]];
    const [m1, m2] = modes[Math.floor(rng() * modes.length)];
    const sign = rng() < 0.5 ? -1 : 1;
    const warpAmt = 0.65 * vari;

    paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
      const [rx0, ry0] = rotCoord((px + ox) * sc * 0.045 * den, (py + oy) * sc * 0.045 * den, rad);
      const wx = warpAmt > 0.001 ? (fbm2D(rx0 * 0.45, ry0 * 0.45, 2, seed) - 0.5) * warpAmt : 0;
      const wy = warpAmt > 0.001 ? (fbm2D(rx0 * 0.45 + 11.3, ry0 * 0.45 + 7.1, 2, seed + 17) - 0.5) * warpAmt : 0;
      const rx = rx0 + wx, ry = ry0 + wy;
      const f = Math.cos(m1 * rx) * Math.cos(m2 * ry) + sign * Math.cos(m2 * rx) * Math.cos(m1 * ry);
      const ridge = Math.exp(-Math.abs(f) * 4.5);
      return mixRgb(c1, c2, clamp(ridge * 0.84 * con, 0, 0.9));
    });
  }
};
