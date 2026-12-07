import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "coffee-stains",
  "name": "Coffee Stains",
  "cat": "Materials",
  "kind": "overlay",
  "orient": "world-vertical",
  "finishes": [
    {
      "name": "Espresso Ring",
      "c1": "#e6dccb",
      "c2": "#6e3814"
    },
    {
      "name": "Latte Spill",
      "c1": "#ede4d8",
      "c2": "#9c6334"
    },
    {
      "name": "Cold Brew",
      "c1": "#1e242e",
      "c2": "#592b0e"
    },
    {
      "name": "Dried Sepia",
      "c1": "#dfd4c3",
      "c2": "#7a5233"
    }
  ],
  render(ctx, w, h, state, specCtx) {
    const { seed, role, siblingIndex, siblingCount } = specCtx;
    const rng = mulberry32(seed);
    const c2 = hexToRgb(state.c2);
    const con = state.contrast;
    const isSmall = Math.min(w, h) < 90 || role === "button";

          if (isSmall) {
            const chosenIdx = (state.seed % Math.max(1, siblingCount));
            if (role !== "button" || siblingIndex === chosenIdx) {
              const g = ctx.createRadialGradient(w * 0.86, h * 0.14, 2, w * 0.86, h * 0.14, 28);
              g.addColorStop(0, `rgba(${c2[0]},${c2[1]},${c2[2]},${0.18 * con})`);
              g.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
            }
            return;
          }
          const cx = w * (0.68 + (rng() - 0.5) * 0.14), cy = h * (0.48 + (rng() - 0.5) * 0.18);
          const r = clamp(Math.min(w, h) * 0.3, 36, 74) * state.scale;
          const g = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
          g.addColorStop(0, `rgba(${c2[0]},${c2[1]},${c2[2]},${0.08 * con})`);
          g.addColorStop(0.84, `rgba(${c2[0]},${c2[1]},${c2[2]},${0.24 * con})`);
          g.addColorStop(0.95, `rgba(${c2[0]},${c2[1]},${c2[2]},${0.54 * con})`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.fill();
        
  }
};
