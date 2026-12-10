import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  SafeAreaView,
  Image,
  useWindowDimensions,
  Text,
} from "react-native";
import "../styles/global.css";
import { useMapTransform } from "../hooks/useMapTransform";
import { useLatest } from "../hooks/useLatest";
import * as MapDataStorage from "../utils/MapDataStorage";
import {
  InteractionMode,
  LayerOrchestrator,
  OrchestratedInteractionConnector,
  FogLayer,
  GridLayer,
  GridLayerKey,
  TokenLayer,
  UILayer,
  MapSpaceLayerView,
  MAP_INITIAL_SCALE,
  MAP_MAX_SCALE,
  MAP_MIN_SCALE,
  HUD_Z,
  LAYER_Z,
  createRecordLayerStorage,
  type SerializedLayers,
} from "../layers";

const MAX_RESOLUTION = 1024;
const DEFAULT_MAP_NAME = "Unnamed Map";

interface MapScreenProps {
  route: any;
}

/** Size of a stored image URI or a bundled asset (e.g. the placeholder map). */
function getImageDimensions(
  uri: string | number,
): Promise<{ width: number; height: number }> {
  const fallback = { width: MAX_RESOLUTION, height: MAX_RESOLUTION };
  if (typeof uri === "number") {
    const { width, height } = Image.resolveAssetSource(uri) ?? {};
    return Promise.resolve(width && height ? { width, height } : fallback);
  }
  return new Promise((resolve) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      () => resolve(fallback),
    );
  });
}

function MapScreen({ route }: MapScreenProps) {
  const { map: mapUri } = route.params || {};

  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [currentDisplayUri, setCurrentDisplayUri] = useState<any>(mapUri);
  const [mapName, setMapName] = useState<string>("");
  const [initialLayersData, setInitialLayersData] = useState<
    SerializedLayers | undefined
  >(undefined);
  const [interactionMode, setInteractionMode] = useState<InteractionMode>(
    InteractionMode.PAN,
  );

  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const containerSize = useMemo(
    () => ({ width: windowWidth, height: windowHeight }),
    [windowWidth, windowHeight],
  );
  const mapTransform = useMapTransform(
    containerSize,
    imageSize,
    MAP_INITIAL_SCALE,
  );
  const metaRef = useLatest({ mapUri, mapName, currentDisplayUri });

  const layerStorage = useMemo(
    () =>
      createRecordLayerStorage(initialLayersData, async (layers) => {
        const meta = metaRef.current;
        if (!meta.mapUri) return;
        await MapDataStorage.saveMapData(meta.mapUri, {
          name: meta.mapName,
          imageUri: meta.currentDisplayUri,
          layers,
        });
        alert("Map state saved!");
      }),
    [initialLayersData, metaRef],
  );

  useEffect(() => {
    const loadInit = async () => {
      if (!mapUri) return;

      const session = await MapDataStorage.getMapData(mapUri);
      const displayUri = session.imageUri || mapUri;
      const originalSize = await getImageDimensions(displayUri);
      const maxDim = Math.max(originalSize.width, originalSize.height);
      const downScale =
        maxDim > MAX_RESOLUTION ? maxDim / MAX_RESOLUTION : 1;

      setImageSize({
        width: originalSize.width / downScale,
        height: originalSize.height / downScale,
      });
      setMapName(session.name || DEFAULT_MAP_NAME);
      setCurrentDisplayUri(displayUri);
      setInitialLayersData({
        ...(session.gridSpacing
          ? { [GridLayerKey.id]: { spacing: session.gridSpacing } }
          : {}),
        ...(session.layers ?? {}),
      });
      setIsLoading(false);
    };

    loadInit();
  }, [mapUri]);

  if (isLoading || imageSize.width === 0) {
    return (
      <SafeAreaView className="bg-base-200 h-full w-screen items-center justify-center">
        <Text className="text-content-base text-xl">Loading Map...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="bg-base-200 h-full w-screen">
      <View
        style={{ width: containerSize.width, height: containerSize.height }}
        className="bg-base-300"
      >
        <LayerOrchestrator key={String(mapUri)} storage={layerStorage}>
          <OrchestratedInteractionConnector
            transform={mapTransform}
            imageSize={imageSize}
            maxScale={MAP_MAX_SCALE}
            minScale={MAP_MIN_SCALE}
            mode={interactionMode}
          >
            <MapSpaceLayerView zIndex={LAYER_Z.MAP}>
              <Image
                source={
                  typeof currentDisplayUri === "string"
                    ? { uri: currentDisplayUri }
                    : currentDisplayUri
                }
                style={{ width: imageSize.width, height: imageSize.height }}
              />
            </MapSpaceLayerView>
            <GridLayer />
            <TokenLayer />
            <FogLayer />
          </OrchestratedInteractionConnector>

          <LayerOrchestrator.Layer order={HUD_Z.CONTROLS} passThrough>
            <UILayer
              mapName={mapName}
              onMapNameChange={setMapName}
              interactionMode={interactionMode}
              onInteractionModeChange={setInteractionMode}
            />
          </LayerOrchestrator.Layer>
        </LayerOrchestrator>
      </View>
    </SafeAreaView>
  );
}

export default MapScreen;
