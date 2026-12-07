import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "sashiko-quilt",
  "name": "Sashiko Quilt",
  "cat": "Materials",
  "kind": "surface",
  "orient": "major-axis",
  "patterns": [
    "Hitomezashi",
    "Asanoha Star",
    "Seigaiha Waves"
  ],
  "finishes": [
    {
      "name": "Aizome Indigo",
      "c1": "#172b4d",
      "c2": "#dbe4f0"
    },
    {
      "name": "Raw Ecru",
      "c1": "#d6c8b2",
      "c2": "#5c4328"
    },
    {
      "name": "Charcoal Slate",
      "c1": "#1c222c",
      "c2": "#7dd3fc"
    },
    {
      "name": "Persimmon",
      "c1": "#542a18",
      "c2": "#f3dfc9"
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
              const slub = fbm2D(px * 0.05 * sc, py * 0.05 * sc, 3, seed);
              return mixRgb(c1, c2, clamp((slub - 0.35) * 0.2 * con, 0, 0.24));
            });
            const sp = (role === "button" ? 18 : 26) / den;
            ctx.strokeStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${clamp(0.65 * con, 0.2, 0.9)})`;
            ctx.lineWidth = 1.3;
            // 3:2 stitch-to-gap ratio
            ctx.setLineDash([6, 4]);
            if (pat === 2) {
              for (let r = 0; r < h / sp + 2; r++) {
                for (let c = 0; c < w / sp + 2; c++) {
                  ctx.beginPath(); ctx.arc(c * sp + (r % 2 ? sp * 0.5 : 0), r * sp * 0.55, sp * 0.46, Math.PI, Math.PI * 2); ctx.stroke();
                }
              }
            } else if (pat === 1) {
              for (let y = 0; y < h + sp; y += sp) {
                for (let x = 0; x < w + sp; x += sp) {
                  ctx.beginPath(); ctx.moveTo(x - sp * 0.38, y); ctx.lineTo(x + sp * 0.38, y);
                  ctx.moveTo(x, y - sp * 0.38); ctx.lineTo(x, y + sp * 0.38);
                  ctx.moveTo(x - sp * 0.28, y - sp * 0.28); ctx.lineTo(x + sp * 0.28, y + sp * 0.28); ctx.stroke();
                }
              }
            } else {
              for (let r = 0; r < h / sp + 2; r++) {
                ctx.beginPath();
                for (let x = 0; x <= w; x += 10) {
                  const y = r * sp + Math.sin(x * 0.06 * den + r * 0.8) * 4 * vari;
                  if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.stroke();
              }
            }
            ctx.setLineDash([]);
  }
};
