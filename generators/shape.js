/**
 * ChromaForge Independent Generator 2/5 — SHAPE
 *
 * Defines base shape geometry, intent vocabularies, aspect-invariant pixel contours,
 * inward polygon offsets, safe content insets, and independent shape rolling.
 * Single source of truth for Material & Shape Studio, Surface Engine, and Playground.
 */
import { clamp } from "../shared/color-roles.js";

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

export const SHAPE_DEFS = {
  flush: { id: "flush", label: "Flush Edge", desc: "90° architectural seam for docked bars and rails" },
  sharp: { id: "sharp", label: "Crisp Square", desc: "Zero-radius sharp cut corners" },
  rounded: { id: "rounded", label: "Rounded", desc: "Smooth pixel-space arc corners" },
  superellipse: { id: "superellipse", label: "Superellipse", desc: "Continuous Lamé squircle curve" },
  chamfer: { id: "chamfer", label: "45° Chamfer", desc: "Machined symmetric corner bevels" },
  "notched-tab": { id: "notched-tab", label: "Notched Tab", desc: "Asymmetric TR/BL industrial corner cuts" },
  pill: { id: "pill", label: "Pill / Stadium", desc: "Full semicircular endcaps" },
  "organic-cut": { id: "organic-cut", label: "Organic Cut", desc: "Harmonic ceramic wave perimeter" },
};

export const INTENT_DEFS = {
  background: {
    id: "background",
    label: "Background",
    desc: "Level 0 full-bleed stage ground painted as a single whole",
    surfaceSlot: "canvas",
    bgRole: "bgCanvas",
    availableShapes: ["flush"],
    supportsShadow: false,
    supportsBorder: false,
  },
  canvas: {
    id: "canvas",
    label: "Canvas",
    desc: "Level 0 workspace backdrop painted across the full stage",
    surfaceSlot: "canvas",
    bgRole: "bgCanvas",
    availableShapes: ["flush"],
    supportsShadow: false,
    supportsBorder: false,
  },
  header: {
    id: "header",
    label: "Header",
    desc: "Primary top application bar",
    surfaceSlot: "surface",
    bgRole: "bgSurface",
    availableShapes: ["flush", "rounded", "chamfer", "sharp"],
    supportsShadow: true,
    supportsBorder: true,
  },
  subheader: {
    id: "subheader",
    label: "Secondary Header",
    desc: "Sub-navigation, filters, or contextual strip below header",
    surfaceSlot: "surface",
    bgRole: "bgSubtle",
    availableShapes: ["flush", "rounded", "chamfer", "sharp"],
    supportsShadow: false,
    supportsBorder: true,
  },
  "non-tile": {
    id: "non-tile",
    label: "Non-tile",
    desc: "Open bare content sitting directly on the Background without a frame",
    surfaceSlot: "canvas",
    bgRole: "bgCanvas",
    availableShapes: ["flush", "rounded"],
    supportsShadow: false,
    supportsBorder: false,
  },
  panel: {
    id: "panel",
    label: "Panels",
    desc: "Structural workspace panes, editors & primary regions",
    surfaceSlot: "surface",
    bgRole: "bgSurface",
    availableShapes: ["rounded", "superellipse", "chamfer", "notched-tab", "organic-cut", "sharp"],
    supportsShadow: true,
    supportsBorder: true,
  },
  tile: {
    id: "tile",
    label: "Tiles",
    desc: "Compact modular dashboard / telemetry blocks",
    surfaceSlot: "surface",
    bgRole: "bgSurface",
    availableShapes: ["rounded", "superellipse", "chamfer", "notched-tab", "organic-cut", "sharp"],
    supportsShadow: true,
    supportsBorder: true,
  },
  card: {
    id: "card",
    label: "Cards",
    desc: "Self-contained elevated content items & feature objects",
    surfaceSlot: "elevated",
    bgRole: "bgSurface",
    availableShapes: ["rounded", "superellipse", "chamfer", "notched-tab", "organic-cut", "sharp"],
    supportsShadow: true,
    supportsBorder: true,
  },
  drawer: {
    id: "drawer",
    label: "Drawer",
    desc: "Slide-over or docked side navigation / detail sheet",
    surfaceSlot: "rail",
    bgRole: "bgSurface",
    availableShapes: ["flush", "rounded", "superellipse", "chamfer", "notched-tab"],
    supportsShadow: true,
    supportsBorder: true,
  },
  button: {
    id: "button",
    label: "Buttons",
    desc: "Interactive actions, primary CTAs & compact triggers",
    surfaceSlot: "elevated",
    bgRole: "bgElevated",
    availableShapes: ["rounded", "pill", "superellipse", "chamfer", "notched-tab", "sharp"],
    supportsShadow: true,
    supportsBorder: true,
  },
  alert: {
    id: "alert",
    label: "Alerts",
    desc: "High-salience inline callouts & blocking confirmation dialogs",
    surfaceSlot: "overlay",
    bgRole: "bgSurface",
    availableShapes: ["rounded", "superellipse", "chamfer", "notched-tab", "sharp"],
    supportsShadow: true,
    supportsBorder: true,
  },
  toast: {
    id: "toast",
    label: "Toasts",
    desc: "Transient floating notification banners",
    surfaceSlot: "overlay",
    bgRole: "bgSurface",
    availableShapes: ["rounded", "pill", "superellipse", "chamfer", "notched-tab", "sharp"],
    supportsShadow: true,
    supportsBorder: true,
  },
  footer: {
    id: "footer",
    label: "Footer",
    desc: "Bottom status, telemetry & metadata bar",
    surfaceSlot: "surface",
    bgRole: "bgSubtle",
    availableShapes: ["flush", "rounded", "chamfer", "sharp"],
    supportsShadow: false,
    supportsBorder: true,
  },
  overlay: {
    id: "overlay",
    label: "Overlay",
    desc: "Modals, drawers, popovers, bottom sheets & floating windows",
    surfaceSlot: "overlay",
    bgRole: "bgSurface",
    availableShapes: ["rounded", "superellipse", "chamfer", "notched-tab", "organic-cut", "sharp"],
    supportsShadow: true,
    supportsBorder: true,
  },
  dock: {
    id: "dock",
    label: "Dock",
    desc: "Flush and floating toolbars",
    surfaceSlot: "dock",
    bgRole: "bgSurface",
    availableShapes: ["pill", "rounded", "superellipse", "chamfer", "notched-tab", "sharp"],
    supportsShadow: true,
    supportsBorder: true,
  },
  rail: {
    id: "rail",
    label: "Rail",
    desc: "Sidebar navigation and right inspector rails",
    surfaceSlot: "rail",
    bgRole: "bgSurface",
    availableShapes: ["flush", "rounded", "chamfer"],
    supportsShadow: false,
    supportsBorder: true,
  },
  chip: {
    id: "chip",
    label: "Chip",
    desc: "Filter pills & status chips",
    surfaceSlot: "elevated",
    bgRole: "bgSubtle",
    availableShapes: ["pill", "rounded", "chamfer", "notched-tab", "sharp"],
    supportsShadow: false,
    supportsBorder: true,
  },
};

