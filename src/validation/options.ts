import { fail } from '../core/errors';
import type { ErrorCorrectionLevel, OutputFormat, QRLogo, QROptions } from '../types';

export interface RGBA { r: number; g: number; b: number; a: number }

export interface ResolvedLogo {
  src: string;
  width?: number;
  height?: number;
  margin: number;
  backgroundColor?: { hex: string; rgba: RGBA };
}

export interface ResolvedOptions {
  width: number;
  height: number;
  errorCorrectionLevel: ErrorCorrectionLevel;
  fg: RGBA;
  bg: RGBA;
  margin: number;
  format: OutputFormat;
  logo?: ResolvedLogo;
  skipChecks: boolean;
}

const FORMATS: OutputFormat[] = ['png', 'svg', 'base64', 'dataurl'];
const LEVELS: ErrorCorrectionLevel[] = ['L', 'M', 'Q', 'H'];
const MAX_SIZE = 8192;

/** Accepts `#RGB`, `#RGBA`, `#RRGGBB`, `#RRGGBBAA` and `transparent`. */
export function parseColor(value: unknown, field: string): RGBA {
  if (typeof value !== 'string') fail('INVALID_COLOR', `"${field}" must be a colour string like #000000.`, field);
  const v = value.trim().toLowerCase();
  if (v === 'transparent') return { r: 255, g: 255, b: 255, a: 0 };
  const m = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(v);
  if (!m) fail('INVALID_COLOR', `"${field}" ("${value}") must be #RGB, #RGBA, #RRGGBB, #RRGGBBAA or "transparent".`, field);
  let h = m[1]!;
  if (h.length <= 4) h = h.split('').map((c) => c + c).join('');
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) : 255 };
}

export const isValidHexColor = (value: string): boolean => /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value);

export const rgbHex = (c: RGBA): string => '#' + [c.r, c.g, c.b].map((n) => n.toString(16).padStart(2, '0')).join('');

function luminance(c: RGBA): number {
  const f = (n: number) => {
    const s = n / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}

function size(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > MAX_SIZE)
    fail('INVALID_DIMENSIONS', `"${field}" must be a whole number from 1 to ${MAX_SIZE}.`, field);
  return value;
}

function resolveLogo(logo: unknown): ResolvedLogo {
  if (typeof logo !== 'object' || logo === null) fail('INVALID_OPTION', '"logo" must be an object with a "src".', 'logo');
  const l = logo as Partial<QRLogo>;
  if (typeof l.src !== 'string' || l.src.trim() === '') fail('INVALID_OPTION', '"logo.src" must be a non-empty string.', 'logo.src');
  if (/^\s*javascript:/i.test(l.src)) fail('INVALID_OPTION', '"logo.src" must be an image URL or data URL.', 'logo.src');
  const out: ResolvedLogo = { src: l.src, margin: 4 };
  if (l.width !== undefined) out.width = size(l.width, 'logo.width');
  if (l.height !== undefined) out.height = size(l.height, 'logo.height');
  if (l.margin !== undefined) {
    if (typeof l.margin !== 'number' || !Number.isFinite(l.margin) || l.margin < 0 || l.margin > 512) fail('INVALID_OPTION', '"logo.margin" must be a number from 0 to 512.', 'logo.margin');
    out.margin = l.margin;
  }
  if (l.backgroundColor !== undefined) {
    const rgba = parseColor(l.backgroundColor, 'logo.backgroundColor');
    out.backgroundColor = { hex: rgbHex(rgba), rgba };
  }
  return out;
}

export function resolveOptions(options: QROptions | undefined): ResolvedOptions {
  const o: QROptions = options ?? {};
  if (typeof o !== 'object' || Array.isArray(o)) fail('INVALID_OPTION', '"options" must be an object.', 'options');
  const hasW = o.width !== undefined;
  const hasH = o.height !== undefined;
  const width = hasW ? size(o.width, 'width') : hasH ? size(o.height, 'height') : 256;
  const height = hasH ? size(o.height, 'height') : width;

  const format = o.format ?? 'png';
  if (!FORMATS.includes(format)) fail('UNSUPPORTED_FORMAT', `Unsupported format "${String(format)}". Use ${FORMATS.join(', ')}.`, 'format');

  const logo = o.logo === undefined ? undefined : resolveLogo(o.logo);
  const level = o.errorCorrectionLevel ?? (logo ? 'H' : 'M');
  if (!LEVELS.includes(level)) fail('INVALID_OPTION', `errorCorrectionLevel must be one of ${LEVELS.join(', ')}.`, 'errorCorrectionLevel');

  const skipChecks = o.skipReadabilityChecks === true;
  const margin = o.margin ?? 4;
  if (typeof margin !== 'number' || !Number.isInteger(margin) || margin < 0 || margin > 50) fail('INVALID_MARGIN', '"margin" must be a whole number of modules from 0 to 50.', 'margin');
  if (margin < 4 && !skipChecks) fail('INVALID_MARGIN', 'A quiet zone below 4 modules makes many scanners fail. Use 4 or more, or set skipReadabilityChecks.', 'margin');

  const fg = parseColor(o.foregroundColor ?? '#000000', 'foregroundColor');
  const bg = parseColor(o.backgroundColor ?? '#ffffff', 'backgroundColor');
  if (fg.a !== 255) fail('INVALID_COLOR', '"foregroundColor" must be opaque.', 'foregroundColor');
  if (bg.a === 255 && !skipChecks) {
    const lf = luminance(fg);
    const lb = luminance(bg);
    if (lf >= lb) fail('LOW_CONTRAST', 'The foreground must be darker than the background. Inverted QR codes are not read by many scanners.', 'foregroundColor');
    const ratio = (lb + 0.05) / (lf + 0.05);
    if (ratio < 3) fail('LOW_CONTRAST', `Foreground and background contrast is too low (${ratio.toFixed(1)}:1, need at least 3:1).`, 'foregroundColor');
  }
  if (logo && !skipChecks && (level === 'L' || level === 'M')) fail('LOGO_UNSAFE', 'A logo hides part of the code. Use errorCorrectionLevel "Q" or "H".', 'errorCorrectionLevel');

  const resolved: ResolvedOptions = { width, height, errorCorrectionLevel: level, fg, bg, margin, format, skipChecks };
  if (logo) resolved.logo = logo;
  return resolved;
}
