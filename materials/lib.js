export function hashSeed(baseSeed, key) {
  let h = (2166136261 ^ (Number(baseSeed) | 0)) >>> 0;
  const s = String(key ?? "");
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h || 1;
}

export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);

export function hash2(ix, iy, seed) {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise2D(x, y, seed) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(x - ix), fy = smooth(y - iy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}

export function fbm2D(x, y, octaves, seed) {
  let val = 0, amp = 0.5, norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * valueNoise2D(x, y, seed + i * 97);
    norm += amp; x *= 2.03; y *= 2.03; amp *= 0.5;
  }
  return val / norm;
}

export function turbulence2D(x, y, octaves, seed) {
  let val = 0, amp = 0.5, norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = valueNoise2D(x, y, seed + i * 97) * 2 - 1;
    val += amp * Math.abs(n);
    norm += amp; x *= 2.04; y *= 2.04; amp *= 0.5;
  }
  return val / norm;
}

export function worley2D(x, y, seed, jitter = 0.72) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let d1 = 999, d2 = 999, cxBest = 0, cyBest = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx, cy = iy + dy;
      const off = (1 - jitter) * 0.5;
      const jx = cx + off + jitter * hash2(cx, cy, seed);
      const jy = cy + off + jitter * hash2(cx, cy, seed + 53);
      const dist = Math.hypot(x - jx, y - jy);
      if (dist < d1) { d2 = d1; d1 = dist; cxBest = cx; cyBest = cy; }
      else if (dist < d2) { d2 = dist; }
    }
  }
  return { d1, d2, edge: d2 - d1, cx: cxBest, cy: cyBest };
}

export function hexToRgb(hex) {
  const h = String(hex || "#1e293b").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r, g, b) {
  const toHex = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function mixRgb(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function relativeLuminance([r, g, b]) {
  const lin = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function contrastRatio(rgbA, rgbB) {
  const l1 = relativeLuminance(rgbA), l2 = relativeLuminance(rgbB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function pickSafeInk(baseHex) {
  const bg = hexToRgb(baseHex);
  const lightInk = [255, 255, 255], darkInk = [9, 13, 20];
  const crLight = contrastRatio(lightInk, bg), crDark = contrastRatio(darkInk, bg);
  if (crLight >= crDark) return { hex: "#ffffff", rgb: lightInk, ratio: crLight, isDarkBg: true };
  return { hex: "#090d14", rgb: darkInk, ratio: crDark, isDarkBg: false };
}

export function resolveOrientation(mode, w, h, override) {
  if (override !== "auto") {
    const deg = Number(override);
    return { rad: (deg * Math.PI) / 180, label: `${deg}°` };
  }
  if (mode === "major-axis") {
    const vertical = h > w * 1.1;
    return { rad: vertical ? Math.PI / 2 : 0, label: vertical ? "90° (Major)" : "0° (Major)" };
  }
  if (mode === "world-vertical") return { rad: Math.PI / 2, label: "World ↓" };
  if (mode === "world-light") return { rad: Math.PI / 4, label: "Light ↘" };
  if (mode === "path-tangent") return { rad: 0, label: "Path Tangent" };
  return { rad: 0, label: "Free Organic" };
}

export function rotCoord(x, y, rad) {
  if (!rad) return [x, y];
  const c = Math.cos(rad), s = Math.sin(rad);
  return [x * c + y * s, -x * s + y * c];
}

const pixelBuf = document.createElement("canvas");
const pixelCtx = pixelBuf.getContext("2d");

export function paintNativePixels(ctx, w, h, resScale, evalRGBA) {
  const sw = Math.max(16, Math.round(w * resScale));
  const sh = Math.max(16, Math.round(h * resScale));
  if (pixelBuf.width !== sw || pixelBuf.height !== sh) {
    pixelBuf.width = sw; pixelBuf.height = sh;
  }
  const img = pixelCtx.createImageData(sw, sh);
  const data = img.data;
  const inv = 1 / resScale;
  for (let py = 0; py < sh; py++) {
    const cy = py * inv;
    for (let px = 0; px < sw; px++) {
      const cx = px * inv;
      const [r, g, b, a] = evalRGBA(cx, cy);
      const idx = (py * sw + px) * 4;
      data[idx] = clamp(r, 0, 255);
      data[idx + 1] = clamp(g, 0, 255);
      data[idx + 2] = clamp(b, 0, 255);
      data[idx + 3] = a === undefined ? 255 : clamp(a, 0, 255);
    }
  }
  pixelCtx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = resScale < 1;
  ctx.drawImage(pixelBuf, 0, 0, w, h);
  ctx.restore();
}
