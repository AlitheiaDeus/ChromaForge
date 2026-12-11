/**
 * ChromaForge UI Playground — Workbench Controller (ES Module)
 * Manages the organized Left Studio Rail (Colors, Surfaces, Architecture, Export),
 * Stage Utility Bar (Viewport, State Stress, Token Inspector, Focus Mode),
 * Forge Roll + Locks, and live synchronization with shared/kit-store.js.
 */
import {
  SHELL_DEFS,
  OVERLAY_DEFS,
  ROLE_DEFS,
  createDefaultStudioState,
} from "./studio-state.js";
import { applyKitToDocument, gradeContrast } from "./theme-applier.js";
import {
  downloadPlayableHtml,
  copyPlayableHtml,
  downloadJson,
  formatCssTokensBlock,
} from "./exporter.js";
import {
  loadKit,
  readLocalKit,
  saveKit,
  updateKit,
  subscribeKit,
  tossPaletteToTray,
  tossShadowToTray,
  removeTrayItem,
} from "../shared/kit-store.js";
import {
  deriveSemanticRoles,
  rollForgePalette,
  FORGE_PALETTE_PRESETS,
  contrastRatio,
  relativeLuminance,
  normalizeHex,
} from "../shared/color-roles.js";
import {
  SurfaceEngine,
  INTENT_DEFS,
  SHAPE_DEFS,
  BORDER_STYLES,
  SHADOW_STYLES,
  getMaterialEdgeProfile,
  buildShapeContour,
  applyMaterialEdgeEffects,
  renderSurfaceCanvas,
  renderBorderSvg,
} from "../shared/surface-engine.js";
import { SURFACE_MATERIALS } from "../shared/material-baker.js";

const studio = createDefaultStudioState();
let activeKit = readLocalKit();
let lastApplied = null;
let surfaceEngine = null;

const uiState = {
  activeTab: "colors",
  selectedIntent: "panel",
  locks: { colors: false, surface: false, edge: false },
  expandedRoleKey: null,
  forgeSeed: Math.floor(Math.random() * 89999) + 10000,
  inspectedEl: null,
};

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function gradeClass(grade) {
  if (grade === "AAA") return "is-aaa";
  if (grade === "AA") return "is-aa";
  if (grade === "AA18") return "is-aa18";
  return "is-low";
}

function setStudioMode(mode) {
  studio.mode = mode === "play" ? "play" : "arrange";
  document.body.setAttribute("data-studio-mode", studio.mode);
  const btn = document.getElementById("btn-focus-mode");
  if (btn) btn.classList.toggle("forge-btn-active", studio.mode === "play");
}

function setViewport(vp) {
  studio.viewport = vp || "full";
  const el = document.getElementById("pg-stage-viewport");
  if (el) {
    el.className = vp === "full" ? "" : `vp-constrained vp-${vp}`;
  }
  document.querySelectorAll("[data-vp]").forEach((btn) => {
    btn.classList.toggle("forge-btn-active", btn.dataset.vp === studio.viewport);
  });
}

function setStressState(st) {
  studio.stressState = st || "live";
  document.body.setAttribute("data-stress-state", studio.stressState);
  const sel = document.getElementById("sel-stress-state");
  if (sel && sel.value !== studio.stressState) sel.value = studio.stressState;
}

function clearInspectHighlight() {
  if (uiState.inspectedEl) {
    uiState.inspectedEl.removeAttribute("data-inspect-highlight");
    uiState.inspectedEl = null;
  }
}

function rgbStringToHex(rgbStr) {
  const m = String(rgbStr || "").match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
  if (!m) return null;
  if (m[4] !== undefined && parseFloat(m[4]) === 0) return null;
  const h = (n) => Number(n).toString(16).padStart(2, "0");
  return `#${h(m[1])}${h(m[2])}${h(m[3])}`;
}

function resolveEffectiveBgHex(el) {
  const roles = activeKit?.active?.palette?.roles || {};
  let cur = el;
  while (cur && cur.nodeType === 1) {
    if (cur.dataset?.cfIntent && INTENT_DEFS[cur.dataset.cfIntent]) {
      const isSolid = cur.classList.contains("ui-btn-solid") || cur.classList.contains("is-selected") || cur.dataset.state === "selected";
      if (isSolid) return roles.accentColor || "#374151";
      return roles[INTENT_DEFS[cur.dataset.cfIntent].bgRole] || roles.bgSurface || "#ffffff";
    }
    const hex = rgbStringToHex(getComputedStyle(cur).backgroundColor);
    if (hex) return hex;
    if (cur.id === "stage-shell") break;
    cur = cur.parentElement;
  }
  return roles.bgCanvas || "#f3f4f6";
}

function describeTargetElement(el) {
  if (!el) return "Stage";
  const region = el.closest("[data-region]")?.getAttribute("data-region");
  const overlay = el.closest("[data-overlay]")?.getAttribute("data-overlay");
  if (el.classList.contains("ui-btn")) return "Button (.ui-btn)";
  if (el.classList.contains("ui-input") || el.classList.contains("ui-textarea")) return "Input";
  if (el.classList.contains("ui-panel")) return "Panel (.ui-panel)";
  if (el.classList.contains("app-table-row")) return "Table Row";
  if (overlay) return `Overlay: ${overlay}`;
  if (region) return `Region: ${region}`;
  return el.tagName.toLowerCase();
}

function toggleInspectTokens(forceVal) {
  studio.inspectTokens = typeof forceVal === "boolean" ? forceVal : !studio.inspectTokens;
  const btn = document.getElementById("btn-inspect-tokens");
  const out = document.getElementById("pg-inspect-readout");
  if (btn) btn.classList.toggle("forge-btn-active", studio.inspectTokens);
  if (out) {
    out.classList.toggle("is-hidden", !studio.inspectTokens);
    if (studio.inspectTokens) out.textContent = "Hover or click any stage element";
  }
  if (!studio.inspectTokens) clearInspectHighlight();
}

function switchTab(name) {
  uiState.activeTab = name;
  document.querySelectorAll("[data-pg-tab]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.pgTab === name);
  });
  ["colors", "surfaces", "arch", "export"].forEach((t) => {
    document.getElementById(`pg-tab-${t}`)?.classList.toggle("is-hidden", t !== name);
  });
  renderActiveTab();
}

function setVar(name, val, outId, geomKey) {
  document.documentElement.style.setProperty(name, val);
  const o = document.getElementById(outId);
  if (o) o.textContent = val;
  if (geomKey && studio.geometry) {
    studio.geometry[geomKey] = parseFloat(val);
  }
}

