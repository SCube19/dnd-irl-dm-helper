import type { XY } from "../../types/common";
import type { LayerDispatch } from "./events";

export enum InteractionMode {
  PAN = "pan",
  DRAW = "draw",
  RECT = "rect",
  COVER = "cover",
  COVER_RECT = "cover_rect",
  TOKEN_ADD = "token_add",
  TOKEN_MOVE = "token_move",
  TOKEN_REMOVE = "token_remove",
  GRID = "grid",
}

export type PointEventMapper = (dispatch: LayerDispatch, point: XY) => void;
export type OptionalPointEventMapper = (
  dispatch: LayerDispatch,
  point?: XY,
) => void;
export type RectEventMapper = (
  dispatch: LayerDispatch,
  start: XY,
  end: XY,
) => void;

export type RectVariant = "reveal" | "cover";

export interface DragBinding {
  onStart: PointEventMapper;
  onMove: PointEventMapper;
  onEnd: OptionalPointEventMapper;
}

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
  drag?: DragBinding;
}

export const RECT_VARIANT_STYLES: Record<
  RectVariant,
  { borderColor: string; backgroundColor: string }
> = {
  reveal: {
    borderColor: "rgba(50, 150, 255, 0.8)",
    backgroundColor: "rgba(50, 150, 255, 0.3)",
  },
  cover: {
    borderColor: "rgba(30, 41, 59, 0.9)",
    backgroundColor: "rgba(15, 23, 42, 0.55)",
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
  [InteractionMode.COVER]: {
    onStroke: (dispatch, point) => dispatch("fogHidePoint", { point }),
  },
  [InteractionMode.RECT]: {
    rectSelect: {
      variant: "reveal",
      onSelect: (dispatch, start, end) =>
        dispatch("fogRevealRect", { start, end }),
    },
  },
  [InteractionMode.COVER_RECT]: {
    rectSelect: {
      variant: "cover",
      onSelect: (dispatch, start, end) =>
        dispatch("fogHideRect", { start, end }),
    },
  },
  [InteractionMode.TOKEN_ADD]: {
    onTap: (dispatch, point) => dispatch("tokenPlace", { point }),
  },
  [InteractionMode.TOKEN_MOVE]: {
    drag: {
      onStart: (dispatch, point) => dispatch("tokenDragStart", { point }),
      onMove: (dispatch, point) => dispatch("tokenDragMove", { point }),
      onEnd: (dispatch, point) => dispatch("tokenDragEnd", { point }),
    },
  },
  [InteractionMode.TOKEN_REMOVE]: {
    onTap: (dispatch, point) => dispatch("tokenRemove", { point }),
  },
};