function makeCornerArc(cx, cy, r, startAng, endAng, steps = 5) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = startAng + ((endAng - startAng) * i) / steps;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function makeSquircleCorner(cx, cy, r, startAng, endAng, n = 4.2, steps = 7) {
  const pts = [];
  const exp = 2 / n;
  for (let i = 0; i <= steps; i++) {
    const a = startAng + ((endAng - startAng) * i) / steps;
    const cs = Math.cos(a);
    const sn = Math.sin(a);
    const lx = Math.sign(cs) * Math.pow(Math.abs(cs), exp);
    const ly = Math.sign(sn) * Math.pow(Math.abs(sn), exp);
    pts.push([cx + lx * r, cy + ly * r]);
  }
  return pts;
}

export function pointsToSvgPath(pts) {
  if (!pts || !pts.length) return "";
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
  }
  return d + " Z";
}

export function dedupeSequentialPoints(pts, minDist = 0.25) {
  if (!pts.length) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = out[out.length - 1];
    if (Math.hypot(pts[i][0] - prev[0], pts[i][1] - prev[1]) >= minDist) {
      out.push(pts[i]);
    }
  }
  if (out.length > 2) {
    const first = out[0];
    const last = out[out.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) < minDist) {
      out.pop();
    }
  }
  return out;
}

/**
 * Compute inward parallel offset polygon for double/bevel borders (clockwise points).
 */
