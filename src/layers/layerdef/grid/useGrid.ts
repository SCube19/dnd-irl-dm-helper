import { defineLayerKey, useLayerStore } from "../../orchestrator";
import { useMapSpace } from "../../viewport";
import type { XY } from "../../../types/common";

export interface GridLayerState {
  spacing: number;
}

export const GridLayerKey = defineLayerKey<GridLayerState>("grid", {
  spacing: 15,
});

/** Grid metrics for the current map space, derived from `GridLayerKey` and map size. */
export function useGrid() {
  const { imageSize } = useMapSpace();
  const [{ spacing }] = useLayerStore(GridLayerKey);
  const gridSpacing = Math.max(1, spacing);

  return {
    gridSpacing,
    gridWidth: Math.max(1, Math.ceil(imageSize.width / gridSpacing)),
    gridHeight: Math.max(1, Math.ceil(imageSize.height / gridSpacing)),
    imageSize,
    pixelToGrid: (p: XY) => ({
      gridX: Math.floor(p.x / gridSpacing),
      gridY: Math.floor(p.y / gridSpacing),
    }),
  };
}
