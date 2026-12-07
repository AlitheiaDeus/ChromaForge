import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "hammered-metal",
  "name": "Hammered Metal",
  "cat": "Materials",
  "kind": "surface",
  "orient": "free",
  "finishes": [
    {
      "name": "Forged Copper",
      "c1": "#7a3922",
      "c2": "#d9754f"
    },
    {
      "name": "Wrought Iron",
      "c1": "#232833",
      "c2": "#5e6b82"
    },
    {
      "name": "Sterling Silver",
      "c1": "#7a8494",
      "c2": "#e3eaf2"
    },
    {
      "name": "Antique Gold",
      "c1": "#825d1a",
      "c2": "#e3b34b"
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
              const w1 = worley2D((px + ox) * 0.045 * sc * den, (py + oy) * 0.045 * sc * den, seed, 0.45 + 0.45 * vari);
              const cx = (w1.cx + 0.5) / (0.045 * sc * den) - ox;
              const cy = (w1.cy + 0.5) / (0.045 * sc * den) - oy;
              const dx = px - cx, dy = py - cy, dLen = Math.hypot(dx, dy) || 1;
              // Concave mirror reflection crescent facing the light
              const wallDot = ((dx / dLen) * lx + (dy / dLen) * ly) * smooth(clamp(w1.d1 * 1.2, 0, 1)) * lint;
              return mixRgb(c1, c2, clamp((0.35 + wallDot * 0.55) * con, 0, 0.86));
            });
  }
};
