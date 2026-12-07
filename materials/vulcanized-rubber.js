import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "vulcanized-rubber",
  "name": "Vulcanized Rubber",
  "cat": "Materials",
  "kind": "surface",
  "orient": "free",
  "finishes": [
    {
      "name": "EPDM Track",
      "c1": "#1a1e26",
      "c2": "#3b4454"
    },
    {
      "name": "Neoprene Slate",
      "c1": "#2b3340",
      "c2": "#5d6c85"
    },
    {
      "name": "Gum Amber",
      "c1": "#785027",
      "c2": "#b5824c"
    },
    {
      "name": "Silicone Blue",
      "c1": "#1c3c70",
      "c2": "#4d7ac4"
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
              const pebble = worley2D((px + ox) * 0.28 * sc * den, (py + oy) * 0.28 * sc * den, seed);
              const bump = clamp(1 - pebble.d1 * 1.25, 0, 1);
              return mixRgb(c1, c2, clamp(bump * 0.48 * (0.5 + 0.5 * lint) * con, 0, 0.62));
            });
  }
};
