import type { XY } from "../../types/common";
import type { LayerDispatch } from "./events";

export enum InteractionMode {
  PAN = "pan",
  DRAW = "draw",
  RECT = "rect",
  GRID = "grid",
}

export type PointEventMapper = (dispatch: LayerDispatch, point: XY) => void;
export type RectEventMapper = (
  dispatch: LayerDispatch,
  start: XY,
  end: XY,
) => void;

export type RectVariant = "reveal";

export interface RectSelectBinding {
  variant: RectVariant;
  onSelect: RectEventMapper;
}

/**
 * Declares which raw gestures are enabled in a mode and which granular
 * `LayerEventMap` events they emit. Defining a handler enables that gesture.
 */
export interface ModeBinding {
  panZoom?: boolean;
  onTap?: PointEventMapper;
  onStroke?: PointEventMapper;
  rectSelect?: RectSelectBinding;
}

export const RECT_VARIANT_STYLES: Record<
  RectVariant,
  { borderColor: string; backgroundColor: string }
> = {
  reveal: {
    borderColor: "rgba(50, 150, 255, 0.8)",
    backgroundColor: "rgba(50, 150, 255, 0.3)",
  },
};

export const MODE_BINDINGS: Record<InteractionMode, ModeBinding> = {
  [InteractionMode.PAN]: {
    panZoom: true,
    onTap: (dispatch, point) => dispatch("mapInspect", { point }),
  },
  [InteractionMode.GRID]: {
    panZoom: true,
  },
  [InteractionMode.DRAW]: {
    onStroke: (dispatch, point) => dispatch("fogRevealPoint", { point }),
  },
  [InteractionMode.RECT]: {
    rectSelect: {
      variant: "reveal",
      onSelect: (dispatch, start, end) =>
        dispatch("fogRevealRect", { start, end }),
    },
  },
};
