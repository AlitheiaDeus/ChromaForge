import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "washi-paper",
  "name": "Washi Paper",
  "cat": "Materials",
  "kind": "surface",
  "orient": "major-axis",
  "finishes": [
    {
      "name": "Kinari Natural",
      "c1": "#e8dfd0",
      "c2": "#b8aa93"
    },
    {
      "name": "Sakura Blush",
      "c1": "#edd8dc",
      "c2": "#b58d95"
    },
    {
      "name": "Asagi Mist",
      "c1": "#cfe0eb",
      "c2": "#7e9cb0"
    },
    {
      "name": "Sumi Charcoal",
      "c1": "#1b2028",
      "c2": "#57657a"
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
const isWashi = true;

            paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
              const pulp = fbm2D((px + ox) * 0.025 * sc, (py + oy) * 0.025 * sc, 4, seed);
              const tooth = valueNoise2D(px * 0.85 * sc, py * 0.85 * sc, seed + 41);
              return mixRgb(c1, c2, clamp(((pulp * 0.5 + tooth * 0.5) - 0.32) * 0.36 * con, 0, 0.44));
            });
            const count = Math.min(2400, Math.round(((w * h) / (isWashi ? 200 : 310)) * den));
            for (let i = 0; i < count; i++) {
              const x = rng() * w, y = rng() * h;
              if (isWashi) {
                const a = rad + (rng() - 0.5) * 1.4, len = (8 + rng() * 16) * state.scale;
                ctx.strokeStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${clamp((0.14 + rng() * 0.16) * con, 0.04, 0.42)})`;
                ctx.lineWidth = 0.75; ctx.beginPath(); ctx.moveTo(x, y);
                ctx.quadraticCurveTo(x + Math.cos(a + 0.5) * len * 0.5, y + Math.sin(a + 0.5) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
              } else {
                ctx.fillStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${clamp(0.22 * con, 0.05, 0.42)})`;
                ctx.fillRect(x, y, 1.2, 1.2);
              }
            }
  }
};
