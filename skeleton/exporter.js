/**
 * ChromaForge Skeleton Studio — AI-Agent Visual Mapping Template Exporter
 * Produces a standalone, offline-playable HTML file + embedded #chromaforge-mapping-spec
 * with explicit instructions warning AI agents that the layout is a dummy proofing bench.
 */
import { computeContrastSummary } from "./theme-applier.js";

export function formatCssTokensBlock(appliedVars, includeDataUrls = true) {
  if (!appliedVars || !Object.keys(appliedVars).length) {
    return ":root {\n  /* No active overrides */\n}";
  }
  const lines = Object.entries(appliedVars).map(([k, v]) => {
    if (!includeDataUrls && typeof v === "string" && v.startsWith('url("data:')) {
      return `  ${k}: /* baked texture data-URI (${v.length} chars) */;`;
    }
    return `  ${k}: ${v};`;
  });
  return `:root {\n${lines.join("\n")}\n}`;
}

function buildTokensBlock(baseCssText, appliedVars) {
  if (!appliedVars || !Object.keys(appliedVars).length) {
    return baseCssText;
  }
  const lines = Object.entries(appliedVars).map(([k, v]) => `      ${k}: ${v};`);
  return `    :root {\n${lines.join("\n")}\n    }`;
}

export function buildPlayableHtml(studio, kit, applied) {
  const liveShell = document.getElementById("stage-shell");
  const clone = liveShell.cloneNode(true);

  // Snapshot live whole-space Surface & Shadow canvases into non-tiling inline <img> layers
  const liveCanvases = liveShell.querySelectorAll("canvas.cf-canvas-bg, canvas.cf-surface-canvas, canvas.cf-shadow-canvas");
  const cloneCanvases = clone.querySelectorAll("canvas.cf-canvas-bg, canvas.cf-surface-canvas, canvas.cf-shadow-canvas");
  liveCanvases.forEach((srcCanvas, idx) => {
    const dst = cloneCanvases[idx];
    if (!dst || srcCanvas.width < 2 || srcCanvas.height < 2) return;
    try {
      const img = document.createElement("img");
      img.className = srcCanvas.className;
      img.src = srcCanvas.toDataURL("image/png");
      img.alt = "";
      img.setAttribute("aria-hidden", "true");
      dst.replaceWith(img);
    } catch {}
  });

  // Strip Arrange-only handles and inspect/stress artifacts
  clone.querySelectorAll(".arrange-only").forEach((el) => el.remove());
  clone.querySelectorAll("[data-inspect-highlight]").forEach((el) => el.removeAttribute("data-inspect-highlight"));
  clone.removeAttribute("data-stress-state");

  // Strip disabled Shell regions
  Object.entries(studio.shell || {}).forEach(([id, enabled]) => {
    if (!enabled) clone.querySelector("#shell-" + id)?.remove();
  });

  // Strip disabled Overlays and their aux elements
  Object.entries(studio.overlays || {}).forEach(([id, enabled]) => {
    if (!enabled) {
      clone.querySelector("#ov-" + id)?.remove();
      clone.querySelectorAll('[data-overlay-aux="' + id + '"]').forEach((el) => el.remove());
    }
  });

  // Backwards-compatible tile stripping if legacy snapshot contains studio.tiles
  if (studio.tiles && typeof studio.tiles === "object") {
    Object.entries(studio.tiles).forEach(([id, enabled]) => {
      if (!enabled) clone.querySelector('.ui-tile[data-tile="' + id + '"]')?.remove();
    });
  }

  const baseTokensCss = document.getElementById("theme-tokens").textContent;
  const tokensCss = buildTokensBlock(baseTokensCss, applied?.vars);
  const surfacesCss = document.getElementById("theme-surfaces").textContent;
  const layoutCss = document.getElementById("layout-core").textContent;
  const runtimeJs = document.getElementById("ui-runtime").textContent;

  const palette = kit?.active?.palette || {};
  const contrast = computeContrastSummary(palette.roles || {
    bgCanvas: "#f3f4f6",
    bgSurface: "#ffffff",
    inkPrimary: "#1f2937",
    accentColor: "#374151",
    accentInk: "#ffffff",
  });

  const mappingSpec = {
    schema: "chromaforge-visual-mapping/v2",
    nonTilingTextures: true,
    shapeDrivenRendering: true,
    synthesisOrder: [
      "1. Intent (canvas, panel, button, overlay, dock, rail, header, chip)",
      "2. Size + Shape (aspect-invariant pixel contour per intent)",
      "3. Material Edge Effects + Whole-Space Non-Tiling Texture",
      "4. Shape-Following Vector Border + Exterior Transparency Shadow",
      "5. Safe Inscribed Content Inset",
    ],
    layoutIsDummyReference: true,
    agentInstructions: [
      "THIS LAYOUT IS A DUMMY PROOFING BENCH — DO NOT REPLICATE THIS GRID OR DEMO CONTROLS AS THE TARGET APP LAYOUT.",
      "Render material textures as whole non-tiling surfaces matched to each element's live size and closed contour.",
      "Follow the 5-stage order: Intent -> Size/Shape -> Material Edge + Whole Texture -> Border + Exterior Shadow -> Content Safe Inset.",
      "Preserve the verified WCAG contrast pairings between bgCanvas/bgSurface/accentColor and inkPrimary/accentInk.",
    ],
    palette: {
      name: palette.name || "Custom",
      base: palette.base || studio.base,
      swatches: palette.swatches || [],
      roles: palette.roles || {},
      wcagContrast: {
        surfaceToInk: Number(contrast.surfaceInk.ratio.toFixed(2)),
        canvasToInk: Number(contrast.canvasInk.ratio.toFixed(2)),
        accentToInk: Number(contrast.accentInk.ratio.toFixed(2)),
      },
    },
    shapes: kit?.active?.shapes || {},
    materialEdges: kit?.active?.materialEdges || { enabled: true, intensity: 0.65 },
    surfaces: kit?.active?.surfaces || {},
    border: kit?.active?.border || { style: "thin", width: 1.25 },
    shadow: kit?.active?.shadow || { id: "soft-elevation", elevation: 0.55 },
    content: kit?.active?.content || { extraInset: 0 },
  };

  const edgeId = kit?.active?.edge?.id || "clean-default";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ChromaForge Mapping Template — ${palette.name || "Theme"}</title>
  <!-- =========================================================================
       CHROMAFORGE VISUAL MAPPING TEMPLATE — INSTRUCTIONS FOR AI AGENTS
       =========================================================================
       IMPORTANT: THIS LAYOUT IS A DUMMY PROOFING BENCH, NOT THE FINAL APP LAYOUT.
       - DO NOT copy this dummy grid of demo tiles, sample widgets, or
         workbench shell arrangement as the target application's layout.
       - DO extract and faithfully apply:
         1. #theme-tokens   (semantic colors, radii, baked textures, edge clip-paths)
         2. #theme-surfaces (surface slot mapping, bevels, shadows, component states)
         3. #chromaforge-mapping-spec (machine-readable palette, material & edge spec)
       - Map these visual tokens (canvas, surface, elevated, rail, dock, overlay)
         onto the target application's real information architecture.
       ========================================================================= -->
  <style id="theme-tokens">
${tokensCss}
  </style>
  <style id="theme-surfaces">
${surfacesCss}
  </style>
  <style id="layout-core">
${layoutCss}
  </style>
</head>
<body data-base="${palette.base || studio.base}" data-edge-style="${edgeId}">
${clone.outerHTML}
  <script type="application/json" id="chromaforge-mapping-spec">
${JSON.stringify(mappingSpec, null, 2)}
  <\/script>
  <script id="ui-runtime">
${runtimeJs}
  <\/script>
</body>
</html>`;
}

export function downloadPlayableHtml(studio, kit, applied) {
  const html = buildPlayableHtml(studio, kit, applied);
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "chromaforge-mapping-template.html";
  a.click();
  URL.revokeObjectURL(url);
}

export async function copyPlayableHtml(studio, kit, applied) {
  const html = buildPlayableHtml(studio, kit, applied);
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(html);
      return true;
    } catch {}
  }
  const ta = document.createElement("textarea");
  ta.value = html;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  ta.remove();
  return true;
}

export function downloadJson(studio, kit) {
  const payload = {
    schema: "chromaforge-skeleton-snapshot/v1",
    studio,
    kit,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "chromaforge-skeleton-kit.json";
  a.click();
  URL.revokeObjectURL(url);
}
