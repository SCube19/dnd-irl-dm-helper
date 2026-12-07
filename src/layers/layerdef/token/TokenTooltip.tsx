import React from "react";
import { View } from "react-native";
import Animated, {
  SharedValue,
  clamp,
  useAnimatedStyle,
  useDerivedValue,
} from "react-native-reanimated";
import { TokenImage } from "../../../components/TokenImage";
import { UI_COLORS } from "../../../constants/ui";
import { MAP_MAX_SCALE, MAP_MIN_SCALE } from "../../viewport";
import type { Token } from "./tokenTypes";

const TOOLTIP_BOX_SIZE = 168;
const TOOLTIP_HALF = TOOLTIP_BOX_SIZE / 2;
const ARROW_HALF_WIDTH = 9;
const ARROW_HEIGHT = 10;
const TOOLTIP_VERTICAL_CLEARANCE_PX = 16;
const TOP_HUD_RESERVE_PX = 72;
const TOOLTIP_EDGE_PADDING_PX = 10;
const ARROW_CORNER_INSET_PX = 18;
const TOOLTIP_TOKEN_GAP_PX = 12;
const TOOLTIP_Z_INDEX = 999;
const TOOLTIP_BORDER_RADIUS = 18;
const TOOLTIP_BG_COLOR = "rgba(15, 23, 42, 0.95)";
const TOOLTIP_BORDER_WIDTH = 3;
const TOOLTIP_PADDING = 6;
const TOOLTIP_SHADOW_OFFSET_Y = 8;
const TOOLTIP_SHADOW_OPACITY = 0.55;
const TOOLTIP_SHADOW_RADIUS = 14;
const TOOLTIP_ELEVATION = 14;
const TOOLTIP_IMAGE_RADIUS = 12;
const TOOLTIP_IMAGE_BG_COLOR = "rgba(30, 41, 59, 0.9)";

function computeTooltipPlacement(
  centerX: number,
  centerY: number,
  radius: number,
  s: number,
  tx: number,
  ty: number,
  imageWidth: number,
  containerWidth: number,
  containerHeight: number,
) {
  "worklet";
  const screenRadius = radius * s;
  const screenX = tx + centerX * s;
  const screenY = ty + centerY * s;
  const neededAbove =
    screenRadius + TOOLTIP_BOX_SIZE + TOOLTIP_VERTICAL_CLEARANCE_PX;

  const hasViewport = containerWidth > 0 && containerHeight > 0;
  const hasRoomBelow = !hasViewport || containerHeight - screenY >= neededAbove;
  const nearTopOfViewport =
    hasViewport && screenY - TOP_HUD_RESERVE_PX < neededAbove;
  const nearTopOfMap = centerY * s < neededAbove;
  const placeBelow = (nearTopOfViewport || nearTopOfMap) && hasRoomBelow;

  const minEdgeDist = TOOLTIP_HALF + TOOLTIP_EDGE_PADDING_PX;
  const leftDist = hasViewport ? Math.min(centerX * s, screenX) : centerX * s;
  const rightMapDist =
    imageWidth > 0 ? (imageWidth - centerX) * s : minEdgeDist;
  const rightDist = hasViewport
    ? Math.min(rightMapDist, containerWidth - screenX)
    : rightMapDist;

  let shiftX = 0;
  if (leftDist < minEdgeDist && rightDist > leftDist) {
    shiftX = minEdgeDist - leftDist;
  } else if (rightDist < minEdgeDist && leftDist > rightDist) {
    shiftX = -(minEdgeDist - rightDist);
  }
  const maxShiftX = TOOLTIP_HALF - ARROW_CORNER_INSET_PX;
  shiftX = clamp(shiftX, -maxShiftX, maxShiftX);

  const verticalOffset =
    (screenRadius + TOOLTIP_HALF + TOOLTIP_TOKEN_GAP_PX) *
    (placeBelow ? 1 : -1);

  return { s, placeBelow, shiftX, verticalOffset };
}

