import React from "react";
import FogShader from "../../shaders/FogShader";
import { useFogOfWar } from "../../hooks/useFogOfWar";
import { defineLayerKey, useLayerStore } from "../orchestrator";
import { useLayerInteraction } from "../interaction";
import { LAYER_Z, MapSpaceLayerView } from "../viewport";
import { useGrid } from "./grid";
import {
  Point,
  type Measure,
  type ViewerRole,
  type XY,
} from "../../types/common";

export interface FogLayerState {
  visible: boolean;
  viewerRole: ViewerRole;
  eraseSize: number;
}

export const FogLayerKey = defineLayerKey<FogLayerState>("fog", {
  visible: true,
  viewerRole: "dm",
  eraseSize: 1,
});

type FogPaintFn = (point: Point, size: Measure) => void;

export function FogLayer() {
  const { imageSize, gridSpacing, pixelToGrid } = useGrid();
  const [{ visible, viewerRole, eraseSize }] = useLayerStore(FogLayerKey);
  const { revealTexture, handleReveal, handleHide, getFogEpochNow } =
    useFogOfWar(imageSize, gridSpacing);

  const paintBrush = (paint: FogPaintFn, point: XY) => {
    if (!visible) return;
    const { gridX, gridY } = pixelToGrid(point);
    const half = Math.floor(eraseSize / 2);
    paint(new Point(gridX - half, gridY - half), {
      width: eraseSize,
      height: eraseSize,
    });
  };

  const paintRect = (paint: FogPaintFn, start: XY, end: XY) => {
    if (!visible) return;
    const a = pixelToGrid(start);
    const b = pixelToGrid(end);
    const minX = Math.min(a.gridX, b.gridX);
    const minY = Math.min(a.gridY, b.gridY);
    paint(new Point(minX, minY), {
      width: Math.max(a.gridX, b.gridX) - minX + 1,
      height: Math.max(a.gridY, b.gridY) - minY + 1,
    });
  };

  useLayerInteraction({
    fogRevealPoint: ({ point }) => paintBrush(handleReveal, point),
    fogHidePoint: ({ point }) => paintBrush(handleHide, point),
    fogRevealRect: ({ start, end }) => paintRect(handleReveal, start, end),
    fogHideRect: ({ start, end }) => paintRect(handleHide, start, end),
  });

  if (!visible || !revealTexture || imageSize.width === 0) return null;

  return (
    <MapSpaceLayerView zIndex={LAYER_Z.FOG}>
      <FogShader
        shaderSize={imageSize}
        squareSize={{ width: gridSpacing, height: gridSpacing }}
        revealTexture={revealTexture}
        fogOpacity={viewerRole === "dm" ? 0.35 : 1.0}
        getFogEpochNow={getFogEpochNow}
      />
    </MapSpaceLayerView>
  );
}
