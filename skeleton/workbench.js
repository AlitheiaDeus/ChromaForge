/**
 * ChromaForge Skeleton Studio — Workbench Controller (ES Module)
 * Manages the Studio drawer (Theme, Shell, Overlays, Tiles, Layout, Export),
 * Forge roll + locks, Shared Tray painting, Edge Style controls, and drag/resize.
 */
import { SHELL_DEFS, OVERLAY_DEFS, TILE_DEFS, createDefaultStudioState } from "./studio-state.js";
import { applyKitToDocument } from "./theme-applier.js";
import { downloadPlayableHtml, copyPlayableHtml, downloadJson } from "./exporter.js";
import {
  loadKit,
  readLocalKit,
  saveKit,
  updateKit,
  subscribeKit,
  tossEdgeToTray,
  removeTrayItem,
} from "../shared/kit-store.js";
import { deriveSemanticRoles, rollForgePalette } from "../shared/color-roles.js";
import { EDGE_STYLES } from "../shared/edge-styles.js";
import { SURFACE_MATERIALS, SHADOW_MATERIALS } from "../shared/material-baker.js";

const studio = createDefaultStudioState();
let activeKit = readLocalKit();
let lastApplied = null;

// UI state for Theme workbench
const themeUi = {
  locks: { colors: false, surface: false, edge: false },
  paintSlot: "surface",
  forgeSeed: Math.floor(Math.random() * 89999) + 10000,
};

function setStudioMode(mode) {
  studio.mode = mode;
  document.body.setAttribute("data-studio-mode", mode);
  document.getElementById("mode-arrange")?.classList.toggle("is-active", mode === "arrange");
  document.getElementById("mode-play")?.classList.toggle("is-active", mode === "play");
  const cornerBtn = document.getElementById("corner-mode-btn");
  if (cornerBtn) cornerBtn.textContent = mode === "arrange" ? "Arrange" : "Play";
}

function toggleStudioMode() {
  setStudioMode(studio.mode === "arrange" ? "play" : "arrange");
}

function toggleWorkbench(open) {
  document.getElementById("wb-drawer")?.classList.toggle("is-collapsed", !open);
}

function switchWbTab(name, btn) {
  document.querySelectorAll(".wb-tab").forEach((b) => b.classList.remove("is-active"));
  if (btn) btn.classList.add("is-active");
  ["theme", "shell", "overlays", "tiles", "layout", "export"].forEach((t) => {
    document.getElementById("wb-tab-" + t)?.classList.toggle("is-hidden", t !== name);
  });
}

function ensureFreeform(tile, idx) {
  const id = tile.dataset.tile;
  if (!studio.freeform[id]) {
    studio.freeform[id] = { x: (idx % 3) * 352, y: Math.floor(idx / 3) * 240, w: 336, h: 224 };
  }
  const f = studio.freeform[id];
  tile.style.left = f.x + "px";
  tile.style.top = f.y + "px";
  tile.style.width = f.w + "px";
  tile.style.height = f.h + "px";
}

function setLayoutMode(mode) {
  studio.layoutMode = mode;
  const cont = document.getElementById("stage-container");
  if (cont) cont.className = mode === "grid" ? "stage-grid" : "stage-freeform";
  document.querySelectorAll(".ui-tile").forEach((tile, idx) => {
    if (mode === "freeform") ensureFreeform(tile, idx);
    else {
      tile.style.left = "";
      tile.style.top = "";
      tile.style.width = "";
      tile.style.height = "";
    }
  });
}

function setVar(name, val, outId) {
  document.documentElement.style.setProperty(name, val);
  const o = document.getElementById(outId);
  if (o) o.textContent = val;
}

