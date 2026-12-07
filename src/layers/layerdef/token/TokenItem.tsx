import React, { memo, useEffect, useRef } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { TokenImage } from "../../../components/TokenImage";
import { SETTLE_SPRING, type TokenAnim } from "./tokenAnimation";
import type { Token } from "./tokenTypes";

const HIGHLIGHT_COLOR = "#38bdf8";
const TOKEN_BORDER_WHITE = "#ffffff";
const TOKEN_SHADOW_COLOR = "#000000";
const LIFTED_Z_SCALE_THRESHOLD = 1.02;
const TOKEN_Z_HELD = 100;
const TOKEN_Z_HIGHLIGHTED = 20;
const TOKEN_Z_DEFAULT = 1;
const SHADOW_OFFSET_Y_BASE = 1.5;
const SHADOW_OFFSET_Y_LIFT = 5.5;
const SHADOW_OPACITY_BASE = 0.35;
const SHADOW_OPACITY_LIFT = 0.15;
const SHADOW_RADIUS_BASE = 2.5;
const SHADOW_RADIUS_LIFT = 6;
const ELEVATION_BASE = 4;
const ELEVATION_LIFT = 8;
const INNER_BORDER_WIDTH_RATIO = 0.45;

interface TokenItemProps {
  token: Token;
  homeX: number;
  homeY: number;
  diameter: number;
  borderWidth: number;
  gridSpacing: number;
  isHeld: boolean;
  isHighlighted: boolean;
  /** Exposes this token's shared values to the layer; returns cleanup. */
  registerAnim: (id: string, anim: TokenAnim) => () => void;
}

export const TokenItem = memo(function TokenItem({
  token,
  homeX,
  homeY,
  diameter,
  borderWidth,
  gridSpacing,
  isHeld,
  isHighlighted,
  registerAnim,
}: TokenItemProps) {
  const x = useSharedValue(homeX);
  const y = useSharedValue(homeY);
  const scale = useSharedValue(1);
  const lift = useSharedValue(0);
  const prevRef = useRef({ x: homeX, y: homeY, spacing: gridSpacing });

  useEffect(
    () => registerAnim(token.id, { x, y, scale, lift }),
    [token.id, x, y, scale, lift, registerAnim],
  );

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { x: homeX, y: homeY, spacing: gridSpacing };
    if (prev.spacing !== gridSpacing) {
      x.value = homeX;
      y.value = homeY;
      scale.value = 1;
      lift.value = 0;
    } else if (prev.x !== homeX || prev.y !== homeY) {
      x.value = withSpring(homeX, SETTLE_SPRING);
      y.value = withSpring(homeY, SETTLE_SPRING);
    }
  }, [homeX, homeY, gridSpacing, x, y, scale, lift]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: scale.value },
    ],
    zIndex:
      isHeld || scale.value > LIFTED_Z_SCALE_THRESHOLD
        ? TOKEN_Z_HELD
        : isHighlighted
          ? TOKEN_Z_HIGHLIGHTED
          : TOKEN_Z_DEFAULT,
    shadowOffset: {
      width: 0,
      height: SHADOW_OFFSET_Y_BASE + lift.value * SHADOW_OFFSET_Y_LIFT,
    },
    shadowOpacity: SHADOW_OPACITY_BASE + lift.value * SHADOW_OPACITY_LIFT,
    shadowRadius: SHADOW_RADIUS_BASE + lift.value * SHADOW_RADIUS_LIFT,
    elevation: ELEVATION_BASE + lift.value * ELEVATION_LIFT,
  }));

  const emphasized = isHeld || isHighlighted;
  const { imageUri } = token;

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: 0,
          top: 0,
          width: diameter,
          height: diameter,
          borderRadius: diameter / 2,
          backgroundColor: token.color,
          borderWidth: emphasized ? borderWidth + 1 : borderWidth,
          borderColor: emphasized
            ? HIGHLIGHT_COLOR
            : imageUri
              ? token.color
              : TOKEN_BORDER_WHITE,
          shadowColor: TOKEN_SHADOW_COLOR,
        },
        animatedStyle,
      ]}
      pointerEvents="none"
    >
      {imageUri && (
        <View
          style={{
            width: "100%",
            height: "100%",
            borderRadius: diameter / 2,
            overflow: "hidden",
            borderWidth: Math.max(1, borderWidth * INNER_BORDER_WIDTH_RATIO),
            borderColor: TOKEN_BORDER_WHITE,
          }}
        >
          <TokenImage uri={imageUri} />
        </View>
      )}
    </Animated.View>
  );
});
