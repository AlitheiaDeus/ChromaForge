import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "woven-fabric",
  "name": "Woven Fabric",
  "cat": "Materials",
  "kind": "surface",
  "orient": "major-axis",
  "patterns": [
    "Plain Linen 1/1",
    "Herringbone Twill",
    "Basket Weave 2/2"
  ],
  "finishes": [
    {
      "name": "Raw Linen",
      "c1": "#d8ccb8",
      "c2": "#998870"
    },
    {
      "name": "Denim Twill",
      "c1": "#1f3557",
      "c2": "#6186ba"
    },
    {
      "name": "Slate Canvas",
      "c1": "#28313d",
      "c2": "#6a798f"
    },
    {
      "name": "Olive Duck",
      "c1": "#3b4732",
      "c2": "#7d916d"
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
              const tPx = 3.5 / den;
              const iu = Math.floor(rx / tPx), iv = Math.floor(ry / tPx);
              const fu = (rx / tPx) - iu, fv = (ry / tPx) - iv;
              let warpOn = ((iu + iv) & 1) === 0;
              if (pat === 1) {
                const zig = (iu % 12 < 6) ? (iu - iv) : (-iu - iv);
                warpOn = (((zig % 4) + 4) % 4) < 2;
              } else if (pat === 2) {
                warpOn = (((iu >> 1) + (iv >> 1)) & 1) === 0;
              }
              const slub = (valueNoise2D((warpOn ? iu : iv) * 0.2, 1.5, seed) - 0.5) * 0.2 * vari;
              const crown = Math.sin((warpOn ? fu : fv) * Math.PI);
              return mixRgb(c1, c2, clamp(((warpOn ? 0.55 : 0.35) * crown + slub) * con, 0, 0.84));
            });
  }
};
