/**
 * ChromaForge — Non-Invasive UI Element Playground Controller
 * Paints 12 UI element groups independently using headless Palette & Material Studio APIs
 * or manual clipboard exports, and previews them Standalone, Next To, and Overlapped.
 */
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
import {
  generatePaletteBatch,
  parsePaletteClipboard,
} from "../shared/palette-api.js";
import {
  generateMaterialBatch,
  parseMaterialClipboard,
  rollShape,
  rollMaterial,
  rollBorder,
  rollShadow,
} from "../shared/material-api.js";
import {
  deriveSemanticRoles,
  contrastRatio,
  normalizeHex,
} from "../shared/color-roles.js";
import { gradeContrast } from "../skeleton/theme-applier.js";

const STORAGE_KEY = "cf_playground_state_v1";

const GROUP_LIST = [
  "background",
  "header",
  "subheader",
  "non-tile",
  "panel",
  "tile",
  "card",
  "drawer",
  "button",
  "alert",
  "toast",
  "footer",
];

function createDefaultGroups() {
  return {
    background: { bare: false, roleKey: "bgCanvas", customBg: null, material: null, shape: { id: "flush", contour: 0 }, materialEdges: { enabled: true, intensity: 0.65 }, border: { style: "none", width: 0 }, shadow: { id: "none", elevation: 0 }, extraInset: 0 },
    header: { bare: false, roleKey: "bgSurface", customBg: null, material: null, shape: { id: "flush", contour: 0 }, materialEdges: { enabled: true, intensity: 0.65 }, border: { style: "thin", width: 1.25 }, shadow: { id: "none", elevation: 0.3 }, extraInset: 0 },
    subheader: { bare: false, roleKey: "bgSubtle", customBg: null, material: null, shape: { id: "flush", contour: 0 }, materialEdges: { enabled: true, intensity: 0.65 }, border: { style: "thin", width: 1 }, shadow: { id: "none", elevation: 0 }, extraInset: 0 },
    "non-tile": { bare: true, roleKey: "bgCanvas", customBg: null, material: null, shape: { id: "flush", contour: 0 }, materialEdges: { enabled: false, intensity: 0 }, border: { style: "none", width: 0 }, shadow: { id: "none", elevation: 0 }, extraInset: 0 },
    panel: { bare: false, roleKey: "bgSurface", customBg: null, material: null, shape: { id: "rounded", contour: 0.45 }, materialEdges: { enabled: true, intensity: 0.65 }, border: { style: "thin", width: 1.25 }, shadow: { id: "default", elevation: 0.45 }, extraInset: 0 },
    tile: { bare: false, roleKey: "bgSubtle", customBg: null, material: null, shape: { id: "rounded", contour: 0.4 }, materialEdges: { enabled: true, intensity: 0.65 }, border: { style: "thin", width: 1.25 }, shadow: { id: "default", elevation: 0.35 }, extraInset: 0 },
    card: { bare: false, roleKey: "bgSurface", customBg: null, material: null, shape: { id: "superellipse", contour: 0.5 }, materialEdges: { enabled: true, intensity: 0.65 }, border: { style: "thin", width: 1.25 }, shadow: { id: "soft-elevation", elevation: 0.55 }, extraInset: 0 },
    drawer: { bare: false, roleKey: "bgElevated", customBg: null, material: null, shape: { id: "rounded", contour: 0.35 }, materialEdges: { enabled: true, intensity: 0.65 }, border: { style: "thin", width: 1.25 }, shadow: { id: "soft-elevation", elevation: 0.65 }, extraInset: 0 },
    button: { bare: false, roleKey: "bgSurface", customBg: null, material: null, shape: { id: "rounded", contour: 0.45 }, materialEdges: { enabled: true, intensity: 0.55 }, border: { style: "thin", width: 1.25 }, shadow: { id: "default", elevation: 0.35 }, extraInset: 0 },
    alert: { bare: false, roleKey: "bgSurface", customBg: null, material: null, shape: { id: "chamfer", contour: 0.45 }, materialEdges: { enabled: true, intensity: 0.65 }, border: { style: "bold", width: 1.5 }, shadow: { id: "soft-elevation", elevation: 0.6 }, extraInset: 0 },
    toast: { bare: false, roleKey: "bgElevated", customBg: null, material: null, shape: { id: "pill", contour: 0.5 }, materialEdges: { enabled: true, intensity: 0.5 }, border: { style: "thin", width: 1.25 }, shadow: { id: "soft-elevation", elevation: 0.65 }, extraInset: 0 },
    footer: { bare: false, roleKey: "bgSubtle", customBg: null, material: null, shape: { id: "flush", contour: 0 }, materialEdges: { enabled: false, intensity: 0 }, border: { style: "thin", width: 1 }, shadow: { id: "none", elevation: 0 }, extraInset: 0 },
  };
}