export function offsetPolygonInward(points, insetPx) {
  if (!points || points.length < 3 || insetPx <= 0) return points;
  const n = points.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const pPrev = points[(i - 1 + n) % n];
    const pCurr = points[i];
    const pNext = points[(i + 1) % n];

    const dx1 = pCurr[0] - pPrev[0];
    const dy1 = pCurr[1] - pPrev[1];
    const len1 = Math.hypot(dx1, dy1) || 1;
    const nx1 = -dy1 / len1;
    const ny1 = dx1 / len1;

    const dx2 = pNext[0] - pCurr[0];
    const dy2 = pNext[1] - pCurr[1];
    const len2 = Math.hypot(dx2, dy2) || 1;
    const nx2 = -dy2 / len2;
    const ny2 = dx2 / len2;

    let bx = nx1 + nx2;
    let by = ny1 + ny2;
    const bLen = Math.hypot(bx, by);
    if (bLen < 1e-4) {
      out.push([pCurr[0] + nx1 * insetPx, pCurr[1] + ny1 * insetPx]);
      continue;
    }
    bx /= bLen;
    by /= bLen;
    const dot = bx * nx1 + by * ny1;
    const miter = clamp(insetPx / Math.max(0.55, dot), 0, insetPx * 1.65);
    out.push([pCurr[0] + bx * miter, pCurr[1] + by * miter]);
  }
  return out;
}

