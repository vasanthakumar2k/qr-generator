import { fail } from '../core/errors';

export const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Date) && !ArrayBuffer.isView(v) && !(v instanceof ArrayBuffer);

export function requireObject(data: unknown, type: string): Record<string, unknown> {
  if (data === undefined || data === null) fail('MISSING_DATA', `"${type}" needs a data object.`, 'data');
  if (!isPlainObject(data)) fail('INVALID_DATA', `"${type}" data must be an object.`, 'data');
  return data;
}

export function requireString(value: unknown, field: string, type: string): string {
  if (value === undefined || value === null || value === '') fail('MISSING_DATA', `"${type}" needs "${field}".`, field);
  if (typeof value !== 'string') fail('INVALID_DATA', `"${type}" field "${field}" must be a string.`, field);
  return value;
}

export function optionalString(value: unknown, field: string, type: string): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') fail('INVALID_DATA', `"${type}" field "${field}" must be a string.`, field);
  return value;
}

export function stringList(value: unknown, field: string, type: string): string[] {
  if (value === undefined || value === null) return [];
  const list = Array.isArray(value) ? value : [value];
  return list.map((v) => {
    if (typeof v !== 'string' || v === '') fail('INVALID_DATA', `"${type}" field "${field}" must be a string or an array of strings.`, field);
    return v;
  });
}

/** Percent-encodes everything except unreserved characters. */
export const enc = (s: string): string => encodeURIComponent(s);

/** Converts line breaks to CRLF (used by mailto bodies and iCalendar). */
export const crlf = (s: string): string => s.replace(/\r\n|\r|\n/g, '\r\n');

export function validateEmail(value: string): boolean {
  return /^[^\s@<>()[\]\\,;:"]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(value) && value.length <= 254;
}

/** Removes spaces, dashes, dots and brackets, returns `undefined` when it is not a plausible phone number. */
export function cleanPhone(value: string): string | undefined {
  const cleaned = value.trim().replace(/[\s().-]/g, '');
  return /^\+?\d{4,15}$/.test(cleaned) ? cleaned : undefined;
}

/** Percent-encodes characters that must not appear raw in a URI (spaces are rejected earlier). */
export function encodeNonAscii(s: string): string {
  let out = '';
  for (const ch of s) out += ch.charCodeAt(0) > 0x7e ? encodeURIComponent(ch) : ch;
  return out;
}

export function formatCoordinate(n: number): string {
  return n.toFixed(8).replace(/0+$/, '').replace(/\.$/, '');
}

export function checkCoordinates(lat: unknown, lon: unknown): [number, number] {
  if (typeof lat !== 'number' || typeof lon !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lon))
    fail('INVALID_COORDINATES', 'latitude and longitude must be finite numbers.', 'latitude');
  if (lat < -90 || lat > 90) fail('INVALID_COORDINATES', 'latitude must be between -90 and 90.', 'latitude');
  if (lon < -180 || lon > 180) fail('INVALID_COORDINATES', 'longitude must be between -180 and 180.', 'longitude');
  return [lat, lon];
}
