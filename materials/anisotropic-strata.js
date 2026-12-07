import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "anisotropic-strata",
  "name": "Anisotropic Strata",
  "cat": "Materials",
  "kind": "surface",
  "orient": "major-axis",
  "finishes": [
    {
      "name": "Sandstone",
      "c1": "#c4a882",
      "c2": "#7d603d"
    },
    {
      "name": "Obsidian Flow",
      "c1": "#1a202b",
      "c2": "#495973"
    },
    {
      "name": "Verdigris",
      "c1": "#234a47",
      "c2": "#61a69e"
    },
    {
      "name": "Sienna Clay",
      "c1": "#7a3b27",
      "c2": "#bd6c51"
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
const isStrata = true;

            paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
              const [rx, ry] = rotCoord((px + ox) * sc, (py + oy) * sc, rad);
              const warp = fbm2D(rx * 0.014, ry * 0.028, 3, seed) * 10 * (0.4 + vari);
              const bands = Math.sin(ry * (isStrata ? 0.14 : 0.09) * den + warp) * 0.5 + 0.5;
              const hVal = isStrata ? bands : Math.floor(bands * 4) / 4;
              return mixRgb(c1, c2, clamp(hVal * 0.62 * con, 0, 0.78));
            });
  }
};
