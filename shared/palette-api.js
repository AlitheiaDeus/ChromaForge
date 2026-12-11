/**
 * ChromaForge Palette Studio — Headless Generator & Clipboard API
 * Thin facade over generators/colour.js so Palette Studio and Playground
 * share one single source of truth with zero duplicated color logic.
 */
export {
  HARMONY_MODES,
  generatePaletteSlots,
  rollColourBatch as generatePaletteBatch,
  rollColourBatch,
  serializePaletteClipboard,
  parsePaletteClipboard,
} from "../generators/colour.js";