function syncStage() {
  SHELL_DEFS.forEach((s) => {
    const el = document.getElementById("shell-" + s.id);
    if (!el) return;
    el.classList.toggle("is-hidden", !studio.shell[s.id]);
    if (s.edges) el.setAttribute("data-edge", studio.shellPos[s.id]);
    if (s.corners) el.setAttribute("data-corner", studio.shellPos[s.id]);
  });
  document.getElementById("shell-header")?.classList.toggle("is-sticky", studio.stickyHeader);

  OVERLAY_DEFS.forEach((o) => {
    const on = !!studio.overlays[o.id];
    const el = document.getElementById("ov-" + o.id);
    if (el) {
      if (!on) {
        el.setAttribute("data-disabled-overlay", "true");
        el.classList.add("is-hidden");
        el.classList.remove("is-open");
      } else {
        el.removeAttribute("data-disabled-overlay");
        if (o.id === "push-drawer" || o.id === "toasts") el.classList.remove("is-hidden");
      }
      if (o.edges) el.setAttribute("data-edge", studio.overlayPos[o.id]);
      if (o.corners) el.setAttribute("data-corner", studio.overlayPos[o.id]);
    }
    if (o.id === "slide-drawer") {
      const pull = document.getElementById("ov-slide-pull");
      if (pull) {
        pull.classList.toggle("is-hidden", !on);
        pull.setAttribute("data-edge", studio.overlayPos["slide-drawer"]);
      }
    }
  });

  const headerSlot = document.getElementById("header-triggers");
  const standSlot = document.getElementById("standalone-trigger-bar");
  if (headerSlot && standSlot) {
    headerSlot.innerHTML = "";
    standSlot.innerHTML = "";
    const activeOverlays = OVERLAY_DEFS.filter((o) => studio.overlays[o.id]);
    const target = studio.shell.header ? headerSlot : standSlot;
    standSlot.classList.toggle(
      "is-hidden",
      studio.shell.header || (activeOverlays.length === 0 && !studio.shell.banner)
    );

    if (studio.shell.banner) {
      const rb = document.createElement("button");
      rb.className = "ui-btn ui-btn-sm is-hidden";
      rb.setAttribute("data-action", "restore-banner");
      rb.textContent = "Restore Banner";
      target.appendChild(rb);
    }

    activeOverlays.forEach((o) => {
      const btn = document.createElement("button");
      btn.className = "ui-btn ui-btn-sm";
      btn.dataset.cfIntent = "button";
      btn.setAttribute("data-action", o.action);
      btn.textContent = o.btn;
      target.appendChild(btn);
    });
  }

  lastApplied = applyKitToDocument(activeKit, studio);
  surfaceEngine?.syncAll(activeKit, studio, true);
  renderHeaderStatus();
}

function renderHeaderStatus() {
  const pal = activeKit.active.palette;
  const badge = document.getElementById("pg-palette-badge");
  if (badge) badge.textContent = pal.name || "Custom";

  const baseBtn = document.getElementById("btn-toggle-base");
  if (baseBtn) baseBtn.textContent = pal.base === "dark" ? "Dark Base" : "Light Base";

  const lockRow = document.getElementById("pg-lock-row");
  if (lockRow) {
    lockRow.innerHTML = [
      ["colors", "Lock Colors"],
      ["surface", "Lock Surface"],
      ["edge", "Lock Edge"],
    ]
      .map(
        ([k, lbl]) => `
      <label class="pg-lock-pill ${uiState.locks[k] ? "is-locked" : ""}">
        <input type="checkbox" data-lock="${k}" ${uiState.locks[k] ? "checked" : ""}> ${lbl}
      </label>`
      )
      .join("");

    lockRow.querySelectorAll("[data-lock]").forEach((cb) => {
      cb.addEventListener("change", () => {
        uiState.locks[cb.dataset.lock] = cb.checked;
        renderHeaderStatus();
      });
    });
  }
}

async function hitForge() {
  uiState.forgeSeed = (uiState.forgeSeed + 137 + Math.floor(Math.random() * 500)) >>> 0;
  const seed = uiState.forgeSeed;

  await updateKit((kit) => {
    if (!uiState.locks.colors) {
      kit.active.palette = rollForgePalette(seed, kit.active.palette.name);
    }

    if (!uiState.locks.surface) {
      const roles = kit.active.palette.roles;
      const m = SURFACE_MATERIALS[seed % SURFACE_MATERIALS.length];
      kit.active.surfaces.surface = {
        id: m.id,
        name: m.name,
        patternIdx: 0,
        c1: roles.bgSurface,
        c2: roles.accentColor,
        opacity: 0.34,
        tuning: { seed: seed % 90000 },
      };
    }

    if (!uiState.locks.edge) {
      const panelShapes = INTENT_DEFS.panel.availableShapes;
      const btnShapes = INTENT_DEFS.button.availableShapes;
      const borderIds = BORDER_STYLES.filter((b) => b.id !== "none").map((b) => b.id);
      const shadowIds = SHADOW_STYLES.map((s) => s.id);
      kit.active.shapes = {
        ...kit.active.shapes,
        panel: { id: panelShapes[seed % panelShapes.length], contour: Number((0.35 + ((seed % 55) / 100)).toFixed(2)) },
        button: { id: btnShapes[(seed >> 1) % btnShapes.length], contour: Number((0.35 + (((seed >> 2) % 55) / 100)).toFixed(2)) },
        overlay: { id: panelShapes[(seed >> 2) % panelShapes.length], contour: 0.5 },
        dock: { id: INTENT_DEFS.dock.availableShapes[(seed >> 3) % INTENT_DEFS.dock.availableShapes.length], contour: 0.55 },
        seed,
      };
      kit.active.border = {
        style: borderIds[(seed >> 2) % borderIds.length],
        width: 1.25,
      };
      kit.active.shadow = {
        id: shadowIds[(seed >> 3) % shadowIds.length],
        elevation: 0.55,
      };
    }
    return kit;
  });
}

/* =========================================================================
   TAB 1: COLORS (3-Tier Semantic Role Matrix + Contrast-Scored Picker)
   ========================================================================= */
