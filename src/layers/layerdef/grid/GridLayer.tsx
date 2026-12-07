import React, { memo, useMemo } from "react";
import { Skia, Canvas, Group, Path } from "@shopify/react-native-skia";
import Animated, {
  clamp,
  useAnimatedStyle,
  useDerivedValue,
} from "react-native-reanimated";
import { useLayerPersistence, useLayerStore } from "../../orchestrator";
import { LAYER_Z, useMapSpace } from "../../viewport";
import {
  GridLayerKey,
  MIN_GRID_SPACING,
  type GridLayerState,
} from "./useGrid";

const CORE_COLOR = "rgba(250, 248, 240, 0.72)";
const CASING_COLOR = "rgba(10, 12, 18, 0.4)";
const MIN_SAFE_SCALE = 0.0001;
const MIN_GRID_RENDER_SCALE = 0.15;
const MIN_CORE_STROKE_PX = 0.75;
const MAX_CORE_STROKE_PX = 1.15;
const STROKE_GROWTH_START_SCALE = 0.5;
const STROKE_GROWTH_SLOPE = 0.16;
const MAX_STROKE_GRID_RATIO = 0.1;
const CASING_WIDTH_MULTIPLIER = 2;
const ZOOM_FADE_START_SCALE = 0.2;
const ZOOM_FADE_SCALE_RANGE = 2.2;
const MIN_ZOOM_OPACITY = 0.16;
const MAX_ZOOM_OPACITY = 0.62;
const MIN_SCREEN_SPACING_PX = 4;
const SPACING_FADE_RANGE_PX = 24;
const MIN_SPACING_OPACITY = 0.2;
const MAX_SPACING_OPACITY = 1;
const MIN_GRID_OPACITY = 0.1;

export const GridLayer = memo(function GridLayer() {
  const { imageSize, scale, translationX, translationY, containerSize } =
    useMapSpace();
  const [{ spacing }, setGridState] = useLayerStore(GridLayerKey);
  const gridSpacing = Math.max(MIN_GRID_SPACING, spacing);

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
    const s = Math.max(MIN_GRID_RENDER_SCALE, scale.value);
    const screenPx = clamp(
      MIN_CORE_STROKE_PX + (s - STROKE_GROWTH_START_SCALE) * STROKE_GROWTH_SLOPE,
      MIN_CORE_STROKE_PX,
      MAX_CORE_STROKE_PX,
    );
    return Math.min(screenPx / s, gridSpacing * MAX_STROKE_GRID_RATIO);
  }, [scale, gridSpacing]);

  const casingWidth = useDerivedValue(
    () => coreWidth.value * CASING_WIDTH_MULTIPLIER,
    [coreWidth],
  );

  const gridOpacity = useDerivedValue(() => {
    const s = Math.max(MIN_GRID_RENDER_SCALE, scale.value);
    const zoomFactor = clamp(
      (s - ZOOM_FADE_START_SCALE) / ZOOM_FADE_SCALE_RANGE,
      MIN_ZOOM_OPACITY,
      MAX_ZOOM_OPACITY,
    );
    const spacingFactor = clamp(
      (gridSpacing * s - MIN_SCREEN_SPACING_PX) / SPACING_FADE_RANGE_PX,
      MIN_SPACING_OPACITY,
      MAX_SPACING_OPACITY,
    );
    return Math.max(MIN_GRID_OPACITY, zoomFactor * spacingFactor);
  }, [scale, gridSpacing]);

  const viewportStyle = useAnimatedStyle(() => {
    const s = Math.max(MIN_SAFE_SCALE, scale.value);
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
      { scale: Math.max(MIN_SAFE_SCALE, scale.value) },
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
