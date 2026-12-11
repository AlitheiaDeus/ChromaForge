/**
 * ChromaForge Independent Generator 1/5 — COLOUR
 *
 * Single source of truth for perceptual color math, ΔE similarity guard,
 * OKLCH UI/harmony palette generation, and clipboard serialization/parsing.
 * Imported directly by BOTH Palette Studio and the Playground.
 */
import { deriveSemanticRoles } from "../shared/color-roles.js";

export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const HARMONY_MODES = [
  { id: "ui-light", label: "UI Light", base: "light" },
  { id: "ui-dark", label: "UI Dark", base: "dark" },
  { id: "ui-rand", label: "UI Random", base: "auto" },
  { id: "analogous", label: "Analogous", base: "auto" },
  { id: "triadic", label: "Triadic", base: "auto" },
  { id: "random", label: "Full Spectrum", base: "auto" },
];

export function normalizeHexStrict(hex) {
  if (!hex) return null;
  let h = String(hex).trim().replace(/^#/, "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9A-Fa-f]{6}$/.test(h)) return null;
  return "#" + h.toUpperCase();
}

export function hexToRgbObj(hex) {
  const clean = normalizeHexStrict(hex) || "#000000";
  const num = parseInt(clean.slice(1), 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function rgbToHex(r, g, b) {
  const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp255(r), clamp255(g), clamp255(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

export function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0,
    g1 = 0,
    b1 = 0;
  if (h < 60) {
    r1 = c;
    g1 = x;
  } else if (h < 120) {
    r1 = x;
    g1 = c;
  } else if (h < 180) {
    g1 = c;
    b1 = x;
  } else if (h < 240) {
    g1 = x;
    b1 = c;
  } else if (h < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }
  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export function hslToHex(h, s, l) {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

export function hexToHsl(hex) {
  const { r, g, b } = hexToRgbObj(hex);
  return rgbToHsl(r, g, b);
}

export function rgbToLab(r, g, b) {
  let sr = r / 255,
    sg = g / 255,
    sb = b / 255;
  sr = sr > 0.04045 ? Math.pow((sr + 0.055) / 1.055, 2.4) : sr / 12.92;
  sg = sg > 0.04045 ? Math.pow((sg + 0.055) / 1.055, 2.4) : sg / 12.92;
  sb = sb > 0.04045 ? Math.pow((sb + 0.055) / 1.055, 2.4) : sb / 12.92;

  const x = (sr * 0.4124564 + sg * 0.3575761 + sb * 0.1804375) / 0.95047;
  const y = (sr * 0.2126729 + sg * 0.7151522 + sb * 0.072175) / 1.0;
  const z = (sr * 0.0193339 + sg * 0.119192 + sb * 0.9503041) / 1.08883;

  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x),
    fy = f(y),
    fz = f(z);
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

export function hexToLab(hex) {
  const { r, g, b } = hexToRgbObj(hex);
  return rgbToLab(r, g, b);
}

export function deltaE(lab1, lab2) {
  const dL = lab1.L - lab2.L;
  const da = lab1.a - lab2.a;
  const db = lab1.b - lab2.b;
  return Math.sqrt(dL * dL + da * da + db * db);
}

export function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRgbObj(hex);
  const srgb = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

export function contrastRatio(hex1, hex2) {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function oklchToRgb(L, C, H) {
  const rad = (H * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const lr = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const lb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  const compand = (v) => {
    const c = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055;
    return Math.round(Math.max(0, Math.min(1, c)) * 255);
  };

  return { r: compand(lr), g: compand(lg), b: compand(lb) };
}

export function oklchToHex(L, C, H) {
  const { r, g, b } = oklchToRgb(L, C, H);
  return rgbToHex(r, g, b);
}

export function rgbToOklch(r, g, b) {
  const linearize = (v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const lr = linearize(r);
  const lg = linearize(g);
  const lb = linearize(b);

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const okB = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  return {
    L,
    C: Math.hypot(a, okB),
    H: ((Math.atan2(okB, a) * 180) / Math.PI + 360) % 360,
  };
}

export function hexToOklch(hex) {
  const { r, g, b } = hexToRgbObj(hex);
  return rgbToOklch(r, g, b);
}

export function enforceOklchContrast(oklch, againstHex, minRatio, nudgeLighter) {
  const cur = { L: oklch.L, C: oklch.C, H: oklch.H };
  for (let step = 0; step < 30; step++) {
    const hex = oklchToHex(cur.L, cur.C, cur.H);
    if (contrastRatio(hex, againstHex) >= minRatio) {
      return hex;
    }
    cur.L = nudgeLighter ? Math.min(0.97, cur.L + 0.02) : Math.max(0.08, cur.L - 0.02);
    if (cur.L > 0.85 || cur.L < 0.2) {
      cur.C *= 0.94;
    }
  }
  return oklchToHex(cur.L, cur.C, cur.H);
}

export function getContrastText(hex) {
  return getRelativeLuminance(hex) > 0.34 ? "#110D0C" : "#F5F2EB";
}

export function hexWithAlpha(hex, alpha) {
  const { r, g, b } = hexToRgbObj(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/* =========================================================================
   CORE PALETTE GENERATOR (SINGLE SOURCE OF TRUTH FOR STUDIO & PLAYGROUND)
   ========================================================================= */

export function getEffectiveThreshold(count, baseDeltaE = 20) {
  if (baseDeltaE <= 0) return 0;
  if (count <= 7) return baseDeltaE;
  return Math.max(8.0, baseDeltaE - (count - 7) * 0.75);
}

export function randomFullSpectrumHex(rng = Math.random) {
  if (rng() < 0.5) {
    const r = Math.floor(rng() * 256);
    const g = Math.floor(rng() * 256);
    const b = Math.floor(rng() * 256);
    return rgbToHex(r, g, b);
  }
  const h = rng() * 360;
  const s = 5 + rng() * 95;
  const l = 6 + rng() * 88;
  return hslToHex(h, s, l);
}

export function generateDistinctColor(existingLabs, minThreshold, rng = Math.random) {
  let bestHex = randomFullSpectrumHex(rng);
  if (minThreshold <= 0 || existingLabs.length === 0) return bestHex;

  let bestMinDist = -1;
  const maxAttempts = 60;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidateHex = randomFullSpectrumHex(rng);
    const candidateLab = hexToLab(candidateHex);

    let minDist = Infinity;
    for (let i = 0; i < existingLabs.length; i++) {
      const d = deltaE(candidateLab, existingLabs[i]);
      if (d < minDist) minDist = d;
    }

    if (minDist >= minThreshold) {
      return candidateHex;
    }

    if (minDist > bestMinDist) {
      bestMinDist = minDist;
      bestHex = candidateHex;
    }
  }
  return bestHex;
}

export function autoFitUiSlots(slots) {
  if (!slots || !slots.length) return [];

  const result = new Array(slots.length).fill(null);
  const pool = [];
  let totalLum = 0;

  slots.forEach((slot, i) => {
    const lum = getRelativeLuminance(slot.hex);
    totalLum += lum;
    if (slot.locked) {
      result[i] = { ...slot };
    } else {
      pool.push({
        slot: { ...slot },
        lum,
        oklch: hexToOklch(slot.hex),
      });
    }
  });

  const takeBest = (scoreFn) => {
    if (pool.length === 0) return null;
    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const s = scoreFn(pool[i]);
      if (s > bestScore) {
        bestScore = s;
        bestIdx = i;
      }
    }
    return pool.splice(bestIdx, 1)[0].slot;
  };

  const fillSlot = (idx, scoreFn) => {
    if (idx < result.length && result[idx] === null) {
      result[idx] = takeBest(scoreFn);
    }
  };

  const avgLum = totalLum / slots.length;
  const isDark = avgLum < 0.42;

  fillSlot(0, (item) => (isDark ? -item.lum : item.lum) * 2.5 - item.oklch.C * 3.0);
  const bgHex = result[0] ? result[0].hex : isDark ? "#121212" : "#F4F4F4";
  const bgLum = getRelativeLuminance(bgHex);

  fillSlot(4, (item) => -Math.abs(item.lum - (isDark ? bgLum + 0.045 : bgLum - 0.055)) * 4.0 - item.oklch.C * 2.5);
  const panelHex = result[4] ? result[4].hex : bgHex;
  const panelLum = getRelativeLuminance(panelHex);

  fillSlot(1, (item) => -Math.abs(item.lum - (isDark ? bgLum + 0.03 : bgLum - 0.035)) * 4.0 - item.oklch.C * 2.0);
  fillSlot(
    2,
    (item) => Math.min(contrastRatio(item.slot.hex, bgHex), contrastRatio(item.slot.hex, panelHex)) - item.oklch.C * 2.0
  );
  const textLum = result[2] ? getRelativeLuminance(result[2].hex) : isDark ? 0.9 : 0.1;

  fillSlot(3, (item) => {
    const h = item.oklch.H;
    const isWarmRed = h <= 48 || h >= 325 ? 2.5 : 0;
    const cr = Math.min(contrastRatio(item.slot.hex, panelHex), 7);
    return isWarmRed + item.oklch.C * 8.0 + cr * 0.4;
  });

  fillSlot(6, (item) => {
    const cr = Math.min(contrastRatio(item.slot.hex, bgHex), 6);
    return item.oklch.C * 9.0 + cr * 0.45;
  });

  fillSlot(5, (item) => -Math.abs(item.lum - (isDark ? panelLum + 0.06 : panelLum - 0.06)) * 4.0 - item.oklch.C * 1.5);

  fillSlot(7, (item) => {
    const targetLum = (panelLum + textLum) * 0.5;
    const cr = contrastRatio(item.slot.hex, panelHex);
    return (cr >= 2.2 ? 1.5 : 0) - Math.abs(item.lum - targetLum) * 4.0 - item.oklch.C * 1.5;
  });

  fillSlot(8, (item) => -Math.abs(item.lum - (isDark ? 0.24 : 0.76)) * 3.0 - item.oklch.C * 3.0);

  for (let i = 9; i < result.length; i++) {
    fillSlot(i, (item) => item.oklch.C);
  }

  return result;
}

/**
 * Generates a full slot array using Palette Studio's exact OKLCH / ΔE / Harmony engine.
 * Used directly by Palette Studio AND headlessly by Playground's rollColourBatch().
 */
export function generatePaletteSlots({
  slots,
  harmonyMode = "ui-light",
  baseDeltaE = 20,
  rng = Math.random,
  customHarmonizer = null,
} = {}) {
  const count = slots.length;
  const threshold = getEffectiveThreshold(count, baseDeltaE);
  const acceptedLabs = slots.filter((s) => s.locked).map((s) => hexToLab(s.hex));

  if (harmonyMode === "random" || harmonyMode === "ui-rand") {
    let nextSlots = slots.map((slot) => {
      if (slot.locked) return { ...slot };
      const newHex = generateDistinctColor(acceptedLabs, threshold, rng);
      acceptedLabs.push(hexToLab(newHex));
      return { ...slot, hex: newHex };
    });
    if (harmonyMode === "ui-rand") {
      nextSlots = autoFitUiSlots(nextSlots);
    }
    return nextSlots;
  }

  if (typeof customHarmonizer === "function") {
    return customHarmonizer(slots);
  }

  const firstLocked = slots.find((s) => s.locked);
  const baseH = firstLocked ? hexToOklch(firstLocked.hex).H : rng() * 360;

  if (harmonyMode === "analogous" || harmonyMode === "triadic") {
    return slots.map((slot, i) => {
      if (slot.locked) return { ...slot };
      let chosenHex = null;
      for (let attempt = 0; attempt < 36; attempt++) {
        const H =
          harmonyMode === "analogous"
            ? (baseH + (rng() - 0.5) * 70 + 360) % 360
            : (baseH + (i % 3) * 120 + (rng() - 0.5) * 30 + 360) % 360;
        const L = 0.22 + rng() * 0.64;
        const C = harmonyMode === "analogous" ? 0.06 + rng() * 0.16 : 0.08 + rng() * 0.14;
        const candidate = oklchToHex(L, C, H);
        if (threshold === 0) {
          chosenHex = candidate;
          break;
        }
        const lab = hexToLab(candidate);
        const tooClose = acceptedLabs.some((existing) => deltaE(lab, existing) < threshold);
        if (!tooClose) {
          chosenHex = candidate;
          break;
        }
        if (attempt === 35) chosenHex = candidate;
      }
      acceptedLabs.push(hexToLab(chosenHex));
      return { ...slot, hex: chosenHex };
    });
  }

  // ui-dark or ui-light (OKLCH semantic UI generator)
  const isDark = harmonyMode === "ui-dark";
  const accentH = (baseH + 145 + (rng() - 0.5) * 50 + 360) % 360;
  const urgentH = 22 + rng() * 18;

  const L0 = isDark ? 0.13 + rng() * 0.04 : 0.95 + rng() * 0.03;
  const L4 = isDark ? L0 + 0.06 : L0 - 0.055;

  const bgHex = slots[0]?.locked ? slots[0].hex : oklchToHex(L0, 0.012, baseH);
  const panelHex = slots[4]?.locked ? slots[4].hex : oklchToHex(L4, 0.022, baseH);

  return slots.map((slot, i) => {
    if (slot.locked) return { ...slot };
    let hex;
    if (i === 0) {
      hex = bgHex;
    } else if (i === 1) {
      hex = oklchToHex(isDark ? L0 + 0.045 : L0 - 0.04, 0.018, baseH);
    } else if (i === 2) {
      hex = enforceOklchContrast({ L: isDark ? 0.92 : 0.16, C: 0.012, H: baseH }, panelHex || bgHex, 7.0, isDark);
    } else if (i === 3) {
      hex = enforceOklchContrast({ L: isDark ? 0.68 : 0.48, C: 0.19, H: urgentH }, panelHex || bgHex, 4.5, isDark);
    } else if (i === 4) {
      hex = panelHex;
    } else if (i === 5) {
      hex = oklchToHex(isDark ? L4 + 0.06 : L4 - 0.06, 0.03, baseH);
    } else if (i === 6) {
      hex = enforceOklchContrast({ L: isDark ? 0.66 : 0.52, C: 0.18, H: accentH }, bgHex, 3.5, isDark);
    } else if (i === 7) {
      hex = enforceOklchContrast({ L: isDark ? 0.66 : 0.44, C: 0.02, H: baseH }, panelHex || bgHex, 4.5, isDark);
    } else if (i === 8) {
      hex = oklchToHex(isDark ? 0.32 : 0.78, 0.025, baseH);
    } else {
      const extraH = (accentH + (i - 8) * 55) % 360;
      hex = enforceOklchContrast({ L: isDark ? 0.68 : 0.5, C: 0.16, H: extraH }, panelHex || bgHex, 4.5, isDark);
    }
    return { ...slot, hex };
  });
}

/**
 * Headlessly roll a batch of palettes using Palette Studio's exact generatePaletteSlots() engine.
 */
export function rollColourBatch({ count = 4, mode = "auto", base = "auto", baseDeltaE = 20, seed = Date.now() } = {}) {
  const out = [];
  const autoModes =
    base === "dark"
      ? ["ui-dark", "ui-dark", "analogous", "triadic"]
      : base === "light"
      ? ["ui-light", "ui-light", "analogous", "triadic"]
      : ["ui-light", "ui-dark", "ui-rand", "analogous", "triadic"];

  for (let i = 0; i < count; i++) {
    const s = ((seed + (i + 1) * 7919) ^ ((i + 1) * 0x9e3779b9)) >>> 0;
    const rng = mulberry32(s);
    const chosenMode = mode && mode !== "auto" ? mode : autoModes[i % autoModes.length];
    const blankSlots = Array.from({ length: 7 }, (_, idx) => ({ id: `slot_${idx}`, hex: "#000000", locked: false }));
    const generated = generatePaletteSlots({
      slots: blankSlots,
      harmonyMode: chosenMode,
      baseDeltaE,
      rng,
    });
    const swatches = generated.map((sl) => sl.hex);
    const preferBase =
      chosenMode === "ui-dark"
        ? "dark"
        : chosenMode === "ui-light"
        ? "light"
        : base === "dark" || base === "light"
        ? base
        : "auto";
    const derived = deriveSemanticRoles(swatches, preferBase);
    const modeLabel = HARMONY_MODES.find((m) => m.id === chosenMode)?.label || chosenMode;

    out.push({
      schema: "chromaforge-palette/v1",
      name: `${modeLabel} #${(s % 89) + 10}`,
      harmonyMode: chosenMode,
      base: derived.base,
      swatches: derived.swatches,
      roles: derived.roles,
      contrast: {
        surfaceInk: Number(contrastRatio(derived.roles.bgSurface, derived.roles.inkPrimary).toFixed(2)),
        accentInk: Number(contrastRatio(derived.roles.accentColor, derived.roles.accentInk).toFixed(2)),
      },
    });
  }
  return out;
}

/* =========================================================================
   CLIPBOARD SERIALIZATION & PARSING
   ========================================================================= */

export function serializePaletteClipboard(palette) {
  const swatches = (palette?.swatches || []).map((h) => normalizeHexStrict(h) || "#000000");
  const derived = deriveSemanticRoles(swatches, palette?.base || "auto");
  return JSON.stringify(
    {
      schema: "chromaforge-palette/v1",
      name: palette?.name || "Studio Palette",
      base: palette?.base === "dark" || palette?.base === "light" ? palette.base : derived.base,
      swatches: derived.swatches,
      roles: palette?.roles ? { ...derived.roles, ...palette.roles } : derived.roles,
    },
    null,
    2
  );
}

export function parsePaletteClipboard(text) {
  const raw = String(text || "").trim();
  if (!raw) return null;

  if (raw.startsWith("{") || raw.startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const hexes = parsed
          .filter((x) => typeof x === "string" && /^#?[0-9a-f]{3,6}$/i.test(x.trim()))
          .map((x) => normalizeHexStrict(x))
          .filter(Boolean);
        if (hexes.length >= 2) {
          const derived = deriveSemanticRoles(hexes, "auto");
          return {
            schema: "chromaforge-palette/v1",
            name: `Pasted Palette (${hexes.length})`,
            base: derived.base,
            swatches: derived.swatches,
            roles: derived.roles,
          };
        }
      } else if (parsed && typeof parsed === "object") {
        if (parsed.schema && String(parsed.schema).startsWith("chromaforge-material")) {
          return null;
        }
        const src = parsed.active?.palette || parsed;
        const swatches = Array.isArray(src.swatches) ? src.swatches.map((x) => normalizeHexStrict(x)).filter(Boolean) : [];
        if (swatches.length >= 2 || src.roles) {
          const derived = deriveSemanticRoles(
            swatches.length ? swatches : Object.values(src.roles || {}),
            src.base || "auto"
          );
          return {
            schema: "chromaforge-palette/v1",
            name: src.name || "Pasted Palette",
            base: src.base === "dark" || src.base === "light" ? src.base : derived.base,
            swatches: derived.swatches,
            roles: src.roles ? { ...derived.roles, ...src.roles } : derived.roles,
          };
        }
      }
    } catch {
      // Fall through to hex regex extraction
    }
  }

  const matches = raw.match(/#[0-9a-fA-F]{6}\b/g);
  if (matches && matches.length >= 2) {
    const unique = [...new Set(matches.map((x) => normalizeHexStrict(x)).filter(Boolean))].slice(0, 12);
    const derived = deriveSemanticRoles(unique, "auto");
    return {
      schema: "chromaforge-palette/v1",
      name: `Pasted Colors (${unique.length})`,
      base: derived.base,
      swatches: derived.swatches,
      roles: derived.roles,
    };
  }
  return null;
}
