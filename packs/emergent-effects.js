/**
 * Emergent Effects, Soft Elevation, Neon Glow, Sanzo Wada 4-Pigment Engine,
 * and Tailwind Bundle Export (ES Module Pack)
 */
import { clamp } from "./emergent-core.js";

function deriveTintedShadow(bgHex, profile, core) {
  const safeHex = !bgHex || bgHex === "transparent" || String(bgHex).startsWith("rgba(") ? "#1F242D" : bgHex;
  const { L, C, H } = core.hexToOklch(safeHex);
  const shadowH = (H + (profile.warmBias >= 0 ? -18 : 22) + 360) % 360;
  const shadowL = clamp(profile.isDark ? L * 0.35 : L * 0.4, 0.04, 0.32);
  const shadowC = clamp(Math.max(0.012, C * 0.85), 0.012, 0.09);
  return core.oklchToHex(shadowL, shadowC, shadowH);
}

function isNonShadowable(surface) {
  const bgStr = String(surface?.bgHex || "");
  // Exclude outer viewport shell (never skew browser window) & translucent/ghost surfaces
  return surface?.role === "shell" || surface?.role === "docked" || bgStr === "transparent" || bgStr.startsWith("rgba(");
}

function mixOklch(hexA, hexB, t, core) {
  const a = core.hexToOklch(hexA);
  const b = core.hexToOklch(hexB);
  const L = a.L + (b.L - a.L) * t;
  const C = a.C + (b.C - a.C) * t;
  let dH = b.H - a.H;
  if (dH > 180) dH -= 360;
  if (dH < -180) dH += 360;
  const H = (a.H + dH * t + 360) % 360;
  return core.oklchToHex(clamp(L, 0.02, 0.98), clamp(C, 0, 0.25), H);
}

