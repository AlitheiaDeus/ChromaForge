/**
 * ChromaForge Independent Generator 3/5 — MATERIAL (Texture + Shape Warp Edge)
 *
 * Reads live from materials/index.js, provides material-driven shape edge warp
 * profiles, renders single-pass whole-space non-tiling textures, and rolls
 * independent material + warp recipes.
 */
import { MATERIALS } from "../materials/index.js";
import { hashSeed, resolveOrientation } from "../materials/lib.js";
import { clamp } from "../shared/color-roles.js";
import { pointsToSvgPath, dedupeSequentialPoints } from "./shape.js";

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

export function getSurfaceMaterials() {
  return MATERIALS.filter((m) => m.cat === "Materials");
}

export function getMaterialDef(id) {
  return MATERIALS.find((m) => m.id === id) || null;
}

export const MATERIAL_EDGE_MAP = {
  "crumpled-paper": { kind: "faceted-crease", label: "Faceted Crease Edge", ampPx: 3.5, rimHighlight: 0.28 },
  "washi-paper": { kind: "deckled-fiber", label: "Deckled Fiber Edge", ampPx: 2.8, rimHighlight: 0.14 },
  "mineral-paper": { kind: "deckled-fiber", label: "Fine Tooth Deckle", ampPx: 1.6, rimHighlight: 0.1 },
  "wet-stain-wash": { kind: "deckled-fiber", label: "Soft Deckled Edge", ampPx: 2.2, rimHighlight: 0.08 },
  "cracked-clay": { kind: "fractured-chip", label: "Fractured Fissure Edge", ampPx: 3.4, rimHighlight: 0.18 },
  "rusted-iron": { kind: "fractured-chip", label: "Corroded Oxide Edge", ampPx: 2.8, rimHighlight: 0.12 },
  "cleaved-slate": { kind: "stepped-cleft", label: "Stepped Cleft Ledges", ampPx: 3.0, rimHighlight: 0.22 },
  "sealing-wax": { kind: "meniscus-lobe", label: "Poured Meniscus Lobes", ampPx: 3.2, rimHighlight: 0.32 },
  "knitted-weave": { kind: "selvedge-scallop", label: "Selvedge Loop Edge", ampPx: 2.0, rimHighlight: 0.1 },
  "woven-fabric": { kind: "selvedge-scallop", label: "Woven Selvedge Edge", ampPx: 1.6, rimHighlight: 0.08 },
  "wool-felt": { kind: "selvedge-scallop", label: "Soft Cut Felt Edge", ampPx: 1.8, rimHighlight: 0.06 },
  "sashiko-quilt": { kind: "selvedge-scallop", label: "Quilted Binding Edge", ampPx: 1.5, rimHighlight: 0.1 },
  "hammered-metal": { kind: "hammered-rim", label: "Forged Rolled Rim", ampPx: 2.2, rimHighlight: 0.3 },
  "brushed-metal": { kind: "machined-rim", label: "Machined Catchlight Rim", ampPx: 0, rimHighlight: 0.26 },
  "carbon-fibre": { kind: "machined-rim", label: "Polished Epoxy Rim", ampPx: 0, rimHighlight: 0.22 },
  "celtic-knot": { kind: "machined-rim", label: "Carved Relief Rim", ampPx: 0, rimHighlight: 0.2 },
  "carrara-marble": { kind: "machined-rim", label: "Eased Bullnose Rim", ampPx: 0, rimHighlight: 0.24 },
};

export function getMaterialEdgeProfile(materialId) {
  if (!materialId || materialId === "none") {
    return { kind: "none", label: "Clean Geometry", ampPx: 0, rimHighlight: 0 };
  }
  return (
    MATERIAL_EDGE_MAP[materialId] || {
      kind: "machined-rim",
      label: "Clean Material Rim",
      ampPx: 0,
      rimHighlight: 0.12,
    }
  );
}

/**
 * Applies material-specific boundary perturbation / warp to a resolved base shape contour.
 */
