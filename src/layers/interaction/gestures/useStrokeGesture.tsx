import { Gesture } from "react-native-gesture-handler";
import { MapTransformState } from "../../../hooks/useMapTransform";
import type { XY } from "../../../types/common";

const STROKE_TAP_MAX_DURATION_MS = 250;

interface StrokeGestureProps {
  transform: MapTransformState;
  onStroke?: (point: XY) => void;
  enabled: boolean;
}

/** Detects continuous drag strokes and single taps along a brush path. */
export function useStrokeGesture({
  transform,
  onStroke,
  enabled,
}: StrokeGestureProps) {
  const { getContentPoint } = transform;

  const dragGesture = Gesture.Pan()
    .enabled(enabled)
    .minDistance(1)
    .onStart((e) => onStroke?.(getContentPoint(e)))
    .onUpdate((e) => onStroke?.(getContentPoint(e)))
    .runOnJS(true);

  const tapGesture = Gesture.Tap()
    .enabled(enabled)
    .maxDuration(STROKE_TAP_MAX_DURATION_MS)
    .onStart((e) => onStroke?.(getContentPoint(e)))
    .runOnJS(true);

  return Gesture.Race(dragGesture, tapGesture);
}
