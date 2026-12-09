import { fail } from '../core/errors';
import { utf8Encode } from '../core/bytes';
import { textPayload, type QRPayload } from '../core/payload';
import { isValidUrl } from './basic';
import { optionalString, requireObject, requireString } from './util';

interface ParsedDate {
  /** Epoch milliseconds, treating floating times as UTC (only for ordering). */
  ms: number;
  kind: 'date' | 'floating' | 'tz' | 'utc';
  text: string;
}

const pad = (n: number, w = 2): string => String(n).padStart(w, '0');

const formatUtc = (ms: number): string => {
  const d = new Date(ms);
  return `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
};

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/;

function parseDate(value: unknown, field: string, timezone: string | undefined, forceDateOnly: boolean): ParsedDate {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) fail('INVALID_DATE', `"${field}" is an invalid Date.`, field);
    return forceDateOnly
      ? { ms: Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()), kind: 'date', text: `${pad(value.getUTCFullYear(), 4)}${pad(value.getUTCMonth() + 1)}${pad(value.getUTCDate())}` }
      : { ms: value.getTime(), kind: 'utc', text: formatUtc(value.getTime()) };
  }
  if (typeof value !== 'string') fail('INVALID_DATE', `"${field}" must be an ISO date string or a Date.`, field);
  const m = DATE_RE.exec(value.trim());
  if (!m) fail('INVALID_DATE', `"${field}" ("${value}") is not a valid ISO date like 2027-01-15T10:00:00.`, field);
  const [y, mo, d, hh, mm, ss] = [m[1], m[2], m[3], m[4] ?? '0', m[5] ?? '0', m[6] ?? '0'].map(Number) as [number, number, number, number, number, number];
  const base = Date.UTC(y, mo - 1, d, hh, mm, ss);
  const check = new Date(base);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d || hh > 23 || mm > 59 || ss > 59)
    fail('INVALID_DATE', `"${field}" ("${value}") is not a real calendar date.`, field);
  if (m[4] === undefined || forceDateOnly) return { ms: Date.UTC(y, mo - 1, d), kind: 'date', text: `${pad(y, 4)}${pad(mo)}${pad(d)}` };
  const local = `${pad(y, 4)}${pad(mo)}${pad(d)}T${pad(hh)}${pad(mm)}${pad(ss)}`;
  const zone = m[7];
  if (zone === undefined) return timezone ? { ms: base, kind: 'tz', text: local } : { ms: base, kind: 'floating', text: local };
  if (zone === 'Z') return { ms: base, kind: 'utc', text: `${local}Z` };
  const sign = zone[0] === '-' ? -1 : 1;
  const digits = zone.slice(1).replace(':', '');
  const offsetMin = sign * (Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2)));
  const ms = base - offsetMin * 60000;
  return { ms, kind: 'utc', text: formatUtc(ms) };
}

function checkTimezone(tz: string): void {
  if (!/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)*$/.test(tz)) fail('INVALID_DATE', `"${tz}" is not a valid IANA time zone.`, 'timezone');
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') new Intl.DateTimeFormat('en', { timeZone: tz });
  } catch {
    fail('INVALID_DATE', `"${tz}" is not a known IANA time zone.`, 'timezone');
  }
}

const escapeText = (s: string): string => s.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\x5c;').replace(/,/g, '\\,');

/** Folds a content line at 75 octets without splitting a UTF-8 character. */
function fold(line: string): string {
  if (utf8Encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let size = 0;
  let limit = 75;
  for (const ch of line) {
    const n = utf8Encode(ch).length;
    if (size + n > limit) {
      parts.push(current);
      current = '';
      size = 0;
      limit = 74;
    }
    current += ch;
    size += n;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

function hash(text: string): string {
  let h = 0x811c9dc5;
  for (const b of utf8Encode(text)) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/**
 * Full iCalendar (`BEGIN:VCALENDAR` ... `VEVENT`).
 * - Date-only values make an all-day event.
 * - Strings with `Z` or an offset are stored in UTC.
 * - Strings without an offset use `timezone` (as `TZID`) or are "floating" local time.
 * - A missing `end` defaults to one hour (or one day for all-day events) after `start`.
 */
export function formatCalendar(data: unknown): QRPayload {
  const d = requireObject(data, 'calendar');
  const title = requireString(d.title, 'title', 'calendar');
  const timezone = optionalString(d.timezone, 'timezone', 'calendar');
  if (timezone) checkTimezone(timezone);
  if (d.start === undefined || d.start === null) fail('MISSING_DATA', '"calendar" needs "start".', 'start');
  if (d.allDay !== undefined && typeof d.allDay !== 'boolean') fail('INVALID_DATA', '"allDay" must be true or false.', 'allDay');
  const allDay = d.allDay === true;
  const start = parseDate(d.start, 'start', timezone, allDay);
  const allDayEvent = start.kind === 'date';
  let end: ParsedDate;
  if (d.end === undefined || d.end === null) {
    const ms = start.ms + (allDayEvent ? 86400000 : 3600000);
    end = allDayEvent
      ? { ms, kind: 'date', text: formatUtc(ms).slice(0, 8) }
      : start.kind === 'utc'
        ? { ms, kind: 'utc', text: formatUtc(ms) }
        : { ms, kind: start.kind, text: formatUtc(ms).slice(0, 15) };
  } else {
    end = parseDate(d.end, 'end', timezone, allDayEvent);
    if (end.kind !== start.kind) fail('INVALID_DATE', '"start" and "end" must use the same style (both date-only, both with an offset, or both without).', 'end');
    if (end.ms <= start.ms) fail('INVALID_DATE', '"end" must be after "start".', 'end');
  }
  const prop = (name: string, p: ParsedDate): string =>
    p.kind === 'date' ? `${name};VALUE=DATE:${p.text}` : p.kind === 'tz' ? `${name};TZID=${timezone}:${p.text}` : `${name}:${p.text}`;
  const url = optionalString(d.url, 'url', 'calendar');
  if (url !== undefined && !isValidUrl(url)) fail('INVALID_URL', `"${url}" is not a valid http(s) URL.`, 'url');
  const location = optionalString(d.location, 'location', 'calendar');
  const description = optionalString(d.description, 'description', 'calendar');
  const uid = optionalString(d.uid, 'uid', 'calendar') ?? `${hash(`${title}|${start.text}|${end.text}|${location ?? ''}`)}@universal-qr-generator`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//universal-qr-generator//EN',
    'BEGIN:VEVENT',
    `UID:${escapeText(uid)}`,
    `DTSTAMP:${formatUtc(Date.now())}`,
    prop('DTSTART', start),
    prop('DTEND', end),
    `SUMMARY:${escapeText(title)}`,
  ];
  if (location) lines.push(`LOCATION:${escapeText(location)}`);
  if (description) lines.push(`DESCRIPTION:${escapeText(description)}`);
  if (url) lines.push(`URL:${url}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return textPayload(lines.map(fold).join('\r\n'));
}
