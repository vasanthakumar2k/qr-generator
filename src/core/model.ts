import qrcode from 'qrcode-generator';
import { QRCapacityError, QRValidationError } from './errors';
import type { QRPayload } from './payload';
import { utf8Encode } from './bytes';
import type { ResolvedOptions, ResolvedLogo } from '../validation/options';

/** A rectangle in module units (the quiet zone is included in the coordinates). */
export interface Box { x: number; y: number; w: number; h: number }

export interface QRModel {
  options: ResolvedOptions;
  /** Modules per side, without the quiet zone. */
  count: number;
  version: number;
  margin: number;
  /** `count + 2 * margin`. */
  total: number;
  /** `count * count` flags, 1 = dark. Modules under the logo are already cleared. */
  modules: Uint8Array;
  payloadBytes: number;
  payloadEncoding: 'utf8' | 'binary';
  logo?: { box: Box; pad: Box; config: ResolvedLogo };
}

const toLatin1 = (bytes: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode(...bytes.subarray(i, i + 4096));
  return s;
};

export function payloadToBytes(payload: QRPayload): Uint8Array {
  return payload.kind === 'text' ? utf8Encode(payload.text) : payload.bytes;
}

function overlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

function logoGeometry(count: number, options: ResolvedOptions): { box: Box; pad: Box; config: ResolvedLogo } | undefined {
  const config = options.logo;
  if (!config) return undefined;
  const { margin, width: W, height: H } = options;
  const total = count + 2 * margin;
  const unit = Math.min(W, H) / total; // output pixels per module
  const lw = (config.width ?? Math.round(count * unit * 0.22)) / unit;
  const lh = (config.height ?? config.width ?? Math.round(count * unit * 0.22)) / unit;
  const pm = config.margin / unit;
  const cx = total / 2;
  const box: Box = { x: cx - lw / 2, y: cx - lh / 2, w: lw, h: lh };
  const pad: Box = { x: box.x - pm, y: box.y - pm, w: lw + 2 * pm, h: lh + 2 * pm };

  if (!options.skipChecks) {
    const level = options.errorCorrectionLevel;
    const maxShare = level === 'H' ? 0.2 : 0.1;
    const share = (pad.w * pad.h) / (count * count);
    if (share > maxShare)
      throw new QRValidationError('LOGO_UNSAFE', `The logo (with its margin) covers ${(share * 100).toFixed(0)}% of the code. With level ${level} keep it under ${maxShare * 100}%. Use a smaller logo or a longer payload.`, 'logo');
    const m = margin;
    const finders: Box[] = [
      { x: m, y: m, w: 8, h: 8 },
      { x: m + count - 8, y: m, w: 8, h: 8 },
      { x: m, y: m + count - 8, w: 8, h: 8 },
    ];
    if (finders.some((f) => overlap(f, pad)))
      throw new QRValidationError('LOGO_UNSAFE', 'The logo touches a corner finder pattern. Use a smaller logo or a longer payload.', 'logo');
  }
  return { box, pad, config };
}

/** Builds the QR matrix for a payload and works out the logo area. Shared by every renderer and component. */
export function buildModel(payload: QRPayload, options: ResolvedOptions): QRModel {
  const bytes = payloadToBytes(payload);
  if (bytes.length === 0) throw new QRValidationError('MISSING_DATA', 'The payload is empty.', 'data');
  let qr: ReturnType<typeof qrcode>;
  try {
    qr = qrcode(0, options.errorCorrectionLevel);
    qr.addData(toLatin1(bytes), 'Byte'); // bytes already UTF-8 encoded, the default converter keeps them unchanged
    qr.make();
  } catch {
    throw new QRCapacityError(
      `The payload is ${bytes.length} bytes, which does not fit in a QR code with error correction level ${options.errorCorrectionLevel} (maximum ${MAX_BYTES[options.errorCorrectionLevel]} bytes). Shorten the data or use a lower level.`,
    );
  }
  const count = qr.getModuleCount();
  const logo = logoGeometry(count, options);
  const modules = new Uint8Array(count * count);
  const m = options.margin;
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!qr.isDark(r, c)) continue;
      if (logo && overlap({ x: m + c, y: m + r, w: 1, h: 1 }, logo.pad)) continue;
      modules[r * count + c] = 1;
    }
  }
  const model: QRModel = {
    options,
    count,
    version: (count - 17) / 4,
    margin: m,
    total: count + 2 * m,
    modules,
    payloadBytes: bytes.length,
    payloadEncoding: payload.kind === 'text' ? 'utf8' : 'binary',
  };
  if (logo) model.logo = logo;
  return model;
}

/** Maximum payload size in bytes (version 40, byte mode). */
export const MAX_BYTES = { L: 2953, M: 2331, Q: 1663, H: 1273 } as const;
