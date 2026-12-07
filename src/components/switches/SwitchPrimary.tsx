import React, { useEffect } from "react";
import "../../styles/global.css";
import { View, Image, Pressable } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
} from "react-native-reanimated";
import turbulence from "../../../assets/turbulence.svg";

const SWITCH_WIDTH = 56;
const SWITCH_THUMB_SIZE = 24;
const SWITCH_PADDING = 4;
const SWITCH_SPRING_CONFIG = { mass: 0.8, damping: 15, stiffness: 200 };
const THUMB_STRETCH_MIDPOINT = 0.5;
const THUMB_STRETCH_PX = 8;

interface SwitchPrimaryProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  className?: string;
}

const SwitchPrimary = ({
  value,
  onValueChange,
  className,
}: SwitchPrimaryProps) => {
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(value ? 1 : 0, SWITCH_SPRING_CONFIG);
  }, [value]);

  const activeOpacityStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: interpolate(
          progress.value,
          [0, 1],
          [SWITCH_PADDING, SWITCH_WIDTH - SWITCH_THUMB_SIZE - SWITCH_PADDING],
        ),
      },
    ],
    width: interpolate(
      progress.value,
      [0, THUMB_STRETCH_MIDPOINT, 1],
      [SWITCH_THUMB_SIZE, SWITCH_THUMB_SIZE + THUMB_STRETCH_PX, SWITCH_THUMB_SIZE],
    ),
  }));

  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      className={`${className || ""} h-8 w-14 justify-center active:scale-95 transition-transform duration-150`}
    >
      <View
        className="w-full h-full bg-base-300 rounded-full overflow-hidden border border-base-100 shadow-inner justify-center relative pointer-events-none"
        pointerEvents="none"
      >
        <Animated.View
          className="absolute right-0 bottom-0 left-0 top-0 bg-secondary-lighter"
          style={activeOpacityStyle}
        />
        <Image
          className="opacity-30 mix-blend-overlay h-full w-full absolute pointer-events-none"
          source={turbulence}
          resizeMode="repeat"
        />
        <Animated.View
          className="absolute h-6 bg-base-100 rounded-full shadow-lg border border-base-200"
          style={[{ left: 0 }, thumbStyle]}
        />
      </View>
    </Pressable>
  );
};

export default SwitchPrimary;
