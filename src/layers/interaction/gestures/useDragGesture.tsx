import { useEffect, useRef, type RefObject } from "react";
import { Gesture } from "react-native-gesture-handler";
import { MapTransformState } from "../../../hooks/useMapTransform";
import { CURSORS } from "../../../constants/ui";
import type { XY } from "../../../types/common";

interface DragGestureProps {
  transform: MapTransformState;
  isDraggingRef: RefObject<boolean>;
  onStart?: (point: XY) => void;
  onMove?: (point: XY) => void;
  onEnd?: (point?: XY) => void;
  enabled: boolean;
}

/**
 * Press-hold-move-release gesture (`minDistance(0)`). Captures the active
 * `onEnd` on drag begin so disabling mid-drag still cancels cleanly.
 */
export function useDragGesture({
  transform,
  isDraggingRef,
  onStart,
  onMove,
  onEnd,
  enabled,
}: DragGestureProps) {
  const { setCursor, getContentPoint } = transform;
  const activeOnEndRef = useRef<((point?: XY) => void) | undefined>(undefined);

  const finish = (point?: XY) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setCursor();
    const end = activeOnEndRef.current;
    activeOnEndRef.current = undefined;
    end?.(point);
  };

  useEffect(() => {
    if (!enabled) finish(undefined);
  }, [enabled]);

  return Gesture.Pan()
    .enabled(enabled)
    .minDistance(0)
    .onBegin((e) => {
      isDraggingRef.current = true;
      activeOnEndRef.current = onEnd;
      setCursor(CURSORS.GRABBING);
      onStart?.(getContentPoint(e));
    })
    .onUpdate((e) => onMove?.(getContentPoint(e)))
    .onFinalize((e) => finish(getContentPoint(e)))
    .runOnJS(true);
}
