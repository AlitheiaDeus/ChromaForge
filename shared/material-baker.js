/**
 * ChromaForge Material Baker & Shadow Mapper
 * Renders Material Studio recipes onto offscreen canvases as seamless/tileable CSS data-URIs
 * and maps shadow recipes to concrete CSS box-shadow tokens.
 */
import { MATERIALS } from "../materials/index.js";
import { hashSeed, resolveOrientation, hexToRgb } from "../materials/lib.js";

export const SURFACE_MATERIALS = MATERIALS.filter((m) => m.cat === "Materials");
export const SHADOW_MATERIALS = MATERIALS.filter((m) => m.cat === "Shadows");

const bakeCache = new Map();

export function getMaterialById(id) {
  return MATERIALS.find((m) => m.id === id) || null;
}

/**
 * Bake a material recipe into a PNG data-URI for CSS `background-image`.
 * Supports soft opacity overlay blending against a target base background color
 * so UI surfaces remain crisp and readable.
 */
export function bakeMaterialToDataUrl(recipe, slotBgHex = "#ffffff", size = 256) {
  if (!recipe || !recipe.id || recipe.id === "none") {
    return { cssImage: "none", dataUrl: "", size: `${size}px ${size}px`, name: "None" };
  }
  const mat = getMaterialById(recipe.id);
  if (!mat || mat.cat !== "Materials") {
    return { cssImage: "none", dataUrl: "", size: `${size}px ${size}px`, name: "None" };
  }

  const opacity = typeof recipe.opacity === "number" ? recipe.opacity : 0.45;
  const cacheKey = JSON.stringify({
    id: mat.id,
    patternIdx: recipe.patternIdx ?? 0,
    c1: recipe.c1,
    c2: recipe.c2,
    tuning: recipe.tuning || {},
    opacity,
    slotBgHex,
    size,
  });
  if (bakeCache.has(cacheKey)) {
    return bakeCache.get(cacheKey);
  }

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
    seed: t.seed ?? 4021,
    patternIdx: recipe.patternIdx ?? 0,
  };

  const rawCanvas = document.createElement("canvas");
  rawCanvas.width = size;
  rawCanvas.height = size;
  const rawCtx = rawCanvas.getContext("2d");

  const rotOverride = state.rotMode === "auto" ? "auto" : String(state.rotDeg);
  const orientInfo = resolveOrientation(mat.orient, size, size, rotOverride);
  const specCtx = {
    seed: hashSeed(state.seed, "skeleton-bake"),
    rad: orientInfo.rad,
    role: "card",
    siblingIndex: 0,
    siblingCount: 1,
  };
  const dummyHost = document.createElement("div");

  try {
    mat.render(rawCtx, size, size, state, specCtx, dummyHost, null);
  } catch (err) {
    console.warn(`[ChromaForge] Material bake failed for ${mat.id}:`, err);
    return { cssImage: "none", dataUrl: "", size: `${size}px ${size}px`, name: mat.name };
  }

  // Output canvas applies configurable opacity so underlying --bg-* stays in control when desired
  let finalCanvas = rawCanvas;
  if (opacity < 0.99) {
    finalCanvas = document.createElement("canvas");
    finalCanvas.width = size;
    finalCanvas.height = size;
    const fCtx = finalCanvas.getContext("2d");
    fCtx.globalAlpha = Math.max(0.05, Math.min(1, opacity));
    fCtx.drawImage(rawCanvas, 0, 0);
  }

  const dataUrl = finalCanvas.toDataURL("image/png");
  const result = {
    cssImage: `url("${dataUrl}")`,
    dataUrl,
    size: `${size}px ${size}px`,
    name: mat.name,
  };
  if (bakeCache.size > 48) bakeCache.clear();
  bakeCache.set(cacheKey, result);
  return result;
}

/**
 * Convert a Material Studio shadow ID + accent/base mode into CSS box-shadow tokens.
 */
export function shadowRecipeToCss(shadowRecipe, accentHex = "#374151", baseMode = "light") {
  const id = shadowRecipe?.id || "none";
  const isDark = baseMode === "dark";
  const [ar, ag, ab] = hexToRgb(accentHex || "#374151");

  switch (id) {
    case "soft-elevation":
      return {
        sm: isDark ? "0 1px 4px rgba(0, 0, 0, 0.45)" : "0 1px 4px rgba(15, 23, 42, 0.08)",
        md: isDark ? "0 6px 18px rgba(0, 0, 0, 0.55)" : "0 6px 18px rgba(15, 23, 42, 0.12)",
        lg: isDark ? "0 14px 36px rgba(0, 0, 0, 0.65)" : "0 14px 36px rgba(15, 23, 42, 0.18)",
      };
    case "ink-press-offset":
      return {
        sm: `2px 2px 0 rgba(${isDark ? "0,0,0,0.85" : "20,22,25,0.85"})`,
        md: `4px 4px 0 rgba(${isDark ? "0,0,0,0.9" : "20,22,25,0.9"})`,
        lg: `6px 6px 0 rgba(${isDark ? "0,0,0,0.95" : "20,22,25,0.92"})`,
      };
    case "risograph-halftone-shadow":
      return {
        sm: `2px 3px 0 rgba(${ar},${ag},${ab},0.28)`,
        md: `4px 5px 0 rgba(${ar},${ag},${ab},0.34), 2px 2px 0 rgba(0,0,0,0.18)`,
        lg: `7px 8px 0 rgba(${ar},${ag},${ab},0.36), 3px 3px 0 rgba(0,0,0,0.22)`,
      };
    case "cross-hatched-shadow":
      return {
        sm: `1px 2px 0 rgba(0,0,0,${isDark ? "0.5" : "0.2"}), 2px 4px 0 rgba(0,0,0,${isDark ? "0.35" : "0.1"})`,
        md: `2px 3px 0 rgba(0,0,0,${isDark ? "0.55" : "0.22"}), 5px 7px 0 rgba(0,0,0,${isDark ? "0.3" : "0.12"})`,
        lg: `3px 4px 0 rgba(0,0,0,${isDark ? "0.6" : "0.25"}), 8px 10px 0 rgba(0,0,0,${isDark ? "0.35" : "0.14"})`,
      };
    case "neon-ambient-glow":
      return {
        sm: `0 0 8px rgba(${ar},${ag},${ab},0.28)`,
        md: `0 0 16px rgba(${ar},${ag},${ab},0.36), 0 4px 12px rgba(0,0,0,0.25)`,
        lg: `0 0 28px rgba(${ar},${ag},${ab},0.45), 0 8px 24px rgba(0,0,0,0.35)`,
      };
    case "none":
    default:
      return {
        sm: "none",
        md: isDark ? "0 2px 8px rgba(0, 0, 0, 0.35)" : "0 2px 6px rgba(0, 0, 0, 0.08)",
        lg: isDark ? "0 8px 24px rgba(0, 0, 0, 0.5)" : "0 6px 18px rgba(0, 0, 0, 0.12)",
      };
  }
}
