const HEX_RADIX = 16;
const HEX_BYTE_LENGTH = 2;
const HUE_SECTOR_DEG = 60;
const PERCENT_MAX = 100;

export const RGB_CHANNEL_MAX = 255;
export const HUE_CIRCLE_DEG = 360;

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export const toRgbString = ({ r, g, b }: RgbColor) => `rgb(${r}, ${g}, ${b})`;

/** Parses "rgb(r, g, b)"; returns `fallback` for anything else. */
export function parseRgbString(css: string, fallback: RgbColor): RgbColor {
  const match = css.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  return match ? { r: +match[1], g: +match[2], b: +match[3] } : fallback;
}

export const isSameRgb = (a: RgbColor, b: RgbColor) =>
  a.r === b.r && a.g === b.g && a.b === b.b;

export function rgbToHex({ r, g, b }: RgbColor): string {
  const hex = (n: number) =>
    Math.max(0, Math.min(RGB_CHANNEL_MAX, Math.round(n)))
      .toString(HEX_RADIX)
      .padStart(HEX_BYTE_LENGTH, "0")
      .toUpperCase();
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** Accepts "#RGB" / "#RRGGBB" (with or without "#"). */
export function hexToRgb(raw: string): RgbColor | null {
  let clean = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    clean = clean.replace(/./g, (c) => c + c);
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), HEX_RADIX),
    g: parseInt(clean.slice(2, 4), HEX_RADIX),
    b: parseInt(clean.slice(4, 6), HEX_RADIX),
  };
}

/** Returns hue in degrees, saturation and lightness in percent. */
export function rgbToHsl({ r, g, b }: RgbColor) {
  const rn = r / RGB_CHANNEL_MAX;
  const gn = g / RGB_CHANNEL_MAX;
  const bn = b / RGB_CHANNEL_MAX;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * HUE_SECTOR_DEG;
    else if (max === gn) h = ((bn - rn) / d + 2) * HUE_SECTOR_DEG;
    else h = ((rn - gn) / d + 4) * HUE_SECTOR_DEG;
  }
  return {
    h: Math.round(h),
    s: Math.round(s * PERCENT_MAX),
    l: Math.round(l * PERCENT_MAX),
  };
}

export function hslToRgb(h: number, s: number, l: number): RgbColor {
  const sn = Math.max(0, Math.min(PERCENT_MAX, s)) / PERCENT_MAX;
  const ln = Math.max(0, Math.min(PERCENT_MAX, l)) / PERCENT_MAX;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const hh = ((h % HUE_CIRCLE_DEG) + HUE_CIRCLE_DEG) % HUE_CIRCLE_DEG;
  const x = c * (1 - Math.abs(((hh / HUE_SECTOR_DEG) % 2) - 1));
  const m = ln - c / 2;
  const sector = Math.floor(hh / HUE_SECTOR_DEG);
  const [r1, g1, b1] =
    sector === 0 ? [c, x, 0]
    : sector === 1 ? [x, c, 0]
    : sector === 2 ? [0, c, x]
    : sector === 3 ? [0, x, c]
    : sector === 4 ? [x, 0, c]
    : [c, 0, x];
  return {
    r: Math.round((r1 + m) * RGB_CHANNEL_MAX),
    g: Math.round((g1 + m) * RGB_CHANNEL_MAX),
    b: Math.round((b1 + m) * RGB_CHANNEL_MAX),
  };
}
