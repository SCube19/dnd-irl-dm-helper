import React, { memo, useMemo } from "react";
import { Skia, Canvas, Group, Path } from "@shopify/react-native-skia";
import Animated, {
  clamp,
  useAnimatedStyle,
  useDerivedValue,
} from "react-native-reanimated";
import { useLayerPersistence, useLayerStore } from "../../orchestrator";
import { LAYER_Z, useMapSpace } from "../../viewport";
import { GridLayerKey, type GridLayerState } from "./useGrid";

const CORE_COLOR = "rgba(250, 248, 240, 0.72)";
const CASING_COLOR = "rgba(10, 12, 18, 0.4)";

export const GridLayer = memo(function GridLayer() {
  const { imageSize, scale, translationX, translationY, containerSize } =
    useMapSpace();
  const [{ spacing }, setGridState] = useLayerStore(GridLayerKey);
  const gridSpacing = Math.max(1, spacing);

  useLayerPersistence(GridLayerKey, {
    serialize: (state) => state,
    deserialize: (data: Partial<GridLayerState> | undefined) => {
      if (typeof data?.spacing === "number" && data.spacing > 0) {
        setGridState({ spacing: data.spacing });
      }
    },
  });

  const { width, height } = containerSize;

  const coreWidth = useDerivedValue(() => {
    const s = Math.max(0.15, scale.value);
    const screenPx = clamp(0.75 + (s - 0.5) * 0.16, 0.75, 1.15);
    return Math.min(screenPx / s, gridSpacing * 0.1);
  }, [scale, gridSpacing]);

  const casingWidth = useDerivedValue(() => coreWidth.value * 2, [coreWidth]);

  const gridOpacity = useDerivedValue(() => {
    const s = Math.max(0.15, scale.value);
    const zoomFactor = clamp((s - 0.2) / 2.2, 0.16, 0.62);
    const spacingFactor = clamp((gridSpacing * s - 4) / 24, 0.2, 1.0);
    return Math.max(0.1, zoomFactor * spacingFactor);
  }, [scale, gridSpacing]);

  const viewportStyle = useAnimatedStyle(() => {
    const s = Math.max(0.0001, scale.value);
    return {
      position: "absolute" as const,
      zIndex: LAYER_Z.GRID,
      width,
      height,
      transformOrigin: "0 0" as const,
      transform: [
        { scale: 1 / s },
        { translateX: -translationX.value },
        { translateY: -translationY.value },
      ],
    };
  });

  const cameraTransform = useDerivedValue(
    () => [
      { translateX: translationX.value },
      { translateY: translationY.value },
      { scale: Math.max(0.0001, scale.value) },
    ],
    [translationX, translationY, scale],
  );

  const gridPath = useMemo(() => {
    if (imageSize.width <= 0 || imageSize.height <= 0) return null;
    const path = Skia.Path.Make();
    for (let x = gridSpacing; x < imageSize.width; x += gridSpacing) {
      path.moveTo(x, 0);
      path.lineTo(x, imageSize.height);
    }
    for (let y = gridSpacing; y < imageSize.height; y += gridSpacing) {
      path.moveTo(0, y);
      path.lineTo(imageSize.width, y);
    }
    return path;
  }, [imageSize.width, imageSize.height, gridSpacing]);

  if (!gridPath || width <= 0 || height <= 0) return null;

  return (
    <Animated.View style={viewportStyle} pointerEvents="none">
      <Canvas style={{ width, height, pointerEvents: "none" }}>
        <Group transform={cameraTransform} opacity={gridOpacity}>
          <Path
            path={gridPath}
            color={CASING_COLOR}
            style="stroke"
            strokeWidth={casingWidth}
          />
          <Path
            path={gridPath}
            color={CORE_COLOR}
            style="stroke"
            strokeWidth={coreWidth}
          />
        </Group>
      </Canvas>
    </Animated.View>
  );
});
