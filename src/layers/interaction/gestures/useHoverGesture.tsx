import { useEffect, type RefObject } from "react";
import { Platform } from "react-native";
import { MapTransformState } from "../../../hooks/useMapTransform";
import { useLatest } from "../../../hooks/useLatest";
import type { XY } from "../../../types/common";

interface HoverGestureProps {
  transform: MapTransformState;
  isDraggingRef: RefObject<boolean>;
  onHover: (point: XY) => void;
  onHoverLeave: () => void;
}

/** Web-only mouse hover listener; paused while a drag is in progress. */
export function useHoverGesture({
  transform,
  isDraggingRef,
  onHover,
  onHoverLeave,
}: HoverGestureProps): void {
  const { containerRef, getContainerPoint, getContentPoint } = transform;
  const callbacksRef = useLatest({ onHover, onHoverLeave });

  useEffect(() => {
    if (Platform.OS !== "web") return;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || isDraggingRef.current) return;
      const container = containerRef.current as unknown as
        | (Node & { node?: Node })
        | null;
      const domNode = container?.node ?? container;
      if (domNode && e.target instanceof Node && !domNode.contains(e.target)) {
        callbacksRef.current.onHoverLeave();
        return;
      }
      const point = getContentPoint(
        getContainerPoint({ x: e.clientX, y: e.clientY }),
      );
      callbacksRef.current.onHover(point);
    };

    const handleBlur = () => callbacksRef.current.onHoverLeave();

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("blur", handleBlur);
    };
  }, [
    containerRef,
    getContainerPoint,
    getContentPoint,
    isDraggingRef,
    callbacksRef,
  ]);
}
