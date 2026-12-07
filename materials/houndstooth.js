import {
  mulberry32, clamp, lerp, smooth, hash2, valueNoise2D, fbm2D, turbulence2D, worley2D,
  hexToRgb, rgbToHex, mixRgb, rotCoord, paintNativePixels
} from "./lib.js";

export default {
  "id": "houndstooth",
  "name": "Houndstooth Textile",
  "cat": "Materials",
  "kind": "surface",
  "orient": "major-axis",
  "patterns": [
    "Classic 4/4",
    "Puppytooth 2/2",
    "Glen Check"
  ],
  "finishes": [
    {
      "name": "Savile Slate",
      "c1": "#1f242d",
      "c2": "#5c687a"
    },
    {
      "name": "Camel Tweed",
      "c1": "#bfa07a",
      "c2": "#755432"
    },
    {
      "name": "Oxblood Wool",
      "c1": "#2b1218",
      "c2": "#7d2d3f"
    },
    {
      "name": "Indigo Check",
      "c1": "#121e36",
      "c2": "#4263a3"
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

            // Real Color-and-Weave: 2/2 Balanced Twill + 4D/4L (or 2D/2L Puppytooth / Glen Check)
            const threadPx = Math.max(1.5, (3.2 / den) * state.scale);
            paintNativePixels(ctx, w, h, state.resScale, (px, py) => {
              const [rx, ry] = rotCoord(px, py, rad);
              const j = (fbm2D(rx * 0.015, ry * 0.015, 2, seed) - 0.5) * 1.4 * vari;
              const tx = Math.floor((rx + j) / threadPx);
              const ty = Math.floor((ry + j) / threadPx);
              const fx = ((rx + j) / threadPx) - tx;
              const fy = ((ry + j) / threadPx) - ty;

              // 2/2 Twill structural draft: warp over 2, under 2, shifted 1 per row
              const warpOnTop = (((tx - ty) % 4 + 4) % 4) < 2;

              // Color order
              const blk = pat === 1 ? 4 : 8; // 8 = 4D/4L Classic, 4 = 2D/2L Puppytooth
              const half = blk >> 1;
              const wx = ((tx % blk) + blk) % blk;
              const wy = ((ty % blk) + blk) % blk;
              let warpDark = wx < half;
              let weftDark = wy < half;
              if (pat === 2) {
                // Glen Check overcheck stripe every 32 threads
                const gx = ((tx % 32) + 32) % 32, gy = ((ty % 32) + 32) % 32;
                if (gx === 0 || gy === 0) { warpDark = true; weftDark = true; }
              }
              const isDark = warpOnTop ? warpDark : weftDark;
              // Matte yarn crown + intersection crevice occlusion
              const crown = Math.sin((warpOnTop ? fx : fy) * Math.PI);
              const fuzz = (valueNoise2D(rx * 0.9, ry * 0.9, seed + 5) - 0.5) * 0.08 * vari;
              const tone = isDark ? (0.08 + crown * 0.1) : (0.62 + crown * 0.24);
              return mixRgb(c1, c2, clamp(tone * con + fuzz, 0, 0.9));
            });
  }
};
