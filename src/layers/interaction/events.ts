import { createContext, useContext, useEffect } from "react";
import type { XY } from "../../types/common";
import { useLatest } from "../../hooks/useLatest";

export interface PointPayload {
  point: XY;
}

export interface OptionalPointPayload {
  point?: XY;
}

export interface RectPayload {
  start: XY;
  end: XY;
}

/**
 * Typed map-space events flowing between the interaction connector and layers.
 * Neutral browsing events (`map*`) are shared across layers; tool events are
 * domain-specific. Layers can add their own custom events via declaration
 * merging and invoke them with `useLayerDispatch()`.
 */
export interface LayerEventMap {
  mapInspect: PointPayload;
  mapHover: PointPayload;
  mapHoverLeave: void;
  fogRevealPoint: PointPayload;
  fogHidePoint: PointPayload;
  fogRevealRect: RectPayload;
  fogHideRect: RectPayload;
  tokenPlace: PointPayload;
  tokenRemove: PointPayload;
  tokenDragStart: PointPayload;
  tokenDragMove: PointPayload;
  tokenDragEnd: OptionalPointPayload;
}

export type LayerEventType = keyof LayerEventMap;

export type LayerEventHandler<K extends LayerEventType> =
  LayerEventMap[K] extends void
    ? () => void
    : (payload: LayerEventMap[K]) => void;

export type LayerEventHandlers = {
  [K in LayerEventType]?: LayerEventHandler<K>;
};

export type LayerDispatch = <K extends LayerEventType>(
  type: K,
  ...args: LayerEventMap[K] extends void ? [] : [payload: LayerEventMap[K]]
) => void;

type AnyEventListener = (type: LayerEventType, payload: unknown) => void;

export interface LayerEventBus {
  dispatch: LayerDispatch;
  subscribe(listener: AnyEventListener): () => void;
}

export function createLayerEventBus(): LayerEventBus {
  const listeners = new Set<AnyEventListener>();

  const dispatch: LayerDispatch = (type, ...args) => {
    const payload = args[0];
    [...listeners].forEach((listener) => listener(type, payload));
  };

  const subscribe = (listener: AnyEventListener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return { dispatch, subscribe };
}

export const LayerInteractionContext = createContext<LayerEventBus | null>(
  null,
);

function useLayerEventBus(): LayerEventBus {
  const bus = useContext(LayerInteractionContext);
  if (!bus) {
    throw new Error(
      "Layer interaction hooks must be used inside <LayerOrchestrator>.",
    );
  }
  return bus;
}

/**
 * Subscribes a layer to events with a handler map, e.g.
 * `useLayerInteraction({ tokenPlace: ({ point }) => ... })`.
 * Subscribes once on mount; handlers always see the latest render's state.
 */
export function useLayerInteraction(handlers: LayerEventHandlers): void {
  const bus = useLayerEventBus();
  const handlersRef = useLatest(handlers);

  useEffect(
    () =>
      bus.subscribe((type, payload) => {
        const handler = handlersRef.current[type] as
          | ((p: unknown) => void)
          | undefined;
        handler?.(payload);
      }),
    [bus, handlersRef],
  );
}

/** Returns the typed event dispatcher so any layer or connector can emit events. */
export function useLayerDispatch(): LayerDispatch {
  return useLayerEventBus().dispatch;
}
