import { QRRenderError } from '../core/errors';
import type { QRModel } from '../core/model';
import type { RGBA } from '../validation/options';

/** Where the QR sits inside the PNG. Module size is a whole number of pixels so edges stay sharp. */
export interface PngLayout { moduleSize: number; offsetX: number; offsetY: number; qrPixels: number }

export function pngLayout(model: QRModel): PngLayout {
  const { width, height } = model.options;
  const moduleSize = Math.floor(Math.min(width, height) / model.total);
  if (moduleSize < 1)
    throw new QRRenderError('INVALID_DIMENSIONS', `Output ${width}x${height} is too small for this QR code. It needs at least ${model.total}px (${model.count} modules plus quiet zone), or use the svg format.`);
  const qrPixels = moduleSize * model.total;
  return { moduleSize, qrPixels, offsetX: Math.floor((width - qrPixels) / 2), offsetY: Math.floor((height - qrPixels) / 2) };
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]!) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]!) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

const u32 = (n: number): number[] => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  out.set(u32(data.length), 0);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  out.set(u32(crc32(out.subarray(4, 8 + data.length))), 8 + data.length);
  return out;
}

/** zlib stream made of stored (uncompressed) blocks. Valid everywhere, and 1-bit images stay small. */
function zlibStored(raw: Uint8Array): Uint8Array {
  const blocks = Math.max(1, Math.ceil(raw.length / 65535));
  const out = new Uint8Array(2 + raw.length + blocks * 5 + 4);
  out[0] = 0x78;
  out[1] = 0x01;
  let o = 2;
  for (let i = 0; i < blocks; i++) {
    const start = i * 65535;
    const len = Math.min(65535, raw.length - start);
    out[o++] = i === blocks - 1 ? 1 : 0;
    out[o++] = len & 255;
    out[o++] = len >> 8;
    out[o++] = ~len & 255;
    out[o++] = (~len >> 8) & 255;
    out.set(raw.subarray(start, start + len), o);
    o += len;
  }
  out.set(u32(adler32(raw)), o);
  return out;
}

/** Encodes the QR as a 1-bit indexed PNG (index 0 = background, 1 = foreground, with alpha). */
export function renderPng(model: QRModel): Uint8Array {
  const { width, height, fg, bg } = model.options;
  const { moduleSize, offsetX, offsetY } = pngLayout(model);
  const { count, margin, modules } = model;
  const rowBytes = Math.ceil(width / 8);
  const raw = new Uint8Array(height * (1 + rowBytes)); // every row starts with filter type 0

  const qrTop = offsetY + margin * moduleSize;
  const qrLeft = offsetX + margin * moduleSize;
  const rowBits = new Uint8Array(rowBytes);
  for (let r = 0; r < count; r++) {
    rowBits.fill(0);
    for (let c = 0; c < count; c++) {
      if (!modules[r * count + c]) continue;
      const x0 = qrLeft + c * moduleSize;
      for (let x = x0; x < x0 + moduleSize; x++) rowBits[x >> 3]! |= 0x80 >> (x & 7);
    }
    for (let py = 0; py < moduleSize; py++) {
      const y = qrTop + r * moduleSize + py;
      raw.set(rowBits, y * (1 + rowBytes) + 1);
    }
  }

  const header = new Uint8Array([...u32(width), ...u32(height), 1, 3, 0, 0, 0]);
  const palette = (c: RGBA) => [c.r, c.g, c.b];
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('PLTE', new Uint8Array([...palette(bg), ...palette(fg)])),
  ];
  if (bg.a < 255 || fg.a < 255) parts.push(chunk('tRNS', new Uint8Array([bg.a, fg.a])));
  parts.push(chunk('IDAT', zlibStored(raw)), chunk('IEND', new Uint8Array(0)));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
