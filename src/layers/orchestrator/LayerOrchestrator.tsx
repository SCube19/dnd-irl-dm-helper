import React, { useState } from "react";
import { StyleSheet, View, type ViewProps } from "react-native";
import {
  createLayerEventBus,
  LayerInteractionContext,
} from "../interaction/events";
import { LayerServicesContext } from "./OrchestratorContext";
import { createLayerStore } from "./store";

export interface LayerOrchestratorProps {
  children: React.ReactNode;
}

/**
 * Root container for map layers. Owns the shared layer store and interaction
 * event bus, exposing them via separate contexts so map-space and screen-space
 * layers can share state and dispatch/subscribe to events cleanly.
 */
export function LayerOrchestrator({ children }: LayerOrchestratorProps) {
  const [context] = useState(() => ({
    services: { store: createLayerStore() },
    events: createLayerEventBus(),
  }));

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