function applyPreset(name) {
  Object.keys(studio.shell).forEach((k) => (studio.shell[k] = false));
  Object.keys(studio.overlays).forEach((k) => (studio.overlays[k] = false));
  Object.keys(studio.tiles).forEach((k) => (studio.tiles[k] = false));

  const p = {
    minimal: {
      s: ["header", "sidebar", "footer"],
      o: ["slide-drawer", "modal", "toasts"],
      t: ["buttons", "sliders", "dials", "states"],
    },
    shell: {
      s: ["header", "footer", "sidebar", "flush-dock", "soft-dock", "fade-menu"],
      o: ["slide-drawer", "toasts"],
      t: [],
    },
    controls: {
      s: ["header"],
      o: [],
      t: ["buttons", "toggles", "sliders", "dials", "inputs", "states", "typography"],
    },
    everything: {
      s: Object.keys(studio.shell),
      o: Object.keys(studio.overlays),
      t: Object.keys(studio.tiles),
    },
    blank: { s: [], o: [], t: [] },
  }[name];

  if (!p) return;
  p.s.forEach((k) => (studio.shell[k] = true));
  p.o.forEach((k) => (studio.overlays[k] = true));
  p.t.forEach((k) => (studio.tiles[k] = true));
  syncStage();
  renderWorkbench();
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
      btn.setAttribute("data-action", o.action);
      btn.textContent = o.btn;
      target.appendChild(btn);
    });
  }

  TILE_DEFS.forEach((t, idx) => {
    const el = document.querySelector('.ui-tile[data-tile="' + t.id + '"]');
    if (!el) return;
    el.classList.toggle("is-hidden", !studio.tiles[t.id]);
    el.setAttribute("data-span", studio.spans[t.id] || 1);
    const sb = el.querySelector("[data-span-btn]");
    if (sb) sb.textContent = (studio.spans[t.id] || 1) + "c";
    if (studio.layoutMode === "freeform" && studio.tiles[t.id]) ensureFreeform(el, idx);
  });

  lastApplied = applyKitToDocument(activeKit, studio);
}

async function hitForge() {
  themeUi.forgeSeed = (themeUi.forgeSeed + 137 + Math.floor(Math.random() * 500)) >>> 0;
  const seed = themeUi.forgeSeed;

  await updateKit((kit) => {
    if (!themeUi.locks.colors) {
      const rolled = rollForgePalette(seed, kit.active.palette.name);
      kit.active.palette = rolled;
    }

    if (!themeUi.locks.surface) {
      const roles = kit.active.palette.roles;
      const matPool = SURFACE_MATERIALS;
      const m = matPool[seed % matPool.length];
      const slot = themeUi.paintSlot || "surface";
      kit.active.surfaces[slot] = {
        id: m.id,
        name: m.name,
        patternIdx: 0,
        c1: slot === "canvas" ? roles.bgCanvas : roles.bgSurface,
        c2: roles.accentColor,
        opacity: slot === "canvas" ? 0.45 : 0.34,
        tuning: { seed: seed % 90000 },
      };
    }

    if (!themeUi.locks.edge) {
      const edgeChoice = EDGE_STYLES[(seed >> 2) % EDGE_STYLES.length];
      kit.active.edge = {
        ...kit.active.edge,
        id: edgeChoice.id,
        contour: Number((0.35 + ((seed % 55) / 100)).toFixed(2)),
        seed,
      };
    }
    return kit;
  });
}

