# ChromaForge

A modular, non-slop WebUI design toolkit split into **three decoupled tools** powered by **five independent, single-source-of-truth generators**.

## Architecture

### 1. Five Independent Generators (`generators/`)
Edit any generator module and both the Studios and Playground pick up your changes automatically:

| Generator | File | Responsibility |
| --- | --- | --- |
| **Colour** | `generators/colour.js` | Perceptual color math (OKLCH, CIELAB, ΔE guard), harmony/UI-dark/UI-light palette generation, clipboard JSON export/import |
| **Shape** | `generators/shape.js` | Curated intent vocabularies, aspect-invariant pixel-space contours (Rounded, corner-localized Superellipse, 45° Chamfer, Notched Tab, Pill, Organic Cut), safe content insets |
| **Material** | `generators/material.js` | Live `materials/index.js` procedural textures rendered as single-pass whole-space non-tiling canvases + material-specific boundary edge warps (e.g., crumpled paper creases, deckled washi, clay fissures) |
| **Border** | `generators/border.js` | Contour-following vector SVG strokes (`None`, `Thin`, `Bold`, `Double`, `Glow`, `Bevel`, `Dashed`) |
| **Shadow** | `generators/shadow.js` | Pure exterior transparency shadows (`destination-out` knockout) that follow the exact shaped contour and never bleed over parallel siblings |

### 2. Three Decoupled Tools
- **Palette Studio (`chromaforge_palette_studio.html`)**: Standalone color lab with harmony/UI modes, ΔE similarity guard, locking, undo/redo, 7 preview views, and `Copy Palette JSON` (`chromaforge-palette/v1`). Zero links to Playground or Skeleton.
- **Material & Shape Studio (`chromaforge_material_studio.html`)**: Standalone lab for procedural materials, shapes, material edge warps, borders, and shadows, with `Copy Recipe JSON` (`chromaforge-material/v1`). Zero links to Playground or Skeleton.
- **UI Element Playground (`chromaforge_playground.html`)**: Non-invasive 12-group UI painter (`Background`, `Header`, `Secondary Header`, `Non-tile`, `Panels`, `Tiles`, `Cards`, `Drawer`, `Buttons`, `Alerts`, `Toasts`, `Footer`) inspecting elements **Standalone**, **Next To (Adjacent/Parallel)**, and **Overlapped (Layered)**. Calls the headless Studio APIs (`shared/palette-api.js`, `shared/material-api.js`) for batches or independent per-layer `⚡` rolls (`Colour`, `Shape`, `Material`, `Border`, `Shadow`), accepts manual clipboard `Paste`, and exports an **Agent Spec** or **Proof HTML**.

### 3. Strict 5-Stage Surface Synthesis (`shared/surface-engine.js`)
1. **Intent** — Curated shape & elevation vocabulary per UI group
2. **Size + Shape** — Live element `w × h` resolved into a closed pixel contour
3. **Material Edge + Whole Texture** — Material edge warp + non-tiling texture painted once across the full surface
4. **Border + Exterior Shadow** — Vector border along the resolved contour + exterior shape-following shadow under sibling isolation
5. **Content** — Dynamic safe inscribed insets (`--cf-inset-t/r/b/l`) so content never clips

## Usage

Run the local ES module server (binds an ephemeral port and opens the Playground at `/`):

```bash
python serve.py
```

Direct routes:
- `/` → `chromaforge_playground.html` (UI Element Playground)
- `/chromaforge_palette_studio.html` (Palette Studio)
- `/chromaforge_material_studio.html` (Material & Shape Studio)
