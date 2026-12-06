import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  SafeAreaView,
  Image,
  useWindowDimensions,
  Text,
} from "react-native";
import { MapInteractionConnector } from "../components/MapInteractionConnector";
import { MapControlsOverlay } from "../components/MapControlsOverlay";
import "../styles/global.css";
import FogShader from "../shaders/FogShader";
import { useMapTransform } from "../hooks/useMapTransform";
import { useFogOfWar } from "../hooks/useFogOfWar";
import * as MapDataStorage from "../utils/MapDataStorage";
import { Point, Measure } from "../types/common";
import { ViewerRole } from "../types/common";
import {
  GridLayer,
  InteractionMode,
  GridLayerKey,
  LayerOrchestrator,
  MapSpaceProvider,
  useLayerStore,
} from "../layers";

interface MapScreenProps {
  route: any;
}

const maxScale: number = 5;
const minScale: number = 0.25;
const initialScale: number = 1;
const maxResolution = 1024;

function MapScreen({ route }: MapScreenProps) {
  return (
    <LayerOrchestrator>
      <MapScreenContent route={route} />
    </LayerOrchestrator>
  );
}

function MapScreenContent({ route }: MapScreenProps) {
  const [, setGridState] = useLayerStore(GridLayerKey);
  const { map: mapUri } = route.params || {};

  const [interactionMode, setInteractionMode] = useState<InteractionMode>(
    InteractionMode.PAN,
  );
  const [eraseSize, setEraseSize] = useState<number>(1);

  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [isMapReady, setIsMapReady] = useState(false);

  const [mapName, setMapName] = useState<string>("");
  const [isEditingName, setIsEditingName] = useState(false);

  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const containerSize = { width: windowWidth, height: windowHeight };

  const [fogOfWarVisible, setFogOfWarVisible] = useState<boolean>(true);
  const [viewerRole, setViewerRole] = useState<ViewerRole>("dm");

  const {
    gridSpacing,
    setGridSpacing,
    gridWidth,
    gridHeight,
    revealTexture,
    handleReveal,
    handleHide,
    resetFogOfWar,
    getFogEpochNow,
  } = useFogOfWar(imageSize, 15);

  useEffect(() => {
    setGridState({ spacing: gridSpacing });
  }, [gridSpacing, setGridState]);

  // Load initial data
  useEffect(() => {
    const loadInit = async () => {
      if (!mapUri) return;

      const session = await MapDataStorage.getMapData(mapUri);
      const displayUri = session.imageUri || mapUri;

      const getDimensions = (): Promise<{ width: number; height: number }> => {
        if (typeof displayUri === "number") {
          const resolved = Image.resolveAssetSource(displayUri);
          return Promise.resolve({
            width: resolved.width,
            height: resolved.height,
          });
        }
        return new Promise((resolve) => {
          Image.getSize(displayUri, (width, height) =>
            resolve({ width, height }),
          );
        });
      };

      const originalSize = await getDimensions();
      const downScaleFactor =
        Math.max(originalSize.width, originalSize.height) > maxResolution
          ? Math.max(originalSize.width, originalSize.height) / maxResolution
          : 1;

      const calculatedSize = {
        width: originalSize.width / downScaleFactor,
        height: originalSize.height / downScaleFactor,
      };

      setImageSize(calculatedSize);
      setGridSpacing(session.gridSpacing || 15);
      setMapName(session.name || "Unnamed Map");
      if (session.revealedSquares && session.revealedSquares.length > 0) {
        const points = session.revealedSquares;
        for (const p of points) {
          handleReveal(new Point(p.x, p.y), { width: 1, height: 1 });
        }
      }
      setIsLoading(false);
    };

    loadInit();
  }, [mapUri, setGridSpacing, handleReveal]);

  const mapTransform = useMapTransform(
    containerSize,
    { width: imageSize.width, height: imageSize.height },
    initialScale,
  );

  const [currentDisplayUri, setCurrentDisplayUri] = useState<any>(mapUri);

  useEffect(() => {
    const fetchUri = async () => {
      if (mapUri) {
        const session = await MapDataStorage.getMapData(mapUri);
        setCurrentDisplayUri(session.imageUri || mapUri);
      }
    };
    fetchUri();
  }, [mapUri]);

  const handleSave = async () => {
    if (!mapUri) return;
    const revealedPoints: { x: number; y: number }[] = [];
    await MapDataStorage.saveMapData(mapUri, {
      name: mapName,
      revealedSquares: revealedPoints,
      gridSpacing: gridSpacing,
      imageUri: currentDisplayUri,
    });
    setIsEditingName(false);
    alert("Map state saved!");
  };

  const onDrawProxy = (p: { x: number; y: number }) => {
    const centerGridX = Math.floor(p.x / gridSpacing);
    const centerGridY = Math.floor(p.y / gridSpacing);
    const half = Math.floor(eraseSize / 2);
    handleReveal(new Point(centerGridX - half, centerGridY - half), {
      width: eraseSize,
      height: eraseSize,
    });
  };

  const onTouchProxy = (p: { x: number; y: number }) => {
    const centerGridX = Math.floor(p.x / gridSpacing);
    const centerGridY = Math.floor(p.y / gridSpacing);
    const half = Math.floor(eraseSize / 2);
    // Toggle: if center cell is revealed, hide; otherwise reveal
    const centerIndex = centerGridY * gridWidth + centerGridX;
    const isRevealed = false;
    const handler = isRevealed ? handleHide : handleReveal;
    handler(new Point(centerGridX - half, centerGridY - half), {
      width: eraseSize,
      height: eraseSize,
    });
  };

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
        style={{
          width: containerSize.width,
          height: containerSize.height,
        }}
        className="bg-base-300"
      >
        <MapInteractionConnector
          transform={mapTransform}
          maxScale={maxScale}
          minScale={minScale}
          onTouch={onTouchProxy}
          onDraw={onDrawProxy}
          onRectSelect={(start: any, end: any) => {
            const minX = Math.floor(Math.min(start.x, end.x) / gridSpacing);
            const minY = Math.floor(Math.min(start.y, end.y) / gridSpacing);
            const maxX = Math.floor(Math.max(start.x, end.x) / gridSpacing);
            const maxY = Math.floor(Math.max(start.y, end.y) / gridSpacing);
            handleReveal(new Point(minX, minY), {
              width: maxX - minX + 1,
              height: maxY - minY + 1,
            });
          }}
          mode={
            interactionMode === InteractionMode.GRID
              ? InteractionMode.PAN
              : interactionMode
          }
        >
          <View
            style={{
              width: imageSize.width,
              height: imageSize.height,
              position: "relative",
              opacity: isMapReady ? 1 : 0,
            }}
            className="transition-opacity duration-300"
          >
            <MapSpaceProvider
              imageSize={imageSize}
              scale={mapTransform.scale}
              translationX={mapTransform.translationX}
              translationY={mapTransform.translationY}
              containerSize={containerSize}
            >
              <Image
                source={
                  typeof currentDisplayUri === "string"
                    ? { uri: currentDisplayUri }
                    : currentDisplayUri
                }
                style={{
                  width: imageSize.width,
                  height: imageSize.height,
                }}
                onLoad={() => {
                  setTimeout(() => setIsMapReady(true), 50);
                }}
              />
              <View className="w-full h-full absolute z-20 left-0 top-0">
                {fogOfWarVisible && (
                  <FogShader
                    shaderSize={{
                      width: imageSize.width,
                      height: imageSize.height,
                    }}
                    squareSize={{
                      width: gridSpacing,
                      height: gridSpacing,
                    }}
                    revealTexture={revealTexture}
                    fogOpacity={viewerRole === "dm" ? 0.35 : 1.0}
                    getFogEpochNow={getFogEpochNow}
                  />
                )}
              </View>
              <GridLayer />
            </MapSpaceProvider>
          </View>
        </MapInteractionConnector>

        <MapControlsOverlay
          handleSave={handleSave}
          isEditingName={isEditingName}
          setIsEditingName={setIsEditingName}
          mapName={mapName}
          setMapName={setMapName}
          interactionMode={interactionMode}
          setInteractionMode={setInteractionMode}
          eraseSize={eraseSize}
          setEraseSize={setEraseSize}
          gridSpacing={gridSpacing}
          setGridSpacing={setGridSpacing}
          clearFogOfWar={resetFogOfWar}
          fogOfWarVisible={fogOfWarVisible}
          setFogOfWarVisible={setFogOfWarVisible}
          viewerRole={viewerRole}
          setViewerRole={setViewerRole}
        />
      </View>
    </SafeAreaView>
  );
}

export default MapScreen;
