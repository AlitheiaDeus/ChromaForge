/**
 * ChromaForge Holistic Edge Style System
 * Unifies geometry (clip-path), border treatment, radii, and edge lighting/glow
 * across tiles, buttons, overlays, and docks. Pure CSS output — exports cleanly.
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ptsToPoly(pts) {
  return `polygon(${pts
    .map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`)
    .join(", ")})`;
}

function buildChamferPolyPx(chamferPx) {
  const c = clamp(chamferPx, 3, 28).toFixed(1);
  return `polygon(${c}px 0px, calc(100% - ${c}px) 0px, 100% ${c}px, 100% calc(100% - ${c}px), calc(100% - ${c}px) 100%, ${c}px 100%, 0px calc(100% - ${c}px), 0px ${c}px)`;
}

function buildNotchedPolyPx(notchPx) {
  const c = clamp(notchPx, 4, 32).toFixed(1);
  return `polygon(0px 0px, calc(100% - ${c}px) 0px, 100% ${c}px, 100% 100%, ${c}px 100%, 0px calc(100% - ${c}px))`;
}

function buildHarmonicPoly(contour, seed) {
  const rng = mulberry32(seed);
  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const amp = 0.004 + contour * 0.012;
  const n = 3.6 + contour * 4.2;
  const exp = 2 / n;
  const samples = 56;
  const pts = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const bx = Math.sign(c) * Math.pow(Math.abs(c), exp);
    const by = Math.sign(s) * Math.pow(Math.abs(s), exp);
    const wave = amp * (Math.sin(t * 4 + p1) * 0.65 + Math.cos(t * 7 + p2) * 0.35);
    pts.push([
      clamp(0.5 + bx * (0.5 - amp) + c * wave, 0, 1),
      clamp(0.5 + by * (0.5 - amp) + s * wave, 0, 1),
    ]);
  }
  return ptsToPoly(pts);
}

function buildCrumblePoly(contour, seed) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const amp = 0.003 + contour * 0.014;
  const steps = 14;
  const pts = [];
  const jitter = () => rng() * amp;

  // Top edge (left -> right)
  for (let i = 0; i <= steps; i++) {
    const x = i / steps;
    const edgeMask = i === 0 || i === steps ? amp * 0.7 : jitter();
    pts.push([clamp(x, 0, 1), clamp(edgeMask, 0, 0.04)]);
  }
  // Right edge (top -> bottom)
  for (let i = 1; i <= steps; i++) {
    const y = i / steps;
    const edgeMask = i === steps ? amp * 0.7 : jitter();
    pts.push([clamp(1 - edgeMask, 0.96, 1), clamp(y, 0, 1)]);
  }
  // Bottom edge (right -> left)
  for (let i = 1; i <= steps; i++) {
    const x = 1 - i / steps;
    const edgeMask = i === steps ? amp * 0.7 : jitter();
    pts.push([clamp(x, 0, 1), clamp(1 - edgeMask, 0.96, 1)]);
  }
  // Left edge (bottom -> top)
  for (let i = 1; i < steps; i++) {
    const y = 1 - i / steps;
    pts.push([clamp(jitter(), 0, 0.04), clamp(y, 0, 1)]);
  }
  return ptsToPoly(pts);
}

export const EDGE_STYLES = [
  {
    id: "clean-default",
    label: "Clean Default",
    description: "Crisp 1px borders and balanced architectural radii.",
  },
  {
    id: "frameless-oval",
    label: "Frameless Oval",
    description: "Borderless soft pills & generous rounded cards with zero hard outlines.",
  },
  {
    id: "chiseled-bevel",
    label: "Chiseled Bevel",
    description: "Chamfered 45° corners with top-lit bevel highlights and carved depth.",
  },
  {
    id: "edge-crumbling",
    label: "Edge Crumbling",
    description: "Organic deckled/weathered perimeter erosion for paper, stone, and mineral surfaces.",
  },
  {
    id: "sleek-neon",
    label: "Sleek Neon",
    description: "Razor-crisp accent-lit borders with controlled inner & outer luminous edge.",
  },
  {
    id: "harmonic-cut",
    label: "Harmonic Cut",
    description: "Continuous superelliptical wave contour inspired by organic ceramics.",
  },
  {
    id: "notched-tab",
    label: "Notched Tab",
    description: "Asymmetrical corner-cut industrial housing for instrument panels.",
  },
];

/**
 * Compute CSS variable values for a given Edge Style configuration.
 */
