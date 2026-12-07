import React from "react";
import { MapControlsOverlay } from "../../components/MapControlsOverlay";
import { TokenBrushPanel } from "../../components/TokenBrushPanel";
import { useLayerStore, useSerializeLayers, type SerializedLayers } from "../orchestrator";
import { FogLayerKey, type FogLayerState } from "./FogLayer";
import { GridLayerKey } from "./grid";
import {
  DEFAULT_TOKEN_RGB,
  TokenLayerKey,
  type TokenLayerState,
} from "./token";
import { InteractionMode } from "../interaction";
import { parseRgbString, toRgbString } from "../../utils/color";

interface UILayerProps {
  mapName: string;
  onMapNameChange: (name: string) => void;
  onSave: (layers: SerializedLayers) => void | Promise<void>;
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
  const [tokens, setTokens] = useLayerStore(TokenLayerKey);
  const serializeLayers = useSerializeLayers();

  const updateFog = (patch: Partial<FogLayerState>) =>
    setFog((prev) => ({ ...prev, ...patch }));
  const updateTokens = (patch: Partial<TokenLayerState>) =>
    setTokens((prev) => ({ ...prev, ...patch }));

  return (
    <MapControlsOverlay
      handleSave={() => onSave(serializeLayers())}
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
      tokenPanel={
        <TokenBrushPanel
          color={parseRgbString(tokens.activeColor, DEFAULT_TOKEN_RGB)}
          onColorChange={(c) => updateTokens({ activeColor: toRgbString(c) })}
          size={tokens.activeSize}
          onSizeChange={(activeSize) => updateTokens({ activeSize })}
          imageUri={tokens.activeImageUri}
          onImageChange={(activeImageUri) => updateTokens({ activeImageUri })}
        />
      }
    />
  );
}