let state = {
  paletteBatch: [],
  activePaletteIdx: 0,
  materialBatch: [],
  selectedGroup: "panel",
  arenaMode: "all",
  viewport: "full",
  inspect: false,
  groups: createDefaultGroups(),
  pasteKind: "palette",
};

let engine = null;
let inspectedEl = null;

function showToast(msg) {
  const el = document.getElementById("pg-toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2200);
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function gradeClass(g) {
  if (g === "AAA") return "is-aaa";
  if (g === "AA") return "is-aa";
  return "is-low";
}

function activePalette() {
  return state.paletteBatch[state.activePaletteIdx] || state.paletteBatch[0];
}

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        paletteBatch: state.paletteBatch,
        activePaletteIdx: state.activePaletteIdx,
        materialBatch: state.materialBatch,
        selectedGroup: state.selectedGroup,
        groups: state.groups,
      })
    );
  } catch {}
}

function loadSavedState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (raw && Array.isArray(raw.paletteBatch) && raw.paletteBatch.length) {
      state.paletteBatch = raw.paletteBatch;
      state.activePaletteIdx = Math.min(raw.activePaletteIdx || 0, raw.paletteBatch.length - 1);
    }
    if (raw && Array.isArray(raw.materialBatch) && raw.materialBatch.length) {
      state.materialBatch = raw.materialBatch;
    }
    if (raw && raw.groups) {
      const def = createDefaultGroups();
      GROUP_LIST.forEach((g) => {
        if (raw.groups[g]) state.groups[g] = { ...def[g], ...raw.groups[g] };
      });
    }
    if (raw && GROUP_LIST.includes(raw.selectedGroup)) {
      state.selectedGroup = raw.selectedGroup;
    }
  } catch {}

  if (!state.paletteBatch.length) {
    state.paletteBatch = generatePaletteBatch({ count: 4, base: "auto", seed: 2026 });
    state.activePaletteIdx = 0;
  }
  if (!state.materialBatch.length) {
    state.materialBatch = generateMaterialBatch({
      count: 6,
      intent: state.selectedGroup,
      paletteRoles: activePalette().roles,
      seed: 4048,
    });
  }
}

function buildEngineKit() {
  const pal = activePalette();
  return {
    active: {
      palette: pal,
      surfaces: {},
      shapes: { seed: 42 },
      materialEdges: { enabled: true, intensity: 0.65 },
      border: { style: "thin", width: 1.25 },
      shadow: { id: "soft-elevation", elevation: 0.55 },
      content: { extraInset: 0 },
    },
  };
}

function resolveGroupSpec(groupId) {
  const g = state.groups[groupId];
  const roles = activePalette().roles;
  if (!g) return null;
  const bgHex = g.customBg || roles[g.roleKey] || roles.bgSurface;
  return {
    bare: !!g.bare,
    bgHex,
    material: g.material || null,
    shape: g.shape,
    materialEdges: g.materialEdges,
    border: g.border,
    shadow: g.shadow,
    extraInset: g.extraInset || 0,
  };
}