interface TokenTooltipProps {
  token: Token;
  centerX: number;
  centerY: number;
  radius: number;
  imageWidth: number;
  scale: SharedValue<number>;
  translationX: SharedValue<number>;
  translationY: SharedValue<number>;
  containerSize: { width: number; height: number };
}

/** Large image preview anchored above (or below) a token, counter-scaled. */
export function TokenTooltip({
  token,
  centerX,
  centerY,
  radius,
  imageWidth,
  scale,
  translationX,
  translationY,
  containerSize,
}: TokenTooltipProps) {
  const { width: containerWidth, height: containerHeight } = containerSize;

  const placement = useDerivedValue(() =>
    computeTooltipPlacement(
      centerX,
      centerY,
      radius,
      clamp(scale.value, MAP_MIN_SCALE, MAP_MAX_SCALE),
      translationX.value,
      translationY.value,
      imageWidth,
      containerWidth,
      containerHeight,
    ),
  );

  const boxStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: 1 / placement.value.s },
      { translateY: placement.value.verticalOffset },
      { translateX: placement.value.shiftX },
    ],
  }));

  const topArrowStyle = useAnimatedStyle(() => ({
    opacity: placement.value.placeBelow ? 1 : 0,
    transform: [{ translateX: -placement.value.shiftX }],
  }));

  const bottomArrowStyle = useAnimatedStyle(() => ({
    opacity: placement.value.placeBelow ? 0 : 1,
    transform: [{ translateX: -placement.value.shiftX }],
  }));

  if (!token.imageUri) return null;

  const arrowBase = {
    position: "absolute" as const,
    left: TOOLTIP_HALF - ARROW_HALF_WIDTH,
    width: 0,
    height: 0,
    borderLeftWidth: ARROW_HALF_WIDTH,
    borderRightWidth: ARROW_HALF_WIDTH,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  };

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: centerX - TOOLTIP_HALF,
          top: centerY - TOOLTIP_HALF,
          width: TOOLTIP_BOX_SIZE,
          height: TOOLTIP_BOX_SIZE,
          zIndex: TOOLTIP_Z_INDEX,
        },
        boxStyle,
      ]}
      pointerEvents="none"
    >
      <Animated.View
        style={[
          arrowBase,
          {
            top: -ARROW_HALF_WIDTH,
            borderBottomWidth: ARROW_HEIGHT,
            borderBottomColor: token.color,
          },
          topArrowStyle,
        ]}
      />
      <View
        style={{
          width: TOOLTIP_BOX_SIZE,
          height: TOOLTIP_BOX_SIZE,
          borderRadius: TOOLTIP_BORDER_RADIUS,
          backgroundColor: TOOLTIP_BG_COLOR,
          borderWidth: TOOLTIP_BORDER_WIDTH,
          borderColor: token.color,
          padding: TOOLTIP_PADDING,
          shadowColor: UI_COLORS.BLACK,
          shadowOffset: { width: 0, height: TOOLTIP_SHADOW_OFFSET_Y },
          shadowOpacity: TOOLTIP_SHADOW_OPACITY,
          shadowRadius: TOOLTIP_SHADOW_RADIUS,
          elevation: TOOLTIP_ELEVATION,
        }}
      >
        <View
          style={{
            flex: 1,
            borderRadius: TOOLTIP_IMAGE_RADIUS,
            overflow: "hidden",
            backgroundColor: TOOLTIP_IMAGE_BG_COLOR,
          }}
        >
          <TokenImage uri={token.imageUri} />
        </View>
      </View>
      <Animated.View
        style={[
          arrowBase,
          {
            bottom: -ARROW_HALF_WIDTH,
            borderTopWidth: ARROW_HEIGHT,
            borderTopColor: token.color,
          },
          bottomArrowStyle,
        ]}
      />
    </Animated.View>
  );
}
