/**
 * ChromaForge Material & Shape Studio — Headless Recipe Composer & Clipboard API
 * Composes live outputs from the 4 independent generators:
 *   generators/shape.js, generators/material.js, generators/border.js, generators/shadow.js
 * Zero hardcoded pools — any edit to those 4 generators flows automatically here.
 */
import { SHAPE_DEFS, rollShape } from "../generators/shape.js";
import { getSurfaceMaterials, getMaterialEdgeProfile, rollMaterial } from "../generators/material.js";
import { BORDER_STYLES, rollBorder } from "../generators/border.js";
import { SHADOW_STYLES, rollShadow } from "../generators/shadow.js";

export { rollShape, rollMaterial, rollBorder, rollShadow };

/**
 * Normalize a raw material+shape+border+shadow recipe into a complete chromaforge-material/v1 payload.
 */
export function normalizeMaterialRecipe(raw) {
  if (!raw || typeof raw !== "object") return null;
  const matId = raw.id || "none";
  const matDef = getSurfaceMaterials().find((m) => m.id === matId);
  const finish = matDef?.finishes?.[0] || { c1: "#e8dfd0", c2: "#8a7a68" };
  const shapeId = SHAPE_DEFS[raw.shape?.id] ? raw.shape.id : "rounded";
  const contour = typeof raw.shape?.contour === "number" ? raw.shape.contour : 0.45;
  const borderStyle = BORDER_STYLES.some((b) => b.id === raw.border?.style) ? raw.border.style : "thin";
  const borderWidth = typeof raw.border?.width === "number" ? raw.border.width : 1.25;
  const shadowId = SHADOW_STYLES.some((s) => s.id === raw.shadow?.id) ? raw.shadow.id : "soft-elevation";
  const shadowElev = typeof raw.shadow?.elevation === "number" ? raw.shadow.elevation : 0.55;

  return {
    schema: "chromaforge-material/v1",
    uid: raw.uid || `${matId}:${shapeId}:${borderStyle}:${shadowId}:${raw.tuning?.seed ?? 42}`,
    id: matId,
    name: raw.name || (matId === "none" ? "Flat Surface" : matDef?.name || matId),
    patternIdx: Number(raw.patternIdx ?? 0),
    c1: raw.c1 || finish.c1,
    c2: raw.c2 || finish.c2,
    opacity: typeof raw.opacity === "number" ? raw.opacity : matId === "none" ? 0 : 0.38,
    tuning: {
      scale: raw.tuning?.scale ?? 1.0,
      resScale: raw.tuning?.resScale ?? 1.0,
      density: raw.tuning?.density ?? 1.0,
      contrast: raw.tuning?.contrast ?? 0.85,
      variance: raw.tuning?.variance ?? 0.5,
      lightAng: raw.tuning?.lightAng ?? 315,
      lightInt: raw.tuning?.lightInt ?? 0.7,
      rotMode: raw.tuning?.rotMode ?? "auto",
      rotDeg: raw.tuning?.rotDeg ?? 0,
      seed: raw.tuning?.seed ?? 4021,
    },
    shape: { id: shapeId, contour },
    materialEdges: {
      enabled: raw.materialEdges?.enabled !== false,
      intensity: typeof raw.materialEdges?.intensity === "number" ? raw.materialEdges.intensity : 0.65,
    },
    border: { style: borderStyle, width: borderWidth },
    shadow: { id: shadowId, elevation: shadowElev },
    edgeProfile: getMaterialEdgeProfile(matId),
  };
}

/**
 * Headlessly compose a batch by calling the 4 independent generators
 * (rollShape, rollMaterial, rollBorder, rollShadow).
 */
export function generateMaterialBatch({ count = 6, intent = "card", paletteRoles = null, seed = Date.now() } = {}) {
  const usedMatIds = [];
  const batch = [];

  for (let i = 0; i < count; i++) {
    const s = ((seed + (i + 1) * 4999) ^ ((i + 1) * 0x85ebca6b)) >>> 0;
    const shape = rollShape({ intent, seed: s + 11 });
    const border = rollBorder({ seed: s + 23, allowNone: i > 0 });
    const shadow = rollShadow({ seed: s + 37, allowNone: i > 0 });

    // First recipe is always a clean Flat + Shaped option so adjacent zones can contrast
    if (i === 0) {
      batch.push(
        normalizeMaterialRecipe({
          uid: `flat:${shape.id}:${s}`,
          id: "none",
          name: `Clean ${shape.label}`,
          c1: paletteRoles?.bgSurface || "#ffffff",
          c2: paletteRoles?.accentColor || "#374151",
          opacity: 0,
          shape: { id: shape.id, contour: shape.contour },
          materialEdges: { enabled: false, intensity: 0 },
          border,
          shadow,
          tuning: { seed: (s % 89999) + 1000 },
        })
      );
      continue;
    }

    const rolledMat = rollMaterial({ paletteRoles, seed: s + 53, excludeIds: usedMatIds });
    usedMatIds.push(rolledMat.material.id);

    batch.push(
      normalizeMaterialRecipe({
        uid: `${rolledMat.material.id}:${rolledMat.material.patternIdx}:${shape.id}:${border.style}:${s}`,
        ...rolledMat.material,
        shape: { id: shape.id, contour: shape.contour },
        materialEdges: rolledMat.materialEdges,
        border,
        shadow,
      })
    );
  }
  return batch;
}

/**
 * Serialize a complete Material + Shape + Border + Shadow recipe for manual clipboard transfer.
 */
export function serializeMaterialClipboard(recipe) {
  const norm = normalizeMaterialRecipe(recipe);
  return JSON.stringify(norm, null, 2);
}

/**
 * Parse a manually pasted Material Studio export (single recipe JSON or array of recipes).
 */
export function parseMaterialClipboard(text) {
  const raw = String(text || "").trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const items = parsed.map(normalizeMaterialRecipe).filter(Boolean);
      return items.length ? items : null;
    }
    if (parsed && typeof parsed === "object") {
      if (parsed.schema && String(parsed.schema).startsWith("chromaforge-palette")) {
        return null;
      }
      const item = normalizeMaterialRecipe(parsed);
      return item ? [item] : null;
    }
  } catch {
    return null;
  }
  return null;
}
