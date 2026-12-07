import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "cracked-clay",
  "name": "Cracked Clay",
  "cat": "Materials",
  "kind": "surface",
  "orient": "free",
  "finishes": [
    {
      "name": "Desert Silt",
      "c1": "#b89f82",
      "c2": "#473522"
    },
    {
      "name": "Terracotta Crack",
      "c1": "#9c5338",
      "c2": "#36180d"
    },
    {
      "name": "Porcelain Craze",
      "c1": "#e4e6e8",
      "c2": "#596370"
    },
    {
      "name": "Volcanic Ash",
      "c1": "#2a2e36",
      "c2": "#0b0c0f"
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

            // Recovered v1 Voronoi desiccation cracks (dark mud fissures + dusty matte plates)
            paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
              const w1 = worley2D((px + ox) * 0.025 * sc * den, (py + oy) * 0.025 * sc * den, seed, 0.65 + 0.3 * vari);
              const w2 = worley2D((px + ox) * 0.065 * sc * den, (py + oy) * 0.065 * sc * den, seed + 77, 0.75);
              const crack = Math.exp(-w1.edge * 14) * 0.85 + Math.exp(-w2.edge * 16) * 0.35;
              const dust = (valueNoise2D(px * 0.6, py * 0.6, seed + 3) - 0.5) * 0.12;
              return mixRgb(c1, c2, clamp(crack * con + dust, 0, 0.95));
            });
  }
};
