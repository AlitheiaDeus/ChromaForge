import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "wool-felt",
  "name": "Wool Felt",
  "cat": "Materials",
  "kind": "surface",
  "orient": "free",
  "finishes": [
    {
      "name": "Heather Grey",
      "c1": "#4c5463",
      "c2": "#8490a6"
    },
    {
      "name": "Terracotta",
      "c1": "#8f3f2b",
      "c2": "#d16d54"
    },
    {
      "name": "Mustard Ochre",
      "c1": "#94641e",
      "c2": "#d69e49"
    },
    {
      "name": "Deep Petrol",
      "c1": "#1a434f",
      "c2": "#458294"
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
              const m = fbm2D((px + ox) * 0.04 * sc, (py + oy) * 0.04 * sc, 3, seed);
              const g = valueNoise2D(px * 0.95 * den, py * 0.95 * den, seed + 19);
              return mixRgb(c1, c2, clamp((m * 0.4 + g * 0.55 - 0.3) * 0.42 * con, 0, 0.52));
            });
            const n = Math.min(4500, Math.round(((w * h) / 130) * den));
            for (let i = 0; i < n; i++) {
              const x = rng() * w, y = rng() * h, a = rng() * Math.PI * 2, l = 4 + rng() * 6;
              ctx.strokeStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${(0.16 + rng() * 0.18) * con})`;
              ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
            }
  }
};
