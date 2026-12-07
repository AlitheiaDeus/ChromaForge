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
    const den = state.density;
    const vari = state.variance;
    const isSmall = Math.min(w, h) < 90 || role === "button";

    const drawWobblyRing = (cx, cy, baseR, rimW, alpha, wobbleAmp) => {
      const p1 = rng() * Math.PI * 2;
      const p2 = rng() * Math.PI * 2;
      const p3 = rng() * Math.PI * 2;
      const steps = 48;
      const traceRing = (rOffset) => {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const wob = 1 + wobbleAmp * (
            0.55 * Math.sin(3 * a + p1) +
            0.30 * Math.sin(5 * a + p2) +
            0.15 * Math.sin(9 * a + p3)
          );
          const rr = Math.max(2, (baseR + rOffset) * wob);
          const x = cx + Math.cos(a) * rr;
          const y = cy + Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      };

      // Subtle interior wash
      traceRing(0);
      ctx.fillStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${clamp(alpha * 0.16 * con, 0, 0.35)})`;
      ctx.fill();

      // Soft outer halo + crisp pooled coffee meniscus
      ctx.strokeStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${clamp(alpha * 0.35 * con, 0, 0.55)})`;
      ctx.lineWidth = rimW * 2.2;
      ctx.stroke();

      traceRing(0);
      ctx.strokeStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${clamp(alpha * 0.72 * con, 0, 0.85)})`;
      ctx.lineWidth = rimW;
      ctx.stroke();
    };

    if (isSmall) {
      const chosenIdx = (state.seed % Math.max(1, siblingCount));
      if (role !== "button" || siblingIndex === chosenIdx) {
        drawWobblyRing(w * 0.82, h * 0.22, Math.min(w, h) * 0.32, 1.8, 0.55, 0.06 * (0.3 + vari));
      }
      return;
    }

    const areaScale = Math.max(1, (w * h) / 70000);
    const ringCount = Math.max(1, Math.min(16, Math.round((1 + rng() * 1.5) * den * areaScale)));
    const wobbleAmp = 0.02 + 0.09 * vari;

    for (let i = 0; i < ringCount; i++) {
      const cx = w * (0.12 + rng() * 0.76);
      const cy = h * (0.12 + rng() * 0.76);
      const r = clamp(Math.min(w, h) * (0.16 + rng() * 0.16), 22, 82) * state.scale;
      const rimW = 1.4 + rng() * 2.2;
      const alpha = 0.42 + rng() * 0.35;
      drawWobblyRing(cx, cy, r, rimW, alpha, wobbleAmp);
    }

    // Scattered coffee droplets
    const drops = Math.min(120, Math.round((3 + rng() * 8) * den * (0.3 + vari) * areaScale));
    for (let d = 0; d < drops; d++) {
      const dx = w * (0.1 + rng() * 0.8);
      const dy = h * (0.1 + rng() * 0.8);
      const dr = (1.2 + rng() * 3.4) * state.scale;
      ctx.fillStyle = `rgba(${c2[0]},${c2[1]},${c2[2]},${clamp((0.25 + rng() * 0.4) * con, 0, 0.75)})`;
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};