function applyThemeTokens() {
  const pal = activePalette();
  const roles = pal.roles;
  const root = document.documentElement;
  const vars = {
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
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  document.body.setAttribute("data-base", pal.base || "light");
  const baseBtn = document.getElementById("btn-base-toggle");
  if (baseBtn) baseBtn.textContent = pal.base === "dark" ? "Dark" : "Light";
}

function syncStage(immediate = true) {
  applyThemeTokens();
  // Highlight elements belonging to currently selected group only lightly when needed
  document.querySelectorAll("#pg-stage [data-cf-intent]").forEach((el) => {
    el.classList.toggle("is-selected-group-el", false);
  });
  engine?.syncAll(buildEngineKit(), { stressState: "live" }, immediate);
  saveState();
}

/* =========================================================================
   RENDER LEFT RAIL SECTIONS
   ========================================================================= */

function renderPaletteBatch() {
  const el = document.getElementById("pg-palette-batch");
  if (!el) return;
  el.innerHTML = state.paletteBatch
    .map((p, idx) => {
      const r = contrastRatio(p.roles.bgSurface, p.roles.inkPrimary);
      const g = gradeContrast(r);
      return `
        <div class="pg-pal-row ${idx === state.activePaletteIdx ? "is-active" : ""}" data-pal-idx="${idx}">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
            <span class="pg-pal-dots">${(p.swatches || []).slice(0, 5).map((c) => `<i style="background:${c};"></i>`).join("")}</span>
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(p.name)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:4px;">
            <span class="pg-grade">${p.base}</span>
            <span class="pg-grade ${gradeClass(g)}">${r.toFixed(1)}</span>
          </div>
        </div>`;
    })
    .join("");

  el.querySelectorAll("[data-pal-idx]").forEach((row) => {
    row.addEventListener("click", () => {
      state.activePaletteIdx = Number(row.dataset.palIdx);
      syncStage(true);
      renderAllRail();
    });
  });
}

function renderMaterialBatch() {
  const el = document.getElementById("pg-material-batch");
  const lbl = document.getElementById("lbl-paint-target");
  if (lbl) lbl.textContent = INTENT_DEFS[state.selectedGroup]?.label || state.selectedGroup;
  if (!el) return;

  const roles = activePalette().roles;
  el.innerHTML = state.materialBatch
    .map((m, idx) => {
      const shLabel = SHAPE_DEFS[m.shape?.id]?.label || m.shape?.id || "Rounded";
      const bLabel = m.border?.style || "thin";
      return `
        <button type="button" class="pg-mat-item" data-mat-idx="${idx}" title="Click to paint ${INTENT_DEFS[state.selectedGroup]?.label} with ${escapeHtml(m.name)}">
          <div class="pg-mat-thumb-wrap">
            <canvas data-thumb-c="${idx}" width="136" height="34"></canvas>
            <svg data-thumb-s="${idx}"></svg>
          </div>
          <div class="pg-mat-name">${escapeHtml(m.name)}</div>
          <div class="pg-mat-spec">${escapeHtml(shLabel)} · ${escapeHtml(bLabel)} · ${escapeHtml(m.shadow?.id === "none" ? "flat" : m.shadow?.id?.split("-")[0] || "shad")}</div>
        </button>`;
    })
    .join("");

  // Draw crisp whole-space non-tiling mini thumbnails
  state.materialBatch.forEach((m, idx) => {
    const c = el.querySelector(`[data-thumb-c="${idx}"]`);
    const s = el.querySelector(`[data-thumb-s="${idx}"]`);
    if (!c || !s) return;
    const tw = 136, th = 34;
    const sh = buildShapeContour("card", tw, th, m.shape?.id || "rounded", m.shape?.contour ?? 0.45, m.tuning?.seed ?? 42);
    const ed = applyMaterialEdgeEffects(
      sh.points,
      tw,
      th,
      m.id,
      m.materialEdges?.enabled !== false,
      m.materialEdges?.intensity ?? 0.65,
      m.tuning?.seed ?? 42,
      "card"
    );
    renderSurfaceCanvas(c, tw, th, ed.svgPathD, roles.bgSurface, m.id === "none" ? null : m, { seed: m.tuning?.seed ?? 42, seedKey: `b-${idx}`, role: "card" }, ed.profile);
    renderBorderSvg(s, tw, th, ed.points, ed.svgPathD, m.border, roles, {});
  });

  el.querySelectorAll("[data-mat-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const m = state.materialBatch[Number(btn.dataset.matIdx)];
      if (!m) return;
      paintSelectedGroupWithRecipe(m);
    });
  });
}

function paintSelectedGroupWithRecipe(recipe) {
  const gId = state.selectedGroup;
  const g = state.groups[gId];
  const def = INTENT_DEFS[gId];
  if (!g || !def) return;

  const allowedShape = def.availableShapes.includes(recipe.shape?.id)
    ? recipe.shape.id
    : def.availableShapes[0];

  g.bare = false;
  g.material = recipe.id === "none" ? null : structuredClone(recipe);
  g.shape = { id: allowedShape, contour: recipe.shape?.contour ?? 0.45 };
  g.materialEdges = structuredClone(recipe.materialEdges || { enabled: true, intensity: 0.65 });
  if (def.supportsBorder && recipe.border) g.border = structuredClone(recipe.border);
  if (def.supportsShadow && recipe.shadow) g.shadow = structuredClone(recipe.shadow);

  syncStage(true);
  renderGroupGrid();
  renderGroupInspector();
  showToast(`Painted ${def.label} ← ${recipe.name}`);
}

function renderGroupGrid() {
  const el = document.getElementById("pg-group-grid");
  if (!el) return;
  el.innerHTML = GROUP_LIST.map((id) => {
    const def = INTENT_DEFS[id];
    const g = state.groups[id];
    const hasMat = !!(g?.material && g.material.id !== "none");
    return `
      <button type="button" class="pg-group-btn ${state.selectedGroup === id ? "is-active" : ""}" data-select-group="${id}">
        ${hasMat ? `<span class="pg-painted-dot" title="Material assigned"></span>` : ""}
        <span>${def.label}</span>
      </button>`;
  }).join("");

  el.querySelectorAll("[data-select-group]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedGroup = btn.dataset.selectGroup;
      renderGroupGrid();
      renderGroupInspector();
      const lbl = document.getElementById("lbl-paint-target");
      if (lbl) lbl.textContent = INTENT_DEFS[state.selectedGroup]?.label || state.selectedGroup;
    });
  });
}