export function buildShapeContour(intent, w, h, shapeId, contour = 0.45, seed = 42, cornersMask = [true, true, true, true]) {
  const c = clamp(Number(contour ?? 0.45), 0, 1);
  const mask = Array.isArray(cornersMask) && cornersMask.length === 4 ? cornersMask : [true, true, true, true];
  const minDim = Math.max(12, Math.min(w, h));
  const isCompact = intent === "button" || intent === "chip";
  let pts = [];
  let inset = { top: 0, right: 0, bottom: 0, left: 0 };

  if (shapeId === "flush" || shapeId === "sharp" || mask.every((v) => !v)) {
    pts = [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ];
    return { points: pts, shapeInset: inset };
  }

  if (shapeId === "pill") {
    const r = Math.min(minDim / 2, isCompact ? minDim * 0.5 : 14 + c * 18);
    const tl = mask[0] ? makeCornerArc(r, r, r, Math.PI, Math.PI * 1.5, 6) : [[0, 0]];
    const tr = mask[1] ? makeCornerArc(w - r, r, r, -Math.PI / 2, 0, 6) : [[w, 0]];
    const br = mask[2] ? makeCornerArc(w - r, h - r, r, 0, Math.PI / 2, 6) : [[w, h]];
    const bl = mask[3] ? makeCornerArc(r, h - r, r, Math.PI / 2, Math.PI, 6) : [[0, h]];
    pts = dedupeSequentialPoints([...tl, ...tr, ...br, ...bl]);
    const xIn = Math.round(r * (isCompact ? 0.36 : 0.24));
    inset = { top: 1, right: xIn, bottom: 1, left: xIn };
    return { points: pts, shapeInset: inset };
  }

  if (shapeId === "rounded") {
    const maxR = isCompact ? minDim * 0.36 : Math.min(22, minDim * 0.25);
    const r = clamp((isCompact ? 3 : 4) + c * (isCompact ? 8 : 14), 2, maxR);
    const tl = mask[0] ? makeCornerArc(r, r, r, Math.PI, Math.PI * 1.5, 5) : [[0, 0]];
    const tr = mask[1] ? makeCornerArc(w - r, r, r, -Math.PI / 2, 0, 5) : [[w, 0]];
    const br = mask[2] ? makeCornerArc(w - r, h - r, r, 0, Math.PI / 2, 5) : [[w, h]];
    const bl = mask[3] ? makeCornerArc(r, h - r, r, Math.PI / 2, Math.PI, 5) : [[0, h]];
    pts = dedupeSequentialPoints([...tl, ...tr, ...br, ...bl]);
    const inPx = r > 10 ? Math.round((r - 8) * 0.35) : 0;
    inset = { top: inPx, right: inPx, bottom: inPx, left: inPx };
    return { points: pts, shapeInset: inset };
  }

  if (shapeId === "chamfer") {
    const ch = clamp((isCompact ? 4 : 6) + c * (isCompact ? 6 : 12), 3, minDim * 0.38);
    if (mask[0]) pts.push([0, ch], [ch, 0]);
    else pts.push([0, 0]);
    if (mask[1]) pts.push([w - ch, 0], [w, ch]);
    else pts.push([w, 0]);
    if (mask[2]) pts.push([w, h - ch], [w - ch, h]);
    else pts.push([w, h]);
    if (mask[3]) pts.push([ch, h], [0, h - ch]);
    else pts.push([0, h]);
    const inPx = Math.round(ch * 0.42);
    inset = { top: Math.min(inPx, 4), right: inPx, bottom: Math.min(inPx, 4), left: inPx };
    return { points: dedupeSequentialPoints(pts), shapeInset: inset };
  }

  if (shapeId === "notched-tab") {
    const ch = clamp((isCompact ? 5 : 8) + c * (isCompact ? 7 : 13), 4, minDim * 0.4);
    pts.push([0, 0]);
    if (mask[1]) pts.push([w - ch, 0], [w, ch]);
    else pts.push([w, 0]);
    pts.push([w, h]);
    if (mask[3]) pts.push([ch, h], [0, h - ch]);
    else pts.push([0, h]);
    const inPx = Math.round(ch * 0.44);
    inset = { top: Math.min(inPx, 4), right: inPx, bottom: Math.min(inPx, 4), left: inPx };
    return { points: dedupeSequentialPoints(pts), shapeInset: inset };
  }

  if (shapeId === "superellipse") {
    const maxR = minDim * 0.44;
    const r = clamp((isCompact ? 7 : 10) + c * (isCompact ? 10 : 20), 4, maxR);
    const n = 4.2;
    const tl = mask[0] ? makeSquircleCorner(r, r, r, Math.PI, Math.PI * 1.5, n, 7) : [[0, 0]];
    const tr = mask[1] ? makeSquircleCorner(w - r, r, r, -Math.PI / 2, 0, n, 7) : [[w, 0]];
    const br = mask[2] ? makeSquircleCorner(w - r, h - r, r, 0, Math.PI / 2, n, 7) : [[w, h]];
    const bl = mask[3] ? makeSquircleCorner(r, h - r, r, Math.PI / 2, Math.PI, n, 7) : [[0, h]];
    pts = dedupeSequentialPoints([...tl, ...tr, ...br, ...bl]);
    const inPx = Math.ceil(r * 0.28);
    inset = { top: Math.min(inPx, isCompact ? 3 : 6), right: inPx, bottom: Math.min(inPx, isCompact ? 3 : 6), left: inPx };
    return { points: pts, shapeInset: inset };
  }

  if (shapeId === "organic-cut") {
    const rng = mulberry32(seed + 17);
    const p1 = rng() * Math.PI * 2;
    const p2 = rng() * Math.PI * 2;
    const ampPx = clamp(1.5 + c * 3.8, 1, minDim * 0.08);
    const n = 4.2 + c * 4.0;
    const exp = 2 / n;
    const samples = 64;
    for (let i = 0; i < samples; i++) {
      const theta = -Math.PI * 0.75 + (i / samples) * Math.PI * 2;
      const cs = Math.cos(theta);
      const sn = Math.sin(theta);
      const cornerIdx = cs < 0 && sn < 0 ? 0 : cs >= 0 && sn < 0 ? 1 : cs >= 0 && sn >= 0 ? 2 : 3;
      if (!mask[cornerIdx]) {
        const absMax = Math.max(Math.abs(cs), Math.abs(sn)) || 1;
        pts.push([(0.5 + (0.5 * cs) / absMax) * w, (0.5 + (0.5 * sn) / absMax) * h]);
      } else {
        const lx = Math.sign(cs) * Math.pow(Math.abs(cs), exp);
        const ly = Math.sign(sn) * Math.pow(Math.abs(sn), exp);
        const wave = 0.6 * Math.sin(theta * 4 + p1) + 0.4 * Math.cos(theta * 7 + p2);
        const px = clamp((0.5 + lx * 0.5) * w - cs * ampPx * (0.5 + 0.5 * wave), 0, w);
        const py = clamp((0.5 + ly * 0.5) * h - sn * ampPx * (0.5 + 0.5 * wave), 0, h);
        pts.push([px, py]);
      }
    }
    const inPx = Math.round(ampPx + 2);
    inset = { top: inPx, right: inPx, bottom: inPx, left: inPx };
    return { points: dedupeSequentialPoints(pts), shapeInset: inset };
  }

  return buildShapeContour(intent, w, h, "rounded", c, seed, mask);
}

/**
 * Independently roll a curated shape + contour for a given UI intent.
 */
export function rollShape({ intent = "card", seed = Date.now(), excludeId = null, preferNonFlush = true } = {}) {
  const rng = mulberry32(seed);
  const def = INTENT_DEFS[intent] || INTENT_DEFS.card;
  let pool = [...def.availableShapes];
  if (preferNonFlush && pool.length > 1) {
    const nonFlush = pool.filter((s) => s !== "flush");
    if (nonFlush.length) pool = nonFlush;
  }
  if (excludeId && pool.length > 1) {
    const filtered = pool.filter((s) => s !== excludeId);
    if (filtered.length) pool = filtered;
  }
  const id = pool[Math.floor(rng() * pool.length)] || "rounded";
  const contour = Number((0.3 + rng() * 0.55).toFixed(2));
  return { id, contour, label: SHAPE_DEFS[id]?.label || id };
}
