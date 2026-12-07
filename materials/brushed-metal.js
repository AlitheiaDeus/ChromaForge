import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "brushed-metal",
  "name": "Brushed Metal",
  "cat": "Materials",
  "kind": "surface",
  "orient": "major-axis",
  "patterns": [
    "Linear Hairline",
    "Cross-Brushed",
    "Circular Spun"
  ],
  "finishes": [
    {
      "name": "Stainless Steel",
      "c1": "#626c7a",
      "c2": "#d0dae6"
    },
    {
      "name": "Champagne Ti",
      "c1": "#7d6d51",
      "c2": "#d4c09c"
    },
    {
      "name": "Brushed Brass",
      "c1": "#8a6d36",
      "c2": "#ebd086"
    },
    {
      "name": "Gunmetal",
      "c1": "#2c333f",
      "c2": "#6b7991"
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

            // Pure anisotropic specular band perpendicular to brush grain + circular spun hourglass bowtie
            paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
              if (pat === 2) {
                const ang = Math.atan2(py - h * 0.5, px - w * 0.5);
                const rDist = Math.hypot(px - w * 0.5, py - h * 0.5);
                const streak = valueNoise2D(rDist * 1.2 * den, ang * 24, seed);
                const bowtie = Math.pow(Math.abs(Math.cos(ang - lRad)), 2.5) * lint;
                return mixRgb(c1, c2, clamp((streak * 0.35 + bowtie * 0.72) * con, 0, 0.9));
              }
              const [rx, ry] = rotCoord(px * sc, py * sc, rad);
              const s1 = valueNoise2D(rx * 0.025, ry * 1.35 * den, seed);
              const s2 = pat === 1 ? valueNoise2D(rx * 1.35 * den, ry * 0.025, seed + 9) : s1;
              const streak = s1 * 0.5 + s2 * 0.5;
              const sheen = (Math.sin((rx * lx + ry * ly) * 0.018 + 0.5) * 0.5 + 0.5) * lint;
              return mixRgb(c1, c2, clamp((streak * 0.44 + sheen * 0.52) * con, 0, 0.86));
            });
  }
};