function renderColorsTab() {
  const container = document.getElementById("pg-tab-colors");
  if (!container) return;

  const pal = activeKit.active.palette;
  const roles = pal.roles;
  const contrast = lastApplied?.contrast;
  const trayPalettes = activeKit.tray?.palettes || [];

  // Build deduplicated available pigment pool with luminance metadata
  const rawPool = [...(pal.swatches || []), ...(activeKit.tray?.colors || [])];
  const uniquePigments = [];
  const seen = new Set();
  rawPool.forEach((c) => {
    const h = normalizeHex(c);
    if (!seen.has(h)) {
      seen.add(h);
      uniquePigments.push(h);
    }
  });

  const groups = ["Surface Hierarchy", "Content & Structure", "Action & Feedback"];

  container.innerHTML = `
    <!-- Contrast Guardrails -->
    <div class="pg-sec">
      <div class="pg-group-title">
        <span>WCAG Contrast Guardrails</span>
        <button id="btn-autofit-roles" class="forge-btn" style="padding:2px 7px;font-size:10px;" title="Re-derive accessible roles from current swatches">Auto-Fit Roles</button>
      </div>
      <div class="pg-contrast-bar">
        ${[
          ["Surface / Ink", contrast?.surfaceInk],
          ["Canvas / Ink", contrast?.canvasInk],
          ["Accent / Ink", contrast?.accentInk],
        ]
          .map(
            ([label, item]) => `
          <div class="pg-contrast-pill">
            <span style="color:var(--cinder);font-size:9.5px;">${label}</span>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
              <strong>${item ? item.ratio.toFixed(1) + ":1" : "--"}</strong>
              <span class="pg-grade ${gradeClass(item?.grade)}">${item?.grade || "--"}</span>
            </div>
          </div>`
          )
          .join("")}
      </div>
    </div>

    <!-- Named Palettes (Saved + Curated Presets) -->
    <div class="pg-sec">
      <div class="pg-group-title">
        <span>Palettes</span>
        <button id="btn-save-pal" class="forge-btn" style="padding:2px 7px;font-size:10px;">+ Save Current</button>
      </div>
      <div class="col" style="gap:4px;max-height:142px;overflow-y:auto;">
        ${trayPalettes
          .map(
            (tp, idx) => `
          <div class="pg-pal-row ${pal.name === tp.name ? "is-active" : ""}" data-apply-tray-pal="${idx}">
            <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
              <span class="pg-pal-dots">${(tp.swatches || []).slice(0, 5).map((c) => `<i style="background:${c};"></i>`).join("")}</span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(tp.name)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:4px;">
              <span class="pg-grade">${tp.base || "auto"}</span>
              <button class="forge-btn" data-del-kind="palettes" data-del-idx="${idx}" style="padding:0 5px;font-size:11px;line-height:1.3;" title="Remove">×</button>
            </div>
          </div>`
          )
          .join("")}
        ${FORGE_PALETTE_PRESETS.map(
          (fp, idx) => `
          <div class="pg-pal-row ${pal.name === fp.name ? "is-active" : ""}" data-apply-preset-pal="${idx}">
            <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
              <span class="pg-pal-dots">${fp.swatches.map((c) => `<i style="background:${c};"></i>`).join("")}</span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(fp.name)}</span>
            </div>
            <span class="pg-grade">${fp.base}</span>
          </div>`
        ).join("")}
      </div>
    </div>

    <!-- Grouped Semantic Role Matrix -->
    ${groups
      .map(
        (grp) => `
      <div class="pg-sec">
        <div class="pg-group-title">
          <span>${grp}</span>
          <span style="font-weight:500;text-transform:none;letter-spacing:0;">Click role for scored pigments</span>
        </div>
        <div class="col" style="gap:5px;">
          ${ROLE_DEFS.filter((r) => r.group === grp)
            .map((r) => {
              const hex = normalizeHex(roles[r.key]);
              const pairHex = normalizeHex(roles[r.pairKey]);
              const ratio = contrastRatio(hex, pairHex);
              const grade = gradeContrast(ratio);
              const isOpen = uiState.expandedRoleKey === r.key;
              return `
                <div class="pg-role-row ${isOpen ? "is-open" : ""}">
                  <div class="pg-role-main" data-toggle-role="${r.key}">
                    <label class="pg-role-swatch-wrap" style="background:${hex};" title="Direct color picker for ${r.label}" data-stop-toggle>
                      <input type="color" value="${hex}" data-role-color="${r.key}">
                    </label>
                    <div class="pg-role-meta">
                      <div class="pg-role-name">
                        <span>${r.label}</span>
                        <span class="pg-role-var">${r.cssVar}</span>
                      </div>
                      <span class="pg-role-desc">${r.desc}</span>
                    </div>
                    <div class="pg-role-right">
                      <span class="pg-role-hex">${hex}</span>
                      <span class="pg-grade ${gradeClass(grade)}" title="Contrast vs ${r.pairKey}">${ratio.toFixed(1)}:1 ${grade}</span>
                    </div>
                  </div>
                  ${
                    isOpen
                      ? `
                    <div class="pg-role-picker">
                      <div class="pg-group-title" style="font-size:9.5px;">
                        <span>Assign to ${r.label} (${r.cssVar})</span>
                        <span>Scored vs ${r.pairKey}</span>
                      </div>
                      <div class="pg-pigment-list">
                        ${uniquePigments
                          .map((pHex) => {
                            const pr = contrastRatio(pHex, pairHex);
                            const pg = gradeContrast(pr);
                            const lum = Math.round(relativeLuminance(pHex) * 100);
                            return `
                              <button type="button" class="pg-pigment-btn" data-assign-role="${r.key}" data-assign-hex="${pHex}" title="Luminance L=${lum}% · ${pr.toFixed(1)}:1 ${pg} vs ${r.pairKey}">
                                <span style="display:flex;align-items:center;gap:5px;min-width:0;">
                                  <span class="pg-pigment-chip" style="background:${pHex};"></span>
                                  <span>${pHex.toUpperCase()}</span>
                                </span>
                                <span class="pg-grade ${gradeClass(pg)}">${pr.toFixed(1)}</span>
                              </button>`;
                          })
                          .join("")}
                      </div>
                    </div>`
                      : ""
                  }
                </div>`;
            })
            .join("")}
        </div>
      </div>`
      )
      .join("")}
  `;

  // Bind Colors Tab events
  container.querySelectorAll("[data-stop-toggle]").forEach((el) => {
    el.addEventListener("click", (e) => e.stopPropagation());
  });

  container.querySelectorAll("[data-role-color]").forEach((inp) => {
    inp.addEventListener("input", (e) => {
      const key = inp.dataset.roleColor;
      activeKit.active.palette.roles[key] = normalizeHex(e.target.value);
      lastApplied = applyKitToDocument(activeKit, studio);
      const wrap = inp.closest(".pg-role-swatch-wrap");
      if (wrap) wrap.style.background = e.target.value;
    });
    inp.addEventListener("change", (e) => {
      const key = inp.dataset.roleColor;
      const val = normalizeHex(e.target.value);
      updateKit((kit) => {
        kit.active.palette.roles[key] = val;
        if (!kit.active.palette.swatches.includes(val)) {
          kit.active.palette.swatches.push(val);
        }
        return kit;
      });
    });
  });

  container.querySelectorAll("[data-toggle-role]").forEach((row) => {
    row.addEventListener("click", () => {
      const k = row.dataset.toggleRole;
      uiState.expandedRoleKey = uiState.expandedRoleKey === k ? null : k;
      renderColorsTab();
    });
  });

  container.querySelectorAll("[data-assign-role]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const roleKey = btn.dataset.assignRole;
      const hex = normalizeHex(btn.dataset.assignHex);
      updateKit((kit) => {
        kit.active.palette.roles[roleKey] = hex;
        return kit;
      });
    });
  });

  container.querySelector("#btn-autofit-roles")?.addEventListener("click", () => {
    updateKit((kit) => {
      const derived = deriveSemanticRoles(kit.active.palette.swatches, kit.active.palette.base || "auto");
      kit.active.palette = {
        ...kit.active.palette,
        base: derived.base,
        swatches: derived.swatches,
        roles: derived.roles,
      };
      return kit;
    });
  });

  container.querySelector("#btn-save-pal")?.addEventListener("click", () => {
    const cur = activeKit.active.palette;
    tossPaletteToTray(cur.name || "Custom Palette", cur.swatches, cur.base, cur.roles);
  });

  container.querySelectorAll("[data-apply-tray-pal]").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-del-kind]")) return;
      const tp = trayPalettes[Number(el.dataset.applyTrayPal)];
      if (!tp) return;
      const derived = deriveSemanticRoles(tp.swatches, tp.base || "auto");
      updateKit((kit) => {
        kit.active.palette = {
          name: tp.name,
          base: tp.base || derived.base,
          swatches: derived.swatches,
          roles: tp.roles || derived.roles,
        };
        return kit;
      });
    });
  });

  container.querySelectorAll("[data-apply-preset-pal]").forEach((el) => {
    el.addEventListener("click", () => {
      const fp = FORGE_PALETTE_PRESETS[Number(el.dataset.applyPresetPal)];
      if (!fp) return;
      const derived = deriveSemanticRoles(fp.swatches, fp.base);
      updateKit((kit) => {
        kit.active.palette = {
          name: fp.name,
          base: derived.base,
          swatches: derived.swatches,
          roles: derived.roles,
        };
        return kit;
      });
    });
  });

  container.querySelectorAll("[data-del-kind]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      removeTrayItem(btn.dataset.delKind, Number(btn.dataset.delIdx));
    });
  });
}

