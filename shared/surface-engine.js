/**
 * ChromaForge 5-Stage Surface Engine Orchestrator
 *
 * Composes the 4 independent geometry/surface generators in strict order:
 *   1. Intent + Size + Shape   -> generators/shape.js
 *   2. Material + Shape Warp   -> generators/material.js
 *   3. Border                  -> generators/border.js
 *   4. Shadow                  -> generators/shadow.js
 *   5. Safe Content Inset      -> --cf-inset-t/r/b/l
 */
import { hashSeed } from "../materials/lib.js";
import {
  SHAPE_DEFS,
  INTENT_DEFS,
  pointsToSvgPath,
  offsetPolygonInward,
  buildShapeContour,
  rollShape,
} from "../generators/shape.js";
import {
  MATERIAL_EDGE_MAP,
  getSurfaceMaterials,
  getMaterialDef,
  getMaterialEdgeProfile,
  applyMaterialEdgeEffects,
  renderSurfaceCanvas,
  rollMaterial,
} from "../generators/material.js";
import { BORDER_STYLES, renderBorderSvg, rollBorder } from "../generators/border.js";
import { SHADOW_STYLES, SHADOW_PAD, renderShadowCanvas, rollShadow } from "../generators/shadow.js";

const SVG_NS = "http://www.w3.org/2000/svg";

export {
  SHAPE_DEFS,
  INTENT_DEFS,
  pointsToSvgPath,
  offsetPolygonInward,
  buildShapeContour,
  rollShape,
  MATERIAL_EDGE_MAP,
  getSurfaceMaterials,
  getMaterialDef,
  getMaterialEdgeProfile,
  applyMaterialEdgeEffects,
  renderSurfaceCanvas,
  rollMaterial,
  BORDER_STYLES,
  renderBorderSvg,
  rollBorder,
  SHADOW_STYLES,
  SHADOW_PAD,
  renderShadowCanvas,
  rollShadow,
};

