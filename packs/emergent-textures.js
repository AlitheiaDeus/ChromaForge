/**
 * Emergent Procedural Textures (ES Module Pack)
 * Zero tiling, unique per-element deterministic seed, and 1:1 CSS pixel-space
 * evaluation (no-viewBox SVG overlay) so textures never stretch across aspect ratios.
 */
import { clamp, mulberry32 } from "./emergent-core.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function createPixelSpaceOverlay(el, filterId, filterMarkup, opacity, blendMode, extraMarkup = "") {
  const cs = window.getComputedStyle(el);
  if (cs.position === "static") {
    el.style.position = "relative";
  }
  for (const child of el.children) {
    if (!child.dataset?.cfLayer) {
      const childCs = window.getComputedStyle(child);
      if (childCs.position === "static") {
        child.style.position = "relative";
      }
      if (!child.style.zIndex) {
        child.style.zIndex = "1";
      }
    }
  }

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");
  svg.dataset.cfLayer = "texture";
  svg.style.cssText = [
    "position:absolute",
    "inset:0",
    "width:100%",
    "height:100%",
    "pointer-events:none",
    "z-index:0",
    `opacity:${clamp(opacity, 0.04, 0.78).toFixed(3)}`,
    `mix-blend-mode:${blendMode}`,
  ].join(";");

  svg.innerHTML = `
    <defs>${filterMarkup}</defs>
    <rect width="100%" height="100%" filter="url(#${filterId})" fill="transparent"></rect>
    ${extraMarkup}
  `;
  el.prepend(svg);
  return svg;
}

function makeLightColor(hex, core, warmShift = true) {
  const bg = !hex || hex === "transparent" || String(hex).startsWith("rgba(") ? "#808080" : hex;
  const { L, C, H } = core.hexToOklch(bg);
  const targetL = clamp(L < 0.5 ? L + 0.3 : L + 0.14, 0.28, 0.96);
  const targetH = (H + (warmShift ? -10 : 12) + 360) % 360;
  return core.oklchToHex(targetL, clamp(C * 0.6, 0.008, 0.1), targetH);
}

