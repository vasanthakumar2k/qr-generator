import { fail } from '../core/errors';
import { textPayload, type QRPayload } from '../core/payload';
import { isValidUrl } from './basic';
import { cleanPhone, optionalString, requireObject, stringList, validateEmail } from './util';

function phones(value: unknown, type: string): string[] {
  return stringList(value, 'phone', type).map((p) => {
    const cleaned = cleanPhone(p);
    if (!cleaned) fail('INVALID_PHONE', `"${p}" is not a valid phone number.`, 'phone');
    return cleaned;
  });
}

function emails(value: unknown, type: string): string[] {
  return stringList(value, 'email', type).map((e) => {
    if (!validateEmail(e.trim())) fail('INVALID_EMAIL', `"${e}" is not a valid email address.`, 'email');
    return e.trim();
  });
}

function website(value: unknown, type: string): string | undefined {
  const url = optionalString(value, type === 'vcard' ? 'website' : 'url', type);
  if (url !== undefined && !isValidUrl(url)) fail('INVALID_URL', `"${url}" is not a valid http(s) URL.`, type === 'vcard' ? 'website' : 'url');
  return url?.trim();
}

const escapeVCard = (s: string): string => s.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\x5c;').replace(/,/g, '\\,');

/** vCard 3.0 (default) or 4.0, CRLF line endings, no line folding. */
export function formatVCard(data: unknown): QRPayload {
  const d = requireObject(data, 'vcard');
  const first = optionalString(d.firstName, 'firstName', 'vcard') ?? '';
  const last = optionalString(d.lastName, 'lastName', 'vcard') ?? '';
  const org = optionalString(d.organization, 'organization', 'vcard');
  const fullName = optionalString(d.fullName, 'fullName', 'vcard') ?? `${first} ${last}`.trim();
  if (!fullName && !org) fail('MISSING_DATA', '"vcard" needs at least firstName, lastName, fullName or organization.', 'firstName');
  const version = d.version === undefined ? '3.0' : d.version;
  if (version !== '3.0' && version !== '4.0') fail('INVALID_DATA', '"vcard" version must be "3.0" or "4.0".', 'version');
  const cell = version === '4.0' ? 'cell' : 'CELL';
  const lines = ['BEGIN:VCARD', `VERSION:${version}`, `N:${escapeVCard(last)};${escapeVCard(first)};;;`, `FN:${escapeVCard(fullName || org!)}`];
  if (org) lines.push(`ORG:${escapeVCard(org)}`);
  const title = optionalString(d.title, 'title', 'vcard');
  if (title) lines.push(`TITLE:${escapeVCard(title)}`);
  for (const p of phones(d.phone, 'vcard')) lines.push(`TEL;TYPE=${cell}:${p}`);
  for (const e of emails(d.email, 'vcard')) lines.push(`EMAIL;TYPE=${version === '4.0' ? 'work' : 'INTERNET'}:${e}`);
  const url = website(d.website, 'vcard');
  if (url) lines.push(`URL:${url}`);
  if (d.address !== undefined) {
    const a = requireObject(d.address, 'vcard');
    const part = (k: string) => escapeVCard(optionalString(a[k], `address.${k}`, 'vcard') ?? '');
    const adr = [part('street'), part('city'), part('state'), part('postalCode'), part('country')];
    if (adr.some(Boolean)) lines.push(`ADR;TYPE=${version === '4.0' ? 'work' : 'WORK'}:;;${adr.join(';')}`);
  }
  const note = optionalString(d.note, 'note', 'vcard');
  if (note) lines.push(`NOTE:${escapeVCard(note)}`);
  lines.push('END:VCARD');
  return textPayload(lines.join('\r\n'));
}

const escapeMe = (s: string): string => s.replace(/([\\,:";])/g, '\\$1');

export function formatMeCard(data: unknown): QRPayload {
  const d = requireObject(data, 'mecard');
  let name: string;
  if (typeof d.name === 'string' && d.name !== '') name = escapeMe(d.name);
  else if (d.name && typeof d.name === 'object') {
    const n = d.name as Record<string, unknown>;
    const first = optionalString(n.firstName, 'name.firstName', 'mecard') ?? '';
    const last = optionalString(n.lastName, 'name.lastName', 'mecard') ?? '';
    if (!first && !last) fail('MISSING_DATA', '"mecard" name needs firstName or lastName.', 'name');
    name = last && first ? `${escapeMe(last)},${escapeMe(first)}` : escapeMe(last || first);
  } else fail('MISSING_DATA', '"mecard" needs "name".', 'name');
  let out = `MECARD:N:${name};`;
  for (const p of phones(d.phone, 'mecard')) out += `TEL:${p};`;
  for (const e of emails(d.email, 'mecard')) out += `EMAIL:${escapeMe(e)};`;
  const url = website(d.url, 'mecard');
  if (url) out += `URL:${escapeMe(url)};`;
  const address = optionalString(d.address, 'address', 'mecard');
  if (address) out += `ADR:${escapeMe(address)};`;
  const nickname = optionalString(d.nickname, 'nickname', 'mecard');
  if (nickname) out += `NICKNAME:${escapeMe(nickname)};`;
  const birthday = optionalString(d.birthday, 'birthday', 'mecard');
  if (birthday) {
    const compact = birthday.replace(/-/g, '');
    if (!/^\d{8}$/.test(compact)) fail('INVALID_DATE', 'MeCard birthday must be YYYYMMDD or YYYY-MM-DD.', 'birthday');
    out += `BDAY:${compact};`;
  }
  const note = optionalString(d.note, 'note', 'mecard');
  if (note) out += `NOTE:${escapeMe(note)};`;
  return textPayload(`${out};`);
}

