import { bytesToBase64 } from '../core/bytes';

export const PNG_MIME = 'image/png';
export const SVG_MIME = 'image/svg+xml';

export const pngToBase64 = (png: Uint8Array): string => bytesToBase64(png);
export const pngToDataUrl = (png: Uint8Array): string => `data:${PNG_MIME};base64,${bytesToBase64(png)}`;
