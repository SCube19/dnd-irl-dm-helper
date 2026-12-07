import { Gesture } from "react-native-gesture-handler";
import { MapTransformState } from "../../../hooks/useMapTransform";
import type { XY } from "../../../types/common";

const TAP_MAX_DURATION_MS = 300;

interface TapGestureProps {
  transform: MapTransformState;
  onTap?: (point: XY) => void;
  enabled: boolean;
}

export function useTapGesture({ transform, onTap, enabled }: TapGestureProps) {
  const { getContentPoint } = transform;

  return Gesture.Tap()
    .enabled(enabled)
    .maxDuration(TAP_MAX_DURATION_MS)
    .onEnd((e) => onTap?.(getContentPoint(e)))
    .runOnJS(true);
}
