import { defineLayerKey } from "../../orchestrator";
import { toRgbString, type RgbColor } from "../../../utils/color";

export type TokenSize = 1 | 2 | 3 | 4;
export const TOKEN_SIZES: readonly TokenSize[] = [1, 2, 3, 4];

const TOKEN_LAYER_ID = "tokens";
const DEFAULT_TOKEN_SIZE: TokenSize = 1;
const TOKEN_ID_PREFIX = "token-";
const TOKEN_ID_RADIX = 36;
const TOKEN_ID_SUFFIX_START = 2;
const TOKEN_ID_SUFFIX_END = 7;

export const DEFAULT_TOKEN_RGB: RgbColor = { r: 239, g: 68, b: 68 };
export const DEFAULT_TOKEN_COLOR = toRgbString(DEFAULT_TOKEN_RGB);

export interface GridCell {
  gridX: number;
  gridY: number;
}

/** A token anchored at its top-left cell, covering `size × size` cells. */
export interface Token extends GridCell {
  id: string;
  color: string;
  size: TokenSize;
  imageUri?: string;
}

export interface TokenLayerState {
  tokens: Token[];
  activeColor: string;
  activeSize: TokenSize;
  activeImageUri?: string;
}

export const DEFAULT_TOKEN_STATE: TokenLayerState = {
  tokens: [],
  activeColor: DEFAULT_TOKEN_COLOR,
  activeSize: DEFAULT_TOKEN_SIZE,
  activeImageUri: undefined,
};

export const TokenLayerKey = defineLayerKey(
  TOKEN_LAYER_ID,
  DEFAULT_TOKEN_STATE,
);

/** Saved shape; maps saved before token sizes existed have no `size`. */
export type PersistedToken = Omit<Token, "size"> & { size?: unknown };

export interface PersistedTokenLayerState
  extends Partial<Omit<TokenLayerState, "tokens" | "activeSize">> {
  tokens?: PersistedToken[];
  activeSize?: unknown;
}

export const isTokenSize = (value: unknown): value is TokenSize =>
  TOKEN_SIZES.includes(value as TokenSize);

export const normalizeToken = (token: PersistedToken): Token => ({
  ...token,
  size: isTokenSize(token.size) ? token.size : DEFAULT_TOKEN_SIZE,
});

export const createTokenId = () =>
  `${TOKEN_ID_PREFIX}${Date.now()}-${Math.random()
    .toString(TOKEN_ID_RADIX)
    .slice(TOKEN_ID_SUFFIX_START, TOKEN_ID_SUFFIX_END)}`;
