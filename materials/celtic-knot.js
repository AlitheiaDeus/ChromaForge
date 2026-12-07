import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "celtic-knot",
  "name": "Celtic Knot",
  "cat": "Materials",
  "kind": "surface",
  "orient": "major-axis",
  "patterns": [
    "Continuous Plait",
    "Key-Fret Interlace",
    "Triquetra Medallion"
  ],
  "finishes": [
    {
      "name": "Aged Bronze",
      "c1": "#2e2014",
      "c2": "#94683e"
    },
    {
      "name": "Emerald Enamel",
      "c1": "#102e26",
      "c2": "#2f856c"
    },
    {
      "name": "Obsidian Gold",
      "c1": "#161a22",
      "c2": "#ba8c30"
    },
    {
      "name": "Pewter Relief",
      "c1": "#282e3a",
      "c2": "#76839c"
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

            // True George Bain 45-deg continuous plaitwork + break-walls with over/under crossing occlusion
            const cell = (34 / den) * state.scale;
            paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
              const [rx, ry] = rotCoord(px + ox, py + oy, rad);
              if (pat === 2) {
                // Triquetra 3-axis interlaced ribbons
                const s = cell * 0.45;
                const d1 = Math.abs(Math.sin((rx * 0.866 + ry * 0.5) / s));
                const d2 = Math.abs(Math.sin((rx * 0.866 - ry * 0.5) / s));
                const d3 = Math.abs(Math.sin(ry / s));
                const wBand = 0.34;
                const b1 = d1 < wBand ? Math.sqrt(1 - (d1 / wBand) ** 2) : 0;
                const b2 = d2 < wBand ? Math.sqrt(1 - (d2 / wBand) ** 2) : 0;
                const b3 = d3 < wBand ? Math.sqrt(1 - (d3 / wBand) ** 2) : 0;
                const hMax = Math.max(b1, b2 * 0.9, b3 * 0.82);
                return mixRgb(c1, c2, clamp(hMax * 0.85 * con, 0, 0.9));
              }
              // Diagonal Bain Plaitwork (u = (x+y)/cell, v = (x-y)/cell)
              const u = (rx + ry) / cell;
              const v = (rx - ry) / cell;
              const iu = Math.floor(u), iv = Math.floor(v);
              const fu = u - iu - 0.5, fv = v - iv - 0.5;
              const strapHalf = 0.21;

              // Key-Fret break-walls every 4th cell on pat===1
              let distU = Math.abs(fu), distV = Math.abs(fv);
              if (pat === 1 && ((iu % 3 === 0 && iv % 2 === 0))) {
                // Rounded U-turn around break-wall
                const rTurn = Math.hypot(fu, fv);
                const turnBand = Math.abs(rTurn - 0.26);
                const inTurn = turnBand < strapHalf ? Math.sqrt(1 - (turnBand / strapHalf) ** 2) : 0;
                return mixRgb(c1, c2, clamp(inTurn * 0.84 * con, 0, 0.88));
              }

              const inU = distU < strapHalf ? Math.sqrt(1 - (distU / strapHalf) ** 2) : 0;
              const inV = distV < strapHalf ? Math.sqrt(1 - (distV / strapHalf) ** 2) : 0;
              const uOver = ((iu + iv) & 1) === 0;
              if (inU > 0 && inV > 0) {
                // Crossing: upper strap casts dark ambient occlusion onto lower strap edges
                const top = uOver ? inU : inV;
                const rimShadow = (uOver ? inU : inV) > 0.25 ? 1 : 0.45;
                return mixRgb(c1, c2, clamp(top * 0.88 * rimShadow * con, 0, 0.92));
              }
              if (inU > 0) {
                const occ = !uOver ? clamp(1 - Math.exp(-Math.pow(distV - strapHalf, 2) * 32) * 0.65, 0.25, 1) : 1;
                return mixRgb(c1, c2, clamp(inU * 0.82 * occ * con, 0, 0.9));
              }
              if (inV > 0) {
                const occ = uOver ? clamp(1 - Math.exp(-Math.pow(distU - strapHalf, 2) * 32) * 0.65, 0.25, 1) : 1;
                return mixRgb(c1, c2, clamp(inV * 0.82 * occ * con, 0, 0.9));
              }
              return c1;
            });
  }
};
