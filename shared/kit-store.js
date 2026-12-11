/**
 * ChromaForge Shared Theme Kit & Tray Store
 * Persists active Palette, Surface Materials, Shadows, Edge Styles, and the Shared Tray
 * across Skeleton Studio, Palette Studio, and Material Studio via localStorage + /api/kit.
 */
import { deriveSemanticRoles, normalizeHex } from "./color-roles.js";

export const KIT_STORAGE_KEY = "cf_theme_kit_v1";

export function createDefaultKit() {
  const initialPalette = deriveSemanticRoles(
    ["#f3f4f6", "#ffffff", "#e5e7eb", "#374151", "#1f2937"],
    "light"
  );
  return {
    version: 1,
    updatedAt: 0,
    active: {
      palette: {
        name: "Neutral Reference",
        base: initialPalette.base,
        swatches: initialPalette.swatches,
        roles: initialPalette.roles,
      },
      surfaces: {
        canvas: null,
        surface: null,
        elevated: null,
        rail: null,
        dock: null,
        overlay: null,
      },
      shadow: {
        id: "soft-elevation",
        elevation: 0.55,
      },
      shapes: {
        panel: { id: "rounded", contour: 0.45 },
        button: { id: "rounded", contour: 0.45 },
        overlay: { id: "rounded", contour: 0.5 },
        dock: { id: "pill", contour: 0.55 },
        rail: { id: "flush", contour: 0.0 },
        header: { id: "flush", contour: 0.0 },
        chip: { id: "pill", contour: 0.5 },
        seed: 42,
      },
      materialEdges: {
        enabled: true,
        intensity: 0.65,
      },
      border: {
        style: "thin",
        width: 1.25,
      },
      content: {
        extraInset: 0,
      },
      edge: {
        id: "clean-default",
        contour: 0.5,
        seed: 42,
        targets: {
          tiles: true,
          buttons: true,
          overlays: true,
          docks: false,
        },
      },
    },
    tray: {
      colors: ["#efe9dc", "#2c3d55", "#b84a39", "#4a6449", "#141110", "#d4a656"],
      palettes: [],
      materials: [],
      shadows: [],
      edges: [],
    },
  };
}

function mapLegacyEdgeToPipeline(edge) {
  if (!edge || !edge.id) return null;
  const contour = typeof edge.contour === "number" ? edge.contour : 0.5;
  const seed = edge.seed ?? 42;
  const map = {
    "clean-default": { shape: "rounded", borderStyle: "thin", width: 1.25, matEdge: true },
    "frameless-oval": { shape: "superellipse", borderStyle: "none", width: 0, matEdge: true },
    "chiseled-bevel": { shape: "chamfer", borderStyle: "bevel", width: 1.5, matEdge: true },
    "edge-crumbling": { shape: "organic-cut", borderStyle: "thin", width: 1.25, matEdge: true },
    "sleek-neon": { shape: "rounded", borderStyle: "glow", width: 1.5, matEdge: false },
    "harmonic-cut": { shape: "organic-cut", borderStyle: "thin", width: 1.25, matEdge: true },
    "notched-tab": { shape: "notched-tab", borderStyle: "bevel", width: 1.5, matEdge: true },
  };
  const m = map[edge.id] || map["clean-default"];
  const t = edge.targets || {};
  return {
    shapes: {
      panel: { id: t.tiles !== false ? m.shape : "rounded", contour },
      button: { id: t.buttons !== false ? m.shape : "rounded", contour },
      overlay: { id: t.overlays !== false ? m.shape : "rounded", contour },
      dock: { id: t.docks ? m.shape : "pill", contour },
      rail: { id: "flush", contour: 0 },
      header: { id: "flush", contour: 0 },
      chip: { id: "pill", contour: 0.5 },
      seed,
    },
    border: { style: m.borderStyle, width: m.width },
    materialEdges: { enabled: m.matEdge, intensity: 0.65 },
  };
}