export function applyMaterialEdgeEffects(basePoints, w, h, materialId, enabled, intensity, seed, intent, cornersMask) {
  const profile = getMaterialEdgeProfile(materialId);
  if (!enabled || !intensity || profile.ampPx <= 0 || intent === "canvas" || intent === "background") {
    return {
      points: basePoints,
      svgPathD: pointsToSvgPath(basePoints),
      edgeInsetPx: 0,
      profile: enabled ? profile : { kind: "none", label: "Disabled", ampPx: 0, rimHighlight: 0 },
    };
  }

  const mask = Array.isArray(cornersMask) && cornersMask.length === 4 ? cornersMask : [true, true, true, true];
  const minDim = Math.max(12, Math.min(w, h));
  const scaleFactor = intent === "button" || intent === "chip" ? 0.48 : 1.0;
  const maxAmp = clamp(profile.ampPx * intensity * scaleFactor, 0, Math.min(6, minDim * 0.075));

  if (maxAmp < 0.35) {
    return {
      points: basePoints,
      svgPathD: pointsToSvgPath(basePoints),
      edgeInsetPx: 0,
      profile,
    };
  }

  const rng = mulberry32(seed ^ 0x517cc1b7);
  const segStep = profile.kind === "faceted-crease" ? 26 : profile.kind === "stepped-cleft" ? 18 : 11;
  const out = [];
  const n = basePoints.length;

  for (let i = 0; i < n; i++) {
    const a = basePoints[i];
    const b = basePoints[(i + 1) % n];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len < 1e-3) continue;

    const nx = -dy / len;
    const ny = dx / len;

    const onLeftEdge = a[0] < 0.5 && b[0] < 0.5 && !mask[0] && !mask[3];
    const onRightEdge = a[0] > w - 0.5 && b[0] > w - 0.5 && !mask[1] && !mask[2];
    const onTopEdge = a[1] < 0.5 && b[1] < 0.5 && !mask[0] && !mask[1];
    const onBottomEdge = a[1] > h - 0.5 && b[1] > h - 0.5 && !mask[2] && !mask[3];
    if (onLeftEdge || onRightEdge || onTopEdge || onBottomEdge) {
      out.push(a);
      continue;
    }

    const subdivs = len > segStep * 1.4 ? Math.min(48, Math.max(2, Math.floor(len / segStep))) : 1;
    out.push(a);

    for (let s = 1; s < subdivs; s++) {
      const t = s / subdivs;
      const px = a[0] + dx * t;
      const py = a[1] + dy * t;
      let disp = 0;

      if (profile.kind === "faceted-crease") {
        disp = rng() * maxAmp;
      } else if (profile.kind === "deckled-fiber") {
        disp = (0.35 + 0.65 * rng()) * maxAmp * (0.6 + 0.4 * Math.sin(s * 1.9 + seed));
      } else if (profile.kind === "fractured-chip") {
        disp = rng() > 0.62 ? rng() * maxAmp : rng() * maxAmp * 0.22;
      } else if (profile.kind === "stepped-cleft") {
        const tier = Math.floor((s + (seed % 3)) / 2) % 3;
        disp = (tier / 2) * maxAmp * 0.85;
      } else if (profile.kind === "meniscus-lobe") {
        disp = (0.5 + 0.5 * Math.sin(t * Math.PI * Math.max(2, Math.round(len / 34)) + seed)) * maxAmp * 0.85;
      } else if (profile.kind === "selvedge-scallop") {
        disp = (s % 2 === 0 ? 0.85 : 0.15) * maxAmp;
      } else if (profile.kind === "hammered-rim") {
        disp = (0.45 + 0.55 * Math.sin(s * 1.35 + rng() * 0.8)) * maxAmp * 0.75;
      }

      out.push([clamp(px + nx * disp, 0, w), clamp(py + ny * disp, 0, h)]);
    }
  }

  const finalPts = dedupeSequentialPoints(out, 0.3);
  return {
    points: finalPts,
    svgPathD: pointsToSvgPath(finalPts),
    edgeInsetPx: Math.ceil(maxAmp),
    profile,
  };
}

/**
 * Renders the material texture as a SINGLE WHOLE across the full w x h space (ZERO tiling).
 */
