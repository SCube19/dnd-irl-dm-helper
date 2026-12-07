import { useState } from "react";
import {
  Image,
  StyleSheet,
  ImageSourcePropType,
  View,
  Pressable,
  Text,
} from "react-native";

import turbulence from "../../../assets/turbulence.svg";

const DEFAULT_MAP_CARD_NAME = "Unnamed";
const GLARE_BOTTOM_OFFSET = "90%";
const GLARE_BLUR_FILTER = "blur(50px)";
const GLARE_TRANSFORM = "rotate(117deg) skewX(242deg)";
const GLARE_HEIGHT_PX = 50;

const styles = StyleSheet.create({
  cover: {
    width: "100%",
    height: "100%",
    position: "absolute",
  },
  glare: {
    bottom: GLARE_BOTTOM_OFFSET,
    filter: GLARE_BLUR_FILTER,
    left: 0,
    position: "absolute",
    right: 0,
    transform: GLARE_TRANSFORM,
    height: GLARE_HEIGHT_PX,
  },
});

interface MapCardProps {
  photoUri?: ImageSourcePropType;
  mapName?: string;
  onPress?: () => void;
  onDelete?: () => void;
}

const MapCard = ({ photoUri, mapName, onPress, onDelete }: MapCardProps) => {
  const [show, setShow] = useState(false);

  const handleDelete = (e: any) => {
    e.stopPropagation();
    onDelete?.();
  };

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setShow(true)}
      onHoverOut={() => setShow(false)}
      className="relative w-full pb-[100%] bg-base-100 rounded-box shadow-md overflow-hidden flex items-center justify-center cursor-pointer transform transition duration-200 hover:scale-[1.02]"
      style={{ aspectRatio: "1/1" }}
    >
      {photoUri ? (
        <>
          <View className="transition-none absolute z-20 inset-0 transparent hover:bg-white/20 hover:backdrop-blur-sm">
            {show && (
              <Text className="flex h-full justify-center items-center color-base-100 font-extrabold sm:text-sm md:text-md lg:text-lg xl:text-xl text-center text-shadow-lg wrap-anywhere m-auto p-4">
                {mapName || DEFAULT_MAP_CARD_NAME}
              </Text>
            )}
            {onDelete && (
              <Pressable
                onPress={handleDelete}
                className="absolute top-2 right-2 z-30 w-8 h-8 bg-error rounded-full items-center justify-center shadow-lg active:scale-95"
              >
                <Text className="color-white font-bold text-lg leading-none">
                  ×
                </Text>
              </Pressable>
            )}
          </View>
          <View className="absolute inset-0 w-full h-full">
            <Image
              source={photoUri}
              resizeMode="cover"
              style={styles.cover}
              className="transition"
            />
            <View style={styles.glare} className="bg-white" />
          </View>
        </>
      ) : (
        <View className="absolute inset-0 w-full h-full bg-base-100 border-box border-base-300 flex items-center justify-center rounded-box">
          <Text className="text-6xl/10 font-light">+</Text>
          <Image
            className="opacity-30 bg-blend-overlay h-full w-full"
            source={turbulence}
            style={styles.cover}
          />
        </View>
      )}
    </Pressable>
  );
};

export default MapCard;
