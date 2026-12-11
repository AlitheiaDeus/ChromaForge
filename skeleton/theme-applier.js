/**
 * ChromaForge Skeleton Studio — Live Theme Applier
 * Translates the active Theme Kit (palette roles, baked surfaces, shadows, edge styles)
 * into live CSS custom properties on :root and computes WCAG contrast diagnostics.
 */
import { contrastRatio } from "../shared/color-roles.js";
import { computeEdgeStyleCss } from "../shared/edge-styles.js";
import { bakeMaterialToDataUrl, shadowRecipeToCss } from "../shared/material-baker.js";

const SLOT_BG_ROLE = {
  canvas: "bgCanvas",
  surface: "bgSurface",
  elevated: "bgElevated",
  rail: "bgSurface",
  dock: "bgSurface",
  overlay: "bgSurface",
};

export function computeContrastSummary(roles) {
  const surfaceInk = contrastRatio(roles.bgSurface, roles.inkPrimary);
  const canvasInk = contrastRatio(roles.bgCanvas, roles.inkPrimary);
  const accentInk = contrastRatio(roles.accentColor, roles.accentInk);
  const badge = (ratio) => (ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA18" : "LOW");
  return {
    surfaceInk: { ratio: surfaceInk, grade: badge(surfaceInk) },
    canvasInk: { ratio: canvasInk, grade: badge(canvasInk) },
    accentInk: { ratio: accentInk, grade: badge(accentInk) },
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

  // 2. Surface Material Textures
  const bakedSlots = {};
  const surfaces = kit.active.surfaces || {};
  for (const slot of ["canvas", "surface", "elevated", "rail", "dock", "overlay"]) {
    const recipe = surfaces[slot];
    const bgHex = roles[SLOT_BG_ROLE[slot]] || roles.bgSurface;
    if (recipe && recipe.id && recipe.id !== "none") {
      const baked = bakeMaterialToDataUrl(recipe, bgHex, 256);
      bakedSlots[slot] = baked;
      roleVars[`--tex-${slot}`] = baked.cssImage;
    } else {
      bakedSlots[slot] = { cssImage: "none", name: "None" };
      roleVars[`--tex-${slot}`] = "none";
    }
  }
  roleVars["--tex-size"] = "256px 256px";

  // 3. Shadows
  const shadows = shadowRecipeToCss(kit.active.shadow, roles.accentColor, base);
  roleVars["--shadow-sm"] = shadows.sm;
  roleVars["--shadow-md"] = shadows.md;
  roleVars["--shadow-lg"] = shadows.lg;

  // 4. Holistic Edge Style
  const edgeCfg = kit.active.edge || { id: "clean-default", contour: 0.5, seed: 42, targets: {} };
  const edgeCss = computeEdgeStyleCss(edgeCfg.id, edgeCfg.contour, edgeCfg.seed, edgeCfg.targets);
  document.body.setAttribute("data-edge-style", edgeCss.id);

  roleVars["--shape-tile"] = edgeCss.tileClip;
  roleVars["--shape-btn"] = edgeCss.btnClip;
  roleVars["--shape-overlay"] = edgeCss.overlayClip;
  roleVars["--shape-dock"] = edgeCss.dockClip;
  roleVars["--shape-tile-inner"] = edgeCss.tileClipInner || edgeCss.tileClip;
  roleVars["--shape-btn-inner"] = edgeCss.btnClipInner || edgeCss.btnClip;
  roleVars["--shape-overlay-inner"] = edgeCss.overlayClipInner || edgeCss.overlayClip;
  roleVars["--shape-dock-inner"] = edgeCss.dockClipInner || edgeCss.dockClip;
  roleVars["--edge-shadow"] = edgeCss.edgeShadow;
  roleVars["--bevel-light"] = edgeCss.bevelLight;
  roleVars["--bevel-dark"] = edgeCss.bevelDark;
  roleVars["--radius-sm"] = edgeCss.radiusSm;
  roleVars["--radius-md"] = edgeCss.radiusMd;
  roleVars["--radius-lg"] = edgeCss.radiusLg;
  roleVars["--border-w"] = edgeCss.borderW;

  if (edgeCss.id === "sleek-neon") {
    roleVars["--border-color"] = roles.accentColor;
    roleVars["--border-strong"] = roles.accentColor;
  }

  for (const [k, v] of Object.entries(roleVars)) {
    root.style.setProperty(k, v);
  }

  return {
    vars: roleVars,
    bakedSlots,
    edgeCss,
    contrast: computeContrastSummary(roles),
  };
}
