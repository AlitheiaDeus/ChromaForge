/**
 * ChromaForge Shared Color Roles & Anti-Slop Forge Presets
 * Pure ES module for deriving accessible UI token roles from arbitrary palettes.
 */

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function normalizeHex(hex) {
  const raw = String(hex || "").trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return "#" + raw.split("").map((c) => c + c).join("").toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return "#" + raw.toLowerCase();
  }
  return "#374151";
}

export function hexToRgb(hex) {
  const h = normalizeHex(hex).slice(1);
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r, g, b) {
  const f = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
  return `#${f(r)}${f(g)}${f(b)}`;
}

export function mixHex(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const k = clamp(t, 0, 1);
  return rgbToHex(
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k
  );
}

export function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function rgbSaturation(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const l = (max + min) / 2;
  const d = max - min;
  return l > 0.5 ? d / (2 - max - min) : d / (max + min);
}

export function pickSafeInk(bgHex, preferredDark = "#141619", preferredLight = "#f6f4ef") {
  const candidates = [preferredDark, preferredLight, "#090a0c", "#ffffff", "#000000"];
  const scored = candidates.map((hex) => ({ hex, ratio: contrastRatio(bgHex, hex) }));
  if (scored[0].ratio >= 4.5 && scored[0].ratio >= scored[1].ratio) return scored[0];
  if (scored[1].ratio >= 4.5) return scored[1];
  scored.sort((a, b) => b.ratio - a.ratio);
  return scored[0];
}

function ensureContrastInk(bgHex, candidateHex, fallbackDark, fallbackLight, minRatio = 4.5) {
  if (candidateHex && contrastRatio(bgHex, candidateHex) >= minRatio) {
    return candidateHex;
  }
  // Nudge candidate toward dark/light before falling back
  const target = relativeLuminance(bgHex) > 0.35 ? "#0b0d10" : "#faf8f4";
  if (candidateHex) {
    for (let t = 0.25; t <= 0.9; t += 0.2) {
      const nudged = mixHex(candidateHex, target, t);
      if (contrastRatio(bgHex, nudged) >= minRatio) return nudged;
    }
  }
  return pickSafeInk(bgHex, fallbackDark, fallbackLight).hex;
}

/**
 * Derive all 16 Skeleton semantic CSS roles from an arbitrary swatch array.
 * @param {string[]} swatches
 * @param {"auto"|"light"|"dark"} preferBase
 */
export function deriveSemanticRoles(swatches, preferBase = "auto") {
  const list = (Array.isArray(swatches) ? swatches : [])
    .map(normalizeHex)
    .filter((v, i, arr) => v && arr.indexOf(v) === i);

  if (list.length === 0) {
    return {
      base: "light",
      swatches: ["#f3f4f6", "#ffffff", "#e5e7eb", "#1f2937", "#374151"],
      roles: {
        bgCanvas: "#f3f4f6",
        bgSurface: "#ffffff",
        bgElevated: "#e5e7eb",
        bgSubtle: "#f9fafb",
        bgHover: "#e5e7eb",
        bgActive: "#d1d5db",
        borderColor: "#d1d5db",
        borderStrong: "#9ca3af",
        inkPrimary: "#1f2937",
        inkMuted: "#6b7280",
        accentColor: "#374151",
        accentInk: "#ffffff",
        statusInfo: "#4b5563",
        statusOk: "#3f6250",
        statusWarn: "#7c6236",
        statusError: "#7f4343",
      },
    };
  }

  const byLum = [...list].sort((a, b) => relativeLuminance(a) - relativeLuminance(b));
  const avgLum = byLum.reduce((s, h) => s + relativeLuminance(h), 0) / byLum.length;
  const base = preferBase === "light" || preferBase === "dark"
    ? preferBase
    : (avgLum < 0.32 ? "dark" : "light");

  const darkest = byLum[0];
  const lightest = byLum[byLum.length - 1];

  // Pick a distinct chromatic accent that isn't identical to the canvas background
  const byChroma = [...list].sort((a, b) => rgbSaturation(b) - rgbSaturation(a));
  const bgAnchor = base === "dark" ? darkest : lightest;
  const accentColor = byChroma.find((c) => contrastRatio(c, bgAnchor) >= 2.2) || byChroma[0] || (base === "dark" ? "#d97706" : "#b45309");

  let bgCanvas, bgSurface, bgElevated, bgSubtle, bgHover, bgActive, borderColor, borderStrong, inkPrimary, inkMuted;

  if (base === "light") {
    const lightLum = relativeLuminance(lightest);
    bgCanvas = lightLum > 0.68 ? mixHex(lightest, "#f4f1ea", 0.18) : mixHex(lightest, "#f2efe8", 0.72);
    bgSurface = lightLum > 0.8 ? mixHex(lightest, "#ffffff", 0.55) : mixHex(bgCanvas, "#ffffff", 0.65);
    bgSubtle = mixHex(bgCanvas, bgSurface, 0.45);
    bgElevated = mixHex(bgSurface, darkest, 0.06);
    bgHover = mixHex(bgSurface, darkest, 0.09);
    bgActive = mixHex(bgSurface, darkest, 0.16);
    borderColor = mixHex(bgSurface, darkest, 0.19);
    borderStrong = mixHex(bgSurface, darkest, 0.36);

    const darkCandidate = relativeLuminance(darkest) < 0.18 ? darkest : mixHex(darkest, "#141619", 0.65);
    inkPrimary = ensureContrastInk(bgSurface, darkCandidate, "#141619", "#faf8f4", 6.0);
    inkMuted = ensureContrastInk(bgSurface, mixHex(inkPrimary, bgSurface, 0.38), "#4b5563", "#cbd5e1", 3.2);
  } else {
    const darkLum = relativeLuminance(darkest);
    bgCanvas = darkLum < 0.09 ? darkest : mixHex(darkest, "#101214", 0.72);
    bgSurface = mixHex(bgCanvas, lightest, 0.07);
    bgSubtle = mixHex(bgCanvas, lightest, 0.035);
    bgElevated = mixHex(bgCanvas, lightest, 0.13);
    bgHover = mixHex(bgSurface, lightest, 0.08);
    bgActive = mixHex(bgSurface, lightest, 0.15);
    borderColor = mixHex(bgSurface, lightest, 0.16);
    borderStrong = mixHex(bgSurface, lightest, 0.32);

    const lightCandidate = relativeLuminance(lightest) > 0.55 ? lightest : mixHex(lightest, "#f3f0ea", 0.72);
    inkPrimary = ensureContrastInk(bgSurface, lightCandidate, "#111315", "#f3f0ea", 6.0);
    inkMuted = ensureContrastInk(bgSurface, mixHex(inkPrimary, bgSurface, 0.38), "#111315", "#b6b1a9", 3.2);
  }

  const accentInk = pickSafeInk(accentColor, "#111315", "#ffffff").hex;

  // Harmonized status tones tinted subtly toward the palette's ink/surface temperature
  const statusInfo = base === "dark" ? mixHex("#60a5fa", inkPrimary, 0.18) : mixHex("#3b5c7e", inkPrimary, 0.15);
  const statusOk = base === "dark" ? mixHex("#52a878", inkPrimary, 0.14) : mixHex("#2f6b4f", inkPrimary, 0.12);
  const statusWarn = base === "dark" ? mixHex("#d49b42", inkPrimary, 0.12) : mixHex("#8c5e24", inkPrimary, 0.12);
  const statusError = base === "dark" ? mixHex("#d66761", inkPrimary, 0.12) : mixHex("#963834", inkPrimary, 0.12);

  return {
    base,
    swatches: list,
    roles: {
      bgCanvas,
      bgSurface,
      bgElevated,
      bgSubtle,
      bgHover,
      bgActive,
      borderColor,
      borderStrong,
      inkPrimary,
      inkMuted,
      accentColor,
      accentInk,
      statusInfo,
      statusOk,
      statusWarn,
      statusError,
    },
  };
}