function mergeKit(raw) {
  const def = createDefaultKit();
  if (!raw || typeof raw !== "object" || raw.version !== 1) return def;
  const active = raw.active || {};
  const tray = raw.tray || {};
  const legacy = !active.shapes && active.edge ? mapLegacyEdgeToPipeline(active.edge) : null;
  const rawShapes = active.shapes || legacy?.shapes || {};
  const mergedShapes = {
    panel: { ...def.active.shapes.panel, ...(rawShapes.panel || {}) },
    button: { ...def.active.shapes.button, ...(rawShapes.button || {}) },
    overlay: { ...def.active.shapes.overlay, ...(rawShapes.overlay || {}) },
    dock: { ...def.active.shapes.dock, ...(rawShapes.dock || {}) },
    rail: { ...def.active.shapes.rail, ...(rawShapes.rail || {}) },
    header: { ...def.active.shapes.header, ...(rawShapes.header || {}) },
    chip: { ...def.active.shapes.chip, ...(rawShapes.chip || {}) },
    seed: Number(rawShapes.seed ?? def.active.shapes.seed) || 42,
  };
  return {
    version: 1,
    updatedAt: Number(raw.updatedAt) || 0,
    active: {
      palette: {
        ...def.active.palette,
        ...(active.palette || {}),
        roles: {
          ...def.active.palette.roles,
          ...(active.palette?.roles || {}),
        },
      },
      surfaces: {
        ...def.active.surfaces,
        ...(active.surfaces || {}),
      },
      shadow: {
        ...def.active.shadow,
        ...(active.shadow || {}),
      },
      shapes: mergedShapes,
      materialEdges: {
        ...def.active.materialEdges,
        ...(legacy?.materialEdges || {}),
        ...(active.materialEdges || {}),
      },
      border: {
        ...def.active.border,
        ...(legacy?.border || {}),
        ...(active.border || {}),
      },
      content: {
        ...def.active.content,
        ...(active.content || {}),
      },
      edge: {
        ...def.active.edge,
        ...(active.edge || {}),
        targets: {
          ...def.active.edge.targets,
          ...(active.edge?.targets || {}),
        },
      },
    },
    tray: {
      colors: Array.isArray(tray.colors) ? tray.colors : def.tray.colors,
      palettes: Array.isArray(tray.palettes) ? tray.palettes : [],
      materials: Array.isArray(tray.materials) ? tray.materials : [],
      shadows: Array.isArray(tray.shadows) ? tray.shadows : [],
      edges: Array.isArray(tray.edges) ? tray.edges : [],
    },
  };
}

export function readLocalKit() {
  try {
    const raw = localStorage.getItem(KIT_STORAGE_KEY);
    if (!raw) return createDefaultKit();
    return mergeKit(JSON.parse(raw));
  } catch {
    return createDefaultKit();
  }
}

export async function loadKit() {
  const local = readLocalKit();
  try {
    const res = await fetch("/api/kit", { cache: "no-store" });
    if (res.ok) {
      const serverRaw = await res.json();
      if (serverRaw && serverRaw.version === 1) {
        const serverKit = mergeKit(serverRaw);
        if (serverKit.updatedAt >= local.updatedAt) {
          try {
            localStorage.setItem(KIT_STORAGE_KEY, JSON.stringify(serverKit));
          } catch {}
          return serverKit;
        }
      }
    }
  } catch {
    // Offline or opened via file:// — fall back to localStorage silently
  }
  return local;
}

const listeners = new Set();

export function subscribeKit(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function notifyListeners(kit) {
  listeners.forEach((cb) => {
    try {
      cb(kit);
    } catch (err) {
      console.error("[ChromaForge] kit listener error:", err);
    }
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KIT_STORAGE_KEY && e.newValue) {
      notifyListeners(readLocalKit());
    }
  });
}

export async function saveKit(kit) {
  const normalized = mergeKit({
    ...kit,
    version: 1,
    updatedAt: Date.now(),
  });
  try {
    localStorage.setItem(KIT_STORAGE_KEY, JSON.stringify(normalized));
  } catch {}
  notifyListeners(normalized);
  try {
    await fetch("/api/kit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(normalized),
    });
  } catch {
    // Graceful offline fallback
  }
  return normalized;
}

