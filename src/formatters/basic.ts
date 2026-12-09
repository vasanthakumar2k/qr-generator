import { fail } from '../core/errors';
import { utf8Encode, bytesToBase64 } from '../core/bytes';
import { binaryPayload, textPayload, type QRPayload } from '../core/payload';
import { encodeNonAscii, enc, isPlainObject } from './util';

function missing(data: unknown, type: string): void {
  if (data === undefined || data === null || data === '') fail('MISSING_DATA', `"${type}" needs data.`, 'data');
}

export function formatText(data: unknown): QRPayload {
  missing(data, 'text');
  if (typeof data !== 'string') fail('INVALID_DATA', '"text" data must be a string.', 'data');
  return textPayload(data);
}

const URL_RE = /^(https?):\/\/(?:([^\s/?#@]*)@)?(\[[0-9a-fA-F:.]+\]|[^\s/?#:@[\]]+)(?::(\d{1,5}))?([/?#]\S*)?$/i;

export function isValidUrl(value: string): boolean {
  const m = URL_RE.exec(value.trim());
  if (!m) return false;
  const host = m[3]!;
  if (host.startsWith('.') || host.endsWith('.') || host.includes('..')) return false;
  return m[4] === undefined || Number(m[4]) <= 65535;
}

export function formatUrl(data: unknown): QRPayload {
  missing(data, 'url');
  if (typeof data !== 'string') fail('INVALID_DATA', '"url" data must be a string.', 'data');
  const value = data.trim();
  if (/\s/.test(value)) fail('INVALID_URL', 'URL must not contain spaces.', 'data');
  if (!isValidUrl(value)) fail('INVALID_URL', `"${value}" is not a valid http(s) URL. Use "custom-uri" for other schemes.`, 'data');
  return textPayload(encodeNonAscii(value));
}

function stringify(value: unknown, type: string): string {
  try {
    const out = JSON.stringify(value);
    if (out === undefined) fail('INVALID_DATA', `"${type}" data cannot be converted to JSON.`, 'data');
    return out;
  } catch (e) {
    if (e instanceof Error && e.name === 'QRValidationError') throw e;
    return fail('INVALID_DATA', `"${type}" data cannot be converted to JSON (circular reference or BigInt?).`, 'data');
  }
}

export function formatObject(data: unknown): QRPayload {
  missing(data, 'object');
  if (!isPlainObject(data)) fail('INVALID_DATA', '"object" data must be a plain object.', 'data');
  return textPayload(stringify(data, 'object'));
}

export function formatArray(data: unknown): QRPayload {
  missing(data, 'array');
  if (!Array.isArray(data)) fail('INVALID_DATA', '"array" data must be an array.', 'data');
  return textPayload(stringify(data, 'array'));
}

export function formatNumber(data: unknown): QRPayload {
  missing(data, 'number');
  if (typeof data !== 'number' || !Number.isFinite(data)) fail('INVALID_DATA', '"number" data must be a finite number.', 'data');
  return textPayload(String(data));
}

export function formatBoolean(data: unknown): QRPayload {
  if (typeof data !== 'boolean') fail('INVALID_DATA', '"boolean" data must be true or false.', 'data');
  return textPayload(data ? 'true' : 'false');
}

export function formatJson(data: unknown): QRPayload {
  missing(data, 'json');
  if (typeof data === 'string') {
    try {
      return textPayload(JSON.stringify(JSON.parse(data)));
    } catch {
      return fail('INVALID_JSON', '"json" data is a string that is not valid JSON.', 'data');
    }
  }
  if (!isPlainObject(data) && !Array.isArray(data)) fail('INVALID_JSON', '"json" data must be an object, an array or a JSON string.', 'data');
  return textPayload(stringify(data, 'json'));
}

/** Basic well-formedness check: balanced tags, one root element. It is not a full XML parser. */
export function formatXml(data: unknown): QRPayload {
  missing(data, 'xml');
  if (typeof data !== 'string') fail('INVALID_DATA', '"xml" data must be a string.', 'data');
  const xml = data.trim();
  if (!xml.startsWith('<')) fail('INVALID_XML', 'XML must start with "<".', 'data');
  const stripped = xml
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '');
  const stack: string[] = [];
  let roots = 0;
  const tag = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = tag.exec(stripped))) {
    if (/[<>]/.test(stripped.slice(last, m.index).replace(/&[a-z]+;/g, ''))) fail('INVALID_XML', 'XML has a stray "<" or ">".', 'data');
    last = tag.lastIndex;
    const [, closing, name, , selfClosing] = m;
    if (closing) {
      if (stack.pop() !== name) fail('INVALID_XML', `XML closing tag </${name}> does not match.`, 'data');
    } else {
      if (stack.length === 0) roots++;
      if (!selfClosing) stack.push(name!);
    }
    if (stack.length === 0 && roots > 1) fail('INVALID_XML', 'XML must have a single root element.', 'data');
  }
  if (/[<>]/.test(stripped.slice(last).replace(/&[a-z]+;/g, ''))) fail('INVALID_XML', 'XML has a stray "<" or ">".', 'data');
  if (stack.length > 0 || roots !== 1) fail('INVALID_XML', 'XML tags are not balanced.', 'data');
  return textPayload(xml);
}

