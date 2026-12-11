/**
 * ChromaForge Skeleton Studio — Live Theme Applier
 * Translates the active Theme Kit (palette roles, baked surfaces, shadows, edge styles)
 * into live CSS custom properties on :root and computes WCAG contrast diagnostics.
 */
import { contrastRatio } from "../shared/color-roles.js";
import { shadowRecipeToCss } from "../shared/material-baker.js";

const SLOT_BG_ROLE = {
  canvas: "bgCanvas",
  surface: "bgSurface",
  elevated: "bgElevated",
  rail: "bgSurface",
  dock: "bgSurface",
  overlay: "bgSurface",
};

export function gradeContrast(ratio) {
  return ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA18" : "LOW";
}

export function computeContrastSummary(roles) {
  const surfaceInk = contrastRatio(roles.bgSurface, roles.inkPrimary);
  const canvasInk = contrastRatio(roles.bgCanvas, roles.inkPrimary);
  const accentInk = contrastRatio(roles.accentColor, roles.accentInk);
  return {
    surfaceInk: { ratio: surfaceInk, grade: gradeContrast(surfaceInk) },
    canvasInk: { ratio: canvasInk, grade: gradeContrast(canvasInk) },
    accentInk: { ratio: accentInk, grade: gradeContrast(accentInk) },
  };
}

/**
 * Apply the full Theme Kit to document.documentElement and return computed CSS token map.
 */
export function applyKitToDocument(kit, studio) {
  const root = document.documentElement;
  const pal = kit.active.palette;
  const roles = pal.roles;
  const base = pal.base || "light";

  if (studio) {
    studio.base = base;
  }
  document.body.setAttribute("data-base", base);

  // 1. Semantic Palette Roles
  const roleVars = {
    "--bg-canvas": roles.bgCanvas,
    "--bg-surface": roles.bgSurface,
    "--bg-elevated": roles.bgElevated,
    "--bg-subtle": roles.bgSubtle,
    "--bg-hover": roles.bgHover,
    "--bg-active": roles.bgActive,
    "--border-color": roles.borderColor,
    "--border-strong": roles.borderStrong,
    "--ink-primary": roles.inkPrimary,
    "--ink-muted": roles.inkMuted,
    "--accent-color": roles.accentColor,
    "--accent-ink": roles.accentInk,
    "--status-info": roles.statusInfo,
    "--status-ok": roles.statusOk,
    "--status-warn": roles.statusWarn,
    "--status-error": roles.statusError,
    "--specular-edge": base === "dark" ? "rgba(255, 255, 255, 0.09)" : "rgba(255, 255, 255, 0.65)",
  };

  // 2. Surface Material Textures — Whole-space non-tiling canvases handle all tagged surfaces
  // (No 256x256 CSS background-image tiling)
  const bakedSlots = {};
  const surfaces = kit.active.surfaces || {};
  for (const slot of ["canvas", "surface", "elevated", "rail", "dock", "overlay"]) {
    const recipe = surfaces[slot];
    bakedSlots[slot] = {
      cssImage: "none",
      name: recipe?.name || "None",
      id: recipe?.id || "none",
      bgHex: roles[SLOT_BG_ROLE[slot]] || roles.bgSurface,
    };
    roleVars[`--tex-${slot}`] = "none";
  }
  roleVars["--tex-size"] = "100% 100%";

  // 3. Shadows (Fallback tokens for transient menus/toasts; SurfaceEngine renders shape-following shadows)
  const shadows = shadowRecipeToCss(kit.active.shadow, roles.accentColor, base);
  roleVars["--shadow-sm"] = shadows.sm;
  roleVars["--shadow-md"] = shadows.md;
  roleVars["--shadow-lg"] = shadows.lg;

  // 4. Geometry & Border Tokens (SurfaceEngine renders shape contours & vector borders per intent)
  const borderW = kit.active.border?.style === "none" ? 0 : Number(kit.active.border?.width ?? 1.25);
  document.body.setAttribute("data-edge-style", "surface-engine");

  roleVars["--shape-tile"] = "none";
  roleVars["--shape-btn"] = "none";
  roleVars["--shape-overlay"] = "none";
  roleVars["--shape-dock"] = "none";
  roleVars["--shape-tile-inner"] = "none";
  roleVars["--shape-btn-inner"] = "none";
  roleVars["--shape-overlay-inner"] = "none";
  roleVars["--shape-dock-inner"] = "none";
  roleVars["--edge-shadow"] = "none";
  roleVars["--bevel-light"] = "transparent";
  roleVars["--bevel-dark"] = "transparent";
  roleVars["--border-w"] = `${borderW}px`;

  if (studio?.geometry) {
    roleVars["--radius-md"] = `${studio.geometry.radiusMd ?? 6}px`;
    roleVars["--dock-gap"] = `${studio.geometry.dockGap ?? 14}px`;
    roleVars["--space-scale"] = String(studio.geometry.spaceScale ?? 1);
  }

  for (const [k, v] of Object.entries(roleVars)) {
    root.style.setProperty(k, v);
  }

  return {
    vars: roleVars,
    bakedSlots,
    contrast: computeContrastSummary(roles),
  };
}
