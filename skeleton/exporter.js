/**
 * ChromaForge Skeleton Studio — AI-Agent Visual Mapping Template Exporter
 * Produces a standalone, offline-playable HTML file + embedded #chromaforge-mapping-spec
 * with explicit instructions warning AI agents that the layout is a dummy proofing bench.
 */
import { computeContrastSummary } from "./theme-applier.js";

function buildTokensBlock(baseCssText, appliedVars) {
  if (!appliedVars || !Object.keys(appliedVars).length) {
    return baseCssText;
  }
  const lines = Object.entries(appliedVars).map(([k, v]) => `      ${k}: ${v};`);
  return `    :root {\n${lines.join("\n")}\n    }`;
}

export function buildPlayableHtml(studio, kit, applied) {
  const clone = document.getElementById("stage-shell").cloneNode(true);

  // Strip Arrange-only handles
  clone.querySelectorAll(".arrange-only").forEach((el) => el.remove());

  // Strip disabled Shell regions
  Object.entries(studio.shell).forEach(([id, enabled]) => {
    if (!enabled) clone.querySelector("#shell-" + id)?.remove();
  });

  // Strip disabled Overlays and their aux elements
  Object.entries(studio.overlays).forEach(([id, enabled]) => {
    if (!enabled) {
      clone.querySelector("#ov-" + id)?.remove();
      clone.querySelectorAll('[data-overlay-aux="' + id + '"]').forEach((el) => el.remove());
    }
  });

  // Strip disabled Tiles
  Object.entries(studio.tiles).forEach(([id, enabled]) => {
    if (!enabled) clone.querySelector('.ui-tile[data-tile="' + id + '"]')?.remove();
  });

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
    schema: "chromaforge-visual-mapping/v1",
    layoutIsDummyReference: true,
    agentInstructions: [
      "THIS LAYOUT IS A DUMMY PROOFING BENCH — DO NOT REPLICATE THIS GRID OR DEMO CONTROLS AS THE TARGET APP LAYOUT.",
      "Extract #theme-tokens (color roles, radii, border widths, baked --tex-* data URIs, --shape-* clip-paths, shadows) and #theme-surfaces.",
      "Map surface roles (canvas, surface, elevated, rail, dock, overlay) and Edge Style onto the target application's actual architecture.",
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
    surfaces: kit?.active?.surfaces || {},
    shadow: kit?.active?.shadow || { id: "none" },
    edgeStyle: kit?.active?.edge || { id: "clean-default" },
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
