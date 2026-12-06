import React from "react";
import FogShader from "../../shaders/FogShader";
import { useFogOfWar } from "../../hooks/useFogOfWar";
import {
  defineLayerKey,
  useLayerPersistence,
  useLayerStore,
} from "../orchestrator";
import { useLayerInteraction } from "../interaction";
import { LAYER_Z, MapSpaceLayerView } from "../viewport";
import { useGrid } from "./grid";
import { Measure, Point, ViewerRole, XY } from "../../types/common";

export interface FogLayerState {
  visible: boolean;
  viewerRole: ViewerRole;
  eraseSize: number;
}

interface SerializedFog extends Partial<FogLayerState> {
  texture?: string | null;
}

const FOG_LAYER_ID = "fog";
const DEFAULT_VIEWER_ROLE: ViewerRole = "dm";
const DEFAULT_ERASE_SIZE = 1;
const DM_FOG_OPACITY = 0.35;
const PLAYER_FOG_OPACITY = 1.0;

export const FogLayerKey = defineLayerKey<FogLayerState>(FOG_LAYER_ID, {
  visible: true,
  viewerRole: DEFAULT_VIEWER_ROLE,
  eraseSize: DEFAULT_ERASE_SIZE,
});

type PaintFn = (coord: Point, dim: Measure) => void;

export function FogLayer() {
  const { imageSize, gridSpacing, pixelToGrid } = useGrid();
  const [{ visible, viewerRole, eraseSize }, setFogState] =
    useLayerStore(FogLayerKey);
  const {
    revealTexture,
    handleReveal,
    handleHide,
    serializeTexture,
    deserializeTexture,
    getFogEpochNow,
  } = useFogOfWar(imageSize, gridSpacing);

  useLayerPersistence<FogLayerState, SerializedFog>(FogLayerKey, {
    serialize: (state) => ({ ...state, texture: serializeTexture() }),
    deserialize: ({ texture, ...saved }) => {
      if (texture) deserializeTexture(texture);
      setFogState((prev) => ({ ...prev, ...saved }));
    },
  });

  const paintBrush = (point: XY, paint: PaintFn) => {
    if (!visible) return;
    const { gridX, gridY } = pixelToGrid(point);
    const half = Math.floor(eraseSize / 2);
    paint(new Point(gridX - half, gridY - half), {
      width: eraseSize,
      height: eraseSize,
    });
  };

  const paintRect = (start: XY, end: XY, paint: PaintFn) => {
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
    fogRevealPoint: ({ point }) => paintBrush(point, handleReveal),
    fogHidePoint: ({ point }) => paintBrush(point, handleHide),
    fogRevealRect: ({ start, end }) => paintRect(start, end, handleReveal),
    fogHideRect: ({ start, end }) => paintRect(start, end, handleHide),
  });

  if (!visible || !revealTexture || imageSize.width === 0) return null;

  return (
    <MapSpaceLayerView zIndex={LAYER_Z.FOG}>
      <FogShader
        shaderSize={imageSize}
        squareSize={{ width: gridSpacing, height: gridSpacing }}
        revealTexture={revealTexture}
        fogOpacity={
          viewerRole === DEFAULT_VIEWER_ROLE
            ? DM_FOG_OPACITY
            : PLAYER_FOG_OPACITY
        }
        getFogEpochNow={getFogEpochNow}
      />
    </MapSpaceLayerView>
  );
}
