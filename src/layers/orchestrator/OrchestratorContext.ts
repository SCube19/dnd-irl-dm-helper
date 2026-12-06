import { createContext, useContext } from "react";
import type { LayerStore } from "./store";

export interface LayerServices {
  store: LayerStore;
}

export const LayerServicesContext = createContext<LayerServices | null>(null);

export function useLayerServices(): LayerServices {
  const services = useContext(LayerServicesContext);
  if (!services) {
    throw new Error("Layer hooks must be used inside <LayerOrchestrator>.");
  }
  return services;
}
