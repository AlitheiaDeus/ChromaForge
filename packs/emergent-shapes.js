/**
 * Emergent Parametric Shapes (ES Module Pack)
 * Continuous mathematical contours (Lamé superellipses, Fourier harmonic
 * perimeters, and tensioned asymmetric bevels) evaluated in live element aspect
 * ratio via ResizeObserver. Supports `surface.cornersMask` ([TL, TR, BR, BL])
 * so hard-docked and chained touching elements only shape exposed corners.
 */
import { clamp, mulberry32, observeAspectGeometry } from "./emergent-core.js";

function pointsToClipPath(points) {
  const poly = points
    .map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`)
    .join(", ");
  return `polygon(${poly})`;
}

/** Map quadrant index (0=BR, 1=BL, 2=TL, 3=TR in standard cos/sin theta) to cornersMask [TL, TR, BR, BL]. */
function isCornerActive(theta, mask) {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  if (c < 0 && s < 0) return mask[0]; // Top-Left
  if (c >= 0 && s < 0) return mask[1]; // Top-Right
  if (c >= 0 && s >= 0) return mask[2]; // Bottom-Right
  return mask[3]; // Bottom-Left
}

function getMask(surface) {
  return Array.isArray(surface?.cornersMask) && surface.cornersMask.length === 4
    ? surface.cornersMask
    : [true, true, true, true];
}

function sampleSuperellipse(w, h, exponent, mask, samples = 64) {
  const pts = [];
  const n = clamp(exponent, 1.2, 14);
  const exp = 2 / n;

  for (let i = 0; i < samples; i++) {
    const theta = (i / samples) * Math.PI * 2;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    if (!isCornerActive(theta, mask)) {
      // Sharp 90-degree square projection for docked/chained corner
      const absMax = Math.max(Math.abs(c), Math.abs(s)) || 1;
      pts.push([clamp(0.5 + (0.5 * c) / absMax, 0, 1), clamp(0.5 + (0.5 * s) / absMax, 0, 1)]);
      continue;
    }
    const lx = Math.sign(c) * Math.pow(Math.abs(c), exp);
    const ly = Math.sign(s) * Math.pow(Math.abs(s), exp);
    pts.push([clamp(0.5 + lx * 0.5, 0, 1), clamp(0.5 + ly * 0.5, 0, 1)]);
  }
  return pts;
}

export function register(registry) {
  registry.registerShape({
    id: "superellipse",
    label: "Superellipse",
    apply(el, ctx) {
      const { elSeed, contour, surface } = ctx;
      const mask = getMask(surface);
      if (mask.every(v => !v)) {
        el.style.clipPath = "none";
        return { describe: () => "Flush chained interior", getClipPath: () => "none" };
      }
      const rng = mulberry32(elSeed);
      const isCompact = surface.role === "button" || surface.role === "badge";
      const baseN = isCompact ? 2.4 + contour * 3.8 : 3.2 + contour * 6.5;
      const n = clamp(baseN + (rng() - 0.5) * 0.9, 1.6, 12);

      let latestClip = "";
      observeAspectGeometry(el, (w, h) => {
        const aspect = Math.max(w / h, h / w);
        const tunedN = clamp(n + Math.log2(aspect) * 0.85, 1.8, 13.5);
        const pts = sampleSuperellipse(w, h, tunedN, mask, 64);
        latestClip = pointsToClipPath(pts);
        el.style.clipPath = latestClip;
      });
      return {
        describe: () => `Lamé superellipse (n≈${n.toFixed(2)})`,
        getClipPath: () => latestClip,
      };
    },
  });

  registry.registerShape({
    id: "harmonic-cut",
    label: "Harmonic Cut",
    apply(el, ctx) {
      const { elSeed, contour, surface } = ctx;
      const mask = getMask(surface);
      if (mask.every(v => !v)) {
        el.style.clipPath = "none";
        return { describe: () => "Flush chained interior", getClipPath: () => "none" };
      }
      const rng = mulberry32(elSeed);
      const phase1 = rng() * Math.PI * 2;
      const phase2 = rng() * Math.PI * 2;
      const phase3 = rng() * Math.PI * 2;
      const ampScale = 0.012 * (0.35 + contour * 0.75);
      const n = 3.4 + contour * 5.0;

      let latestClip = "";
      observeAspectGeometry(el, (w, h) => {
        const samples = 68;
        const pts = [];
        const minDim = Math.min(w, h);
        for (let i = 0; i < samples; i++) {
          const theta = (i / samples) * Math.PI * 2;
          const c = Math.cos(theta);
          const s = Math.sin(theta);
          if (!isCornerActive(theta, mask)) {
            const absMax = Math.max(Math.abs(c), Math.abs(s)) || 1;
            pts.push([clamp(0.5 + (0.5 * c) / absMax, 0, 1), clamp(0.5 + (0.5 * s) / absMax, 0, 1)]);
            continue;
          }
          const exp = 2 / n;
          const baseX = Math.sign(c) * Math.pow(Math.abs(c), exp);
          const baseY = Math.sign(s) * Math.pow(Math.abs(s), exp);
          const wave =
            0.55 * Math.cos(3 * theta + phase1) +
            0.3 * Math.cos(5 * theta + phase2) +
            0.15 * Math.cos(7 * theta + phase3);
          const pxOffset = (wave * ampScale * minDim) / w;
          const pyOffset = (wave * ampScale * minDim) / h;
          const x = clamp(0.5 + baseX * (0.5 - ampScale * 0.9) + c * pxOffset, 0, 1);
          const y = clamp(0.5 + baseY * (0.5 - ampScale * 0.9) + s * pyOffset, 0, 1);
          pts.push([x, y]);
        }
        latestClip = pointsToClipPath(pts);
        el.style.clipPath = latestClip;
      });
      return {
        describe: () => `Fourier harmonic contour (3 modes)`,
        getClipPath: () => latestClip,
      };
    },
  });

  registry.registerShape({
    id: "tension-bevel",
    label: "Tension Bevel",
    apply(el, ctx) {
      const { elSeed, contour, surface } = ctx;
      const mask = getMask(surface);
      if (mask.every(v => !v)) {
        el.style.clipPath = "none";
        return { describe: () => "Flush chained interior", getClipPath: () => "none" };
      }
      const rng = mulberry32(elSeed);
      const baseCut = surface.role === "button" ? 4 + contour * 5 : 6 + contour * 11;
      const corners = [0, 1, 2, 3].map(() => ({
        a: baseCut * (0.7 + rng() * 0.65),
        b: baseCut * (0.7 + rng() * 0.65),
      }));

      let latestClip = "";
      observeAspectGeometry(el, (w, h) => {
        const minDim = Math.min(w, h);
        const maxCut = minDim * 0.24;
        const cut = (idx, active) =>
          active
            ? [clamp(corners[idx].a, 2, maxCut) / w, clamp(corners[idx].b, 2, maxCut) / h]
            : [0, 0];

        const [c0x, c0y] = cut(0, mask[0]); // TL
        const [c1x, c1y] = cut(1, mask[1]); // TR
        const [c2x, c2y] = cut(2, mask[2]); // BR
        const [c3x, c3y] = cut(3, mask[3]); // BL

        const pts = [];
        if (mask[0]) { pts.push([c0x, 0]); } else { pts.push([0, 0]); }
        if (mask[1]) { pts.push([1 - c1x, 0], [1, c1y]); } else { pts.push([1, 0]); }
        if (mask[2]) { pts.push([1, 1 - c2y], [1 - c2x, 1]); } else { pts.push([1, 1]); }
        if (mask[3]) { pts.push([c3x, 1], [0, 1 - c3y]); } else { pts.push([0, 1]); }
        if (mask[0]) { pts.push([0, c0y]); }

        latestClip = pointsToClipPath(pts);
        el.style.clipPath = latestClip;
      });
      return {
        describe: () => `Asymmetric tension bevel`,
        getClipPath: () => latestClip,
      };
    },
  });
}
