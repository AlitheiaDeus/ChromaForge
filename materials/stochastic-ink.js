import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "stochastic-ink",
  "name": "Stochastic Ink",
  "cat": "Materials",
  "kind": "surface",
  "orient": "free",
  "finishes": [
    {
      "name": "Soy Black",
      "c1": "#e8e3d8",
      "c2": "#23272e"
    },
    {
      "name": "Fluoro Coral",
      "c1": "#f2e6e1",
      "c2": "#e04f3e"
    },
    {
      "name": "Cobalt Riso",
      "c1": "#dce6f2",
      "c2": "#1d56b8"
    },
    {
      "name": "Night Print",
      "c1": "#171c24",
      "c2": "#7dd3fc"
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

            ctx.fillStyle = state.c1; ctx.fillRect(0, 0, w, h);
            const dotCount = Math.min(12000, Math.round(((w * h) / 50) * den));
            for (let i = 0; i < dotCount; i++) {
              const dx = rng() * w, dy = rng() * h;
              const d = fbm2D((dx + ox) * 0.02 * sc, (dy + oy) * 0.02 * sc, 2, seed);
              if (rng() < d * 0.85) {
                ctx.fillStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${clamp((0.22 + rng() * 0.25) * con, 0.05, 0.75)})`;
                ctx.beginPath(); ctx.arc(dx, dy, 0.65 + rng() * 1.0, 0, Math.PI * 2); ctx.fill();
              }
            }
  }
};
