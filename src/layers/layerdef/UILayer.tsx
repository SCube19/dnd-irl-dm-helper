import React from "react";
import { MapControlsOverlay } from "../../components/MapControlsOverlay";
import { useLayerStore } from "../orchestrator";
import { FogLayerKey, type FogLayerState } from "./FogLayer";
import { GridLayerKey } from "./grid";
import { InteractionMode } from "../interaction";

interface UILayerProps {
  mapName: string;
  onMapNameChange: (name: string) => void;
  onSave: () => void | Promise<void>;
  interactionMode: InteractionMode;
  onInteractionModeChange: (mode: InteractionMode) => void;
}

/** Screen-space HUD: connects the controls overlay to the layer store. */
export function UILayer({
  mapName,
  onMapNameChange,
  onSave,
  interactionMode,
  onInteractionModeChange,
}: UILayerProps) {
  const [fog, setFog] = useLayerStore(FogLayerKey);
  const [grid, setGrid] = useLayerStore(GridLayerKey);

  const updateFog = (patch: Partial<FogLayerState>) =>
    setFog((prev) => ({ ...prev, ...patch }));

  return (
    <MapControlsOverlay
      handleSave={onSave}
      mapName={mapName}
      setMapName={onMapNameChange}
      interactionMode={interactionMode}
      setInteractionMode={onInteractionModeChange}
      eraseSize={fog.eraseSize}
      setEraseSize={(eraseSize) => updateFog({ eraseSize })}
      gridSpacing={grid.spacing}
      setGridSpacing={(spacing) => setGrid({ spacing })}
      fogOfWarVisible={fog.visible}
      setFogOfWarVisible={(visible) => updateFog({ visible })}
      viewerRole={fog.viewerRole}
      setViewerRole={(viewerRole) => updateFog({ viewerRole })}
    />
  );
}