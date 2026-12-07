import React, { useRef } from "react";
import { Platform } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { MapTransformState } from "../../hooks/useMapTransform";
import { LAYER_Z, MapSpaceProvider } from "../viewport";
import { useLayerDispatch } from "./events";
import {
  InteractionMode,
  MODE_BINDINGS,
  RECT_VARIANT_STYLES,
} from "./modes";
import { usePanZoomGesture } from "./gestures/usePanZoomGesture";
import { useStrokeGesture } from "./gestures/useStrokeGesture";
import { useRectSelectGesture } from "./gestures/useRectSelectGesture";
import { useDragGesture } from "./gestures/useDragGesture";
import { useTapGesture } from "./gestures/useTapGesture";
import { useHoverGesture } from "./gestures/useHoverGesture";

const RECT_SELECT_BORDER_WIDTH = 2;

interface OrchestratedInteractionConnectorProps {
  transform: MapTransformState;
  imageSize: { width: number; height: number };
  minScale?: number;
  maxScale?: number;
  mode: InteractionMode;
  children: React.ReactNode;
}

/**
 * Wires raw gesture hooks to the active `MODE_BINDINGS[mode]` entry,
 * dispatching granular map-space events and hosting the pan/zoom viewport.
 */
export function OrchestratedInteractionConnector({
  transform,
  imageSize,
  minScale,
  maxScale,
  mode,
  children,
}: OrchestratedInteractionConnectorProps) {
  const dispatch = useLayerDispatch();
  const binding = MODE_BINDINGS[mode];
  const isDraggingRef = useRef(false);

  const rectState = {
    isActive: useSharedValue(false),
    startX: useSharedValue(0),
    startY: useSharedValue(0),
    currentX: useSharedValue(0),
    currentY: useSharedValue(0),
  };

  const panZoomGesture = usePanZoomGesture({
    transform,
    minScale,
    maxScale,
    enabled: Boolean(binding.panZoom),
  });

  const strokeGesture = useStrokeGesture({
    transform,
    onStroke: (point) => binding.onStroke?.(dispatch, point),
    enabled: Boolean(binding.onStroke),
  });

  const rectSelectGesture = useRectSelectGesture({
    transform,
    rectState,
    onSelect: (start, end) => binding.rectSelect?.onSelect(dispatch, start, end),
    enabled: Boolean(binding.rectSelect),
  });

  const dragGesture = useDragGesture({
    transform,
    isDraggingRef,
    onStart: (point) => binding.drag?.onStart(dispatch, point),
    onMove: (point) => binding.drag?.onMove(dispatch, point),
    onEnd: (point) => binding.drag?.onEnd(dispatch, point),
    enabled: Boolean(binding.drag),
  });

  const tapGesture = useTapGesture({
    transform,
    onTap: (point) => binding.onTap?.(dispatch, point),
    enabled: Boolean(binding.onTap),
  });

  useHoverGesture({
    transform,
    isDraggingRef,
    onHover: (point) => dispatch("mapHover", { point }),
    onHoverLeave: () => dispatch("mapHoverLeave"),
  });

  const gestures = Gesture.Race(
    panZoomGesture,
    strokeGesture,
    rectSelectGesture,
    dragGesture,
    tapGesture,
  );

  const {
    translationX,
    translationY,
    scale,
    cursor,
    containerRef,
    containerSize,
  } = transform;

  const panZoomStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translationX.value },
      { translateY: translationY.value },
      { scale: scale.value },
    ],
    transformOrigin: "0 0" as const,
  }));

  const containerStyle = useAnimatedStyle(() => ({
    width: containerSize.width,
    height: containerSize.height,
    overflow: "hidden" as const,
    ...(Platform.OS === "web" ? { cursor: cursor.value as any } : {}),
  }));

  const rectColors =
    RECT_VARIANT_STYLES[binding.rectSelect?.variant ?? "reveal"];
  const rectStyle = useAnimatedStyle(() => ({
    display: rectState.isActive.value ? "flex" : "none",
    position: "absolute" as const,
    left: Math.min(rectState.startX.value, rectState.currentX.value),
    top: Math.min(rectState.startY.value, rectState.currentY.value),
    width: Math.abs(rectState.currentX.value - rectState.startX.value),
    height: Math.abs(rectState.currentY.value - rectState.startY.value),
    borderWidth: RECT_SELECT_BORDER_WIDTH,
    borderColor: rectColors.borderColor,
    backgroundColor: rectColors.backgroundColor,
    zIndex: LAYER_Z.SELECTION_RECT,
  }));

  return (
    <GestureDetector gesture={gestures}>
      <Animated.View
        ref={containerRef}
        style={containerStyle}
        onLayout={transform.onContainerLayout}
      >
        <Animated.View style={panZoomStyle}>
          <MapSpaceProvider
            imageSize={imageSize}
            scale={scale}
            translationX={translationX}
            translationY={translationY}
            containerSize={containerSize}
          >
            {children}
          </MapSpaceProvider>
          <Animated.View style={rectStyle} pointerEvents="none" />
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}
