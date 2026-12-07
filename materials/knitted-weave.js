import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "knitted-weave",
  "name": "Knitted Weave",
  "cat": "Materials",
  "kind": "surface",
  "orient": "major-axis",
  "patterns": [
    "Stockinette V-Wale",
    "2x2 Rib Knit",
    "Cable Twist"
  ],
  "finishes": [
    {
      "name": "Merino Slate",
      "c1": "#1e242d",
      "c2": "#5a687d"
    },
    {
      "name": "Oatmeal Wool",
      "c1": "#cfc2ae",
      "c2": "#91806b"
    },
    {
      "name": "Crimson Cable",
      "c1": "#5c1a24",
      "c2": "#b53c4e"
    },
    {
      "name": "Forest Moss",
      "c1": "#1e3324",
      "c2": "#497555"
    }
  ],
  render(ctx, w, h, state, specCtx) {
    const { seed, rad, role } = specCtx;
    const c1 = hexToRgb(state.c1), c2 = hexToRgb(state.c2);
    const rng = mulberry32(seed);
    const sc = 1 / state.scale;
    const den = state.density;
    const con = state.contrast * (role === "button" ? 0.84 : 1.0);
    const vari = state.variance;
    const pat = state.patternIdx;
    const lRad = (state.lightAng * Math.PI) / 180;
    const lx = Math.cos(lRad), ly = Math.sin(lRad);
    const lint = state.lightInt;
    const ox = rng() * 350, oy = rng() * 350;

    paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
      const [rx, ry] = rotCoord(px * sc, py * sc, rad);
      const colW = 9 / den, rowH = 7 / den;
      const fuzz = (valueNoise2D(rx * 1.1, ry * 1.1, seed) - 0.5) * 0.1 * vari;

      if (pat === 1) {
        // 2x2 Rib Knit: 2 raised V-wale columns alternating with 2 recessed purl trough columns
        const u = rx / colW, v = ry / rowH;
        const iu = Math.floor(u), fu = u - iu - 0.5;
        const isRib = (((iu % 4) + 4) % 4) < 2;
        if (isRib) {
          const vWave = v + Math.abs(fu) * 1.1;
          const fv = vWave - Math.floor(vWave) - 0.5;
          const legDist = Math.abs(Math.abs(fu) - 0.23);
          const leg = legDist < 0.16 ? Math.sqrt(1 - (legDist / 0.16) ** 2) : 0;
          const loopShade = Math.cos(fv * Math.PI) * 0.5 + 0.5;
          return mixRgb(c1, c2, clamp((leg * (0.45 + 0.55 * loopShade)) * 0.9 * con + fuzz, 0, 0.9));
        }
        // Recessed horizontal purl ridge
        const fv = v - Math.floor(v) - 0.5;
        const purl = Math.cos(fv * Math.PI * 2) * 0.5 + 0.5;
        return mixRgb(c1, c2, clamp((0.12 + 0.28 * purl) * con + fuzz, 0, 0.65));
      }

      if (pat === 2) {
        // Cable Twist: 4-column braided cable flanked by 2-column purl channels
        const u = rx / colW, v = ry / rowH;
        const iu = Math.floor(u), fu = u - iu - 0.5;
        const mod6 = ((iu % 6) + 6) % 6;
        if (mod6 >= 4) {
          const fv = v - Math.floor(v) - 0.5;
          const purl = Math.cos(fv * Math.PI * 2) * 0.5 + 0.5;
          return mixRgb(c1, c2, clamp((0.1 + 0.24 * purl) * con + fuzz, 0, 0.6));
        }
        // Local x inside 4-column cable [0..4]
        const cx = (mod6 + (u - iu)) / 4 - 0.5; // -0.5 .. 0.5
        const phase = (v * 0.42) * Math.PI;
        const s1 = Math.sin(phase) * 0.24;
        const s2 = Math.sin(phase + Math.PI) * 0.24;
        const d1 = Math.abs(cx - s1), d2 = Math.abs(cx - s2);
        const strandW = 0.15;
        const h1 = d1 < strandW ? Math.sqrt(1 - (d1 / strandW) ** 2) : 0;
        const h2 = d2 < strandW ? Math.sqrt(1 - (d2 / strandW) ** 2) : 0;
        const s1Over = Math.cos(phase) >= 0;
        const vRidge = 0.72 + 0.28 * Math.sin(v * Math.PI * 2);
        let hVal = 0.12;
        if (h1 > 0 && h2 > 0) {
          hVal = (s1Over ? h1 : h2) * 0.92 * vRidge;
        } else if (h1 > 0) {
          hVal = h1 * (s1Over ? 0.9 : 0.68) * vRidge;
        } else if (h2 > 0) {
          hVal = h2 * (!s1Over ? 0.9 : 0.68) * vRidge;
        }
        return mixRgb(c1, c2, clamp(hVal * con + fuzz, 0, 0.92));
      }

      // pat === 0: Stockinette V-Wale
      const u = rx / colW, v = ry / rowH;
      const iu = Math.floor(u), fu = u - iu - 0.5;
      const vWave = v + Math.abs(fu) * 1.1;
      const fv = vWave - Math.floor(vWave) - 0.5;
      const legDist = Math.abs(Math.abs(fu) - 0.23);
      const leg = legDist < 0.16 ? Math.sqrt(1 - (legDist / 0.16) ** 2) : 0;
      const loopShade = Math.cos(fv * Math.PI) * 0.5 + 0.5;
      return mixRgb(c1, c2, clamp((leg * (0.4 + 0.55 * loopShade)) * 0.85 * con + fuzz, 0, 0.88));
    });
  }
};
