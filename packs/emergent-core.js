/**
 * Shared deterministic math, palette telemetry, and ResizeObserver utilities
 * for ChromaForge Emergent UI Mockup ES packs.
 */

const activeObservers = new Set();

/** FNV-1a 32-bit deterministic hash from baseSeed + elementKey. */
export function hashSeed(baseSeed, key) {
  let h = (2166136261 ^ (Number(baseSeed) | 0)) >>> 0;
  const str = String(key ?? "");
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

/** Fast deterministic 32-bit PRNG returning floats in [0, 1). */
export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Analyze active palette slots in OKLCH + relative luminance so "auto" mode
 * derives texture, geometry, and lighting parameters directly from the colors.
 */
export function analyzePaletteProfile(slots, core) {
  if (!Array.isArray(slots) || slots.length === 0) {
    return {
      avgLum: 0.2,
      meanChroma: 0.08,
      warmBias: 0,
      contrastSpread: 0.5,
      isDark: true,
    };
  }
  let sumLum = 0;
  let sumC = 0;
  let warmScore = 0;
  let minLum = 1;
  let maxLum = 0;

  for (const s of slots) {
    const lum = core.getRelativeLuminance(s.hex);
    const { C, H } = core.hexToOklch(s.hex);
    sumLum += lum;
    sumC += C;
    if (lum < minLum) minLum = lum;
    if (lum > maxLum) maxLum = lum;
    // Warm hues center near ~45° (red-orange-gold), cool near ~225° (cyan-blue)
    const rad = ((H - 45) * Math.PI) / 180;
    warmScore += Math.cos(rad) * Math.min(1, C * 6);
  }

  const n = slots.length;
  const avgLum = sumLum / n;
  return {
    avgLum,
    meanChroma: sumC / n,
    warmBias: warmScore / n,
    contrastSpread: maxLum - minLum,
    isDark: avgLum < 0.42,
  };
}

/**
 * Register a ResizeObserver on `el` and track it so `clearObservers()`
 * disconnects stale observers cleanly across re-renders.
 */
export function observeAspectGeometry(el, onResize) {
  const invoke = () => {
    const rect = el.getBoundingClientRect();
    const w = Math.max(24, rect.width || el.offsetWidth || 120);
    const h = Math.max(20, rect.height || el.offsetHeight || 48);
    onResize(w, h);
  };

  invoke();
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => invoke());
    ro.observe(el);
    activeObservers.add(ro);
    return ro;
  }
  return null;
}

export function clearUiLabObservers() {
  for (const ro of activeObservers) {
    try {
      ro.disconnect();
    } catch (_) {}
  }
  activeObservers.clear();
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}
