/**
 * ChromaForge Independent Generator 5/5 — SHADOW
 *
 * Defines exterior shape-following transparency shadows (strictly knocked out
 * via destination-out so interior stays transparent and parallel siblings never
 * suffer shadow bleed), plus independent shadow rolling.
 */
import { hexToRgb, mixRgb } from "../materials/lib.js";
import { clamp } from "../shared/color-roles.js";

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

export const SHADOW_PAD = 36;

export const SHADOW_STYLES = [
  { id: "none", label: "None (Flat)" },
  { id: "default", label: "Balanced Drop Shadow" },
  { id: "soft-elevation", label: "Soft Elevation / Tinted Umbra" },
  { id: "ink-press-offset", label: "Layered Ink-Press Offset" },
  { id: "risograph-halftone-shadow", label: "Risograph Halftone Shadow" },
  { id: "cross-hatched-shadow", label: "Cross-Hatched Etching Shadow" },
  { id: "neon-ambient-glow", label: "Neon Ambient Glow" },
];

export function renderShadowCanvas(canvas, w, h, svgPathD, shadowCfg, roles, base, intent) {
  if (!canvas || w < 2 || h < 2) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const fullW = w + SHADOW_PAD * 2;
  const fullH = h + SHADOW_PAD * 2;
  const cw = Math.round(fullW * dpr);
  const ch = Math.round(fullH * dpr);
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, fullW, fullH);

  const id = shadowCfg?.id || "none";
  if (id === "none") return;

  const elev = clamp(Number(shadowCfg?.elevation ?? 0.55), 0.1, 1);
  const isCompact = intent === "button" || intent === "chip";
  const mult = isCompact ? 0.52 : intent === "overlay" || intent === "alert" || intent === "toast" ? 1.2 : 1.0;
  const isDark = base === "dark";
  const path = new Path2D(svgPathD);
  const inkRgb = hexToRgb(roles.inkPrimary || "#111315");
  const accRgb = hexToRgb(roles.accentColor || "#374151");

  ctx.save();
  ctx.translate(SHADOW_PAD, SHADOW_PAD);

  if (id === "default" || id === "soft-elevation") {
    const blur = (id === "default" ? 8 + elev * 10 : 14 + elev * 20) * mult;
    const ox = (id === "default" ? 0 : 2 + elev * 3) * mult;
    const oy = (id === "default" ? 3 + elev * 4 : 5 + elev * 9) * mult;
    const alpha = isDark ? 0.42 + elev * 0.25 : 0.16 + elev * 0.16;
    const umbra = id === "soft-elevation" ? mixRgb(inkRgb, accRgb, 0.25) : [0, 0, 0];

    ctx.save();
    ctx.shadowColor = `rgba(${umbra[0]}, ${umbra[1]}, ${umbra[2]}, ${alpha.toFixed(2)})`;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = ox;
    ctx.shadowOffsetY = oy;
    ctx.fillStyle = "rgba(0,0,0,1)";
    ctx.fill(path);
    ctx.restore();
  } else if (id === "ink-press-offset") {
    const off = (3 + elev * 6) * mult;
    const col = mixRgb(inkRgb, accRgb, 0.2);
    ctx.save();
    ctx.translate(off, off);
    ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(isDark ? 0.65 : 0.34).toFixed(2)})`;
    ctx.fill(path);
    ctx.restore();
  } else if (id === "risograph-halftone-shadow") {
    const off = (4 + elev * 8) * mult;
    const col = mixRgb(inkRgb, accRgb, 0.35);
    ctx.save();
    ctx.translate(off, off);
    ctx.clip(path);
    ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(isDark ? 0.55 : 0.36).toFixed(2)})`;
    const step = isCompact ? 4.5 : 6;
    for (let y = 0; y <= h; y += step) {
      for (let x = (Math.round(y / step) % 2) * (step * 0.5); x <= w; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, isCompact ? 1.25 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  } else if (id === "cross-hatched-shadow") {
    const off = (5 + elev * 8) * mult;
    const col = inkRgb;
    ctx.save();
    ctx.translate(off, off);
    ctx.clip(path);
    ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(isDark ? 0.48 : 0.34).toFixed(2)})`;
    ctx.lineWidth = 1.1;
    const sp = isCompact ? 4.5 : 5.5;
    for (let d = -h; d < w + h; d += sp) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d - h, h);
      ctx.stroke();
    }
    for (let d = -h; d < w + h; d += sp * 1.4) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + h, h);
      ctx.stroke();
    }
    ctx.restore();
  } else if (id === "neon-ambient-glow") {
    const blur = (10 + elev * 18) * mult;
    ctx.save();
    ctx.shadowColor = `rgba(${accRgb[0]}, ${accRgb[1]}, ${accRgb[2]}, ${(0.55 + elev * 0.35).toFixed(2)})`;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = `rgb(${accRgb[0]}, ${accRgb[1]}, ${accRgb[2]})`;
    ctx.fill(path);
    ctx.restore();
  }

  // Strictly knock out the interior so shadow is PURE EXTERIOR TRANSPARENCY
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000000";
  ctx.fill(path);

  ctx.restore();
}

/**
 * Independently roll a shadow style + elevation directly from SHADOW_STYLES.
 */
export function rollShadow({ seed = Date.now(), excludeId = null, allowNone = true } = {}) {
  const rng = mulberry32(seed);
  let pool = SHADOW_STYLES.map((s) => s.id);
  if (!allowNone) pool = pool.filter((id) => id !== "none");
  if (excludeId && pool.length > 1) {
    const filtered = pool.filter((id) => id !== excludeId);
    if (filtered.length) pool = filtered;
  }
  const id = pool[Math.floor(rng() * pool.length)] || "soft-elevation";
  const elevation = Number((0.4 + rng() * 0.45).toFixed(2));
  return { id, elevation };
}