function renderThemeTab() {
  const container = document.getElementById("wb-tab-theme");
  if (!container) return;

  const pal = activeKit.active.palette;
  const roles = pal.roles;
  const contrast = lastApplied?.contrast;
  const edge = activeKit.active.edge;
  const slot = themeUi.paintSlot;
  const currentSlotMat = activeKit.active.surfaces[slot];
  const shadowId = activeKit.active.shadow?.id || "none";
  const tray = activeKit.tray;

  container.innerHTML = `
    <!-- Bounce Navigation -->
    <div class="wb-sec">
      <div class="wb-bounce-row">
        <a class="wb-bounce-link" href="chromaforge_palette_studio.html">Palette Studio ↗</a>
        <a class="wb-bounce-link" href="chromaforge_material_studio.html">Material Studio ↗</a>
      </div>
    </div>

    <!-- Forge Roll + Locks -->
    <div class="wb-sec">
      <button id="btn-wb-forge" class="wb-forge-btn" title="Forge new unlocked Colors, Surface & Edge Style (Space)">
        <span>⚡ Forge Theme</span>
        <kbd class="wb-kbd">Space</kbd>
      </button>
      <div class="wb-lock-row">
        <label class="wb-lock-pill ${themeUi.locks.colors ? "is-locked" : ""}">
          <input type="checkbox" data-lock="colors" ${themeUi.locks.colors ? "checked" : ""}> Lock Colors
        </label>
        <label class="wb-lock-pill ${themeUi.locks.surface ? "is-locked" : ""}">
          <input type="checkbox" data-lock="surface" ${themeUi.locks.surface ? "checked" : ""}> Lock Surface
        </label>
        <label class="wb-lock-pill ${themeUi.locks.edge ? "is-locked" : ""}">
          <input type="checkbox" data-lock="edge" ${themeUi.locks.edge ? "checked" : ""}> Lock Edge
        </label>
      </div>
    </div>

    <!-- Active Palette & Contrast -->
    <div class="wb-sec">
      <div class="between">
        <span class="wb-sec-label">Palette: <strong style="color:#f3f4f6;">${pal.name || "Custom"}</strong></span>
        <button id="btn-toggle-base" class="wb-mini-btn">${pal.base === "dark" ? "Dark Base" : "Light Base"}</button>
      </div>
      <div class="wb-swatch-strip">
        ${(pal.swatches || []).slice(0, 8).map((hex) => `
          <button class="wb-swatch" style="background:${hex};" title="Click: set Accent (${hex}) | Shift+Click: set Canvas" data-swatch-hex="${hex}"></button>
        `).join("")}
      </div>
      <div class="wb-contrast-row">
        <span class="wb-badge">Surface/Ink ${contrast ? contrast.surfaceInk.ratio.toFixed(1) + ":1 " + contrast.surfaceInk.grade : "--"}</span>
        <span class="wb-badge">Accent/Ink ${contrast ? contrast.accentInk.ratio.toFixed(1) + ":1 " + contrast.accentInk.grade : "--"}</span>
      </div>
    </div>

    <!-- Surface Material & Shadow Painter -->
    <div class="wb-sec">
      <div class="between">
        <span class="wb-sec-label">Surface Painter</span>
        <button id="btn-clear-slot" class="wb-mini-btn">Clear Slot</button>
      </div>
      <div class="wb-row-tight">
        <select id="sel-paint-slot" class="wb-select" style="flex:1;">
          ${["surface", "canvas", "elevated", "rail", "dock", "overlay"].map((s) => `
            <option value="${s}" ${slot === s ? "selected" : ""}>Slot: ${s.charAt(0).toUpperCase() + s.slice(1)}${activeKit.active.surfaces[s] ? " ●" : ""}</option>
          `).join("")}
        </select>
        <select id="sel-slot-mat" class="wb-select" style="flex:1.3;">
          <option value="none" ${!currentSlotMat ? "selected" : ""}>None (Flat)</option>
          ${SURFACE_MATERIALS.map((m) => `
            <option value="${m.id}" ${currentSlotMat?.id === m.id ? "selected" : ""}>${m.name}</option>
          `).join("")}
        </select>
      </div>
      <div class="wb-col" style="border:none;padding:2px 0;">
        <div class="between"><span class="mono-xs">Texture Strength</span><span id="out-tex-op" class="mono-xs">${Math.round((currentSlotMat?.opacity ?? 0.35) * 100)}%</span></div>
        <input id="rng-tex-op" type="range" min="0.1" max="1" step="0.05" value="${currentSlotMat?.opacity ?? 0.35}" ${!currentSlotMat ? "disabled" : ""}>
      </div>
      <div class="wb-row-tight">
        <span class="mono-xs" style="min-width:52px;">Shadow</span>
        <select id="sel-shadow-mat" class="wb-select" style="flex:1;">
          <option value="none" ${shadowId === "none" ? "selected" : ""}>Default Neutral</option>
          ${SHADOW_MATERIALS.map((s) => `
            <option value="${s.id}" ${shadowId === s.id ? "selected" : ""}>${s.name}</option>
          `).join("")}
        </select>
      </div>
    </div>

    <!-- Holistic Edge Style -->
    <div class="wb-sec">
      <div class="between">
        <span class="wb-sec-label">Edge Style</span>
        <button id="btn-toss-edge" class="wb-mini-btn">+ Tray</button>
      </div>
      <div class="wb-edge-grid">
        ${EDGE_STYLES.map((es) => `
          <button class="wb-edge-btn ${edge.id === es.id ? "is-active" : ""}" data-edge-id="${es.id}" title="${es.description}">${es.label}</button>
        `).join("")}
      </div>
      <div class="wb-col" style="border:none;padding:2px 0;">
        <div class="between"><span class="mono-xs">Contour / Glow</span><span id="out-edge-contour" class="mono-xs">${Math.round((edge.contour ?? 0.5) * 100)}%</span></div>
        <input id="rng-edge-contour" type="range" min="0" max="1" step="0.05" value="${edge.contour ?? 0.5}">
      </div>
      <div class="wb-lock-row" style="grid-template-columns:repeat(4,1fr);">
        ${["tiles", "buttons", "overlays", "docks"].map((tk) => `
          <label class="wb-mini-check">
            <input type="checkbox" data-edge-target="${tk}" ${edge.targets?.[tk] ? "checked" : ""}> ${tk.slice(0, 1).toUpperCase() + tk.slice(1)}
          </label>
        `).join("")}
      </div>
    </div>

    <!-- Shared ChromaForge Tray -->
    <div class="wb-sec">
      <div class="between">
        <span class="wb-sec-label">Shared Tray</span>
        <span class="mono-xs">Click to paint</span>
      </div>
      ${tray.palettes.length ? `
        <div class="wb-tray-sub">Palettes</div>
        <div class="wb-tray-list">
          ${tray.palettes.map((tp, idx) => `
            <div class="wb-tray-chip" data-tray-palette="${idx}" title="Apply ${tp.name}">
              <span class="wb-mini-dots">${tp.swatches.slice(0, 4).map((c) => `<i style="background:${c};"></i>`).join("")}</span>
              <span class="wb-tray-name">${tp.name}</span>
              <button class="wb-tray-del" data-del-kind="palettes" data-del-idx="${idx}" title="Remove">×</button>
            </div>
          `).join("")}
        </div>
      ` : ""}
      <div class="wb-tray-sub">Colors (Click: Accent · Shift: Canvas)</div>
      <div class="wb-swatch-strip">
        ${(tray.colors || []).map((hex, idx) => `
          <button class="wb-swatch" style="background:${hex};" data-tray-color="${hex}" title="${hex} (Alt+Click to remove)" data-color-idx="${idx}"></button>
        `).join("")}
      </div>
      ${tray.materials.length ? `
        <div class="wb-tray-sub">Materials → paint to [${slot}]</div>
        <div class="wb-tray-list">
          ${tray.materials.map((tm, idx) => `
            <div class="wb-tray-chip" data-tray-mat="${idx}" title="Paint ${tm.name} into ${slot}">
              <span class="wb-mini-dots"><i style="background:${tm.c1};"></i><i style="background:${tm.c2};"></i></span>
              <span class="wb-tray-name">${tm.name}</span>
              <button class="wb-tray-del" data-del-kind="materials" data-del-idx="${idx}" title="Remove">×</button>
            </div>
          `).join("")}
        </div>
      ` : `<div class="mono-xs" style="opacity:0.75;">No tray materials yet — toss some from Material Studio.</div>`}
      ${tray.edges.length ? `
        <div class="wb-tray-sub">Edge Styles</div>
        <div class="wb-tray-list">
          ${tray.edges.map((te, idx) => `
            <div class="wb-tray-chip" data-tray-edge="${idx}" title="Apply ${te.label}">
              <span class="wb-tray-name">${te.label} (${Math.round(te.contour * 100)}%)</span>
              <button class="wb-tray-del" data-del-kind="edges" data-del-idx="${idx}" title="Remove">×</button>
            </div>
          `).join("")}
        </div>
      ` : ""}
    </div>
  `;

  // Bind Theme Tab Listeners
  container.querySelector("#btn-wb-forge")?.addEventListener("click", hitForge);

  container.querySelectorAll("[data-lock]").forEach((cb) => {
    cb.addEventListener("change", () => {
      themeUi.locks[cb.dataset.lock] = cb.checked;
      renderThemeTab();
    });
  });

  container.querySelector("#btn-toggle-base")?.addEventListener("click", () => {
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

  const paintColor = (hex, isCanvas) => {
    updateKit((kit) => {
      const swatches = [...(kit.active.palette.swatches || [])];
      if (!swatches.includes(hex)) swatches.unshift(hex);
      const roles = { ...kit.active.palette.roles };
      if (isCanvas) {
        const derived = deriveSemanticRoles([hex, ...swatches], kit.active.palette.base);
        kit.active.palette = { ...kit.active.palette, swatches: derived.swatches, roles: derived.roles };
      } else {
        roles.accentColor = hex;
        const rederived = deriveSemanticRoles(swatches, kit.active.palette.base);
        roles.accentInk = rederived.roles.accentInk;
        kit.active.palette = { ...kit.active.palette, swatches, roles };
      }
      return kit;
    });
  };

  container.querySelectorAll("[data-swatch-hex]").forEach((btn) => {
    btn.addEventListener("click", (e) => paintColor(btn.dataset.swatchHex, e.shiftKey));
  });

  container.querySelectorAll("[data-tray-color]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      if (e.altKey) {
        removeTrayItem("colors", Number(btn.dataset.colorIdx));
        return;
      }
      paintColor(btn.dataset.trayColor, e.shiftKey);
    });
  });

  container.querySelector("#sel-paint-slot")?.addEventListener("change", (e) => {
    themeUi.paintSlot = e.target.value;
    renderThemeTab();
  });

  container.querySelector("#sel-slot-mat")?.addEventListener("change", (e) => {
    const id = e.target.value;
    const s = themeUi.paintSlot;
    updateKit((kit) => {
      if (id === "none") {
        kit.active.surfaces[s] = null;
      } else {
        const mat = SURFACE_MATERIALS.find((m) => m.id === id);
        const roles = kit.active.palette.roles;
        kit.active.surfaces[s] = {
          id,
          name: mat?.name || id,
          patternIdx: 0,
          c1: s === "canvas" ? roles.bgCanvas : roles.bgSurface,
          c2: roles.accentColor,
          opacity: s === "canvas" ? 0.45 : 0.35,
          tuning: { seed: themeUi.forgeSeed % 90000 },
        };
      }
      return kit;
    });
  });

  container.querySelector("#btn-clear-slot")?.addEventListener("click", () => {
    const s = themeUi.paintSlot;
    updateKit((kit) => {
      kit.active.surfaces[s] = null;
      return kit;
    });
  });

  container.querySelector("#rng-tex-op")?.addEventListener("input", (e) => {
    const val = Number(e.target.value);
    const out = container.querySelector("#out-tex-op");
    if (out) out.textContent = `${Math.round(val * 100)}%`;
    const s = themeUi.paintSlot;
    if (activeKit.active.surfaces[s]) {
      activeKit.active.surfaces[s].opacity = val;
      lastApplied = applyKitToDocument(activeKit, studio);
    }
  });
  container.querySelector("#rng-tex-op")?.addEventListener("change", (e) => {
    const val = Number(e.target.value);
    const s = themeUi.paintSlot;
    updateKit((kit) => {
      if (kit.active.surfaces[s]) kit.active.surfaces[s].opacity = val;
      return kit;
    });
  });

  container.querySelector("#sel-shadow-mat")?.addEventListener("change", (e) => {
    const id = e.target.value;
    updateKit((kit) => {
      kit.active.shadow = { id };
      return kit;
    });
  });

  container.querySelectorAll("[data-edge-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.edgeId;
      updateKit((kit) => {
        kit.active.edge = { ...kit.active.edge, id };
        return kit;
      });
    });
  });

  container.querySelector("#rng-edge-contour")?.addEventListener("input", (e) => {
    const val = Number(e.target.value);
    const out = container.querySelector("#out-edge-contour");
    if (out) out.textContent = `${Math.round(val * 100)}%`;
    activeKit.active.edge.contour = val;
    lastApplied = applyKitToDocument(activeKit, studio);
  });
  container.querySelector("#rng-edge-contour")?.addEventListener("change", (e) => {
    const val = Number(e.target.value);
    updateKit((kit) => {
      kit.active.edge.contour = val;
      return kit;
    });
  });

  container.querySelectorAll("[data-edge-target]").forEach((cb) => {
    cb.addEventListener("change", () => {
      const tk = cb.dataset.edgeTarget;
      updateKit((kit) => {
        kit.active.edge.targets = { ...(kit.active.edge.targets || {}), [tk]: cb.checked };
        return kit;
      });
    });
  });

  container.querySelector("#btn-toss-edge")?.addEventListener("click", () => {
    const cur = activeKit.active.edge;
    const def = EDGE_STYLES.find((e) => e.id === cur.id);
    tossEdgeToTray({
      id: cur.id,
      label: def?.label || cur.id,
      contour: cur.contour,
      seed: cur.seed,
      targets: cur.targets,
    });
  });

  container.querySelectorAll("[data-tray-palette]").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-del-kind]")) return;
      const tp = tray.palettes[Number(el.dataset.trayPalette)];
      if (!tp) return;
      const derived = deriveSemanticRoles(tp.swatches, tp.base || "auto");
      updateKit((kit) => {
        kit.active.palette = {
          name: tp.name,
          base: derived.base,
          swatches: derived.swatches,
          roles: derived.roles,
        };
        return kit;
      });
    });
  });

  container.querySelectorAll("[data-tray-mat]").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-del-kind]")) return;
      const tm = tray.materials[Number(el.dataset.trayMat)];
      if (!tm) return;
      const s = themeUi.paintSlot;
      updateKit((kit) => {
        kit.active.surfaces[s] = {
          id: tm.id,
          name: tm.name,
          patternIdx: tm.patternIdx ?? 0,
          c1: tm.c1,
          c2: tm.c2,
          opacity: typeof tm.opacity === "number" ? tm.opacity : 0.45,
          tuning: tm.tuning || {},
        };
        return kit;
      });
    });
  });

  container.querySelectorAll("[data-tray-edge]").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-del-kind]")) return;
      const te = tray.edges[Number(el.dataset.trayEdge)];
      if (!te) return;
      updateKit((kit) => {
        kit.active.edge = {
          id: te.id,
          contour: te.contour,
          seed: te.seed ?? 42,
          targets: te.targets || kit.active.edge.targets,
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

function renderWorkbench() {
  renderThemeTab();

  // Tab: Shell
  const sh = document.getElementById("wb-tab-shell");
  if (sh) {
    sh.innerHTML = "";
    SHELL_DEFS.forEach((s) => {
      const row = document.createElement("div");
      row.className = "wb-row";
      const lbl = document.createElement("label");
      lbl.style.cssText = "display:flex;align-items:center;gap:8px;cursor:pointer;";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = !!studio.shell[s.id];
      cb.onchange = () => {
        studio.shell[s.id] = cb.checked;
        syncStage();
      };
      lbl.append(cb, document.createTextNode(s.label));
      row.appendChild(lbl);

      if (s.sticky) {
        const st = document.createElement("label");
        st.style.cssText = "font-size:11px;display:flex;align-items:center;gap:4px;color:#9ca3af;";
        const scb = document.createElement("input");
        scb.type = "checkbox";
        scb.checked = studio.stickyHeader;
        scb.onchange = () => {
          studio.stickyHeader = scb.checked;
          syncStage();
        };
        st.append(scb, document.createTextNode("Sticky"));
        row.appendChild(st);
      }
      if (s.edges || s.corners) {
        const sel = document.createElement("select");
        sel.className = "wb-select";
        (s.edges || s.corners).forEach((opt) => {
          const o = document.createElement("option");
          o.value = opt;
          o.textContent = opt;
          if (studio.shellPos[s.id] === opt) o.selected = true;
          sel.appendChild(o);
        });
        sel.onchange = () => {
          studio.shellPos[s.id] = sel.value;
          syncStage();
        };
        row.appendChild(sel);
      }
      sh.appendChild(row);
    });
  }

  // Tab: Overlays
  const ov = document.getElementById("wb-tab-overlays");
  if (ov) {
    ov.innerHTML = "";
    OVERLAY_DEFS.forEach((o) => {
      const row = document.createElement("div");
      row.className = "wb-row";
      const lbl = document.createElement("label");
      lbl.style.cssText = "display:flex;align-items:center;gap:8px;cursor:pointer;";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = !!studio.overlays[o.id];
      cb.onchange = () => {
        studio.overlays[o.id] = cb.checked;
        syncStage();
      };
      lbl.append(cb, document.createTextNode(o.label));
      row.appendChild(lbl);

      if (o.edges || o.corners) {
        const sel = document.createElement("select");
        sel.className = "wb-select";
        (o.edges || o.corners).forEach((opt) => {
          const op = document.createElement("option");
          op.value = opt;
          op.textContent = opt;
          if (studio.overlayPos[o.id] === opt) op.selected = true;
          sel.appendChild(op);
        });
        sel.onchange = () => {
          studio.overlayPos[o.id] = sel.value;
          syncStage();
        };
        row.appendChild(sel);
      }
      ov.appendChild(row);
    });
  }

  // Tab: Tiles
  const tl = document.getElementById("wb-tab-tiles");
  if (tl) {
    tl.innerHTML = "";
    TILE_DEFS.forEach((t) => {
      const row = document.createElement("div");
      row.className = "wb-row";
      const lbl = document.createElement("label");
      lbl.style.cssText = "display:flex;align-items:center;gap:8px;cursor:pointer;";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = !!studio.tiles[t.id];
      cb.onchange = () => {
        studio.tiles[t.id] = cb.checked;
        syncStage();
      };
      lbl.append(cb, document.createTextNode(t.label));
      row.appendChild(lbl);
      tl.appendChild(row);
    });
  }

  // Tab: Layout
  const ly = document.getElementById("wb-tab-layout");
  if (ly) {
    ly.innerHTML = `
      <div class="wb-col">
        <span class="mono-xs">Presets</span>
        <div class="row" style="gap:4px;">
          <button class="wb-select" onclick="applyPreset('minimal')">Minimal</button>
          <button class="wb-select" onclick="applyPreset('shell')">Shell</button>
          <button class="wb-select" onclick="applyPreset('controls')">Controls</button>
          <button class="wb-select" onclick="applyPreset('everything')">Everything</button>
          <button class="wb-select" onclick="applyPreset('blank')">Blank</button>
        </div>
      </div>
      <div class="wb-row">
        <span>Stage Mode</span>
        <select class="wb-select" onchange="setLayoutMode(this.value)">
          <option value="grid" ${studio.layoutMode === "grid" ? "selected" : ""}>Grid</option>
          <option value="freeform" ${studio.layoutMode === "freeform" ? "selected" : ""}>Freeform</option>
        </select>
      </div>
      <div class="wb-row">
        <span>Snap 16px</span>
        <input type="checkbox" ${studio.snap ? "checked" : ""} onchange="studio.snap=this.checked">
      </div>
      <div class="wb-col">
        <div class="between"><span>Radius</span><span id="out-rad" class="mono-xs">6px</span></div>
        <input type="range" min="0" max="16" value="6" oninput="setVar('--radius-md', this.value+'px', 'out-rad')">
      </div>
      <div class="wb-col">
        <div class="between"><span>Border</span><span id="out-bw" class="mono-xs">1px</span></div>
        <input type="range" min="0" max="3" value="1" oninput="setVar('--border-w', this.value+'px', 'out-bw')">
      </div>
      <div class="wb-col">
        <div class="between"><span>Dock Offset</span><span id="out-gap" class="mono-xs">14px</span></div>
        <input type="range" min="4" max="36" value="14" oninput="setVar('--dock-gap', this.value+'px', 'out-gap')">
      </div>
      <div class="wb-col">
        <div class="between"><span>Spacing</span><span id="out-sp" class="mono-xs">1</span></div>
        <input type="range" min="0.75" max="1.5" step="0.05" value="1" oninput="setVar('--space-scale', this.value, 'out-sp')">
      </div>
    `;
  }
}

function bindTileInteractions() {
  document.querySelectorAll(".ui-tile").forEach((tile, idx) => {
    const id = tile.dataset.tile;
    const spanBtn = tile.querySelector("[data-span-btn]");
    if (spanBtn) {
      spanBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        studio.spans[id] = ((studio.spans[id] || 1) % 3) + 1;
        syncStage();
      });
    }

    const grip = tile.querySelector(".tile-grip");
    if (grip) {
      grip.addEventListener("pointerdown", (e) => {
        if (studio.mode !== "arrange") return;
        e.preventDefault();
        e.stopPropagation();
        grip.setPointerCapture(e.pointerId);

        if (studio.layoutMode === "freeform") {
          ensureFreeform(tile, idx);
          const sx = e.clientX;
          const sy = e.clientY;
          const ox = studio.freeform[id].x;
          const oy = studio.freeform[id].y;
          const onMove = (ev) => {
            let nx = Math.max(0, ox + ev.clientX - sx);
            let ny = Math.max(0, oy + ev.clientY - sy);
            if (studio.snap) {
              nx = Math.round(nx / 16) * 16;
              ny = Math.round(ny / 16) * 16;
            }
            studio.freeform[id].x = nx;
            studio.freeform[id].y = ny;
            tile.style.left = nx + "px";
            tile.style.top = ny + "px";
          };
          const onUp = () => {
            grip.removeEventListener("pointermove", onMove);
            grip.removeEventListener("pointerup", onUp);
          };
          grip.addEventListener("pointermove", onMove);
          grip.addEventListener("pointerup", onUp);
        } else {
          tile.classList.add("is-dragging");
          const cont = document.getElementById("stage-container");
          const onMove = (ev) => {
            const target = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".ui-tile");
            if (target && target !== tile && target.parentElement === cont) {
              const all = [...cont.children];
              if (all.indexOf(tile) < all.indexOf(target)) cont.insertBefore(tile, target.nextSibling);
              else cont.insertBefore(tile, target);
            }
          };
          const onUp = () => {
            tile.classList.remove("is-dragging");
            grip.removeEventListener("pointermove", onMove);
            grip.removeEventListener("pointerup", onUp);
          };
          grip.addEventListener("pointermove", onMove);
          grip.addEventListener("pointerup", onUp);
        }
      });
    }

    const resize = tile.querySelector(".tile-resize-handle");
    if (resize) {
      resize.addEventListener("pointerdown", (e) => {
        if (studio.mode !== "arrange" || studio.layoutMode !== "freeform") return;
        e.preventDefault();
        e.stopPropagation();
        resize.setPointerCapture(e.pointerId);
        const sx = e.clientX;
        const sy = e.clientY;
        const ow = studio.freeform[id].w;
        const oh = studio.freeform[id].h;
        const onMove = (ev) => {
          let nw = Math.max(220, ow + ev.clientX - sx);
          let nh = Math.max(140, oh + ev.clientY - sy);
          if (studio.snap) {
            nw = Math.round(nw / 16) * 16;
            nh = Math.round(nh / 16) * 16;
          }
          studio.freeform[id].w = nw;
          studio.freeform[id].h = nh;
          tile.style.width = nw + "px";
          tile.style.height = nh + "px";
        };
        const onUp = () => {
          resize.removeEventListener("pointermove", onMove);
          resize.removeEventListener("pointerup", onUp);
        };
        resize.addEventListener("pointermove", onMove);
        resize.addEventListener("pointerup", onUp);
      });
    }
  });
}

