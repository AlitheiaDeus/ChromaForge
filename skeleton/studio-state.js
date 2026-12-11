/**
 * ChromaForge UI Playground — Architecture, Views, Roles & Default State
 */

export const SHELL_DEFS = [
  { id: "header", label: "Header", sticky: true },
  { id: "subheader", label: "Subheader Filter Bar" },
  { id: "footer", label: "Status Footer" },
  { id: "sidebar", label: "Sidebar Nav", edges: ["left", "right"] },
  { id: "inspector", label: "Inspector Rail", edges: ["right", "left"] },
  { id: "flush-dock", label: "Flush Dock", edges: ["left", "right", "top", "bottom"] },
  { id: "soft-dock", label: "Floating Dock", edges: ["bottom", "top", "left", "right"] },
  { id: "fade-menu", label: "Fade Menu", corners: ["top-right", "top-left", "bottom-right", "bottom-left"] },
  { id: "banner", label: "System Banner" },
  { id: "scroll-rail", label: "Scroll Rail" },
];

export const OVERLAY_DEFS = [
  { id: "slide-drawer", label: "Slide Drawer", edges: ["right", "left", "top", "bottom"], action: "open-slide-drawer", btn: "Drawer" },
  { id: "push-drawer", label: "Push Drawer", edges: ["left", "right"], action: "toggle-push-drawer", btn: "Push" },
  { id: "bottom-sheet", label: "Bottom Sheet", action: "open-bottom-sheet", btn: "Sheet" },
  { id: "modal", label: "Modal Dialog", action: "open-modal", btn: "New Item" },
  { id: "alert", label: "Alert Dialog", action: "open-alert", btn: "Alert" },
  { id: "command", label: "Command Palette", action: "open-command", btn: "⌘K" },
  { id: "context", label: "Context Menu", action: "open-context-btn", btn: "Menu" },
  { id: "radial", label: "Radial Menu", action: "open-radial-btn", btn: "Radial" },
  { id: "popover", label: "Popover", action: "toggle-popover", btn: "Options" },
  { id: "toasts", label: "Toasts", corners: ["top-right", "top-left", "bottom-right", "bottom-left"], action: "fire-toast", btn: "Notify" },
  { id: "snackbar", label: "Snackbar", action: "open-snackbar", btn: "Undo Bar" },
  { id: "floating", label: "Floating Panel", action: "open-floating", btn: "Inspector" },
];

export const VIEW_DEFS = [
  { id: "workspace", label: "Workspace", desc: "Interactive split table, live item editor, sliders & telemetry" },
  { id: "controls", label: "Controls & States", desc: "Full state matrix, typography hierarchy, feedback & navigation" },
  { id: "settings", label: "Settings & Forms", desc: "Multi-section preferences, switches, radios, quota & danger zone" },
];

export const ROLE_DEFS = [
  { key: "bgCanvas", cssVar: "--bg-canvas", label: "Canvas", group: "Surface Hierarchy", pairKey: "inkPrimary", desc: "Level 0 · App backdrop" },
  { key: "bgSurface", cssVar: "--bg-surface", label: "Surface", group: "Surface Hierarchy", pairKey: "inkPrimary", desc: "Level 1 · Chrome, panes & rails" },
  { key: "bgElevated", cssVar: "--bg-elevated", label: "Elevated", group: "Surface Hierarchy", pairKey: "inkPrimary", desc: "Level 2 · Raised wells & tracks" },
  { key: "bgSubtle", cssVar: "--bg-subtle", label: "Subtle", group: "Surface Hierarchy", pairKey: "inkPrimary", desc: "Secondary headers & recessed rows" },
  { key: "inkPrimary", cssVar: "--ink-primary", label: "Primary Ink", group: "Content & Structure", pairKey: "bgSurface", desc: "Main headings & body copy" },
  { key: "inkMuted", cssVar: "--ink-muted", label: "Muted Ink", group: "Content & Structure", pairKey: "bgSurface", desc: "Labels, captions & metadata" },
  { key: "borderColor", cssVar: "--border-color", label: "Border", group: "Content & Structure", pairKey: "bgSurface", desc: "Hairlines & structural dividers" },
  { key: "borderStrong", cssVar: "--border-strong", label: "Strong Border", group: "Content & Structure", pairKey: "bgSurface", desc: "Focus rings & active edges" },
  { key: "accentColor", cssVar: "--accent-color", label: "Accent", group: "Action & Feedback", pairKey: "accentInk", desc: "Primary CTAs & active selection" },
  { key: "accentInk", cssVar: "--accent-ink", label: "Accent Ink", group: "Action & Feedback", pairKey: "accentColor", desc: "Text & icons over Accent" },
  { key: "statusInfo", cssVar: "--status-info", label: "Info", group: "Action & Feedback", pairKey: "bgSurface", desc: "Informational state & badges" },
  { key: "statusOk", cssVar: "--status-ok", label: "Success", group: "Action & Feedback", pairKey: "bgSurface", desc: "Valid & completed states" },
  { key: "statusWarn", cssVar: "--status-warn", label: "Warning", group: "Action & Feedback", pairKey: "bgSurface", desc: "Caution & pending alerts" },
  { key: "statusError", cssVar: "--status-error", label: "Error", group: "Action & Feedback", pairKey: "bgSurface", desc: "Destructive & failure states" },
];

export const SURFACE_SLOT_DEFS = [
  { id: "canvas", label: "Canvas", roleKey: "bgCanvas", desc: "Level 0 workspace backdrop" },
  { id: "surface", label: "Surface", roleKey: "bgSurface", desc: "Primary panes, header & footer" },
  { id: "elevated", label: "Elevated", roleKey: "bgElevated", desc: "Buttons, wells & active controls" },
  { id: "rail", label: "Rail", roleKey: "bgSurface", desc: "Sidebar nav & inspector rail" },
  { id: "dock", label: "Dock", roleKey: "bgSurface", desc: "Flush & floating docks" },
  { id: "overlay", label: "Overlay", roleKey: "bgSurface", desc: "Drawers, modals, sheets & popovers" },
];

export function createDefaultStudioState() {
  return {
    mode: "arrange",
    base: "light",
    activeView: "workspace",
    viewport: "full",
    stressState: "live",
    inspectTokens: false,
    stickyHeader: true,
    shell: {
      header: true,
      subheader: true,
      footer: true,
      sidebar: true,
      inspector: false,
      "flush-dock": false,
      "soft-dock": false,
      "fade-menu": false,
      banner: false,
      "scroll-rail": false,
    },
    shellPos: {
      sidebar: "left",
      inspector: "right",
      "flush-dock": "left",
      "soft-dock": "bottom",
      "fade-menu": "top-right",
    },
    overlays: {
      "slide-drawer": true,
      "push-drawer": false,
      "bottom-sheet": false,
      modal: true,
      alert: true,
      command: true,
      context: true,
      radial: false,
      popover: true,
      toasts: true,
      snackbar: false,
      floating: false,
    },
    overlayPos: {
      "slide-drawer": "right",
      "push-drawer": "left",
      toasts: "top-right",
    },
    geometry: {
      radiusMd: 6,
      borderW: 1,
      dockGap: 14,
      spaceScale: 1,
    },
  };
}
