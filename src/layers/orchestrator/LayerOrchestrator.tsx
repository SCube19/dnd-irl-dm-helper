import React, { useState } from "react";
import { StyleSheet, View, type ViewProps } from "react-native";
import {
  createLayerEventBus,
  LayerInteractionContext,
} from "../interaction/events";
import { LayerServicesContext } from "./OrchestratorContext";
import {
  createLayerPersistence,
  type SerializedLayers,
} from "./persistence";
import { createLayerStore } from "./store";

export interface LayerOrchestratorProps {
  /** Saved per-layer blobs loaded from storage, keyed by each layer's id. */
  initialLayersData?: SerializedLayers;
  children: React.ReactNode;
}

/**
 * Root container for map layers. Owns the shared layer store, persistence
 * registry, and interaction event bus, exposing them via separate contexts so
 * map-space and screen-space layers can share state and dispatch/subscribe to
 * events cleanly.
 */
export function LayerOrchestrator({
  initialLayersData,
  children,
}: LayerOrchestratorProps) {
  const [context] = useState(() => {
    const store = createLayerStore();
    return {
      services: {
        store,
        persistence: createLayerPersistence(store, initialLayersData),
      },
      events: createLayerEventBus(),
    };
  });

  return (
    <LayerServicesContext.Provider value={context.services}>
      <LayerInteractionContext.Provider value={context.events}>
        {children}
      </LayerInteractionContext.Provider>
    </LayerServicesContext.Provider>
  );
}

export interface LayerSlotProps extends ViewProps {
  /** Render/stacking order (`zIndex`). Higher renders on top. */
  order: number;
  /** When true, touches pass through empty areas (`box-none`). */
  passThrough?: boolean;
  children?: React.ReactNode;
}

/** Positioning slot for a screen-space overlay (HUD, modals, controls). */
LayerOrchestrator.Layer = function LayerSlot({
  order,
  passThrough = false,
  style,
  children,
  ...rest
}: LayerSlotProps) {
  return (
    <View
      pointerEvents={passThrough ? "box-none" : "auto"}
      style={[StyleSheet.absoluteFill, { zIndex: order }, style]}
      {...rest}
    >
      {children}
    </View>
  );
};
