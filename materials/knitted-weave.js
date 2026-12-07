import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "knitted-weave",
  "name": "Knitted Weave",
  "cat": "Materials",
  "kind": "surface",
  "orient": "major-axis",
  "patterns": [
    "Stockinette V-Wale",
    "2x2 Rib Knit",
    "Cable Twist"
  ],
  "finishes": [
    {
      "name": "Merino Slate",
      "c1": "#1e242d",
      "c2": "#5a687d"
    },
    {
      "name": "Oatmeal Wool",
      "c1": "#cfc2ae",
      "c2": "#91806b"
    },
    {
      "name": "Crimson Cable",
      "c1": "#5c1a24",
      "c2": "#b53c4e"
    },
    {
      "name": "Forest Moss",
      "c1": "#1e3324",
      "c2": "#497555"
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
              const colW = 9 / den, rowH = 7 / den;
              const u = rx / colW, v = ry / rowH;
              const iu = Math.floor(u), fu = u - iu - 0.5;
              // Interlocking V-loop wale
              const vWave = v + Math.abs(fu) * 1.1;
              const fv = vWave - Math.floor(vWave) - 0.5;
              const legDist = Math.abs(Math.abs(fu) - 0.23);
              const leg = legDist < 0.16 ? Math.sqrt(1 - (legDist / 0.16) ** 2) : 0;
              const loopShade = Math.cos(fv * Math.PI) * 0.5 + 0.5;
              const fuzz = (valueNoise2D(rx * 1.1, ry * 1.1, seed) - 0.5) * 0.1 * vari;
              return mixRgb(c1, c2, clamp((leg * (0.4 + 0.55 * loopShade)) * 0.85 * con + fuzz, 0, 0.88));
            });
  }
};
