import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "film-dust-scratches",
  "name": "Film Dust & Scratches",
  "cat": "Materials",
  "kind": "overlay",
  "orient": "free",
  "finishes": [
    {
      "name": "35mm Silver",
      "c1": "#1a1f28",
      "c2": "#cbd5e1"
    },
    {
      "name": "Warm Acetate",
      "c1": "#29221d",
      "c2": "#f5deb3"
    },
    {
      "name": "Archival Sepia",
      "c1": "#dfd6c7",
      "c2": "#5c4938"
    },
    {
      "name": "Cyanotype",
      "c1": "#172d4a",
      "c2": "#e0f2fe"
    }
  ],
  render(ctx, w, h, state, specCtx) {
    const { seed, role, siblingIndex, siblingCount } = specCtx;
    const rng = mulberry32(seed);
    const c2 = hexToRgb(state.c2);
    const con = state.contrast;
    const isSmall = Math.min(w, h) < 90 || role === "button";

          const scratches = isSmall ? Math.round(3 * state.density) : Math.max(4, Math.min(160, Math.round(((w * h) / 6000) * state.density)));
          ctx.strokeStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${0.34 * con})`; ctx.lineWidth = 0.85;
          for (let i = 0; i < scratches; i++) {
            const x = rng() * w, y = rng() * h, len = 10 + rng() * 28, a = rng() * Math.PI * 2;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a + 0.3) * len * 0.5, y + Math.sin(a + 0.3) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
          }
        
  }
};