export function register(registry) {
  registry.registerTexture({
    id: "slate-stone",
    label: "Slate / Stone",
    apply(el, ctx) {
      const { elSeed, key, surface, profile, intensity, core } = ctx;
      const rng = mulberry32(elSeed);
      const filterId = `cf-tex-slate-${key}-${elSeed}`;
      const svgSeed = (elSeed % 9973) + 1;
      const fx = (0.16 + rng() * 0.1).toFixed(3);
      const fy = (0.34 + rng() * 0.18).toFixed(3);
      const lightHex = makeLightColor(surface.bgHex, core, profile.warmBias >= 0);

      const filterMarkup = `
        <filter id="${filterId}" x="0" y="0" width="100%" height="100%" primitiveUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="4" seed="${svgSeed}" stitchTiles="noStitch" result="rock"/>
          <feDiffuseLighting in="rock" surfaceScale="${(0.8 + intensity * 1.4).toFixed(2)}" lighting-color="${lightHex}" result="lit">
            <feDistantLight azimuth="${Math.round(35 + rng() * 110)}" elevation="48"/>
          </feDiffuseLighting>
          <feColorMatrix in="lit" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${(0.14 + intensity * 0.22).toFixed(2)} 0"/>
        </filter>
      `;
      const blend = profile.isDark ? "soft-light" : "multiply";
      createPixelSpaceOverlay(el, filterId, filterMarkup, 0.34 + intensity * 0.34, blend);
      return { filterId, filterMarkup, blend };
    },
  });

  registry.registerTexture({
    id: "marble-vein",
    label: "Marble",
    apply(el, ctx) {
      const { elSeed, key, surface, profile, intensity, core } = ctx;
      const rng = mulberry32(elSeed);
      const filterId = `cf-tex-marble-${key}-${elSeed}`;
      const svgSeed = (elSeed % 9973) + 1;
      const freq = (0.012 + rng() * 0.01).toFixed(4);
      const lightHex = makeLightColor(surface.bgHex, core, profile.warmBias >= 0);

      const filterMarkup = `
        <filter id="${filterId}" x="0" y="0" width="100%" height="100%" primitiveUnits="userSpaceOnUse">
          <feTurbulence type="turbulence" baseFrequency="${freq} ${(Number(freq) * 1.7).toFixed(4)}" numOctaves="4" seed="${svgSeed}" stitchTiles="noStitch" result="turb"/>
          <feColorMatrix in="turb" type="luminanceToAlpha" result="alpha"/>
          <feComponentTransfer in="alpha" result="veins">
            <feFuncA type="table" tableValues="0 0.04 0.16 0.65 0.14 0.03 0"/>
          </feComponentTransfer>
          <feFlood flood-color="${lightHex}" flood-opacity="${(0.2 + intensity * 0.28).toFixed(2)}" result="mineral"/>
          <feComposite in="mineral" in2="veins" operator="in"/>
        </filter>
      `;
      const blend = profile.isDark ? "screen" : "soft-light";
      createPixelSpaceOverlay(el, filterId, filterMarkup, 0.42 + intensity * 0.32, blend);
      return { filterId, filterMarkup, blend };
    },
  });

  registry.registerTexture({
    id: "brushed-metal",
    label: "Brushed Metal",
    apply(el, ctx) {
      const { elSeed, key, surface, profile, intensity, core } = ctx;
      const rng = mulberry32(elSeed);
      const filterId = `cf-tex-metal-${key}-${elSeed}`;
      const svgSeed = (elSeed % 9973) + 1;
      const horiz = ctx.baseSeed % 2 === 0;
      const major = (0.008 + rng() * 0.006).toFixed(4);
      const minor = (0.72 + rng() * 0.32).toFixed(3);
      const baseFreq = horiz ? `${major} ${minor}` : `${minor} ${major}`;
      const sheenHex = makeLightColor(surface.bgHex, core, false);

      const filterMarkup = `
        <filter id="${filterId}" x="0" y="0" width="100%" height="100%" primitiveUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="${baseFreq}" numOctaves="2" seed="${svgSeed}" stitchTiles="noStitch" result="brush"/>
          <feSpecularLighting in="brush" surfaceScale="${(0.7 + intensity * 1.2).toFixed(2)}" specularConstant="0.7" specularExponent="18" lighting-color="${sheenHex}" result="spec">
            <feDistantLight azimuth="${horiz ? 90 : 0}" elevation="58"/>
          </feSpecularLighting>
          <feColorMatrix in="spec" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${(0.14 + intensity * 0.2).toFixed(2)} 0"/>
        </filter>
      `;
      const blend = "screen";
      createPixelSpaceOverlay(el, filterId, filterMarkup, 0.3 + intensity * 0.35, blend);
      return { filterId, filterMarkup, blend };
    },
  });

  registry.registerTexture({
    id: "frosted-glass",
    label: "Frosted Glass",
    apply(el, ctx) {
      const { elSeed, key, surface, intensity, core } = ctx;
      const rng = mulberry32(elSeed);
      const filterId = `cf-tex-frost-${key}-${elSeed}`;
      const svgSeed = (elSeed % 9973) + 1;
      const lightHex = makeLightColor(surface.bgHex, core, false);

      // Subtle optical frost blur when surface is translucent or floating
      const bgStr = String(surface.bgHex || "");
      if (bgStr.startsWith("rgba(") || surface.key === "floating-card" || surface.key === "soft-drawer") {
        el.style.backdropFilter = `blur(${Math.round(6 + intensity * 8)}px) saturate(1.12)`;
      }

      const filterMarkup = `
        <filter id="${filterId}" x="0" y="0" width="100%" height="100%" primitiveUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="${(0.85 + rng() * 0.2).toFixed(2)}" numOctaves="2" seed="${svgSeed}" stitchTiles="noStitch" result="frost"/>
          <feColorMatrix in="frost" type="luminanceToAlpha" result="alpha"/>
          <feComponentTransfer in="alpha" result="fine">
            <feFuncA type="linear" slope="${(0.32 + intensity * 0.35).toFixed(2)}" intercept="0"/>
          </feComponentTransfer>
          <feFlood flood-color="${lightHex}" flood-opacity="0.22" result="tint"/>
          <feComposite in="tint" in2="fine" operator="in"/>
        </filter>
      `;
      createPixelSpaceOverlay(el, filterId, filterMarkup, 0.45 + intensity * 0.3, "screen");
      return { filterId, filterMarkup, blend: "screen" };
    },
  });

  registry.registerTexture({
    id: "woven-fabric",
    label: "Woven Fabric",
    apply(el, ctx) {
      const { elSeed, key, surface, profile, intensity, core } = ctx;
      const rng = mulberry32(elSeed);
      const filterId = `cf-tex-weave-${key}-${elSeed}`;
      const svgSeed = (elSeed % 9973) + 1;
      const thread = (0.36 + rng() * 0.14).toFixed(3);
      const coarse = (0.04 + rng() * 0.02).toFixed(3);
      const lightHex = makeLightColor(surface.bgHex, core, profile.warmBias >= 0);

      const filterMarkup = `
        <filter id="${filterId}" x="0" y="0" width="100%" height="100%" primitiveUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="${coarse} ${thread}" numOctaves="1" seed="${svgSeed}" stitchTiles="noStitch" result="warp"/>
          <feTurbulence type="fractalNoise" baseFrequency="${thread} ${coarse}" numOctaves="1" seed="${svgSeed + 17}" stitchTiles="noStitch" result="weft"/>
          <feBlend in="warp" in2="weft" mode="screen" result="weave"/>
          <feDiffuseLighting in="weave" surfaceScale="${(0.8 + intensity * 1.1).toFixed(2)}" lighting-color="${lightHex}" result="lit">
            <feDistantLight azimuth="45" elevation="55"/>
          </feDiffuseLighting>
          <feColorMatrix in="lit" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${(0.12 + intensity * 0.18).toFixed(2)} 0"/>
        </filter>
      `;
      const blend = profile.isDark ? "soft-light" : "multiply";
      createPixelSpaceOverlay(el, filterId, filterMarkup, 0.35 + intensity * 0.3, blend);
      return { filterId, filterMarkup, blend };
    },
  });

  registry.registerTexture({
    id: "crumpled-sheet",
    label: "Crumpled",
    apply(el, ctx) {
      const { elSeed, key, surface, profile, intensity, core } = ctx;
      const rng = mulberry32(elSeed);
      const filterId = `cf-tex-crumple-${key}-${elSeed}`;
      const svgSeed = (elSeed % 9973) + 1;
      const freq = (0.022 + rng() * 0.015).toFixed(4);
      const lightHex = makeLightColor(surface.bgHex, core, profile.warmBias >= 0);

      const filterMarkup = `
        <filter id="${filterId}" x="0" y="0" width="100%" height="100%" primitiveUnits="userSpaceOnUse">
          <feTurbulence type="turbulence" baseFrequency="${freq}" numOctaves="3" seed="${svgSeed}" stitchTiles="noStitch" result="folds"/>
          <feDiffuseLighting in="folds" surfaceScale="${(1.5 + intensity * 2.5).toFixed(2)}" lighting-color="${lightHex}" result="lit">
            <feDistantLight azimuth="${Math.round(25 + rng() * 130)}" elevation="42"/>
          </feDiffuseLighting>
          <feColorMatrix in="lit" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${(0.14 + intensity * 0.22).toFixed(2)} 0"/>
        </filter>
      `;
      const blend = profile.isDark ? "soft-light" : "multiply";
      createPixelSpaceOverlay(el, filterId, filterMarkup, 0.32 + intensity * 0.32, blend);
      return { filterId, filterMarkup, blend };
    },
  });

  registry.registerTexture({
    id: "wet-stain",
    label: "Wet Stain",
    apply(el, ctx) {
      const { elSeed, key, surface, profile, intensity, core } = ctx;
      const rng = mulberry32(elSeed);
      const filterId = `cf-tex-stain-${key}-${elSeed}`;
      const svgSeed = (elSeed % 9973) + 1;
      const freq = (0.009 + rng() * 0.008).toFixed(4);
      const bg = !surface.bgHex || surface.bgHex === "transparent" || String(surface.bgHex).startsWith("rgba(")
        ? "#64748B"
        : surface.bgHex;
      const { L, C, H } = core.hexToOklch(bg);
      const stainHex = core.oklchToHex(
        clamp(profile.isDark ? L - 0.08 : L - 0.12, 0.06, 0.85),
        clamp(C * 1.15, 0.015, 0.14),
        (H + (rng() - 0.5) * 28 + 360) % 360
      );

      const filterMarkup = `
        <filter id="${filterId}" x="0" y="0" width="100%" height="100%" primitiveUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="${svgSeed}" stitchTiles="noStitch" result="bloom"/>
          <feColorMatrix in="bloom" type="luminanceToAlpha" result="alpha"/>
          <feComponentTransfer in="alpha" result="ring">
            <feFuncA type="table" tableValues="0 0.05 0.28 0.42 0.12 0"/>
          </feComponentTransfer>
          <feFlood flood-color="${stainHex}" flood-opacity="${(0.22 + intensity * 0.26).toFixed(2)}" result="ink"/>
          <feComposite in="ink" in2="ring" operator="in"/>
        </filter>
      `;
      const blend = profile.isDark ? "multiply" : "multiply";
      createPixelSpaceOverlay(el, filterId, filterMarkup, 0.42 + intensity * 0.34, blend);
      return { filterId, filterMarkup, blend };
    },
  });

  registry.registerTexture({
    id: "mineral-paper",
    label: "Mineral Paper",
    apply(el, ctx) {
      const { elSeed, key, surface, profile, intensity, core } = ctx;
      const rng = mulberry32(elSeed);
      const filterId = `cf-tex-paper-${key}-${elSeed}`;
      const svgSeed = (elSeed % 9973) + 1;
      const baseFreq = (0.42 + rng() * 0.22 + (1 - profile.contrastSpread) * 0.12).toFixed(3);
      const octaves = 3 + Math.floor(rng() * 2);
      const surfScale = (0.8 + intensity * 1.9 + rng() * 0.4).toFixed(2);
      const lightHex = makeLightColor(surface.bgHex, core, profile.warmBias >= 0);

      const filterMarkup = `
        <filter id="${filterId}" x="0" y="0" width="100%" height="100%" primitiveUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="${baseFreq}" numOctaves="${octaves}" seed="${svgSeed}" stitchTiles="noStitch" result="noise"/>
          <feDiffuseLighting in="noise" surfaceScale="${surfScale}" lighting-color="${lightHex}" result="lit">
            <feDistantLight azimuth="${Math.round(35 + rng() * 110)}" elevation="${Math.round(42 + rng() * 24)}"/>
          </feDiffuseLighting>
          <feColorMatrix in="lit" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${clamp(0.16 + intensity * 0.26, 0.08, 0.42).toFixed(2)} 0"/>
        </filter>
      `;
      const blend = profile.isDark ? "soft-light" : "multiply";
      createPixelSpaceOverlay(el, filterId, filterMarkup, 0.35 + intensity * 0.35, blend);
      return { filterId, filterMarkup, blend };
    },
  });

  registry.registerTexture({
    id: "risograph-stipple",
    label: "Stochastic Ink",
    apply(el, ctx) {
      const { elSeed, key, surface, profile, intensity, core } = ctx;
      const rng = mulberry32(elSeed);
      const filterId = `cf-tex-riso-${key}-${elSeed}`;
      const svgSeed = (elSeed % 9973) + 1;
      const freq = (0.68 + rng() * 0.28).toFixed(3);
      const inkHex = surface.accentHex && surface.accentHex !== "transparent" ? surface.accentHex : surface.fgHex;
      const rgb = core.hexToOklch(inkHex).C > 0.04 ? inkHex : surface.fgHex;
      const slope = (4.5 + intensity * 5.0).toFixed(2);
      const intercept = (-2.4 - (1 - intensity) * 1.1).toFixed(2);

      const filterMarkup = `
        <filter id="${filterId}" x="0" y="0" width="100%" height="100%" primitiveUnits="userSpaceOnUse">
          <feTurbulence type="turbulence" baseFrequency="${freq}" numOctaves="2" seed="${svgSeed}" stitchTiles="noStitch" result="grain"/>
          <feColorMatrix in="grain" type="luminanceToAlpha" result="alphaNoise"/>
          <feComponentTransfer in="alphaNoise" result="stipple">
            <feFuncA type="linear" slope="${slope}" intercept="${intercept}"/>
          </feComponentTransfer>
          <feFlood flood-color="${rgb}" flood-opacity="${(0.18 + intensity * 0.22).toFixed(2)}" result="ink"/>
          <feComposite in="ink" in2="stipple" operator="in"/>
        </filter>
      `;
      const blend = profile.isDark ? "screen" : "multiply";
      createPixelSpaceOverlay(el, filterId, filterMarkup, 0.3 + intensity * 0.32, blend);
      return { filterId, filterMarkup, blend };
    },
  });

  registry.registerTexture({
    id: "anisotropic-strata",
    label: "Anisotropic Strata",
    apply(el, ctx) {
      const { elSeed, key, surface, profile, intensity, core } = ctx;
      const rng = mulberry32(elSeed);
      const filterId = `cf-tex-strata-${key}-${elSeed}`;
      const svgSeed = (elSeed % 9973) + 1;
      const horizontal = (ctx.baseSeed % 2 === 0) ? rng() < 0.78 : rng() < 0.22;
      const major = (0.035 + rng() * 0.04).toFixed(3);
      const minor = (0.48 + rng() * 0.34).toFixed(3);
      const baseFreq = horizontal ? `${major} ${minor}` : `${minor} ${major}`;
      const tint = makeLightColor(surface.bgHex, core, profile.warmBias >= 0);

      const filterMarkup = `
        <filter id="${filterId}" x="0" y="0" width="100%" height="100%" primitiveUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="${baseFreq}" numOctaves="3" seed="${svgSeed}" stitchTiles="noStitch" result="fibers"/>
          <feDiffuseLighting in="fibers" surfaceScale="${(1.1 + intensity * 1.8).toFixed(2)}" lighting-color="${tint}" result="lit">
            <feDistantLight azimuth="${horizontal ? 90 : 0}" elevation="52"/>
          </feDiffuseLighting>
          <feColorMatrix in="lit" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${clamp(0.18 + intensity * 0.25, 0.1, 0.45).toFixed(2)} 0"/>
        </filter>
      `;
      const blend = profile.isDark ? "overlay" : "soft-light";
      createPixelSpaceOverlay(el, filterId, filterMarkup, 0.32 + intensity * 0.34, blend);
      return { filterId, filterMarkup, blend };
    },
  });
}
