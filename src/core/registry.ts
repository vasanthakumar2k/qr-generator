import { fail } from './errors';
import type { QRFormatterEntry } from './payload';
import * as b from '../formatters/basic';
import * as comm from '../formatters/communication';
import * as contacts from '../formatters/contacts';
import * as loc from '../formatters/location';
import { formatWifi } from '../formatters/wifi';
import { formatUpi } from '../formatters/upi';
import { formatCalendar } from '../formatters/calendar';
import { formatEncrypted, validateEncrypted } from '../formatters/encrypted';

/** Every built-in type, in documentation order. */
export const QR_TYPES = [
  'text', 'url', 'object', 'array', 'number', 'boolean', 'json', 'xml', 'csv', 'base64', 'binary',
  'email', 'phone', 'sms', 'whatsapp', 'wifi', 'vcard', 'mecard', 'location', 'google-maps',
  'upi', 'calendar', 'custom-uri', 'key-value', 'encrypted', 'custom',
] as const;

const registry = new Map<string, QRFormatterEntry>([
  ['text', { format: b.formatText }],
  ['url', { format: b.formatUrl }],
  ['object', { format: b.formatObject }],
  ['array', { format: b.formatArray }],
  ['number', { format: b.formatNumber }],
  ['boolean', { format: b.formatBoolean }],
  ['json', { format: b.formatJson }],
  ['xml', { format: b.formatXml }],
  ['csv', { format: b.formatCsv }],
  ['base64', { format: b.formatBase64 }],
  ['binary', { format: b.formatBinary }],
  ['email', { format: comm.formatEmail }],
  ['phone', { format: comm.formatPhone }],
  ['sms', { format: comm.formatSms }],
  ['whatsapp', { format: comm.formatWhatsApp }],
  ['wifi', { format: formatWifi }],
  ['vcard', { format: contacts.formatVCard }],
  ['mecard', { format: contacts.formatMeCard }],
  ['location', { format: loc.formatLocation }],
  ['google-maps', { format: loc.formatGoogleMaps }],
  ['upi', { format: formatUpi }],
  ['calendar', { format: formatCalendar }],
  ['custom-uri', { format: b.formatCustomUri }],
  ['key-value', { format: b.formatKeyValue }],
  ['encrypted', { format: formatEncrypted, validate: (d) => void validateEncrypted(d) }],
  ['custom', { format: (data, input) => b.formatCustom(data, (input as { serializer?: (d: unknown) => string | Uint8Array }).serializer) }],
]);

/** The type names that `generateQR` accepts, including types added with `registerQRType`. */
export function getSupportedTypes(): string[] {
  return [...registry.keys()];
}

export function getFormatter(type: unknown): QRFormatterEntry {
  const entry = typeof type === 'string' ? registry.get(type) : undefined;
  if (!entry) {
    fail('UNSUPPORTED_TYPE', `Unsupported QR type "${String(type)}". Supported types: ${getSupportedTypes().join(', ')}.`, 'type');
  }
  return entry;
}

/**
 * Adds a new data type. Also augment the `QRInputMap` interface to get TypeScript support for it.
 * Built-in types cannot be replaced.
 */
export function registerQRType(type: string, entry: QRFormatterEntry): void {
  if (typeof type !== 'string' || !/^[a-z][a-z0-9-]*$/.test(type)) fail('INVALID_OPTION', 'Type names must be lowercase letters, digits and dashes.', 'type');
  if (registry.has(type)) fail('INVALID_OPTION', `Type "${type}" is already registered.`, 'type');
  registry.set(type, entry);
}