export class SurfaceEngine {
  constructor(stageShellEl, options = {}) {
    this.rootEl = stageShellEl;
    this.resolveGroup = typeof options.resolveGroup === "function" ? options.resolveGroup : null;
    this.kit = null;
    this.studio = null;
    this.pending = new Set();
    this.rafId = 0;
    this.reports = new Map();

    this.resizeObs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === this.rootEl) {
          this.pending.add(this.rootEl);
        } else if (entry.target.dataset?.cfIntent) {
          this.pending.add(entry.target);
        }
      }
      this.scheduleFlush();
    });

    this.mutObs = new MutationObserver((mutations) => {
      let needsFlush = false;
      for (const m of mutations) {
        if (m.type === "attributes" && m.target.dataset?.cfIntent) {
          this.pending.add(m.target);
          needsFlush = true;
        } else if (m.type === "childList") {
          needsFlush = true;
        }
      }
      if (needsFlush) {
        this.observeHosts();
        this.scheduleFlush();
      }
    });
  }

  start() {
    if (!this.rootEl) return;
    this.resizeObs.observe(this.rootEl);
    this.mutObs.observe(this.rootEl, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "data-state", "disabled", "data-edge"],
    });
    this.observeHosts();
  }

  observeHosts() {
    if (!this.rootEl) return;
    this.rootEl.querySelectorAll("[data-cf-intent]").forEach((el) => {
      if (!el.__cfObserved) {
        el.__cfObserved = true;
        this.resizeObs.observe(el);
      }
    });
  }

  syncAll(kit, studio, immediate = false) {
    this.kit = kit;
    this.studio = studio;
    if (!this.rootEl) return;
    this.observeHosts();
    this.pending.add(this.rootEl);
    this.rootEl.querySelectorAll("[data-cf-intent]").forEach((el) => this.pending.add(el));
    if (immediate) {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      this.flush();
    } else {
      this.scheduleFlush();
    }
  }

  scheduleFlush() {
    if (this.rafId) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      this.flush();
    });
  }

  flush() {
    if (!this.kit || !this.rootEl) return;
    const items = [...this.pending];
    this.pending.clear();
    for (const el of items) {
      if (!el.isConnected) continue;
      if (el === this.rootEl) {
        this.renderCanvasBackdrop();
      } else {
        this.renderElement(el);
      }
    }
  }

  renderCanvasBackdrop() {
    const bgCanvas = this.rootEl.querySelector("#cf-canvas-bg");
    if (!bgCanvas) return;
    const rect = this.rootEl.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w < 2 || h < 2) return;

    const roles = this.kit.active.palette.roles;
    const grp = this.resolveGroup ? this.resolveGroup("background", this.rootEl) : null;
    const bgHex = grp?.bgHex || roles.bgCanvas;
    const recipe = grp ? grp.material || null : this.kit.active.surfaces?.canvas || null;
    const sig = JSON.stringify({ w, h, bg: bgHex, recipe });
    if (bgCanvas.__cfSig === sig) return;
    bgCanvas.__cfSig = sig;

    const d = pointsToSvgPath([
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ]);
    renderSurfaceCanvas(bgCanvas, w, h, d, bgHex, recipe, { seedKey: "canvas", role: "canvas" }, null);
  }

  ensureLayers(el, intentDef) {
    el.classList.add("cf-host", "cf-managed");
    let shadowCanvas = el.querySelector(":scope > .cf-shadow-canvas");
    if (intentDef.supportsShadow && !shadowCanvas) {
      shadowCanvas = document.createElement("canvas");
      shadowCanvas.className = "cf-layer cf-shadow-canvas";
      shadowCanvas.setAttribute("aria-hidden", "true");
      el.prepend(shadowCanvas);
    }

    let surfaceCanvas = el.querySelector(":scope > .cf-surface-canvas");
    if (!surfaceCanvas) {
      surfaceCanvas = document.createElement("canvas");
      surfaceCanvas.className = "cf-layer cf-surface-canvas";
      surfaceCanvas.setAttribute("aria-hidden", "true");
      if (shadowCanvas) shadowCanvas.after(surfaceCanvas);
      else el.prepend(surfaceCanvas);
    }

    let borderSvg = el.querySelector(":scope > .cf-border-svg");
    if (intentDef.supportsBorder && !borderSvg) {
      borderSvg = document.createElementNS(SVG_NS, "svg");
      borderSvg.setAttribute("class", "cf-layer cf-border-svg");
      borderSvg.setAttribute("aria-hidden", "true");
      el.appendChild(borderSvg);
    }

    return { shadowCanvas, surfaceCanvas, borderSvg };
  }

  resolveCornersMask(el, intent) {
    if (el.dataset.cfCorners) {
      const parts = el.dataset.cfCorners.split(",").map((x) => x.trim() !== "0");
      if (parts.length === 4) return parts;
    }
    if (intent === "header") return [false, false, false, false];
    if (intent === "rail") {
      const edge = el.getAttribute("data-edge") || "left";
      return edge === "right" ? [true, false, false, true] : [false, true, true, false];
    }
    if (el.closest(".ui-split-btn")) {
      const siblings = [...el.parentElement.querySelectorAll(":scope > .ui-btn")];
      if (siblings[0] === el) return [true, false, false, true];
      if (siblings[1] === el) return [false, true, true, false];
    }
    return [true, true, true, true];
  }

  renderElement(el) {
    const intent = el.dataset.cfIntent;
    const intentDef = INTENT_DEFS[intent];
    if (!intentDef || intent === "canvas" || intent === "background") return;
    if (el.classList.contains("is-hidden")) return;

    const rect = el.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w < 4 || h < 4) return;

    const { shadowCanvas, surfaceCanvas, borderSvg } = this.ensureLayers(el, intentDef);
    const roles = this.kit.active.palette.roles;
    const base = this.kit.active.palette.base || "light";
    const active = this.kit.active;
    const grp = this.resolveGroup ? this.resolveGroup(intent, el) : null;

    if (grp?.bare) {
      el.__cfSig = `bare:${w}x${h}`;
      surfaceCanvas.getContext("2d").clearRect(0, 0, surfaceCanvas.width, surfaceCanvas.height);
      if (shadowCanvas) shadowCanvas.getContext("2d").clearRect(0, 0, shadowCanvas.width, shadowCanvas.height);
      if (borderSvg) borderSvg.innerHTML = "";
      el.style.setProperty("--cf-inset-t", "0px");
      el.style.setProperty("--cf-inset-r", "0px");
      el.style.setProperty("--cf-inset-b", "0px");
      el.style.setProperty("--cf-inset-l", "0px");
      const rep = {
        intent,
        w,
        h,
        shapeId: "flush",
        shapeLabel: "Bare (Non-tile)",
        materialId: "none",
        materialEdgeLabel: "None (Bare on Ground)",
        borderStyle: "none",
        shadowId: "none",
        safeInset: { top: 0, right: 0, bottom: 0, left: 0 },
      };
      el.__cfStageReport = rep;
      this.reports.set(intent, rep);
      return;
    }

    const isSolid =
      el.classList.contains("ui-btn-solid") || el.classList.contains("is-selected") || el.dataset.state === "selected";
    const stress = this.studio?.stressState || "live";
    const isError = el.dataset.state === "error";
    const isFocus =
      el.dataset.state === "focus" ||
      (stress === "focus" && (el.classList.contains("ui-btn") || el.classList.contains("ui-chip")));

    let bgHex = grp?.bgHex || roles[intentDef.bgRole] || roles.bgSurface;
    if (isSolid) bgHex = roles.accentColor;
    else if (!grp?.bgHex && intent === "button" && !el.classList.contains("ui-btn-ghost")) {
      bgHex = el.dataset.state === "hover" ? roles.bgHover : el.dataset.state === "active" ? roles.bgActive : roles.bgSurface;
    }

    const recipe = grp !== null ? grp.material || null : active.surfaces?.[intentDef.surfaceSlot] || null;
    const shapeCfg = grp?.shape || active.shapes?.[intent] || { id: intentDef.availableShapes[0], contour: 0.45 };
    const shapeId = intentDef.availableShapes.includes(shapeCfg.id) ? shapeCfg.id : intentDef.availableShapes[0];
    const contour = shapeCfg.contour ?? 0.45;
    const seedBase = active.shapes?.seed ?? 42;
    const elIdx = el.dataset.cfSeedIdx
      ? Number(el.dataset.cfSeedIdx)
      : [...(el.parentElement?.children || [])].indexOf(el);
    const elSeed = hashSeed(seedBase, `${intent}:${elIdx}`);
    const cornersMask = this.resolveCornersMask(el, intent);

    const matEdges = grp?.materialEdges || active.materialEdges || { enabled: true, intensity: 0.65 };
    const borderCfg = grp?.border || active.border || { style: "thin", width: 1.25 };
    const shadowCfg = grp?.shadow || active.shadow || { id: "soft-elevation", elevation: 0.55 };
    const extraInset = Number(grp?.extraInset ?? active.content?.extraInset ?? 0);

    const sig = JSON.stringify({
      w,
      h,
      intent,
      shapeId,
      contour,
      seedBase,
      elIdx,
      cornersMask,
      bgHex,
      isSolid,
      isError,
      isFocus,
      recipe,
      matEdges,
      borderCfg,
      shadowCfg,
      extraInset,
      roles: {
        b: roles.borderColor,
        bs: roles.borderStrong,
        a: roles.accentColor,
        e: roles.statusError,
        i: roles.inkPrimary,
      },
    });
    if (el.__cfSig === sig) return;
    el.__cfSig = sig;

    // Stage 2: Size + Shape (generators/shape.js)
    const { points: basePoints, shapeInset } = buildShapeContour(
      intent,
      w,
      h,
      shapeId,
      contour,
      elSeed,
      cornersMask
    );

    // Stage 3A: Material Edge Warp (generators/material.js)
    const matId = recipe?.id || "none";
    const edgeRes = applyMaterialEdgeEffects(
      basePoints,
      w,
      h,
      matId,
      matEdges.enabled !== false,
      matEdges.intensity ?? 0.65,
      elSeed,
      intent,
      cornersMask
    );

    // Stage 3B: Whole-Space Non-Tiling Texture (generators/material.js)
    renderSurfaceCanvas(
      surfaceCanvas,
      w,
      h,
      edgeRes.svgPathD,
      bgHex,
      isSolid ? null : recipe,
      {
        seed: elSeed,
        seedKey: `${intent}-${elIdx}`,
        role: intent === "button" || intent === "chip" ? "button" : "card",
        siblingIndex: Math.max(0, elIdx),
        siblingCount: el.parentElement?.children?.length || 1,
      },
      edgeRes.profile
    );

    // Stage 4A: Shape-Following Vector Border (generators/border.js)
    let borderInsetPx = 0;
    if (intentDef.supportsBorder && borderSvg) {
      borderInsetPx = renderBorderSvg(borderSvg, w, h, edgeRes.points, edgeRes.svgPathD, borderCfg, roles, {
        solid: isSolid,
        error: isError,
        focus: isFocus,
      });
    }

    // Stage 4B: Shape-Following Exterior Transparency Shadow (generators/shadow.js)
    if (intentDef.supportsShadow && shadowCanvas) {
      renderShadowCanvas(shadowCanvas, w, h, edgeRes.svgPathD, shadowCfg, roles, base, intent);
    }

    // Stage 5: Content Safe Inset
    const totalEdgeInset = edgeRes.edgeInsetPx + Math.max(0, borderInsetPx - 1) + extraInset;
    const safeInset = {
      top: Math.round(shapeInset.top + (intent === "button" || intent === "chip" ? Math.min(totalEdgeInset, 4) : totalEdgeInset)),
      right: Math.round(shapeInset.right + totalEdgeInset),
      bottom: Math.round(shapeInset.bottom + (intent === "button" || intent === "chip" ? Math.min(totalEdgeInset, 4) : totalEdgeInset)),
      left: Math.round(shapeInset.left + totalEdgeInset),
    };

    el.style.setProperty("--cf-inset-t", `${safeInset.top}px`);
    el.style.setProperty("--cf-inset-r", `${safeInset.right}px`);
    el.style.setProperty("--cf-inset-b", `${safeInset.bottom}px`);
    el.style.setProperty("--cf-inset-l", `${safeInset.left}px`);

    const report = {
      intent,
      w,
      h,
      shapeId,
      shapeLabel: SHAPE_DEFS[shapeId]?.label || shapeId,
      materialId: matId,
      materialEdgeLabel: edgeRes.profile.label,
      borderStyle: borderCfg.style,
      shadowId: intentDef.supportsShadow ? shadowCfg.id : "none",
      safeInset,
    };
    el.__cfStageReport = report;
    this.reports.set(intent, report);
  }

  getSampleReport(intent) {
    if ((intent === "canvas" || intent === "background") && this.rootEl) {
      const r = this.rootEl.getBoundingClientRect();
      return {
        intent,
        w: Math.round(r.width),
        h: Math.round(r.height),
        shapeId: "flush",
        shapeLabel: "Flush Edge",
        materialId: this.kit?.active?.surfaces?.canvas?.id || "none",
        materialEdgeLabel: "Full-Stage Backdrop",
        borderStyle: "none",
        shadowId: "none",
        safeInset: { top: 0, right: 0, bottom: 0, left: 0 },
      };
    }
    return this.reports.get(intent) || null;
  }
}