/* =========================================================================
   TAB 2: PIPELINE (Strict 5-Stage Synthesis: 1.Intent -> 2.Size+Shape ->
          3.Material Edge + Whole Texture -> 4.Border + Shadow -> 5.Content)
   ========================================================================= */
function renderSurfacesTab() {
  const container = document.getElementById("pg-tab-surfaces");
  if (!container) return;

  const intentOrder = ["panel", "button", "overlay", "dock", "rail", "header", "chip", "canvas"];
  const intent = INTENT_DEFS[uiState.selectedIntent] ? uiState.selectedIntent : "panel";
  const intentDef = INTENT_DEFS[intent];

  const roles = activeKit.active.palette.roles;
  const active = activeKit.active;
  const shapesCfg = active.shapes || {};
  const shapeObj = shapesCfg[intent] || { id: intentDef.availableShapes[0], contour: 0.45 };
  const shapeId = intentDef.availableShapes.includes(shapeObj.id) ? shapeObj.id : intentDef.availableShapes[0];
  const contour = Number(shapeObj.contour ?? 0.45);

  const slot = intentDef.surfaceSlot;
  const recipe = active.surfaces?.[slot] || null;
  const trayMats = activeKit.tray?.materials || [];
  const trayShadows = activeKit.tray?.shadows || [];
  const trayIdx = recipe
    ? trayMats.findIndex((tm) => tm.uid === recipe.uid || (tm.id === recipe.id && tm.c1 === recipe.c1 && tm.c2 === recipe.c2))
    : -1;
  const selectVal = trayIdx >= 0 ? `tray:${trayIdx}` : recipe?.id || "none";
  const hasTex = !!(recipe && recipe.id && recipe.id !== "none");

  const matEdges = active.materialEdges || { enabled: true, intensity: 0.65 };
  const edgeProfile = getMaterialEdgeProfile(recipe?.id || "none");
  const borderCfg = active.border || { style: "thin", width: 1.25 };
  const shadowCfg = active.shadow || { id: "soft-elevation", elevation: 0.55 };
  const extraInset = Number(active.content?.extraInset ?? 0);

  const report = surfaceEngine?.getSampleReport(intent);
  const sizeText = report ? `${report.w} × ${report.h} px` : "Auto-measured via ResizeObserver";
  const safePadText = report
    ? `T:${report.safeInset.top}px  R:${report.safeInset.right}px  B:${report.safeInset.bottom}px  L:${report.safeInset.left}px`
    : "Computed from Shape + Mat Edge + Border";

  container.innerHTML = `
    <!-- STAGE 1: INTENT -->
    <div class="pg-sec">
      <div class="pg-group-title">
        <span>1 · Intent</span>
        <span style="font-weight:500;text-transform:none;color:var(--whitehot);">Slot: ${slot}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;">
        ${intentOrder
          .map((id) => {
            const d = INTENT_DEFS[id];
            return `<button class="pg-edge-btn ${intent === id ? "is-active" : ""}" style="text-align:center;padding:4px 3px;font-size:10.5px;" data-pick-intent="${id}">${d.label}</button>`;
          })
          .join("")}
      </div>
      <div style="font-size:10.5px;color:var(--cinder);line-height:1.35;">${escapeHtml(intentDef.desc)}</div>
    </div>

    <!-- STAGE 2: SIZE & SHAPE FOR THIS INTENT -->
    <div class="pg-sec">
      <div class="pg-group-title">
        <span>2 · Size & Shape</span>
        <span class="mono" style="color:var(--whitehot);font-size:10px;">${sizeText}</span>
      </div>
      <div class="pg-edge-grid">
        ${intentDef.availableShapes
          .map((sid) => {
            const sd = SHAPE_DEFS[sid];
            return `<button class="pg-edge-btn ${shapeId === sid ? "is-active" : ""}" data-pick-shape="${sid}" title="${escapeHtml(sd?.desc || "")}">${escapeHtml(sd?.label || sid)}</button>`;
          })
          .join("")}
      </div>
      ${
        shapeId !== "flush" && shapeId !== "sharp"
          ? `
        <div style="display:flex;align-items:center;gap:8px;margin-top:2px;">
          <span class="mono" style="font-size:10px;color:var(--cinder);min-width:64px;">Contour</span>
          <input id="rng-shape-contour" type="range" class="forge-slider" min="0" max="1" step="0.05" value="${contour}">
          <span id="out-shape-contour" class="mono" style="font-size:10px;color:var(--whitehot);min-width:30px;text-align:right;">${Math.round(contour * 100)}%</span>
        </div>`
          : `<div class="mono" style="font-size:10px;color:var(--cinder);">Architectural 90° edges (no contour curve)</div>`
      }
    </div>

    <!-- STAGE 3: MATERIAL EDGE EFFECTS + WHOLE-SPACE TEXTURE -->
    <div class="pg-sec">
      <div class="pg-group-title">
        <span>3 · Material Edge & Whole Texture</span>
        <span style="font-weight:500;text-transform:none;">Zero Tiling</span>
      </div>

      <div style="display:flex;align-items:center;gap:9px;">
        <div style="position:relative;width:68px;height:42px;flex-shrink:0;">
          <canvas id="pg-pipeline-thumb" width="68" height="42" style="width:68px;height:42px;display:block;"></canvas>
          <svg id="pg-pipeline-border-thumb" style="position:absolute;inset:0;width:68px;height:42px;overflow:visible;pointer-events:none;"></svg>
        </div>
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
          <div style="display:flex;gap:4px;">
            <select id="sel-intent-mat" class="pg-select" style="flex:1;min-width:0;">
              <option value="none" ${selectVal === "none" ? "selected" : ""}>None (Flat Color)</option>
              ${
                trayMats.length
                  ? `<optgroup label="From Material Studio">
                      ${trayMats
                        .map(
                          (tm, idx) =>
                            `<option value="tray:${idx}" ${selectVal === `tray:${idx}` ? "selected" : ""}>★ ${escapeHtml(tm.name)} (${Math.round((tm.opacity ?? 0.45) * 100)}%)</option>`
                        )
                        .join("")}
                    </optgroup>`
                  : ""
              }
              <optgroup label="Built-in Materials">
                ${SURFACE_MATERIALS.map(
                  (m) => `<option value="${m.id}" ${selectVal === m.id ? "selected" : ""}>${escapeHtml(m.name)}</option>`
                ).join("")}
              </optgroup>
            </select>
            <button id="btn-clear-intent-mat" class="forge-btn" style="padding:3px 7px;font-size:10px;" ${!hasTex ? "disabled" : ""}>Clear</button>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
            <span class="mono" style="font-size:9.5px;color:var(--whitehot);">${escapeHtml(edgeProfile.label)}</span>
          </div>
        </div>
      </div>

      ${
        hasTex
          ? `
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="mono" style="font-size:10px;color:var(--cinder);min-width:68px;">Strength</span>
          <input id="rng-intent-op" type="range" class="forge-slider" min="0.1" max="1" step="0.05" value="${recipe.opacity ?? 0.35}">
          <span id="out-intent-op" class="mono" style="font-size:10px;color:var(--whitehot);min-width:30px;text-align:right;">${Math.round((recipe.opacity ?? 0.35) * 100)}%</span>
        </div>`
          : ""
      }

      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:4px;border-top:1px solid #221915;">
        <label style="display:flex;align-items:center;gap:5px;font-size:11px;color:var(--ash);cursor:pointer;">
          <input id="cb-mat-edges" type="checkbox" ${matEdges.enabled !== false ? "checked" : ""} style="accent-color:var(--magma);"> Material Edge Shaping
        </label>
        <span id="out-mat-edge-int" class="mono" style="font-size:10px;color:var(--whitehot);">${Math.round((matEdges.intensity ?? 0.65) * 100)}%</span>
      </div>
      <input id="rng-mat-edge-int" type="range" class="forge-slider" min="0" max="1" step="0.05" value="${matEdges.intensity ?? 0.65}" ${matEdges.enabled === false ? "disabled" : ""}>
    </div>

    <!-- STAGE 4: BORDER & SHAPE-FOLLOWING SHADOW -->
    <div class="pg-sec">
      <div class="pg-group-title">
        <span>4 · Border & Shape-Following Shadow</span>
        <button id="btn-save-shadow" class="forge-btn" style="padding:2px 7px;font-size:10px;">+ Save Shadow</button>
      </div>

      ${
        intentDef.supportsBorder
          ? `
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;">
          ${BORDER_STYLES.map(
            (bs) =>
              `<button class="pg-edge-btn ${borderCfg.style === bs.id ? "is-active" : ""}" style="text-align:center;padding:4px 2px;font-size:10.5px;" data-border-style="${bs.id}" title="${escapeHtml(bs.desc)}">${bs.label}</button>`
          ).join("")}
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="mono" style="font-size:10px;color:var(--cinder);min-width:68px;">Border Width</span>
          <input id="rng-border-w" type="range" class="forge-slider" min="0.5" max="4" step="0.25" value="${borderCfg.width ?? 1.25}" ${borderCfg.style === "none" ? "disabled" : ""}>
          <span id="out-border-w" class="mono" style="font-size:10px;color:var(--whitehot);min-width:34px;text-align:right;">${borderCfg.width ?? 1.25}px</span>
        </div>`
          : `<div class="mono" style="font-size:10px;color:var(--cinder);">Canvas intent does not draw a border.</div>`
      }

      ${
        intentDef.supportsShadow
          ? `
        <div style="display:flex;flex-direction:column;gap:5px;padding-top:4px;border-top:1px solid #221915;">
          <select id="sel-shadow-mat" class="pg-select">
            ${
              trayShadows.length
                ? `<optgroup label="From Material Studio">
                    ${trayShadows
                      .map((ts) => `<option value="${ts.id}" ${shadowCfg.id === ts.id ? "selected" : ""}>★ ${escapeHtml(ts.name)}</option>`)
                      .join("")}
                  </optgroup>`
                : ""
            }
            <optgroup label="Shape-Following Shadows">
              ${SHADOW_STYLES.map(
                (s) => `<option value="${s.id}" ${shadowCfg.id === s.id ? "selected" : ""}>${escapeHtml(s.label)}</option>`
              ).join("")}
            </optgroup>
          </select>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="mono" style="font-size:10px;color:var(--cinder);min-width:68px;">Elevation</span>
            <input id="rng-shadow-elev" type="range" class="forge-slider" min="0.1" max="1" step="0.05" value="${shadowCfg.elevation ?? 0.55}" ${shadowCfg.id === "none" ? "disabled" : ""}>
            <span id="out-shadow-elev" class="mono" style="font-size:10px;color:var(--whitehot);min-width:30px;text-align:right;">${Math.round((shadowCfg.elevation ?? 0.55) * 100)}%</span>
          </div>
        </div>`
          : `<div class="mono" style="font-size:10px;color:var(--cinder);padding-top:4px;border-top:1px solid #221915;">${intentDef.label} sits flush and casts no exterior shadow.</div>`
      }
    </div>

    <!-- STAGE 5: CONTENT SAFE INSET -->
    <div class="pg-sec">
      <div class="pg-group-title">
        <span>5 · Content Safe Inset</span>
        <span style="font-weight:500;text-transform:none;">Zero Clipping</span>
      </div>
      <div class="mono" style="font-size:10px;color:var(--whitehot);background:#090707;padding:5px 7px;border:1px solid var(--chisel);border-radius:2px;">
        ${safePadText}
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span class="mono" style="font-size:10px;color:var(--cinder);min-width:68px;">Extra Inset</span>
        <input id="rng-extra-inset" type="range" class="forge-slider" min="0" max="12" step="1" value="${extraInset}">
        <span id="out-extra-inset" class="mono" style="font-size:10px;color:var(--whitehot);min-width:30px;text-align:right;">${extraInset}px</span>
      </div>
    </div>
  `;

  // Render live 68x42 Stage 2+3+4A preview thumbnail
  const thumbCanvas = container.querySelector("#pg-pipeline-thumb");
  const thumbSvg = container.querySelector("#pg-pipeline-border-thumb");
  if (thumbCanvas && thumbSvg) {
    const tw = 68, th = 42;
    const thumbShape = buildShapeContour(intent, tw, th, shapeId, contour, active.shapes?.seed ?? 42, [true, true, true, true]);
    const thumbEdge = applyMaterialEdgeEffects(
      thumbShape.points,
      tw,
      th,
      recipe?.id || "none",
      matEdges.enabled !== false,
      matEdges.intensity ?? 0.65,
      active.shapes?.seed ?? 42,
      intent,
      [true, true, true, true]
    );
    const bgHex = roles[intentDef.bgRole] || roles.bgSurface;
    renderSurfaceCanvas(thumbCanvas, tw, th, thumbEdge.svgPathD, bgHex, recipe, { seed: 42, seedKey: "thumb", role: "card" }, thumbEdge.profile);
    if (intentDef.supportsBorder) {
      renderBorderSvg(thumbSvg, tw, th, thumbEdge.points, thumbEdge.svgPathD, borderCfg, roles, {});
    }
  }

  // Bind Pipeline Tab Listeners
  container.querySelectorAll("[data-pick-intent]").forEach((btn) => {
    btn.addEventListener("click", () => {
      uiState.selectedIntent = btn.dataset.pickIntent;
      renderSurfacesTab();
    });
  });

  container.querySelectorAll("[data-pick-shape]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sid = btn.dataset.pickShape;
      updateKit((kit) => {
        kit.active.shapes[intent] = { ...(kit.active.shapes[intent] || {}), id: sid, contour };
        return kit;
      });
    });
  });

  container.querySelector("#rng-shape-contour")?.addEventListener("input", (e) => {
    const val = Number(e.target.value);
    const out = container.querySelector("#out-shape-contour");
    if (out) out.textContent = `${Math.round(val * 100)}%`;
    activeKit.active.shapes[intent] = { ...(activeKit.active.shapes[intent] || { id: shapeId }), contour: val };
    surfaceEngine?.syncAll(activeKit, studio);
  });
  container.querySelector("#rng-shape-contour")?.addEventListener("change", (e) => {
    const val = Number(e.target.value);
    updateKit((kit) => {
      kit.active.shapes[intent] = { ...(kit.active.shapes[intent] || { id: shapeId }), contour: val };
      return kit;
    });
  });

  container.querySelector("#sel-intent-mat")?.addEventListener("change", (e) => {
    const val = e.target.value;
    updateKit((kit) => {
      if (val === "none") {
        kit.active.surfaces[slot] = null;
      } else if (val.startsWith("tray:")) {
        const tm = trayMats[Number(val.slice(5))];
        if (tm) {
          kit.active.surfaces[slot] = {
            uid: tm.uid,
            id: tm.id,
            name: tm.name,
            patternIdx: tm.patternIdx ?? 0,
            c1: tm.c1,
            c2: tm.c2,
            opacity: typeof tm.opacity === "number" ? tm.opacity : 0.45,
            tuning: tm.tuning || {},
          };
        }
      } else {
        const mat = SURFACE_MATERIALS.find((m) => m.id === val);
        const r = kit.active.palette.roles;
        kit.active.surfaces[slot] = {
          id: val,
          name: mat?.name || val,
          patternIdx: 0,
          c1: slot === "canvas" ? r.bgCanvas : r.bgSurface,
          c2: r.accentColor,
          opacity: slot === "canvas" ? 0.45 : 0.35,
          tuning: { seed: uiState.forgeSeed % 90000 },
        };
      }
      return kit;
    });
  });

  container.querySelector("#btn-clear-intent-mat")?.addEventListener("click", () => {
    updateKit((kit) => {
      kit.active.surfaces[slot] = null;
      return kit;
    });
  });

  container.querySelector("#rng-intent-op")?.addEventListener("input", (e) => {
    const val = Number(e.target.value);
    const out = container.querySelector("#out-intent-op");
    if (out) out.textContent = `${Math.round(val * 100)}%`;
    if (activeKit.active.surfaces[slot]) {
      activeKit.active.surfaces[slot].opacity = val;
      surfaceEngine?.syncAll(activeKit, studio);
    }
  });
  container.querySelector("#rng-intent-op")?.addEventListener("change", (e) => {
    const val = Number(e.target.value);
    updateKit((kit) => {
      if (kit.active.surfaces[slot]) kit.active.surfaces[slot].opacity = val;
      return kit;
    });
  });

  container.querySelector("#cb-mat-edges")?.addEventListener("change", (e) => {
    updateKit((kit) => {
      kit.active.materialEdges = { ...(kit.active.materialEdges || {}), enabled: e.target.checked };
      return kit;
    });
  });

  container.querySelector("#rng-mat-edge-int")?.addEventListener("input", (e) => {
    const val = Number(e.target.value);
    const out = container.querySelector("#out-mat-edge-int");
    if (out) out.textContent = `${Math.round(val * 100)}%`;
    activeKit.active.materialEdges = { ...(activeKit.active.materialEdges || {}), intensity: val };
    surfaceEngine?.syncAll(activeKit, studio);
  });
  container.querySelector("#rng-mat-edge-int")?.addEventListener("change", (e) => {
    const val = Number(e.target.value);
    updateKit((kit) => {
      kit.active.materialEdges = { ...(kit.active.materialEdges || {}), intensity: val };
      return kit;
    });
  });

  container.querySelectorAll("[data-border-style]").forEach((btn) => {
    btn.addEventListener("click", () => {
      updateKit((kit) => {
        kit.active.border = { ...(kit.active.border || {}), style: btn.dataset.borderStyle };
        return kit;
      });
    });
  });

  container.querySelector("#rng-border-w")?.addEventListener("input", (e) => {
    const val = Number(e.target.value);
    const out = container.querySelector("#out-border-w");
    if (out) out.textContent = `${val}px`;
    activeKit.active.border = { ...(activeKit.active.border || {}), width: val };
    lastApplied = applyKitToDocument(activeKit, studio);
    surfaceEngine?.syncAll(activeKit, studio);
  });
  container.querySelector("#rng-border-w")?.addEventListener("change", (e) => {
    const val = Number(e.target.value);
    updateKit((kit) => {
      kit.active.border = { ...(kit.active.border || {}), width: val };
      return kit;
    });
  });

  container.querySelector("#sel-shadow-mat")?.addEventListener("change", (e) => {
    updateKit((kit) => {
      kit.active.shadow = { ...(kit.active.shadow || {}), id: e.target.value };
      return kit;
    });
  });

  container.querySelector("#rng-shadow-elev")?.addEventListener("input", (e) => {
    const val = Number(e.target.value);
    const out = container.querySelector("#out-shadow-elev");
    if (out) out.textContent = `${Math.round(val * 100)}%`;
    activeKit.active.shadow = { ...(activeKit.active.shadow || {}), elevation: val };
    surfaceEngine?.syncAll(activeKit, studio);
  });
  container.querySelector("#rng-shadow-elev")?.addEventListener("change", (e) => {
    const val = Number(e.target.value);
    updateKit((kit) => {
      kit.active.shadow = { ...(kit.active.shadow || {}), elevation: val };
      return kit;
    });
  });

  container.querySelector("#btn-save-shadow")?.addEventListener("click", () => {
    const id = activeKit.active.shadow?.id || "none";
    if (id === "none") return;
    const def = SHADOW_STYLES.find((s) => s.id === id);
    tossShadowToTray({ id, name: def?.label || id });
  });

  container.querySelector("#rng-extra-inset")?.addEventListener("input", (e) => {
    const val = Number(e.target.value);
    const out = container.querySelector("#out-extra-inset");
    if (out) out.textContent = `${val}px`;
    activeKit.active.content = { extraInset: val };
    surfaceEngine?.syncAll(activeKit, studio);
  });
  container.querySelector("#rng-extra-inset")?.addEventListener("change", (e) => {
    const val = Number(e.target.value);
    updateKit((kit) => {
      kit.active.content = { extraInset: val };
      return kit;
    });
  });
}