export const FORGE_PALETTE_PRESETS = [
  {
    name: "Wada Kinari & Indigo",
    base: "light",
    swatches: ["#efe9dc", "#faf6ee", "#2c3d55", "#b84a39", "#1d2229"],
  },
  {
    name: "Kyoto Matcha & Clay",
    base: "light",
    swatches: ["#ebe6d8", "#f7f3ea", "#4a6449", "#9e5a3c", "#21201c"],
  },
  {
    name: "Kuro-Urushi Lacquer",
    base: "dark",
    swatches: ["#141110", "#1e1917", "#c4452d", "#d4a656", "#f0e7d8"],
  },
  {
    name: "Sumi Ink & Persimmon",
    base: "dark",
    swatches: ["#121518", "#1b2026", "#d96236", "#8ea4b8", "#edf0f2"],
  },
  {
    name: "Celadon & Bronze",
    base: "light",
    swatches: ["#e3eae4", "#f3f6f3", "#386b64", "#7c5c3e", "#192321"],
  },
  {
    name: "Mineral Ochre Editorial",
    base: "light",
    swatches: ["#f0e8da", "#fbf8f1", "#b06526", "#3d5467", "#1e1a16"],
  },
  {
    name: "Deep Slate & Verdigris",
    base: "dark",
    swatches: ["#101718", "#182325", "#3fa396", "#c98b4b", "#e7efef"],
  },
  {
    name: "Plum & Raw Linen",
    base: "light",
    swatches: ["#ede6e3", "#f8f4f2", "#69354a", "#4a6b65", "#21191d"],
  },
  {
    name: "Cobalt Kiln & Bone",
    base: "dark",
    swatches: ["#111520", "#1a2030", "#4d7fd1", "#d99152", "#eef1f7"],
  },
  {
    name: "Neutral Reference",
    base: "light",
    swatches: ["#f3f4f6", "#ffffff", "#e5e7eb", "#374151", "#1f2937"],
  },
];

export function rollForgePalette(seed, currentName = "") {
  const pool = FORGE_PALETTE_PRESETS.filter((p) => p.name !== currentName);
  const pick = pool[Math.abs(seed | 0) % pool.length] || FORGE_PALETTE_PRESETS[0];
  const derived = deriveSemanticRoles(pick.swatches, pick.base);
  return {
    name: pick.name,
    base: derived.base,
    swatches: derived.swatches,
    roles: derived.roles,
  };
}