function renderGroupInspector() {
  const el = document.getElementById("pg-group-inspector");
  if (!el) return;
  const gId = state.selectedGroup;
  const def = INTENT_DEFS[gId];
  const g = state.groups[gId];
  const roles = activePalette().roles;
  const bgHex = normalizeHex(g.customBg || roles[g.roleKey] || roles.bgSurface);
  const ratio = contrastRatio(bgHex, roles.inkPrimary);
  const grade = gradeContrast(ratio);
  const matProfile = getMaterialEdgeProfile(g.material?.id || "none");
  const report = engine?.getSampleReport(gId);
  const sizeStr = report ? `${report.w}×${report.h}px` : "Live";
  const insetStr = report
    ? `T:${report.safeInset.top} R:${report.safeInset.right} B:${report.safeInset.bottom} L:${report.safeInset.left}px`
    : "Auto";

  el.innerHTML = `
    <div class="pg-sec-head">
      <span>Painting: <strong style="color:var(--whitehot);">${def.label}</strong> (${sizeStr})</span>
      <div style="display:flex;gap:4px;">
        ${gId === "non-tile" ? `<button id="btn-toggle-bare" class="forge-btn pg-mini-btn ${g.bare ? "forge-btn-active" : ""}">${g.bare ? "Bare: ON" : "Make Bare"}</button>` : ""}
        <button id="btn-clear-group-mat" class="forge-btn pg-mini-btn">Flat</button>
      </div>
    </div>
    <div style="font-size:10px;color:var(--cinder);">${escapeHtml(def.desc)}</div>

    <!-- Role / Surface Color -->
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
      <div style="display:flex;gap:3px;flex-wrap:wrap;">
        ${[
          ["bgCanvas", "Canvas"],
          ["bgSurface", "Surface"],
          ["bgElevated", "Elevated"],
          ["bgSubtle", "Subtle"],
          ["accentColor", "Accent"],
        ]
          .map(
            ([rk, lbl]) => `
          <button type="button" class="pg-group-btn ${!g.customBg && g.roleKey === rk ? "is-active" : ""}" style="padding:2px 6px;font-size:9.5px;" data-group-role="${rk}">${lbl}</button>`
          )
          .join("")}
      </div>
      <div style="display:flex;align-items:center;gap:4px;">
        <input id="inp-group-color" type="color" value="${bgHex}" style="width:22px;height:20px;border:none;background:none;cursor:pointer;padding:0;" title="Custom background color for ${def.label}">
        <span class="pg-grade ${gradeClass(grade)}" title="Contrast vs Primary Ink">${ratio.toFixed(1)} ${grade}</span>
      </div>
    </div>

    <!-- Stage 2: Curated Shape for this Group (generators/shape.js) -->
    <div style="display:flex;flex-direction:column;gap:4px;">
      <div class="pg-sec-head" style="font-size:9.5px;">
        <span>2 · Shape (${Math.round((g.shape?.contour ?? 0.45) * 100)}%)</span>
        ${def.availableShapes.length > 1 ? `<button type="button" id="btn-roll-grp-shape" class="forge-btn pg-mini-btn" title="Roll Shape independently (generators/shape.js)">⚡ Shape</button>` : ""}
      </div>
      <div class="pg-pill-grid">
        ${def.availableShapes
          .map(
            (sid) =>
              `<button type="button" class="pg-group-btn ${g.shape?.id === sid ? "is-active" : ""}" style="padding:4px 3px;font-size:10px;" data-group-shape="${sid}">${SHAPE_DEFS[sid]?.label || sid}</button>`
          )
          .join("")}
      </div>
      ${
        g.shape?.id !== "flush" && g.shape?.id !== "sharp"
          ? `<input id="rng-grp-contour" type="range" class="forge-slider" min="0" max="1" step="0.05" value="${g.shape?.contour ?? 0.45}">`
          : ""
      }
    </div>

    <!-- Stage 3: Material + Shape Warp (generators/material.js) -->
    <div style="display:flex;flex-direction:column;gap:4px;padding-top:4px;border-top:1px solid #221915;">
      <div class="pg-sec-head" style="font-size:9.5px;">
        <span>3 · Material: <strong style="color:var(--whitehot);">${escapeHtml(g.material?.name || "Flat")}</strong></span>
        <button type="button" id="btn-roll-grp-mat" class="forge-btn pg-mini-btn" title="Roll Material + Edge Warp independently (generators/material.js)">⚡ Mat</button>
      </div>
      ${
        g.material
          ? `
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="mono" style="font-size:9.5px;color:var(--cinder);min-width:52px;">Opacity</span>
          <input id="rng-grp-op" type="range" class="forge-slider" min="0.1" max="1" step="0.05" value="${g.material.opacity ?? 0.38}">
          <span id="out-grp-op" class="mono" style="font-size:9.5px;color:var(--whitehot);">${Math.round((g.material.opacity ?? 0.38) * 100)}%</span>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <label style="display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--ash);cursor:pointer;">
            <input id="cb-grp-matedge" type="checkbox" ${g.materialEdges?.enabled !== false ? "checked" : ""} style="accent-color:var(--magma);"> Edge Warp
          </label>
          <span class="mono" style="font-size:9.5px;color:var(--cinder);">${escapeHtml(matProfile.label)}</span>
        </div>`
          : `<span style="font-size:10px;color:var(--cinder);">Flat solid surface — roll ⚡ Mat or pick a Material Bridge recipe above.</span>`
      }
    </div>

    <!-- Stage 4: Border (generators/border.js) & Shadow (generators/shadow.js) -->
    ${
      def.supportsBorder || def.supportsShadow
        ? `
      <div style="display:flex;flex-direction:column;gap:5px;padding-top:4px;border-top:1px solid #221915;">
        <div class="pg-sec-head" style="font-size:9.5px;">
          <span>4 · Border &amp; Shadow</span>
          <div style="display:flex;gap:4px;">
            ${def.supportsBorder ? `<button type="button" id="btn-roll-grp-border" class="forge-btn pg-mini-btn" title="Roll Border independently (generators/border.js)">⚡ Border</button>` : ""}
            ${def.supportsShadow ? `<button type="button" id="btn-roll-grp-shadow" class="forge-btn pg-mini-btn" title="Roll Shadow independently (generators/shadow.js)">⚡ Shadow</button>` : ""}
          </div>
        </div>
        ${
          def.supportsBorder
            ? `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;">
                ${BORDER_STYLES.map(
                  (b) =>
                    `<button type="button" class="pg-group-btn ${g.border?.style === b.id ? "is-active" : ""}" style="padding:3px 2px;font-size:9.5px;" data-group-border="${b.id}">${b.label}</button>`
                ).join("")}
              </div>`
            : ""
        }
        ${
          def.supportsShadow
            ? `<select id="sel-grp-shadow" class="pg-select">
                ${SHADOW_STYLES.map(
                  (s) => `<option value="${s.id}" ${g.shadow?.id === s.id ? "selected" : ""}>${escapeHtml(s.label)}</option>`
                ).join("")}
              </select>`
            : ""
        }
      </div>`
        : ""
    }

    <!-- Stage 5: Content Safe Inset -->
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding-top:4px;border-top:1px solid #221915;">
      <span class="mono" style="font-size:9.5px;color:var(--cinder);">5 · Safe Inset</span>
      <span class="mono" style="font-size:9.5px;color:var(--whitehot);">${insetStr}</span>
    </div>
  `;

  // Bind inspector listeners
  el.querySelector("#btn-toggle-bare")?.addEventListener("click", () => {
    g.bare = !g.bare;
    syncStage(true);
    renderGroupInspector();
  });

  el.querySelector("#btn-clear-group-mat")?.addEventListener("click", () => {
    g.material = null;
    if (gId === "non-tile") g.bare = true;
    syncStage(true);
    renderGroupGrid();
    renderGroupInspector();
  });

  el.querySelectorAll("[data-group-role]").forEach((btn) => {
    btn.addEventListener("click", () => {
      g.roleKey = btn.dataset.groupRole;
      g.customBg = null;
      g.bare = false;
      syncStage(true);
      renderGroupInspector();
    });
  });

  el.querySelector("#inp-group-color")?.addEventListener("input", (e) => {
    g.customBg = normalizeHex(e.target.value);
    g.bare = false;
    syncStage(false);
  });
  el.querySelector("#inp-group-color")?.addEventListener("change", () => renderGroupInspector());

  el.querySelector("#btn-roll-grp-shape")?.addEventListener("click", () => {
    const rolled = rollShape({
      intent: gId,
      excludeId: g.shape?.id,
      seed: Date.now() ^ Math.floor(Math.random() * 99999),
    });
    g.shape = { id: rolled.id, contour: rolled.contour };
    g.bare = false;
    syncStage(true);
    renderGroupInspector();
    showToast(`${def.label} Shape → ${rolled.label}`);
  });

  el.querySelector("#btn-roll-grp-mat")?.addEventListener("click", () => {
    const rolled = rollMaterial({
      paletteRoles: activePalette().roles,
      excludeId: g.material?.id,
      seed: Date.now() ^ Math.floor(Math.random() * 99999),
    });
    g.material = rolled.material;
    g.materialEdges = rolled.materialEdges;
    g.bare = false;
    syncStage(true);
    renderGroupGrid();
    renderGroupInspector();
    showToast(`${def.label} Material → ${rolled.material.name}`);
  });

  el.querySelector("#btn-roll-grp-border")?.addEventListener("click", () => {
    const rolled = rollBorder({
      excludeStyle: g.border?.style,
      seed: Date.now() ^ Math.floor(Math.random() * 99999),
    });
    g.border = rolled;
    g.bare = false;
    syncStage(true);
    renderGroupInspector();
    showToast(`${def.label} Border → ${rolled.style}`);
  });

  el.querySelector("#btn-roll-grp-shadow")?.addEventListener("click", () => {
    const rolled = rollShadow({
      excludeId: g.shadow?.id,
      seed: Date.now() ^ Math.floor(Math.random() * 99999),
    });
    g.shadow = rolled;
    g.bare = false;
    syncStage(true);
    renderGroupInspector();
    showToast(`${def.label} Shadow → ${rolled.id}`);
  });

  el.querySelectorAll("[data-group-shape]").forEach((btn) => {
    btn.addEventListener("click", () => {
      g.shape = { ...(g.shape || {}), id: btn.dataset.groupShape };
      g.bare = false;
      syncStage(true);
      renderGroupInspector();
    });
  });

  el.querySelector("#rng-grp-contour")?.addEventListener("input", (e) => {
    g.shape = { ...(g.shape || { id: "rounded" }), contour: Number(e.target.value) };
    syncStage(false);
  });
  el.querySelector("#rng-grp-contour")?.addEventListener("change", () => renderGroupInspector());

  el.querySelector("#rng-grp-op")?.addEventListener("input", (e) => {
    if (g.material) g.material.opacity = Number(e.target.value);
    const out = el.querySelector("#out-grp-op");
    if (out) out.textContent = `${Math.round(Number(e.target.value) * 100)}%`;
    syncStage(false);
  });
  el.querySelector("#rng-grp-op")?.addEventListener("change", () => saveState());

  el.querySelector("#cb-grp-matedge")?.addEventListener("change", (e) => {
    g.materialEdges = { ...(g.materialEdges || { intensity: 0.65 }), enabled: e.target.checked };
    syncStage(true);
    renderGroupInspector();
  });

  el.querySelectorAll("[data-group-border]").forEach((btn) => {
    btn.addEventListener("click", () => {
      g.border = { ...(g.border || { width: 1.25 }), style: btn.dataset.groupBorder };
      g.bare = false;
      syncStage(true);
      renderGroupInspector();
    });
  });

  el.querySelector("#sel-grp-shadow")?.addEventListener("change", (e) => {
    g.shadow = { ...(g.shadow || { elevation: 0.55 }), id: e.target.value };
    g.bare = false;
    syncStage(true);
    renderGroupInspector();
  });
}

