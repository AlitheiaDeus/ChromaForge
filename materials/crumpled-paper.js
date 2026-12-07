import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "crumpled-paper",
  "name": "Crumpled Paper",
  "cat": "Materials",
  "kind": "surface",
  "orient": "free",
  "patterns": [
    "Origami Facets",
    "Heavily Crushed",
    "Coated Kraft"
  ],
  "finishes": [
    {
      "name": "Bleached Bond",
      "c1": "#e4e8ee",
      "c2": "#9aa6b5"
    },
    {
      "name": "Kraft Manila",
      "c1": "#d9c2a3",
      "c2": "#8a6d49"
    },
    {
      "name": "Carbon Sheet",
      "c1": "#1d222b",
      "c2": "#4f5b6e"
    },
    {
      "name": "Blueprint Fold",
      "c1": "#162d4d",
      "c2": "#4c82c2"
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

            // Matching UI Mockup crumpled-sheet: multi-octave ridged turbulence heightfield + diffuse normal lighting
            const freq = (pat === 1 ? 0.038 : pat === 2 ? 0.022 : 0.026) * sc * den;
            const octs = pat === 1 ? 4 : pat === 0 ? 2 : 3;
            const surfScale = (2.8 + 4.8 * lint) * con;
            const lz = 0.62, lx3 = lx * 0.78, ly3 = ly * 0.78;
            const step = 1.6;
            paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
              const x = (px + ox) * freq, y = (py + oy) * freq;
              const hL = turbulence2D(x - step * freq, y, octs, seed);
              const hR = turbulence2D(x + step * freq, y, octs, seed);
              const hU = turbulence2D(x, y - step * freq, octs, seed);
              const hD = turbulence2D(x, y + step * freq, octs, seed);
              const nx = -(hR - hL) * surfScale * 6;
              const ny = -(hD - hU) * surfScale * 6;
              const invLen = 1 / Math.hypot(nx, ny, 1);
              const ndotl = clamp((nx * lx3 + ny * ly3 + lz) * invLen, 0.08, 1.0);
              const tooth = (valueNoise2D(px * 0.75, py * 0.75, seed + 12) - 0.5) * 0.06;
              // Fold shadow pulls gently toward c2, lit slope stays bright toward c1
              const shadowAmt = clamp((1 - ndotl) * 0.95 * con + tooth, 0, 0.78);
              return mixRgb(c1, c2, shadowAmt);
            });
  }
};