/* =========================================================================
   TAB 3: ARCHITECTURE (Shell Regions, Interactive Overlays & Geometry)
   ========================================================================= */
function renderArchTab() {
  const container = document.getElementById("pg-tab-arch");
  if (!container) return;

  const g = studio.geometry || { radiusMd: 6, borderW: 1, dockGap: 14, spaceScale: 1 };

  container.innerHTML = `
    <!-- Shell Chrome -->
    <div class="pg-sec">
      <div class="pg-group-title"><span>Shell Architecture</span></div>
      <div class="col" style="gap:0;">
        ${SHELL_DEFS.map(
          (s) => `
          <div class="pg-arch-row">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
              <input type="checkbox" data-shell-toggle="${s.id}" ${studio.shell[s.id] ? "checked" : ""} style="accent-color:var(--magma);">
              <span>${s.label}</span>
            </label>
            <div style="display:flex;align-items:center;gap:5px;">
              ${
                s.sticky
                  ? `<label style="display:flex;align-items:center;gap:3px;font-size:10px;color:var(--cinder);cursor:pointer;">
                      <input type="checkbox" id="cb-sticky-hdr" ${studio.stickyHeader ? "checked" : ""} style="accent-color:var(--magma);"> Sticky
                    </label>`
                  : ""
              }
              ${
                s.edges || s.corners
                  ? `<select class="pg-select" data-shell-pos="${s.id}">
                      ${(s.edges || s.corners)
                        .map((opt) => `<option value="${opt}" ${studio.shellPos[s.id] === opt ? "selected" : ""}>${opt}</option>`)
                        .join("")}
                    </select>`
                  : ""
              }
            </div>
          </div>`
        ).join("")}
      </div>
    </div>

    <!-- Overlays with Inline Live Test Triggers -->
    <div class="pg-sec">
      <div class="pg-group-title"><span>Overlays & Dialogs</span><span>Toggle + Test</span></div>
      <div class="col" style="gap:0;">
        ${OVERLAY_DEFS.map(
          (o) => `
          <div class="pg-arch-row">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
              <input type="checkbox" data-ov-toggle="${o.id}" ${studio.overlays[o.id] ? "checked" : ""} style="accent-color:var(--magma);">
              <span>${o.label}</span>
            </label>
            <div style="display:flex;align-items:center;gap:4px;">
              ${
                o.edges || o.corners
                  ? `<select class="pg-select" data-ov-pos="${o.id}">
                      ${(o.edges || o.corners)
                        .map((opt) => `<option value="${opt}" ${studio.overlayPos[o.id] === opt ? "selected" : ""}>${opt}</option>`)
                        .join("")}
                    </select>`
                  : ""
              }
              <button class="forge-btn" data-test-ov="${o.id}" data-action="${o.action}" style="padding:2px 6px;font-size:10px;" ${!studio.overlays[o.id] ? "disabled" : ""}>Test</button>
            </div>
          </div>`
        ).join("")}
      </div>
    </div>

    <!-- Geometry Tuning -->
    <div class="pg-sec">
      <div class="pg-group-title"><span>Geometry & Spacing</span></div>
      <div class="col" style="gap:7px;">
        <div>
          <div style="display:flex;justify-content:space-between;font-size:10.5px;margin-bottom:2px;"><span>Corner Radius</span><span id="out-rad" class="mono" style="color:var(--whitehot);">${g.radiusMd}px</span></div>
          <input type="range" class="forge-slider" min="0" max="16" value="${g.radiusMd}" data-geom="radiusMd" data-var="--radius-md" data-unit="px" data-out-id="out-rad">
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:10.5px;margin-bottom:2px;"><span>Border Width</span><span id="out-bw" class="mono" style="color:var(--whitehot);">${g.borderW}px</span></div>
          <input type="range" class="forge-slider" min="0" max="3" value="${g.borderW}" data-geom="borderW" data-var="--border-w" data-unit="px" data-out-id="out-bw">
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:10.5px;margin-bottom:2px;"><span>Dock Offset</span><span id="out-gap" class="mono" style="color:var(--whitehot);">${g.dockGap}px</span></div>
          <input type="range" class="forge-slider" min="4" max="36" value="${g.dockGap}" data-geom="dockGap" data-var="--dock-gap" data-unit="px" data-out-id="out-gap">
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:10.5px;margin-bottom:2px;"><span>Spacing Scale</span><span id="out-sp" class="mono" style="color:var(--whitehot);">${g.spaceScale}</span></div>
          <input type="range" class="forge-slider" min="0.75" max="1.5" step="0.05" value="${g.spaceScale}" data-geom="spaceScale" data-var="--space-scale" data-unit="" data-out-id="out-sp">
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll("[data-shell-toggle]").forEach((cb) => {
    cb.addEventListener("change", () => {
      studio.shell[cb.dataset.shellToggle] = cb.checked;
      syncStage();
    });
  });

  container.querySelector("#cb-sticky-hdr")?.addEventListener("change", (e) => {
    studio.stickyHeader = e.target.checked;
    syncStage();
  });

  container.querySelectorAll("[data-shell-pos]").forEach((sel) => {
    sel.addEventListener("change", () => {
      studio.shellPos[sel.dataset.shellPos] = sel.value;
      syncStage();
    });
  });

  container.querySelectorAll("[data-ov-toggle]").forEach((cb) => {
    cb.addEventListener("change", () => {
      studio.overlays[cb.dataset.ovToggle] = cb.checked;
      syncStage();
      renderArchTab();
    });
  });

  container.querySelectorAll("[data-ov-pos]").forEach((sel) => {
    sel.addEventListener("change", () => {
      studio.overlayPos[sel.dataset.ovPos] = sel.value;
      syncStage();
    });
  });

  container.querySelectorAll("[data-geom]").forEach((rng) => {
    rng.addEventListener("input", () => {
      setVar(rng.dataset.var, rng.value + rng.dataset.unit, rng.dataset.outId, rng.dataset.geom);
    });
  });
}

/* =========================================================================
   TAB 4: EXPORT (Live CSS Tokens + Mapping Template HTML + Kit JSON)
   ========================================================================= */
function renderExportTab() {
  const container = document.getElementById("pg-tab-export");
  if (!container) return;

  const cssSnippet = formatCssTokensBlock(lastApplied?.vars, false);

  container.innerHTML = `
    <div class="pg-sec">
      <div class="pg-group-title">
        <span>Live CSS Custom Properties</span>
        <button id="btn-copy-css" class="forge-btn" style="padding:2px 8px;font-size:10px;">Copy CSS</button>
      </div>
      <pre class="pg-code-preview">${escapeHtml(cssSnippet)}</pre>
    </div>

    <div class="pg-sec">
      <div class="pg-group-title"><span>Mapping Template & Kit</span></div>
      <p style="margin:0;font-size:11px;color:var(--cinder);line-height:1.4;">
        Exports a standalone HTML Visual Mapping Template with #theme-tokens, #theme-surfaces, and #chromaforge-mapping-spec for target applications.
      </p>
      <button id="btn-dl-html" class="whitehot-btn" style="padding:7px 10px;font-size:11.5px;">Download Mapping Template HTML</button>
      <button id="btn-copy-html" class="forge-btn" style="padding:6px 10px;font-size:11.5px;">Copy Mapping Template HTML</button>
      <div id="export-status" class="mono" style="font-size:10.5px;color:var(--whitehot);min-height:14px;"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding-top:4px;border-top:1px solid var(--chisel);">
        <button id="btn-dl-json" class="forge-btn" style="padding:5px 8px;font-size:11px;">Download JSON</button>
        <label class="forge-btn" style="padding:5px 8px;font-size:11px;text-align:center;">
          Load JSON
          <input id="inp-load-json" type="file" accept=".json" style="display:none;">
        </label>
      </div>
    </div>
  `;

  const flashStatus = (msg) => {
    const st = container.querySelector("#export-status");
    if (!st) return;
    st.textContent = msg;
    setTimeout(() => {
      if (st.textContent === msg) st.textContent = "";
    }, 2600);
  };

  container.querySelector("#btn-copy-css")?.addEventListener("click", async () => {
    const fullCss = formatCssTokensBlock(lastApplied?.vars, true);
    try {
      await navigator.clipboard.writeText(fullCss);
      flashStatus("Copied :root CSS tokens to clipboard.");
    } catch {
      flashStatus("Clipboard unavailable.");
    }
  });

  container.querySelector("#btn-dl-html")?.addEventListener("click", () => {
    downloadPlayableHtml(studio, activeKit, lastApplied);
    flashStatus("Downloaded chromaforge-mapping-template.html");
  });

  container.querySelector("#btn-copy-html")?.addEventListener("click", async () => {
    await copyPlayableHtml(studio, activeKit, lastApplied);
    flashStatus("Copied Mapping Template HTML to clipboard.");
  });

  container.querySelector("#btn-dl-json")?.addEventListener("click", () => {
    downloadJson(studio, activeKit);
    flashStatus("Downloaded chromaforge-skeleton-kit.json");
  });

  container.querySelector("#inp-load-json")?.addEventListener("change", (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = async (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed.studio && parsed.kit) {
          Object.assign(studio, parsed.studio);
          activeKit = await saveKit(parsed.kit);
        } else {
          Object.assign(studio, parsed);
        }
        syncStage();
        renderActiveTab();
        flashStatus("Loaded snapshot JSON.");
      } catch {
        flashStatus("Invalid JSON file.");
      }
    };
    r.readAsText(f);
  });
}

function renderActiveTab() {
  if (uiState.activeTab === "colors") renderColorsTab();
  else if (uiState.activeTab === "surfaces") renderSurfacesTab();
  else if (uiState.activeTab === "arch") renderArchTab();
  else if (uiState.activeTab === "export") renderExportTab();
}

function bindGlobalControls() {
  document.querySelectorAll("[data-pg-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.pgTab));
  });

  document.getElementById("btn-wb-forge")?.addEventListener("click", hitForge);

  document.getElementById("btn-toggle-base")?.addEventListener("click", () => {
    updateKit((kit) => {
      const nextBase = kit.active.palette.base === "dark" ? "light" : "dark";
      const derived = deriveSemanticRoles(kit.active.palette.swatches, nextBase);
      kit.active.palette = {
        ...kit.active.palette,
        base: derived.base,
        roles: derived.roles,
      };
      return kit;
    });
  });

  document.querySelectorAll("[data-vp]").forEach((btn) => {
    btn.addEventListener("click", () => setViewport(btn.dataset.vp));
  });

  document.getElementById("sel-stress-state")?.addEventListener("change", (e) => {
    setStressState(e.target.value);
  });

  document.getElementById("btn-inspect-tokens")?.addEventListener("click", () => {
    toggleInspectTokens();
  });

  document.getElementById("btn-focus-mode")?.addEventListener("click", () => {
    setStudioMode(studio.mode === "play" ? "arrange" : "play");
  });

  // Live Token Inspector on Stage
  const stageShell = document.getElementById("stage-shell");
  if (stageShell) {
    stageShell.addEventListener("mouseover", (e) => {
      if (!studio.inspectTokens) return;
      const target = e.target.closest("button, input, textarea, select, [data-item-row], .ui-panel, [data-region], [data-overlay]");
      if (!target || target === uiState.inspectedEl) return;
      clearInspectHighlight();
      uiState.inspectedEl = target;
      target.setAttribute("data-inspect-highlight", "true");

      const cs = getComputedStyle(target);
      const fgHex = rgbStringToHex(cs.color) || activeKit.active.palette.roles.inkPrimary;
      const bgHex = resolveEffectiveBgHex(target);
      const ratio = contrastRatio(bgHex, fgHex);
      const grade = gradeContrast(ratio);
      const label = describeTargetElement(target);
      const rep = target.__cfStageReport || target.closest("[data-cf-intent]")?.__cfStageReport;
      const readout = document.getElementById("pg-inspect-readout");
      if (readout) {
        if (rep) {
          readout.textContent = `${rep.intent.toUpperCase()} ${rep.w}×${rep.h} · ${rep.shapeLabel} · ${rep.borderStyle} · BG ${bgHex.toUpperCase()}/Ink ${fgHex.toUpperCase()} ${ratio.toFixed(1)}:1 ${grade}`;
        } else {
          readout.textContent = `${label} · BG ${bgHex.toUpperCase()} / Ink ${fgHex.toUpperCase()} · ${ratio.toFixed(1)}:1 ${grade}`;
        }
      }
    });
    stageShell.addEventListener("mouseleave", () => {
      if (studio.inspectTokens) clearInspectHighlight();
    });
  }

  // Spacebar Forge shortcut when not typing or focusing interactive controls
  document.addEventListener("keydown", (e) => {
    const active = document.activeElement;
    const tag = active?.tagName;
    const isEditing =
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      tag === "BUTTON" ||
      active?.isContentEditable;
    if (e.code === "Space" && !isEditing) {
      e.preventDefault();
      hitForge();
    }
  });
}

Object.assign(window, {
  studio,
  setStudioMode,
  setViewport,
  setStressState,
  downloadPlayableHtml: () => downloadPlayableHtml(studio, activeKit, lastApplied),
  copyPlayableHtml: () => copyPlayableHtml(studio, activeKit, lastApplied),
  downloadJson: () => downloadJson(studio, activeKit),
});

subscribeKit((nextKit) => {
  activeKit = nextKit;
  syncStage();
  renderActiveTab();
});

export async function bootSkeletonWorkbench() {
  surfaceEngine = new SurfaceEngine(document.getElementById("stage-shell"));
  surfaceEngine.start();
  bindGlobalControls();
  activeKit = await loadKit();
  syncStage();
  renderActiveTab();
}
