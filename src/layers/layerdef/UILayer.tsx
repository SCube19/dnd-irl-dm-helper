import React, { useState } from "react";
import { View } from "react-native";
import { MapControlsOverlay } from "../../components/MapControlsOverlay";
import { TokenBrushPanel } from "../../components/TokenBrushPanel";
import {
  useLayerStore,
  useSerializeLayers,
  type SerializedLayers,
} from "../orchestrator";
import { FogLayerKey, type FogLayerState } from "./FogLayer";
import { GridLayerKey } from "./grid";
import { TokenLayerKey, type TokenLayerState } from "./token";
import { InteractionMode } from "../interaction";
import { parseRgbString, toRgbString } from "../../utils/color";

const DEFAULT_TOKEN_RGB = { r: 239, g: 68, b: 68 };

interface UILayerProps {
  mapName: string;
  onMapNameChange: (name: string) => void;
  onSave: (layersData: SerializedLayers) => void | Promise<void>;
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
  const [isEditingName, setIsEditingName] = useState(false);
  const [fog, setFog] = useLayerStore(FogLayerKey);
  const [grid, setGrid] = useLayerStore(GridLayerKey);
  const [tokens, setTokens] = useLayerStore(TokenLayerKey);
  const serializeLayers = useSerializeLayers();

  const updateFog = (patch: Partial<FogLayerState>) =>
    setFog((prev) => ({ ...prev, ...patch }));
  const updateTokens = (patch: Partial<TokenLayerState>) =>
    setTokens((prev) => ({ ...prev, ...patch }));

  const handleSave = async () => {
    setIsEditingName(false);
    await onSave(serializeLayers());
  };

  return (
    <View style={{ flex: 1 }} pointerEvents="box-none">
      <MapControlsOverlay
        handleSave={handleSave}
        isEditingName={isEditingName}
        setIsEditingName={setIsEditingName}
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
    </View>
  );
}
