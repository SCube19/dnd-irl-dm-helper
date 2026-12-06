import React from "react";
import FogShader from "../../shaders/FogShader";
import { useFogOfWar } from "../../hooks/useFogOfWar";
import { defineLayerKey, useLayerStore } from "../orchestrator";
import { useLayerInteraction } from "../interaction";
import { LAYER_Z, MapSpaceLayerView } from "../viewport";
import { useGrid } from "./grid";
import { Point, type ViewerRole, type XY } from "../../types/common";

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

export function FogLayer() {
  const { imageSize, gridSpacing, pixelToGrid } = useGrid();
  const [{ visible, viewerRole, eraseSize }] = useLayerStore(FogLayerKey);
  const { revealTexture, handleReveal, getFogEpochNow } = useFogOfWar(
    imageSize,
    gridSpacing,
  );

  const paintBrush = (point: XY) => {
    if (!visible) return;
    const { gridX, gridY } = pixelToGrid(point);
    const half = Math.floor(eraseSize / 2);
    handleReveal(new Point(gridX - half, gridY - half), {
      width: eraseSize,
      height: eraseSize,
    });
  };

  const paintRect = (start: XY, end: XY) => {
    if (!visible) return;
    const a = pixelToGrid(start);
    const b = pixelToGrid(end);
    const minX = Math.min(a.gridX, b.gridX);
    const minY = Math.min(a.gridY, b.gridY);
    handleReveal(new Point(minX, minY), {
      width: Math.max(a.gridX, b.gridX) - minX + 1,
      height: Math.max(a.gridY, b.gridY) - minY + 1,
    });
  };

  useLayerInteraction({
    fogRevealPoint: ({ point }) => paintBrush(point),
    fogRevealRect: ({ start, end }) => paintRect(start, end),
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