export function register(registry) {
  registry.registerEffect({
    id: "soft-elevation",
    label: "Soft Shadow",
    apply(wrapper, surfaceEl, ctx) {
      const { surface, profile, intensity, core } = ctx;
      surfaceEl.style.boxShadow = "none";
      if (isNonShadowable(surface)) {
        wrapper.style.filter = "none";
        return { dropShadow: "none" };
      }
      const shadowHex = deriveTintedShadow(surface.bgHex, profile, core);
      const a1 = (0.14 + intensity * 0.12).toFixed(2);
      const a2 = (0.18 + intensity * 0.16).toFixed(2);
      const isFloating = surface.key === "floating-card" || surface.role === "button";
      const y1 = isFloating ? 3 : 2;
      const b1 = isFloating ? 8 : 5;
      const y2 = isFloating ? 16 : 11;
      const b2 = isFloating ? 32 : 24;

      const dropShadow = `drop-shadow(0 ${y1}px ${b1}px ${core.hexWithAlpha(shadowHex, Number(a1))}) drop-shadow(0 ${y2}px ${b2}px ${core.hexWithAlpha(shadowHex, Number(a2))})`;
      wrapper.style.filter = dropShadow;
      return { dropShadow, shadowHex };
    },
  });

  registry.registerEffect({
    id: "ambient-rim",
    label: "Tinted Rim",
    apply(wrapper, surfaceEl, ctx) {
      const { surface, profile, intensity, core } = ctx;
      surfaceEl.style.boxShadow = "none";
      if (isNonShadowable(surface)) {
        wrapper.style.filter = "none";
        return { dropShadow: "none" };
      }
      const shadowHex = deriveTintedShadow(surface.bgHex, profile, core);
      const alpha = (0.2 + intensity * 0.2).toFixed(2);
      const yOff = surface.role === "button" ? 4 : 8;
      const blur = surface.role === "button" ? 12 : 18;
      const dropShadow = `drop-shadow(0 ${yOff}px ${blur}px ${core.hexWithAlpha(shadowHex, Number(alpha))})`;
      wrapper.style.filter = dropShadow;
      return { dropShadow, shadowHex };
    },
  });

  registry.registerEffect({
    id: "ink-press",
    label: "Ink Press",
    apply(wrapper, surfaceEl, ctx) {
      const { surface, profile, core } = ctx;
      surfaceEl.style.boxShadow = "none";
      if (isNonShadowable(surface)) {
        wrapper.style.filter = "none";
        return { dropShadow: "none" };
      }
      const shadowHex = deriveTintedShadow(surface.bgHex, profile, core);
      const offset = surface.role === "button" ? 2 : 3;
      const dropShadow = `drop-shadow(${offset}px ${offset}px 0px ${core.hexWithAlpha(shadowHex, 0.6)})`;
      wrapper.style.filter = dropShadow;
      return { dropShadow, shadowHex };
    },
  });

  registry.registerEffect({
    id: "neon-glow",
    label: "Neon Glow",
    apply(wrapper, surfaceEl, ctx) {
      const { surface, intensity, core } = ctx;
      surfaceEl.style.boxShadow = "none";
      if (isNonShadowable(surface)) {
        wrapper.style.filter = "none";
        return { dropShadow: "none" };
      }
      const glowSource = surface.accentHex && surface.accentHex !== "transparent" ? surface.accentHex : surface.fgHex;
      const { C, H } = core.hexToOklch(glowSource);
      const neonHex = core.oklchToHex(0.74, clamp(Math.max(0.16, C * 1.4), 0.14, 0.28), H);
      const alpha = (surface.role === "button" || surface.key === "floating-card" ? 0.45 : 0.2) + intensity * 0.25;
      const radius = surface.role === "button" || surface.key === "floating-card" ? 14 : 10;
      const dropShadow = `drop-shadow(0 0 ${radius}px ${core.hexWithAlpha(neonHex, clamp(alpha, 0.15, 0.72))})`;
      wrapper.style.filter = dropShadow;
      return { dropShadow, shadowHex: neonHex };
    },
  });

  /**
   * Authentic Sanzo Wada (Haishoku Sokan) 2-3-4 Color Pigment Engine:
   * Rolls genuine 2-, 3-, or 4-color book chords across full hue/chroma/value
   * variance (vivid minerals + earthy grounds + soft pastels + deep ink),
   * then derives the extra UI slots tightly from those exact 2-4 parent pigments
   * without drifting off-palette.
   */
  registry.registerHarmonizer({
    id: "wada-relational",
    label: "Wada Relational",
    generate(slots, core, packRegistry) {
      const firstLocked = slots.find((s) => s.locked);
      const anchor = firstLocked ? core.hexToOklch(firstLocked.hex) : null;
      const baseH = anchor ? anchor.H : Math.random() * 360;
      const chordSize = [2, 3, 4][Math.floor(Math.random() * 3)];

      // Wide Haishoku Sokan relational structures (2-couple, 3-triad, 4-tetrad)
      const sign = Math.random() < 0.5 ? 1 : -1;
      const randRange = (lo, hi) => lo + Math.random() * (hi - lo);

      let chord;
      if (chordSize === 2) {
        // 2-Color Couple: strong temperature/value dialogue (e.g., Vermilion+Jade, Cobalt+Sand, Plum+Chartreuse)
        const c1 = {
          L: anchor ? anchor.L : randRange(0.24, 0.9),
          C: anchor ? clamp(anchor.C, 0.02, 0.22) : randRange(0.03, 0.2),
          H: baseH,
        };
        const c2 = {
          L: c1.L > 0.55 ? randRange(0.22, 0.52) : randRange(0.65, 0.92),
          C: randRange(0.04, 0.21),
          H: (baseH + sign * randRange(125, 195) + 360) % 360,
        };
        chord = [c1, c2];
      } else if (chordSize === 3) {
        // 3-Color Triad: Ground + Character Surface + Bold Counter-Accent
        const isBrightGround = Math.random() < 0.55;
        const c1 = {
          L: anchor ? anchor.L : (isBrightGround ? randRange(0.68, 0.92) : randRange(0.22, 0.44)),
          C: anchor ? clamp(anchor.C, 0.015, 0.18) : randRange(0.02, 0.14),
          H: baseH,
        };
        const c2 = {
          L: isBrightGround ? randRange(0.45, 0.78) : randRange(0.38, 0.68),
          C: randRange(0.05, 0.2),
          H: (baseH + sign * randRange(65, 135) + 360) % 360,
        };
        const c3 = {
          L: isBrightGround ? randRange(0.26, 0.62) : randRange(0.66, 0.91),
          C: randRange(0.08, 0.22),
          H: (baseH + sign * randRange(165, 245) + 360) % 360,
        };
        chord = [c1, c2, c3];
      } else {
        // 4-Color Tetrad: Full book plate (Dark anchor, Chromatic mid, Warm/Pastel tint, Vivid focal)
        const h1 = baseH;
        const h2 = (baseH + sign * randRange(55, 100) + 360) % 360;
        const h3 = (baseH + sign * randRange(155, 200) + 360) % 360;
        const h4 = (baseH + sign * randRange(245, 295) + 360) % 360;
        chord = [
          { L: anchor ? anchor.L : randRange(0.24, 0.88), C: anchor ? clamp(anchor.C, 0.02, 0.2) : randRange(0.025, 0.15), H: h1 },
          { L: randRange(0.42, 0.74), C: randRange(0.06, 0.19), H: h2 },
          { L: randRange(0.62, 0.91), C: randRange(0.03, 0.15), H: h3 },
          { L: randRange(0.32, 0.68), C: randRange(0.09, 0.22), H: h4 },
        ];
      }

      const chordHexes = chord.map((c) => core.oklchToHex(clamp(c.L, 0.16, 0.94), clamp(c.C, 0.012, 0.23), c.H));
      if (packRegistry) {
        packRegistry.lastWadaChord = { size: chordSize, colors: chordHexes };
      }
      const pigmentGround = slots[0]?.locked ? slots[0].hex : chordHexes[0];
      const groundLum = core.getRelativeLuminance(pigmentGround);
      const isDarkGround = groundLum < 0.34;

      // Panel stays close to original Wada pair/triad rather than drifting to unrelated hues
      const rawPanel = chordHexes[1 % chordHexes.length];
      const pigmentPanel = slots[4]?.locked
        ? slots[4].hex
        : (chordSize === 2
            ? mixOklch(pigmentGround, rawPanel, 0.22, core)
            : rawPanel);
      const panelLum = core.getRelativeLuminance(pigmentPanel);
      const isDarkPanel = panelLum < 0.34;

      // Ink derives from the darkest or lightest member of the Wada chord (contrast-guarded)
      const inkSeed = chordHexes[chordHexes.length - 1];
      const inkOklch = core.hexToOklch(inkSeed);
      const pigmentInk = slots[2]?.locked
        ? slots[2].hex
        : core.enforceOklchContrast(
            { L: isDarkPanel ? 0.91 : 0.21, C: clamp(inkOklch.C * 0.45, 0.01, 0.06), H: inkOklch.H },
            pigmentPanel,
            5.5,
            isDarkPanel
          );

      // Focal button/accent stays faithful to the strongest counter-pigment in the Wada chord
      const accentCandidate = chordHexes[chordSize >= 3 ? 2 : 1];
      const pigmentAccent = slots[6]?.locked
        ? slots[6].hex
        : core.enforceOklchContrast(core.hexToOklch(accentCandidate), pigmentGround, 3.0, isDarkGround);

      // Secondary urgent/highlight comes from 4th pigment (or tight mix of couple/triad)
      const urgentCandidate = chordHexes[chordSize === 4 ? 3 : (chordSize - 1)];
      const pigmentUrgent = core.enforceOklchContrast(core.hexToOklch(urgentCandidate), pigmentPanel, 4.0, isDarkPanel);

      return slots.map((slot, i) => {
        if (slot.locked) return { ...slot };
        if (i === 0) return { ...slot, hex: pigmentGround };
        if (i === 1) return { ...slot, hex: mixOklch(pigmentGround, pigmentPanel, 0.45, core) };
        if (i === 2) return { ...slot, hex: pigmentInk };
        if (i === 3) return { ...slot, hex: pigmentUrgent };
        if (i === 4) return { ...slot, hex: pigmentPanel };
        if (i === 5) return { ...slot, hex: mixOklch(pigmentPanel, pigmentInk, 0.14, core) };
        if (i === 6) return { ...slot, hex: pigmentAccent };
        if (i === 7) return { ...slot, hex: mixOklch(pigmentInk, pigmentPanel, 0.42, core) };
        if (i === 8) return { ...slot, hex: mixOklch(pigmentGround, pigmentInk, 0.26, core) };
        return { ...slot, hex: chordHexes[i % chordHexes.length] };
      });
    },
  });

  registry.registerExporter({
    id: "tailwind-bundle",
    label: "Tailwind Bundle",
    buildBundle(ctx) {
      const { slots, uiLab, resolved, sampleOutputs } = ctx;
      const tokenNames = [
        "--cf-bg",
        "--cf-bg-accent",
        "--cf-text",
        "--cf-urgent",
        "--cf-panel",
        "--cf-hover",
        "--cf-button",
        "--cf-muted",
        "--cf-border",
        "--cf-accent-2",
      ];

      const cssVars = slots
        .map((s, i) => {
          const name = i < tokenNames.length ? tokenNames[i] : `--cf-accent-${i - 7}`;
          return `  ${name}: ${s.hex};`;
        })
        .join("\n");

      const primarySample = sampleOutputs.find((x) => x.key === "stat-0") || sampleOutputs[0];
      const clipValue = primarySample?.shape?.getClipPath?.() || "none";
      const filterDef = primarySample?.texture?.filterMarkup?.trim() || "";
      const filterId = primarySample?.texture?.filterId || "cf-tex-surface";
      const dropShadow = primarySample?.effect?.dropShadow || "drop-shadow(0 10px 22px rgba(0,0,0,0.28))";
      const blendMode = primarySample?.texture?.blend || "soft-light";

      return [
        `/* ChromaForge Emergent UI Bundle | Seed: ${uiLab.seed} | Texture: ${resolved.textureId} | Shape: ${resolved.shapeId} | Effect: ${resolved.effectId} */`,
        `:root {\n${cssVars}\n}`,
        ``,
        `<!-- 1) Place once in your layout (1:1 CSS pixel-space filter, no viewBox distortion) -->`,
        `<svg class="pointer-events-none fixed h-0 w-0" aria-hidden="true">`,
        `  <defs>`,
        filterDef ? `    ${filterDef.replace(/\n/g, "\n    ")}` : `    <!-- No texture filter active -->`,
        `  </defs>`,
        `</svg>`,
        ``,
        `<!-- 2) Adaptable Tailwind Component Shell -->`,
        `<div class="[filter:${dropShadow.replace(/\s+/g, "_")}]">`,
        `  <section`,
        `    class="relative overflow-hidden bg-[var(--cf-panel)] text-[var(--cf-text)] p-5"`,
        clipValue && clipValue !== "none" ? `    style="clip-path: ${clipValue};"` : "",
        `  >`,
        `    <svg class="pointer-events-none absolute inset-0 h-full w-full opacity-55 mix-blend-${blendMode}" width="100%" height="100%" aria-hidden="true">`,
        `      <rect width="100%" height="100%" filter="url(#${filterId})" fill="transparent" />`,
        `    </svg>`,
        `    <div class="relative z-10 space-y-2">`,
        `      <h3 class="text-sm font-semibold">Surface Title</h3>`,
        `      <p class="text-xs text-[var(--cf-muted)]">Emergent palette + 1:1 pixel-space texture + parametric contour.</p>`,
        `      <button class="mt-2 px-3.5 py-1.5 text-xs font-semibold bg-[var(--cf-button)] text-[var(--cf-bg)]">Action</button>`,
        `    </div>`,
        `  </section>`,
        `</div>`,
      ]
        .filter(Boolean)
        .join("\n");
    },
  });
}
