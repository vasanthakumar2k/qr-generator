import type { QRInput } from '../types';

/** What a formatter produces: the exact content of the QR code. */
export type QRPayload = { kind: 'text'; text: string } | { kind: 'binary'; bytes: Uint8Array };

export const textPayload = (text: string): QRPayload => ({ kind: 'text', text });
export const binaryPayload = (bytes: Uint8Array): QRPayload => ({ kind: 'binary', bytes });

export interface QRFormatterEntry {
  /** Turns `data` into a payload. May be async (encryption). Must throw `QRValidationError` on bad input. */
  format: (data: any, input: QRInput) => QRPayload | Promise<QRPayload>;
  /** Cheap synchronous check used by `validateQRData` for async formatters. */
  validate?: (data: any, input: QRInput) => void;
}
