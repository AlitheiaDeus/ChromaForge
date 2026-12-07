import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "sealing-wax",
  "name": "Sealing Wax",
  "cat": "Materials",
  "kind": "surface",
  "orient": "free",
  "finishes": [
    {
      "name": "Venetian Crimson",
      "c1": "#7a1622",
      "c2": "#cc394b"
    },
    {
      "name": "Royal Burgundy",
      "c1": "#4d1222",
      "c2": "#962e49"
    },
    {
      "name": "Forest Wax",
      "c1": "#173d2c",
      "c2": "#388060"
    },
    {
      "name": "Beeswax Amber",
      "c1": "#8a5317",
      "c2": "#d9903b"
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
              const flow = fbm2D((px + ox) * 0.015 * sc, (py + oy) * 0.015 * sc, 3, seed);
              const ripple = Math.sin(flow * 9) * 0.5 + 0.5;
              const edgeD = Math.min(px, py, w - px, h - py);
              const sssGlow = Math.exp(-edgeD * 0.09) * 0.35 * lint;
              return mixRgb(c1, c2, clamp((ripple * 0.32 + sssGlow) * con, 0, 0.72));
            });
  }
};
