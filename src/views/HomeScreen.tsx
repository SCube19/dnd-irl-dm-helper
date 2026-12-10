import React, { useState, useCallback } from "react";
import { View, Text, SafeAreaView, Image, ScrollView } from "react-native";
import MapCard from "../components/cards/MapCard";
import UploadPopup from "../components/UploadPopup";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import * as ImageStorage from "../utils/ImageStorage";
import * as MapDataStorage from "../utils/MapDataStorage";
import { ROUTES } from "../constants/ui";

const HEADER_IMAGE = require("../../assets/dndheader.png");
const PLACEHOLDER_MAP = require("../../assets/placeholders/1.png");
const PLACEHOLDER_MAP_NAME = "Castle Entrance";
const DEFAULT_MAP_NAME_PREFIX = "Map";

function HomeScreen() {
  const [uploadVisible, setUploadVisible] = useState<boolean>(false);
  const [savedImages, setSavedImages] = useState<{ id: string; uri: string }[]>(
    [],
  );
  const [mapStates, setMapStates] = useState<Record<string, any>>({});
  const navigation = useNavigation<any>();

  const fetchData = async () => {
    const [images, states] = await Promise.all([
      ImageStorage.getImages(),
      MapDataStorage.getAllMapData(),
    ]);
    setSavedImages(images);
    setMapStates(states);
  };

  const handleUpload = async (imageUri: string, name: string) => {
    try {
      const saved = await ImageStorage.saveImage(imageUri);
      await MapDataStorage.saveMapData(saved.id, {
        name,
        imageUri: saved.uri,
      });
      setUploadVisible(false);
      await fetchData();
      navigation.navigate(ROUTES.MAP, { map: saved.id });
    } catch (e) {
      console.error("Failed to save and upload image:", e);
    }
  };

  const handleDeleteMap = async (id: string) => {
    try {
      await ImageStorage.deleteImage(id);
      await MapDataStorage.deleteMapData(id);
      await fetchData();
    } catch (e) {
      console.error("Failed to delete map:", e);
    }
  };

  const navigateToMap = (uri: string) => {
    navigation.navigate(ROUTES.MAP, { map: uri });
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, []),
  );

  return (
    <SafeAreaView className="bg-base-200 h-full w-screen">
      <ScrollView className="h-full w-screen px-5">
        <View className="flex items-center mt-8">
          <Image resizeMode="contain" source={HEADER_IMAGE} className="w-64 h-32" />
        </View>

        <View className="mb-20">
          <Text className="text-center color-content-base font-bold text-3xl my-8">
            Battle Maps
          </Text>

          <View className="flex-row flex-wrap justify-center gap-6 max-w-6xl mx-auto">
            <View className="w-40 sm:w-48">
              <MapCard onPress={() => setUploadVisible(true)} />
              <Text className="text-center mt-2 font-semibold text-content-base/60">
                New Map
              </Text>
            </View>

            <View className="w-40 sm:w-48">
              <MapCard
                photoUri={PLACEHOLDER_MAP}
                mapName={PLACEHOLDER_MAP_NAME}
                onPress={() => navigateToMap(PLACEHOLDER_MAP)}
              />
              <Text className="text-center mt-2 font-bold text-content-base">
                {PLACEHOLDER_MAP_NAME}
              </Text>
            </View>

            {savedImages.map((savedImg, index) => {
              const session = mapStates[savedImg.id];
              const mapName =
                session?.name || `${DEFAULT_MAP_NAME_PREFIX} ${index + 1}`;
              const displayUri = session?.imageUri || savedImg.uri;

              return (
                <View key={`saved-${savedImg.id}`} className="w-40 sm:w-48">
                  <MapCard
                    photoUri={{ uri: displayUri }}
                    mapName={mapName}
                    onPress={() => navigateToMap(savedImg.id)}
                    onDelete={() => handleDeleteMap(savedImg.id)}
                  />
                  <View className="flex-row items-center justify-center mt-2 gap-2">
                    <Text
                      className="text-center font-bold text-content-base truncate"
                      numberOfLines={1}
                    >
                      {mapName}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {savedImages.length === 0 && (
            <View className="mt-20 items-center opacity-40">
              <Text className="text-content-base text-lg font-medium">
                No maps uploaded yet.
              </Text>
              <Text className="text-content-base text-sm italic mt-1">
                Tap "+" to start your adventure!
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <UploadPopup
        isVisible={uploadVisible}
        onUpload={handleUpload}
        onClose={() => setUploadVisible(false)}
      />
    </SafeAreaView>
  );
}

export default HomeScreen;
