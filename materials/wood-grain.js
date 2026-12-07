import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "wood-grain",
  "name": "Wood Grain",
  "cat": "Materials",
  "kind": "surface",
  "orient": "major-axis",
  "patterns": [
    "Rift-Sawn + Rays",
    "Flat-Sawn Cathedral",
    "Burl Swirl"
  ],
  "finishes": [
    {
      "name": "White Oak",
      "c1": "#c7a87d",
      "c2": "#876942"
    },
    {
      "name": "American Walnut",
      "c1": "#472e1c",
      "c2": "#8c5f3e"
    },
    {
      "name": "Shou Sugi Ban",
      "c1": "#18191d",
      "c2": "#45413d"
    },
    {
      "name": "Cherry Heart",
      "c1": "#6e2e1e",
      "c2": "#b55a40"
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
              const [rx, ry] = rotCoord((px + ox) * sc, (py + oy) * sc, rad);
              const warp = fbm2D(rx * 0.008, ry * 0.04, 3, seed) * (pat === 2 ? 28 : pat === 1 ? 18 : 9) * (0.4 + vari);
              const dist = pat === 1 ? Math.hypot(rx * 0.24, ry - oy - h * 0.5) : ry;
              const rings = Math.sin((dist * 0.16 * den + warp) * 1.4) * 0.5 + 0.5;
              const pore = valueNoise2D(rx * 0.12, ry * 1.1 * den, seed + 33) > 0.8 ? 0.16 : 0;
              // Medullary ray flecks perpendicular to rift-sawn grain
              const ray = pat === 0 ? (valueNoise2D(rx * 0.06, ry * 0.25, seed + 88) > 0.84 ? -0.12 * lint : 0) : 0;
              return mixRgb(c1, c2, clamp((rings * 0.55 + pore + ray) * con, 0, 0.78));
            });
  }
};
