import { useEffect } from "react";
import { Gesture } from "react-native-gesture-handler";
import { SharedValue } from "react-native-reanimated";
import { MapTransformState } from "../../../hooks/useMapTransform";
import type { XY } from "../../../types/common";

export interface RectSelectState {
  isActive: SharedValue<boolean>;
  startX: SharedValue<number>;
  startY: SharedValue<number>;
  currentX: SharedValue<number>;
  currentY: SharedValue<number>;
}

interface RectSelectGestureProps {
  transform: MapTransformState;
  rectState: RectSelectState;
  onSelect?: (start: XY, end: XY) => void;
  enabled: boolean;
}

export function useRectSelectGesture({
  transform,
  rectState,
  onSelect,
  enabled,
}: RectSelectGestureProps) {
  const { getContentPoint } = transform;

  useEffect(() => {
    if (!enabled) rectState.isActive.value = false;
  }, [enabled, rectState.isActive]);

  return Gesture.Pan()
    .enabled(enabled)
    .minDistance(1)
    .onStart((e) => {
      const pt = getContentPoint(e);
      rectState.isActive.value = true;
      rectState.startX.value = pt.x;
      rectState.startY.value = pt.y;
      rectState.currentX.value = pt.x;
      rectState.currentY.value = pt.y;
    })
    .onUpdate((e) => {
      const pt = getContentPoint(e);
      rectState.currentX.value = pt.x;
      rectState.currentY.value = pt.y;
    })
    .onEnd(() => {
      onSelect?.(
        { x: rectState.startX.value, y: rectState.startY.value },
        { x: rectState.currentX.value, y: rectState.currentY.value },
      );
    })
    .onFinalize(() => {
      rectState.isActive.value = false;
    })
    .runOnJS(true);
}