function renderAllRail() {
  renderPaletteBatch();
  renderMaterialBatch();
  renderGroupGrid();
  renderGroupInspector();
}

/* =========================================================================
   CLIPBOARD PASTE & AGENT EXPORT
   ========================================================================= */

function openPasteModal(kind) {
  state.pasteKind = kind;
  const modal = document.getElementById("pg-paste-modal");
  const title = document.getElementById("pg-paste-title");
  const hint = document.getElementById("pg-paste-hint");
  const ta = document.getElementById("pg-paste-ta");
  if (!modal || !ta) return;
  title.textContent = kind === "palette" ? "Paste Palette Studio Export" : "Paste Material & Shape Recipe JSON";
  hint.textContent =
    kind === "palette"
      ? "Paste chromaforge-palette/v1 JSON, HEX array, or CSS variables copied from Palette Studio."
      : "Paste chromaforge-material/v1 JSON copied from Material & Shape Lab.";
  ta.value = "";
  modal.classList.remove("is-hidden");
  ta.focus();
}

function importPastedText(kind, text) {
  if (kind === "palette") {
    const parsed = parsePaletteClipboard(text);
    if (!parsed) return false;
    state.paletteBatch.unshift(parsed);
    state.paletteBatch = state.paletteBatch.slice(0, 8);
    state.activePaletteIdx = 0;
    syncStage(true);
    renderAllRail();
    showToast(`Imported palette "${parsed.name}"`);
    return true;
  }
  const items = parseMaterialClipboard(text);
  if (!items || !items.length) return false;
  state.materialBatch = [...items, ...state.materialBatch].slice(0, 12);
  paintSelectedGroupWithRecipe(items[0]);
  renderMaterialBatch();
  showToast(`Imported & painted "${items[0].name}"`);
  return true;
}

