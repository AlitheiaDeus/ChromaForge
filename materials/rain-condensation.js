import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "rain-condensation",
  "name": "Rain Condensation",
  "cat": "Materials",
  "kind": "overlay",
  "orient": "world-vertical",
  "finishes": [
    {
      "name": "Storm Glass",
      "c1": "#1c2636",
      "c2": "#e2e8f0"
    },
    {
      "name": "Neon Mist",
      "c1": "#111c2d",
      "c2": "#7dd3fc"
    },
    {
      "name": "Morning Dew",
      "c1": "#17332d",
      "c2": "#d1fae5"
    },
    {
      "name": "Amber Rain",
      "c1": "#2b1b0c",
      "c2": "#fde68a"
    }
  ],
  render(ctx, w, h, state, specCtx) {
    const { seed, role, siblingIndex, siblingCount } = specCtx;
    const rng = mulberry32(seed);
    const c2 = hexToRgb(state.c2);
    const con = state.contrast;
    const isSmall = Math.min(w, h) < 90 || role === "button";

          // Real convex droplet micro-lens: top specular + soft shadow + bottom inverted caustic crescent
          const dropCount = isSmall ? Math.round(7 * state.density) : Math.min(500, Math.round(((w * h) / 1300) * state.density));
          for (let i = 0; i < dropCount; i++) {
            const x = rng() * w, y = rng() * h, dr = ((isSmall ? 1.8 : 2.5) + rng() * (isSmall ? 2.6 : 4.6)) * state.scale;
            if (!isSmall && rng() < 0.28) {
              ctx.strokeStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${0.24 * con})`;
              ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(x, y - 16 - rng() * 22); ctx.lineTo(x, y); ctx.stroke();
            }
            // Drop shadow below droplet
            ctx.fillStyle = `rgba(0,0,0,${0.35 * con})`;
            ctx.beginPath(); ctx.arc(x + 0.7, y + 1.4, dr, 0, Math.PI * 2); ctx.fill();
            // Bottom inverted caustic crescent
            ctx.strokeStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${0.75 * con})`;
            ctx.lineWidth = Math.max(1, dr * 0.28);
            ctx.beginPath(); ctx.arc(x, y, dr * 0.75, 0.25, Math.PI - 0.25); ctx.stroke();
            // Top specular pinpoint
            ctx.fillStyle = `rgba(255,255,255,${0.85 * con})`;
            ctx.beginPath(); ctx.arc(x - dr * 0.28, y - dr * 0.3, Math.max(0.7, dr * 0.22), 0, Math.PI * 2); ctx.fill();
          }
        
  }
};
