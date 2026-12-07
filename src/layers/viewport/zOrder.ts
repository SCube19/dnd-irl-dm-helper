/** Stacking order of map-space layers; keep every layer's z-index here. */
export const LAYER_Z = {
  MAP: 0,
  GRID: 10,
  TOKENS: 15,
  FOG: 20,
  TOKEN_OVERLAY: 25,
  SELECTION_RECT: 1000,
} as const;

/** Stacking order of screen-space HUD slots rendered via `<LayerOrchestrator.Layer>`. */
export const HUD_Z = {
  CONTROLS: 10,
} as const;