async function handlePasteButton(kind) {
  if (navigator.clipboard?.readText) {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt && importPastedText(kind, txt)) return;
    } catch {
      // Clipboard permission denied or unavailable — fall back to modal
    }
  }
  openPasteModal(kind);
}

function buildAgentSpecMarkdown() {
  const pal = activePalette();
  const roles = pal.roles;
  const groupLines = GROUP_LIST.map((id) => {
    const g = state.groups[id];
    const def = INTENT_DEFS[id];
    const bg = g.customBg || roles[g.roleKey] || roles.bgSurface;
    if (g.bare) {
      return `- **${def.label}** (\`${id}\`): Bare / Non-tile directly on background (\`${roles.bgCanvas}\`), no border, no shadow.`;
    }
    const mat = g.material ? `${g.material.name} (whole-space non-tiling, opacity ${Math.round((g.material.opacity ?? 0.38) * 100)}%, materialEdges=${g.materialEdges?.enabled !== false})` : "Flat solid";
    return `- **${def.label}** (\`${id}\`): bg \`${bg}\`, shape \`${g.shape?.id}\` (${Math.round((g.shape?.contour ?? 0.45) * 100)}%), texture: ${mat}, border: \`${g.border?.style}\`, shadow: \`${g.shadow?.id}\`.`;
  }).join("\n");

  return `# ChromaForge Agent UI Design Spec

> **Instructions for Coding Agent**: Apply this exact visual language and zone separation to the target app. Do NOT fall back to generic Tailwind gray cards. Render material textures as whole non-tiling surfaces matched to each element's size, follow the 5-stage order (Intent -> Size/Shape -> Material Edge + Whole Texture -> Border + Exterior Shadow -> Safe Content Inset), and keep bare/flat zones distinct from textured zones.

## Active Palette: ${pal.name} (${pal.base} base)
- Canvas: \`${roles.bgCanvas}\` | Surface: \`${roles.bgSurface}\` | Elevated: \`${roles.bgElevated}\` | Subtle: \`${roles.bgSubtle}\`
- Primary Ink: \`${roles.inkPrimary}\` | Muted Ink: \`${roles.inkMuted}\` | Border: \`${roles.borderColor}\` | Strong Border: \`${roles.borderStrong}\`
- Accent: \`${roles.accentColor}\` | Accent Ink: \`${roles.accentInk}\`
- Status: Info \`${roles.statusInfo}\`, Ok \`${roles.statusOk}\`, Warn \`${roles.statusWarn}\`, Error \`${roles.statusError}\`

## Independent UI Group Paint Map
${groupLines}
`;
}