export function computeEdgeStyleCss(styleId = "clean-default", contour = 0.5, seed = 42, targets = null) {
  const c = clamp(Number(contour ?? 0.5), 0, 1);
  const t = {
    tiles: targets?.tiles !== false,
    buttons: targets?.buttons !== false,
    overlays: targets?.overlays !== false,
    docks: !!targets?.docks,
  };

  let tileClip = "none";
  let btnClip = "none";
  let overlayClip = "none";
  let dockClip = "none";
  let tileClipInner = "none";
  let btnClipInner = "none";
  let overlayClipInner = "none";
  let dockClipInner = "none";
  let radiusSm = "4px";
  let radiusMd = "6px";
  let radiusLg = "8px";
  let borderW = "1px";
  let edgeShadow = "none";
  let bevelLight = "transparent";
  let bevelDark = "transparent";
  let accentGlow = "none";

  switch (styleId) {
    case "frameless-oval": {
      borderW = "0px";
      radiusSm = `${Math.round(10 + c * 10)}px`;
      radiusMd = `${Math.round(14 + c * 14)}px`;
      radiusLg = `${Math.round(20 + c * 16)}px`;
      edgeShadow = `0 2px ${Math.round(8 + c * 10)}px rgba(0, 0, 0, 0.08)`;
      break;
    }
    case "chiseled-bevel": {
      const chamferPx = 6 + c * 11;
      const btnChamferPx = 4 + c * 5.5;
      const ovChamferPx = chamferPx * 0.85;
      tileClip = t.tiles ? buildChamferPolyPx(chamferPx) : "none";
      btnClip = t.buttons ? buildChamferPolyPx(btnChamferPx) : "none";
      overlayClip = t.overlays ? buildChamferPolyPx(ovChamferPx) : "none";
      dockClip = t.docks ? buildChamferPolyPx(chamferPx) : "none";
      tileClipInner = t.tiles ? buildChamferPolyPx(chamferPx - 0.586) : "none";
      btnClipInner = t.buttons ? buildChamferPolyPx(btnChamferPx - 0.586) : "none";
      overlayClipInner = t.overlays ? buildChamferPolyPx(ovChamferPx - 0.586) : "none";
      dockClipInner = t.docks ? buildChamferPolyPx(chamferPx - 0.586) : "none";
      radiusSm = "0px";
      radiusMd = "0px";
      radiusLg = "0px";
      borderW = "1px";
      bevelLight = `rgba(255, 255, 255, ${(0.22 + c * 0.28).toFixed(2)})`;
      bevelDark = `rgba(0, 0, 0, ${(0.18 + c * 0.24).toFixed(2)})`;
      edgeShadow = `inset 1px 1px 0 var(--bevel-light), inset -1px -1px 0 var(--bevel-dark)`;
      break;
    }
    case "edge-crumbling": {
      tileClip = t.tiles ? buildCrumblePoly(c, seed) : "none";
      btnClip = t.buttons ? buildCrumblePoly(c * 0.75, seed + 17) : "none";
      overlayClip = t.overlays ? buildCrumblePoly(c * 0.8, seed + 31) : "none";
      dockClip = t.docks ? buildCrumblePoly(c * 0.7, seed + 47) : "none";
      radiusSm = "2px";
      radiusMd = "2px";
      radiusLg = "3px";
      borderW = "1px";
      bevelDark = `rgba(0, 0, 0, ${(0.12 + c * 0.16).toFixed(2)})`;
      edgeShadow = `inset 0 0 0 1px var(--bevel-dark)`;
      break;
    }
    case "sleek-neon": {
      const glowPx = Math.round(6 + c * 14);
      const innerPx = Math.round(2 + c * 5);
      radiusSm = `${Math.round(3 + c * 3)}px`;
      radiusMd = `${Math.round(5 + c * 4)}px`;
      radiusLg = `${Math.round(8 + c * 6)}px`;
      borderW = "1px";
      accentGlow = `0 0 ${glowPx}px color-mix(in srgb, var(--accent-color) ${Math.round(28 + c * 35)}%, transparent), inset 0 0 ${innerPx}px color-mix(in srgb, var(--accent-color) ${Math.round(14 + c * 22)}%, transparent)`;
      edgeShadow = accentGlow;
      break;
    }
    case "harmonic-cut": {
      tileClip = t.tiles ? buildHarmonicPoly(c, seed) : "none";
      btnClip = t.buttons ? buildHarmonicPoly(c * 0.65, seed + 11) : "none";
      overlayClip = t.overlays ? buildHarmonicPoly(c * 0.75, seed + 23) : "none";
      dockClip = t.docks ? buildHarmonicPoly(c * 0.7, seed + 37) : "none";
      radiusSm = "4px";
      radiusMd = "6px";
      radiusLg = "8px";
      borderW = "1px";
      break;
    }
    case "notched-tab": {
      const notchPx = 7 + c * 12;
      const btnNotchPx = 5 + c * 6.5;
      const ovNotchPx = notchPx * 0.85;
      tileClip = t.tiles ? buildNotchedPolyPx(notchPx) : "none";
      btnClip = t.buttons ? buildNotchedPolyPx(btnNotchPx) : "none";
      overlayClip = t.overlays ? buildNotchedPolyPx(ovNotchPx) : "none";
      dockClip = t.docks ? buildNotchedPolyPx(notchPx) : "none";
      tileClipInner = t.tiles ? buildNotchedPolyPx(notchPx - 0.586) : "none";
      btnClipInner = t.buttons ? buildNotchedPolyPx(btnNotchPx - 0.586) : "none";
      overlayClipInner = t.overlays ? buildNotchedPolyPx(ovNotchPx - 0.586) : "none";
      dockClipInner = t.docks ? buildNotchedPolyPx(notchPx - 0.586) : "none";
      radiusSm = "1px";
      radiusMd = "2px";
      radiusLg = "2px";
      borderW = "1px";
      bevelLight = `rgba(255, 255, 255, ${(0.14 + c * 0.2).toFixed(2)})`;
      edgeShadow = `inset 1px 1px 0 var(--bevel-light)`;
      break;
    }
    case "clean-default":
    default:
      break;
  }

  return {
    id: styleId,
    tileClip,
    btnClip,
    overlayClip,
    dockClip,
    tileClipInner,
    btnClipInner,
    overlayClipInner,
    dockClipInner,
    radiusSm,
    radiusMd,
    radiusLg,
    borderW,
    edgeShadow,
    bevelLight,
    bevelDark,
    accentGlow,
  };
}
