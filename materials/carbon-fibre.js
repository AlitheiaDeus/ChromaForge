import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "carbon-fibre",
  "name": "Carbon Fibre",
  "cat": "Materials",
  "kind": "surface",
  "orient": "major-axis",
  "patterns": [
    "2x2 Twill",
    "1x1 Plain",
    "Forged Composite"
  ],
  "finishes": [
    {
      "name": "Onyx Twill",
      "c1": "#141820",
      "c2": "#4b596e"
    },
    {
      "name": "Kevlar Amber",
      "c1": "#1d160c",
      "c2": "#b57e28"
    },
    {
      "name": "Cobalt Weave",
      "c1": "#0e1729",
      "c2": "#3469bd"
    },
    {
      "name": "Silver Tow",
      "c1": "#2b323d",
      "c2": "#94a3b8"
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

            // Forged Composite (pat === 2): Overlapping chopped carbon-fiber ribbon chips + parallel micro-filaments
            if (pat === 2) {
              const darkBase = mixRgb(c1, [0, 0, 0], 0.35);
              ctx.fillStyle = rgbToHex(darkBase[0], darkBase[1], darkBase[2]);
              ctx.fillRect(0, 0, w, h);

              const chipCount = Math.min(8000, Math.max(90, Math.round(((w * h) / 48) * den)));
              for (let i = 0; i < chipCount; i++) {
                const cx = rng() * (w + 24) - 12;
                const cy = rng() * (h + 24) - 12;
                const ang = rng() * Math.PI * 2;
                const len = (14 + rng() * 24) * state.scale;
                const wid = (2.6 + rng() * 4.4) * state.scale;
                // Anisotropic specular: chips whose fiber axis reflects the light flash bright
                const align = Math.pow(Math.abs(Math.sin(ang - lRad)), 3.2) * lint;
                const jitter = (rng() - 0.5) * 0.16 * (0.4 + vari);
                const layerFade = 0.35 + 0.65 * (i / chipCount);
                const tone = clamp((0.06 + align * 0.88 + jitter) * con * layerFade, 0.02, 0.96);
                const col = mixRgb(c1, c2, tone);

                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(ang);
                ctx.fillStyle = `rgba(${Math.round(col[0])},${Math.round(col[1])},${Math.round(col[2])},${0.88})`;
                ctx.fillRect(-len * 0.5, -wid * 0.5, len, wid);

                // Parallel micro-filament streaks inside each chopped ribbon
                const hiCol = mixRgb(col, c2, 0.55);
                ctx.strokeStyle = `rgba(${Math.round(hiCol[0])},${Math.round(hiCol[1])},${Math.round(hiCol[2])},${0.45 * tone + 0.1})`;
                ctx.lineWidth = 0.65;
                const lines = 2 + (i % 2);
                for (let k = 0; k < lines; k++) {
                  const lyOff = -wid * 0.32 + (k / Math.max(1, lines - 1)) * wid * 0.64;
                  ctx.beginPath();
                  ctx.moveTo(-len * 0.48, lyOff);
                  ctx.lineTo(len * 0.48, lyOff);
                  ctx.stroke();
                }
                ctx.restore();
              }
              return;
            }

            // Real 2x2 Twill / 1x1 Plain with 90-degree phase-shifted anisotropic specular
            const warpSpecular = Math.pow(Math.abs(Math.cos(rad - lRad)), 2.2) * lint;
            const weftSpecular = Math.pow(Math.abs(Math.sin(rad - lRad)), 2.2) * lint;
            paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
              const [rx, ry] = rotCoord(px * sc, py * sc, rad);
              const towW = 7 / den;
              const u = rx / towW, v = ry / towW;
              const iu = Math.floor(u), iv = Math.floor(v);
              const fu = u - iu, fv = v - iv;
              const isWarp = pat === 1 ? ((iu + iv) & 1) === 0 : (((iu - iv) % 4 + 4) % 4 < 2);
              const crimp = Math.sin((isWarp ? fu : fv) * Math.PI); // cylindrical tow crown
              const filaments = 0.85 + 0.15 * Math.sin((isWarp ? rx : ry) * 2.8 * den);
              const spec = (isWarp ? warpSpecular : weftSpecular) * crimp * filaments;
              const base = (isWarp ? 0.22 : 0.08) * crimp;
              return mixRgb(c1, c2, clamp((base + spec * 0.78) * con, 0, 0.92));
            });
  }
};