function downloadProofHtml() {
  const liveStage = document.getElementById("pg-stage");
  const clone = liveStage.cloneNode(true);
  const liveCanvases = liveStage.querySelectorAll("canvas.cf-canvas-bg, canvas.cf-surface-canvas, canvas.cf-shadow-canvas");
  const cloneCanvases = clone.querySelectorAll("canvas.cf-canvas-bg, canvas.cf-surface-canvas, canvas.cf-shadow-canvas");
  liveCanvases.forEach((src, i) => {
    const dst = cloneCanvases[i];
    if (!dst || src.width < 2 || src.height < 2) return;
    try {
      const img = document.createElement("img");
      img.className = src.className;
      img.src = src.toDataURL("image/png");
      img.alt = "";
      dst.replaceWith(img);
    } catch {}
  });
  const pal = activePalette();
  const tokenLines = Object.entries(pal.roles).map(([k, v]) => {
    const css = k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
    return `  --${css}: ${v};`;
  });
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>ChromaForge Visual Proof — ${escapeHtml(pal.name)}</title>
<style>:root {\n${tokenLines.join("\n")}\n  --font-sans: Inter, system-ui, sans-serif;\n  --font-mono: ui-monospace, monospace;\n}\nhtml, body { margin:0; height:100%; }</style>
<style>${document.getElementById("theme-surfaces").textContent}</style>
</head>
<body data-base="${pal.base}">
${clone.outerHTML}
<script type="application/json" id="chromaforge-agent-spec">
${JSON.stringify({ schema: "chromaforge-playground-proof/v1", palette: pal, groups: state.groups }, null, 2)}
<\/script>
</body>
</html>`;
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "chromaforge-ui-proof.html";
  a.click();
  URL.revokeObjectURL(url);
  showToast("Downloaded chromaforge-ui-proof.html");
}

/* =========================================================================
   BOOT & GLOBAL EVENTS
   ========================================================================= */

export function bootPlayground() {
  loadSavedState();
  const stageEl = document.getElementById("pg-stage");
  engine = new SurfaceEngine(stageEl, { resolveGroup: resolveGroupSpec });
  engine.start();

  // Studio Bridge Buttons
  document.getElementById("btn-roll-palettes")?.addEventListener("click", () => {
    state.paletteBatch = generatePaletteBatch({ count: 4, base: "auto", seed: Date.now() ^ Math.floor(Math.random() * 99999) });
    state.activePaletteIdx = 0;
    syncStage(true);
    renderAllRail();
    showToast("Rolled fresh palette batch via Palette API");
  });

  document.getElementById("btn-roll-materials")?.addEventListener("click", () => {
    state.materialBatch = generateMaterialBatch({
      count: 6,
      intent: state.selectedGroup,
      paletteRoles: activePalette().roles,
      seed: Date.now() ^ Math.floor(Math.random() * 99999),
    });
    saveState();
    renderMaterialBatch();
    showToast("Rolled fresh material & shape batch via Material API");
  });

  document.getElementById("btn-paste-palette")?.addEventListener("click", () => handlePasteButton("palette"));
  document.getElementById("btn-paste-material")?.addEventListener("click", () => handlePasteButton("material"));

  document.getElementById("btn-paste-close")?.addEventListener("click", () => document.getElementById("pg-paste-modal")?.classList.add("is-hidden"));
  document.getElementById("btn-paste-cancel")?.addEventListener("click", () => document.getElementById("pg-paste-modal")?.classList.add("is-hidden"));
  document.getElementById("btn-paste-apply")?.addEventListener("click", () => {
    const txt = document.getElementById("pg-paste-ta")?.value || "";
    if (importPastedText(state.pasteKind, txt)) {
      document.getElementById("pg-paste-modal")?.classList.add("is-hidden");
    } else {
      showToast("Could not parse pasted text");
    }
  });

  document.getElementById("btn-base-toggle")?.addEventListener("click", () => {
    const pal = activePalette();
    const nextBase = pal.base === "dark" ? "light" : "dark";
    const derived = deriveSemanticRoles(pal.swatches, nextBase);
    pal.base = derived.base;
    pal.roles = derived.roles;
    syncStage(true);
    renderAllRail();
  });

  document.getElementById("btn-reset-groups")?.addEventListener("click", () => {
    state.groups = createDefaultGroups();
    syncStage(true);
    renderAllRail();
    showToast("Reset all 12 groups to clean separation defaults");
  });

  // Arena Mode Switcher
  document.querySelectorAll("[data-arena-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.arenaMode = btn.dataset.arenaMode;
      document.querySelectorAll("[data-arena-mode]").forEach((b) => b.classList.toggle("forge-btn-active", b === btn));
      document.querySelectorAll("[data-arena]").forEach((sec) => {
        sec.classList.toggle("is-hidden", state.arenaMode !== "all" && sec.dataset.arena !== state.arenaMode);
      });
      syncStage(true);
    });
  });

  // Viewport Width Switcher
  document.querySelectorAll("[data-vp]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.viewport = btn.dataset.vp;
      document.querySelectorAll("[data-vp]").forEach((b) => b.classList.toggle("forge-btn-active", b === btn));
      const vp = document.getElementById("pg-viewport");
      if (vp) vp.className = state.viewport === "full" ? "" : `vp-constrained vp-${state.viewport}`;
      syncStage(true);
    });
  });

  // Inspect Toggle
  document.getElementById("btn-inspect")?.addEventListener("click", () => {
    state.inspect = !state.inspect;
    document.getElementById("btn-inspect")?.classList.toggle("forge-btn-active", state.inspect);
    const out = document.getElementById("pg-inspect-out");
    if (out) out.classList.toggle("is-hidden", !state.inspect);
    if (!state.inspect && inspectedEl) {
      inspectedEl.style.outline = "";
      inspectedEl = null;
    }
  });

  // Click on stage to select group for immediate painting + Hover inspect
  stageEl?.addEventListener("click", (e) => {
    const target = e.target.closest("[data-cf-intent]");
    if (!target) return;
    const gId = target.dataset.cfIntent;
    if (!GROUP_LIST.includes(gId)) return;
    state.selectedGroup = gId;
    renderGroupGrid();
    renderGroupInspector();
    const lbl = document.getElementById("lbl-paint-target");
    if (lbl) lbl.textContent = INTENT_DEFS[gId]?.label || gId;
    showToast(`Selected group: ${INTENT_DEFS[gId]?.label}`);
  });

  stageEl?.addEventListener("mouseover", (e) => {
    if (!state.inspect) return;
    const target = e.target.closest("[data-cf-intent]");
    if (!target || target === inspectedEl) return;
    if (inspectedEl) inspectedEl.style.outline = "";
    inspectedEl = target;
    target.style.outline = "2px dashed var(--accent-color)";
    const rep = target.__cfStageReport;
    const out = document.getElementById("pg-inspect-out");
    if (out && rep) {
      out.textContent = `${rep.intent.toUpperCase()} ${rep.w}×${rep.h} · ${rep.shapeLabel} · ${rep.borderStyle} · Shadow:${rep.shadowId} · Inset:${rep.safeInset.left}px`;
    }
  });

  // Export Actions
  document.getElementById("btn-copy-agent-spec")?.addEventListener("click", async () => {
    const md = buildAgentSpecMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      showToast("Copied Agent Theme Spec to clipboard");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = md;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast("Copied Agent Theme Spec to clipboard");
    }
  });

  document.getElementById("btn-dl-proof-html")?.addEventListener("click", downloadProofHtml);

  syncStage(true);
  renderAllRail();
}