function loadJson(e) {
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
      setLayoutMode(studio.layoutMode || "grid");
      syncStage();
      renderWorkbench();
    } catch {
      const st = document.getElementById("export-status");
      if (st) st.textContent = "Invalid JSON file.";
    }
  };
  r.readAsText(f);
}

// Expose inline HTML handlers cleanly on window
Object.assign(window, {
  studio,
  setStudioMode,
  toggleStudioMode,
  toggleWorkbench,
  switchWbTab,
  setVar,
  applyPreset,
  setLayoutMode,
  loadJson,
  downloadPlayableHtml: () => downloadPlayableHtml(studio, activeKit, lastApplied),
  copyPlayableHtml: async () => {
    await copyPlayableHtml(studio, activeKit, lastApplied);
    const st = document.getElementById("export-status");
    if (st) {
      st.textContent = "Copied mapping template HTML to clipboard.";
      setTimeout(() => {
        st.textContent = "";
      }, 2500);
    }
  },
  downloadJson: () => downloadJson(studio, activeKit),
});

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

// Live kit sync across tabs & boot
subscribeKit((nextKit) => {
  activeKit = nextKit;
  syncStage();
  renderThemeTab();
});

export async function bootSkeletonWorkbench() {
  bindTileInteractions();
  activeKit = await loadKit();
  syncStage();
  renderWorkbench();
}
