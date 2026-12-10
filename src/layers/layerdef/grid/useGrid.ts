import { defineLayerKey, useLayerStore } from "../../orchestrator";
import { useMapSpace } from "../../viewport";
import type { XY } from "../../../types/common";

const GRID_LAYER_ID = "grid";
const DEFAULT_GRID_SPACING = 15;

export const MIN_GRID_SPACING = 1;

export interface GridLayerState {
  spacing: number;
}

export const GridLayerKey = defineLayerKey<GridLayerState>(GRID_LAYER_ID, {
  spacing: DEFAULT_GRID_SPACING,
});

/** Grid metrics for the current map space, derived from `GridLayerKey` and map size. */
export function useGrid() {
  const { imageSize } = useMapSpace();
  const [{ spacing }] = useLayerStore(GridLayerKey);
  const gridSpacing = Math.max(MIN_GRID_SPACING, spacing);

  return {
    gridSpacing,
    gridWidth: Math.max(
      MIN_GRID_SPACING,
      Math.ceil(imageSize.width / gridSpacing),
    ),
    gridHeight: Math.max(
      MIN_GRID_SPACING,
      Math.ceil(imageSize.height / gridSpacing),
    ),
    imageSize,
    pixelToGrid: (p: XY) => ({
      gridX: Math.floor(p.x / gridSpacing),
      gridY: Math.floor(p.y / gridSpacing),
    }),
  };
}