export async function updateKit(mutator) {
  const current = readLocalKit();
  const next = typeof mutator === "function" ? mutator(structuredClone(current)) : current;
  return saveKit(next);
}

/* =========================================================================
   SHARED TRAY HELPERS (Colors, Palettes, Materials, Edge Styles)
   ========================================================================= */

export async function tossColorsToTray(hexList) {
  return updateKit((kit) => {
    const set = new Set(kit.tray.colors.map(normalizeHex));
    hexList.forEach((h) => set.add(normalizeHex(h)));
    kit.tray.colors = [...set].slice(-24);
    return kit;
  });
}

export async function tossPaletteToTray(name, swatches, base = "auto", roles = null) {
  const clean = (swatches || []).map(normalizeHex);
  if (!clean.length) return readLocalKit();
  const derived = deriveSemanticRoles(clean, base);
  return updateKit((kit) => {
    const id = `${name}::${clean.join(",")}`;
    const filtered = kit.tray.palettes.filter((p) => p.id !== id);
    filtered.unshift({
      id,
      name: name || `Palette (${clean.length})`,
      base: derived.base,
      swatches: derived.swatches,
      roles: roles || derived.roles,
    });
    kit.tray.palettes = filtered.slice(0, 12);
    const colSet = new Set(kit.tray.colors.map(normalizeHex));
    clean.forEach((c) => colSet.add(c));
    kit.tray.colors = [...colSet].slice(-24);
    return kit;
  });
}

export async function tossMaterialToTray(recipe) {
  if (!recipe || !recipe.id) return readLocalKit();
  return updateKit((kit) => {
    const uid = `${recipe.id}:${recipe.patternIdx ?? 0}:${recipe.c1}:${recipe.c2}:${recipe.tuning?.seed ?? 0}`;
    const filtered = kit.tray.materials.filter((m) => m.uid !== uid);
    filtered.unshift({
      uid,
      id: recipe.id,
      name: recipe.name || recipe.id,
      patternIdx: recipe.patternIdx ?? 0,
      c1: recipe.c1,
      c2: recipe.c2,
      opacity: typeof recipe.opacity === "number" ? recipe.opacity : 0.45,
      tuning: recipe.tuning || {},
    });
    kit.tray.materials = filtered.slice(0, 14);
    return kit;
  });
}

export async function tossEdgeToTray(edgeSpec) {
  if (!edgeSpec || !edgeSpec.id) return readLocalKit();
  return updateKit((kit) => {
    const uid = `${edgeSpec.id}:${Number(edgeSpec.contour ?? 0.5).toFixed(2)}`;
    const filtered = kit.tray.edges.filter((e) => e.uid !== uid);
    filtered.unshift({
      uid,
      id: edgeSpec.id,
      label: edgeSpec.label || edgeSpec.id,
      contour: Number(edgeSpec.contour ?? 0.5),
      seed: edgeSpec.seed ?? 42,
      targets: edgeSpec.targets || { tiles: true, buttons: true, overlays: true, docks: false },
    });
    kit.tray.edges = filtered.slice(0, 10);
    return kit;
  });
}

export async function tossShadowToTray(shadowSpec) {
  if (!shadowSpec || !shadowSpec.id) return readLocalKit();
  return updateKit((kit) => {
    const uid = `${shadowSpec.id}`;
    const filtered = (kit.tray.shadows || []).filter((s) => s.uid !== uid);
    filtered.unshift({
      uid,
      id: shadowSpec.id,
      name: shadowSpec.name || shadowSpec.id,
    });
    kit.tray.shadows = filtered.slice(0, 10);
    return kit;
  });
}

export async function removeTrayItem(kind, index) {
  return updateKit((kit) => {
    if (Array.isArray(kit.tray[kind])) {
      kit.tray[kind].splice(index, 1);
    }
    return kit;
  });
}