export function renderSurfaceCanvas(canvas, w, h, svgPathD, bgHex, recipe, specCtx, edgeProfile) {
  if (!canvas || w < 2 || h < 2) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.round(w * dpr);
  const ch = Math.round(h * dpr);
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const shapePath = new Path2D(svgPathD);
  ctx.save();
  ctx.clip(shapePath);

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  const mat = recipe && recipe.id && recipe.id !== "none" ? getMaterialDef(recipe.id) : null;
  if (mat && mat.cat === "Materials") {
    const maxRenderDim = 512;
    const renderScale = Math.min(1, maxRenderDim / Math.max(w, h));
    const rw = Math.max(24, Math.round(w * renderScale));
    const rh = Math.max(24, Math.round(h * renderScale));

    const off = document.createElement("canvas");
    off.width = rw;
    off.height = rh;
    const offCtx = off.getContext("2d");

    const finish = mat.finishes?.[0] || { c1: "#e8dfd0", c2: "#b8aa93" };
    const t = recipe.tuning || {};
    const state = {
      c1: recipe.c1 || finish.c1,
      c2: recipe.c2 || finish.c2,
      scale: t.scale ?? 1.0,
      resScale: t.resScale ?? 1.0,
      density: t.density ?? 1.0,
      contrast: t.contrast ?? 0.85,
      variance: t.variance ?? 0.5,
      lightAng: t.lightAng ?? 315,
      lightInt: t.lightInt ?? 0.7,
      rotMode: t.rotMode ?? "auto",
      rotDeg: t.rotDeg ?? 0,
      seed: t.seed ?? specCtx.seed ?? 4021,
      patternIdx: recipe.patternIdx ?? 0,
    };

    const rotOverride = state.rotMode === "auto" ? "auto" : String(state.rotDeg);
    const orientInfo = resolveOrientation(mat.orient, rw, rh, rotOverride);
    const fullSpecCtx = {
      seed: hashSeed(state.seed, specCtx.seedKey || "whole-surface"),
      rad: orientInfo.rad,
      role: specCtx.role || "card",
      siblingIndex: specCtx.siblingIndex || 0,
      siblingCount: specCtx.siblingCount || 1,
    };
    const dummyHost = document.createElement("div");

    try {
      mat.render(offCtx, rw, rh, state, fullSpecCtx, dummyHost, null);
      const opacity = typeof recipe.opacity === "number" ? clamp(recipe.opacity, 0.05, 1) : 0.42;
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.drawImage(off, 0, 0, w, h);
      ctx.restore();
    } catch (err) {
      console.warn(`[ChromaForge] Whole-space texture render failed for ${mat.id}:`, err);
    }
  }

  if (edgeProfile && edgeProfile.rimHighlight > 0) {
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(255, 255, 255, ${(edgeProfile.rimHighlight * 0.45).toFixed(2)})`;
    ctx.stroke(shapePath);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Independently roll a material (texture + edge warp) directly from the live materials/index.js registry.
 */
export function rollMaterial({ paletteRoles = null, seed = Date.now(), excludeId = null, excludeIds = null } = {}) {
  const rng = mulberry32(seed);
  const all = getSurfaceMaterials();
  const excluded = new Set(excludeIds || []);
  if (excludeId) excluded.add(excludeId);
  const pool = all.filter((m) => !excluded.has(m.id));
  const src = pool.length ? pool : all;
  const mat = src[Math.floor(rng() * src.length)];

  const finish = mat.finishes?.[Math.floor(rng() * (mat.finishes?.length || 1))] || { c1: "#e8dfd0", c2: "#8a7a68" };
  const patIdx = mat.patterns?.length ? Math.floor(rng() * mat.patterns.length) : 0;
  const usePaletteColors = paletteRoles && rng() > 0.35;

  return {
    material: {
      id: mat.id,
      name: mat.name,
      patternIdx: patIdx,
      c1: usePaletteColors ? paletteRoles.bgSurface : finish.c1,
      c2: usePaletteColors ? paletteRoles.accentColor : finish.c2,
      opacity: Number((0.28 + rng() * 0.34).toFixed(2)),
      tuning: {
        scale: Number((0.8 + rng() * 0.6).toFixed(2)),
        resScale: 1.0,
        density: Number((0.75 + rng() * 0.5).toFixed(2)),
        contrast: Number((0.7 + rng() * 0.35).toFixed(2)),
        variance: Number((0.35 + rng() * 0.4).toFixed(2)),
        lightAng: 315,
        lightInt: 0.7,
        rotMode: "auto",
        rotDeg: 0,
        seed: Math.floor(rng() * 89999) + 1000,
      },
      edgeProfile: getMaterialEdgeProfile(mat.id),
    },
    materialEdges: {
      enabled: true,
      intensity: Number((0.45 + rng() * 0.45).toFixed(2)),
    },
  };
}
