import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "wet-stain-wash",
  "name": "Wet Stain Wash",
  "cat": "Materials",
  "kind": "surface",
  "orient": "free",
  "finishes": [
    {
      "name": "Sepia Wash",
      "c1": "#e8dfd1",
      "c2": "#99704b"
    },
    {
      "name": "Indigo Bloom",
      "c1": "#dce5f0",
      "c2": "#3d6296"
    },
    {
      "name": "Sage Mist",
      "c1": "#d6e3da",
      "c2": "#4d7a5e"
    },
    {
      "name": "Deep Ink Wash",
      "c1": "#1a222e",
      "c2": "#385175"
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
              const bloom = fbm2D((px + ox) * 0.014 * sc, (py + oy) * 0.014 * sc, 4, seed);
              const edgeBand = Math.exp(-Math.pow((bloom - 0.56) * 10, 2));
              return mixRgb(c1, c2, clamp((bloom * 0.4 + edgeBand * 0.5) * con, 0, 0.68));
            });
  }
};