function csvCell(value: string | number | boolean | null): string {
  const s = value === null ? '' : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function formatCsv(data: unknown): QRPayload {
  missing(data, 'csv');
  if (Array.isArray(data)) {
    const rows = data.map((row) => {
      if (!Array.isArray(row)) fail('INVALID_CSV', '"csv" rows must be arrays.', 'data');
      return row.map((cell) => {
        if (cell !== null && !['string', 'number', 'boolean'].includes(typeof cell)) fail('INVALID_CSV', '"csv" cells must be strings, numbers, booleans or null.', 'data');
        return csvCell(cell as string | number | boolean | null);
      }).join(',');
    });
    return textPayload(rows.join('\n'));
  }
  if (typeof data !== 'string') fail('INVALID_DATA', '"csv" data must be a string or an array of rows.', 'data');
  if ((data.match(/"/g) ?? []).length % 2 !== 0) fail('INVALID_CSV', 'CSV has an unclosed quote.', 'data');
  return textPayload(data);
}

export function formatBase64(data: unknown): QRPayload {
  missing(data, 'base64');
  if (typeof data !== 'string') fail('INVALID_DATA', '"base64" data must be a string.', 'data');
  const value = data.trim();
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value) || value.length % 4 === 1 || (value.includes('=') && value.length % 4 !== 0))
    fail('INVALID_BASE64', '"base64" data is not valid Base64. Use "binary" to encode raw bytes.', 'data');
  return textPayload(value);
}

export function toBytes(data: unknown, type: string): Uint8Array {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (Array.isArray(data)) {
    if (!data.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) fail('UNSUPPORTED_BINARY', `"${type}" number arrays must contain integers from 0 to 255.`, 'data');
    return Uint8Array.from(data as number[]);
  }
  return fail('UNSUPPORTED_BINARY', `"${type}" data must be a Uint8Array, an ArrayBuffer or an array of byte values.`, 'data');
}

export function formatBinary(data: unknown): QRPayload {
  missing(data, 'binary');
  const bytes = toBytes(data, 'binary');
  if (bytes.length === 0) fail('MISSING_DATA', '"binary" data is empty.', 'data');
  return binaryPayload(bytes);
}

export function formatCustomUri(data: unknown): QRPayload {
  missing(data, 'custom-uri');
  if (typeof data !== 'string') fail('INVALID_DATA', '"custom-uri" data must be a string.', 'data');
  const value = data.trim();
  // eslint-disable-next-line no-control-regex
  if (/[\s\u0000-\u001f]/.test(value)) fail('INVALID_URI', 'URI must not contain spaces or control characters.', 'data');
  const m = /^([A-Za-z][A-Za-z0-9+.-]*):(.+)$/.exec(value);
  if (!m) fail('INVALID_URI', 'URI must look like "scheme:rest", for example "myapp://profile?id=101".', 'data');
  if (m[1]!.toLowerCase() === 'javascript') fail('INVALID_URI', 'The "javascript:" scheme is not allowed.', 'data');
  return textPayload(encodeNonAscii(value));
}

/** Encodes as `key=value&key=value` with every key and value percent-encoded, in insertion order. */
export function formatKeyValue(data: unknown): QRPayload {
  missing(data, 'key-value');
  if (!isPlainObject(data)) fail('INVALID_DATA', '"key-value" data must be an object.', 'data');
  const entries = Object.entries(data);
  if (entries.length === 0) fail('MISSING_DATA', '"key-value" data has no keys.', 'data');
  const parts = entries.map(([k, v]) => {
    if (k === '') fail('INVALID_DATA', '"key-value" keys must not be empty.', 'data');
    if (!['string', 'number', 'boolean'].includes(typeof v) || (typeof v === 'number' && !Number.isFinite(v)))
      fail('INVALID_DATA', `"key-value" value for "${k}" must be a string, number or boolean.`, k);
    return `${enc(k)}=${enc(String(v))}`;
  });
  return textPayload(parts.join('&'));
}

/** Any string or binary payload as-is. Objects need an explicit `serializer`. */
export function formatCustom(data: unknown, serializer?: (data: any) => string | Uint8Array): QRPayload {
  missing(data, 'custom');
  if (serializer !== undefined) {
    if (typeof serializer !== 'function') fail('INVALID_OPTION', '"serializer" must be a function.', 'serializer');
    const out = serializer(data);
    if (typeof out === 'string') return out === '' ? fail('MISSING_DATA', 'serializer returned an empty string.', 'serializer') : textPayload(out);
    if (out instanceof Uint8Array && out.length > 0) return binaryPayload(out);
    return fail('INVALID_DATA', 'serializer must return a non-empty string or Uint8Array.', 'serializer');
  }
  if (typeof data === 'string') return textPayload(data);
  if (data instanceof Uint8Array || data instanceof ArrayBuffer) return binaryPayload(toBytes(data, 'custom'));
  return fail('SERIALIZER_REQUIRED', '"custom" accepts strings and binary data. For other values pass a "serializer" function.', 'serializer');
}

/** Base64 of the payload bytes, used for `encodedData` of binary payloads. */
export const payloadToBase64 = (bytes: Uint8Array): string => bytesToBase64(bytes);
export const textBytes = (text: string): Uint8Array => utf8Encode(text);
