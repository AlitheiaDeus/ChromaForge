/**
 * ChromaForge Independent Generator 4/5 — BORDER
 *
 * Defines contour-following vector border styles (None, Thin, Bold, Double, Glow,
 * Bevel, Dashed), renders SVG strokes along the resolved shape, and rolls
 * independent border configs.
 */
import { clamp, relativeLuminance } from "../shared/color-roles.js";
import { offsetPolygonInward, pointsToSvgPath } from "./shape.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const BORDER_STYLES = [
  { id: "none", label: "None", desc: "Borderless contour" },
  { id: "thin", label: "Thin", desc: "Crisp 1px structural outline" },
  { id: "bold", label: "Bold", desc: "Heavy graphic perimeter stroke" },
  { id: "double", label: "Double", desc: "Outer + parallel inward-offset inner line" },
  { id: "glow", label: "Glow", desc: "Shape-following luminous accent aura" },
  { id: "bevel", label: "Bevel", desc: "Directional top-lit / bottom-shaded facet edge" },
  { id: "dashed", label: "Dashed", desc: "Technical / stitched dashed perimeter" },
];

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

export function renderBorderSvg(svgEl, w, h, finalPoints, svgPathD, borderCfg, roles, stateFlags = {}) {
  if (!svgEl) return 0;
  svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svgEl.innerHTML = "";

  const style = borderCfg?.style || "thin";
  if (style === "none" && !stateFlags.error && !stateFlags.focus) return 0;

  const baseW = clamp(Number(borderCfg?.width ?? 1.25), 0.5, 4);
  const strokeColor = stateFlags.error
    ? roles.statusError
    : stateFlags.focus
    ? roles.accentColor
    : stateFlags.solid
    ? roles.accentColor
    : style === "bold" || style === "double"
    ? roles.borderStrong
    : roles.borderColor;

  if (stateFlags.focus) {
    svgEl.appendChild(
      createSvgEl("path", {
        d: svgPathD,
        fill: "none",
        stroke: roles.accentColor,
        "stroke-width": 2,
        "stroke-linejoin": "round",
      })
    );
  }

  if (style === "none") return stateFlags.focus ? 2 : 0;

  if (style === "thin") {
    svgEl.appendChild(
      createSvgEl("path", {
        d: svgPathD,
        fill: "none",
        stroke: strokeColor,
        "stroke-width": baseW,
        "stroke-linejoin": "round",
      })
    );
    return Math.ceil(baseW);
  }

  if (style === "bold") {
    const bw = clamp(baseW * 2.1, 2.2, 6);
    svgEl.appendChild(
      createSvgEl("path", {
        d: svgPathD,
        fill: "none",
        stroke: strokeColor,
        "stroke-width": bw,
        "stroke-linejoin": "round",
      })
    );
    return Math.ceil(bw * 0.65);
  }

  if (style === "double") {
    const outerW = clamp(baseW, 1, 2.5);
    const gap = Math.min(Math.max(3.2, outerW + 2.2), Math.min(w, h) * 0.16);
    const innerPts = offsetPolygonInward(finalPoints, gap);
    const innerD = pointsToSvgPath(innerPts);
    svgEl.appendChild(
      createSvgEl("path", {
        d: svgPathD,
        fill: "none",
        stroke: strokeColor,
        "stroke-width": outerW,
        "stroke-linejoin": "round",
      })
    );
    svgEl.appendChild(
      createSvgEl("path", {
        d: innerD,
        fill: "none",
        stroke: roles.borderColor,
        "stroke-width": Math.max(0.9, outerW * 0.8),
        "stroke-linejoin": "round",
        opacity: "0.88",
      })
    );
    return Math.ceil(gap + outerW);
  }

  if (style === "glow") {
    const fid = `cf-glow-${Math.round(w)}-${Math.round(h)}`;
    const defs = createSvgEl("defs");
    const filt = createSvgEl("filter", {
      id: fid,
      x: "-25%",
      y: "-25%",
      width: "150%",
      height: "150%",
    });
    filt.appendChild(createSvgEl("feGaussianBlur", { stdDeviation: "2.8", result: "blur" }));
    const merge = createSvgEl("feMerge");
    merge.appendChild(createSvgEl("feMergeNode", { in: "blur" }));
    merge.appendChild(createSvgEl("feMergeNode", { in: "SourceGraphic" }));
    filt.appendChild(merge);
    defs.appendChild(filt);
    svgEl.appendChild(defs);

    const glowColor = stateFlags.error ? roles.statusError : roles.accentColor;
    svgEl.appendChild(
      createSvgEl("path", {
        d: svgPathD,
        fill: "none",
        stroke: glowColor,
        "stroke-width": clamp(baseW * 1.4, 1.4, 3.2),
        "stroke-linejoin": "round",
        filter: `url(#${fid})`,
      })
    );
    return Math.ceil(baseW + 1);
  }

  if (style === "dashed") {
    svgEl.appendChild(
      createSvgEl("path", {
        d: svgPathD,
        fill: "none",
        stroke: strokeColor,
        "stroke-width": baseW,
        "stroke-dasharray": `${Math.round(4 + baseW * 2)} ${Math.round(3 + baseW)}`,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      })
    );
    return Math.ceil(baseW);
  }

  if (style === "bevel") {
    svgEl.appendChild(
      createSvgEl("path", {
        d: svgPathD,
        fill: "none",
        stroke: strokeColor,
        "stroke-width": baseW,
        "stroke-linejoin": "round",
      })
    );
    const insetPts = offsetPolygonInward(finalPoints, Math.max(1.2, baseW));
    const n = insetPts.length;
    const isDarkBg = relativeLuminance(roles.bgSurface) < 0.3;
    const lightCol = isDarkBg ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.72)";
    const darkCol = isDarkBg ? "rgba(0,0,0,0.55)" : "rgba(0,0,0,0.20)";

    for (let i = 0; i < n; i++) {
      const p1 = insetPts[i];
      const p2 = insetPts[(i + 1) % n];
      const dx = p2[0] - p1[0];
      const dy = p2[1] - p1[1];
      const len = Math.hypot(dx, dy);
      if (len < 0.5) continue;
      const nx = -dy / len;
      const ny = dx / len;
      const lit = nx + ny > 0;
      svgEl.appendChild(
        createSvgEl("line", {
          x1: p1[0].toFixed(2),
          y1: p1[1].toFixed(2),
          x2: p2[0].toFixed(2),
          y2: p2[1].toFixed(2),
          stroke: lit ? lightCol : darkCol,
          "stroke-width": Math.max(1.1, baseW),
          "stroke-linecap": "round",
        })
      );
    }
    return Math.ceil(baseW + 2);
  }

  return 0;
}

/**
 * Independently roll a border style + width directly from BORDER_STYLES.
 */
export function rollBorder({ seed = Date.now(), excludeStyle = null, allowNone = true } = {}) {
  const rng = mulberry32(seed);
  let pool = BORDER_STYLES.map((b) => b.id);
  if (!allowNone) pool = pool.filter((s) => s !== "none");
  if (excludeStyle && pool.length > 1) {
    const filtered = pool.filter((s) => s !== excludeStyle);
    if (filtered.length) pool = filtered;
  }
  const style = pool[Math.floor(rng() * pool.length)] || "thin";
  const width = style === "bold" ? 2.0 : style === "none" ? 1.0 : Number((1.1 + rng() * 0.6).toFixed(2));
  return { style, width };
}
