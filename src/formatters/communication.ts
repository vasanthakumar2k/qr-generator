import { fail } from '../core/errors';
import { textPayload, type QRPayload } from '../core/payload';
import { cleanPhone, crlf, enc, optionalString, requireObject, requireString, stringList, validateEmail } from './util';

export const isValidEmail = validateEmail;
export const isValidPhone = (value: string): boolean => cleanPhone(value) !== undefined;

function emails(value: unknown, field: string, required: boolean): string[] {
  const list = stringList(value, field, 'email').map((a) => a.trim());
  if (required && list.length === 0) fail('MISSING_DATA', '"email" needs "address".', field);
  for (const a of list) if (!validateEmail(a)) fail('INVALID_EMAIL', `"${a}" is not a valid email address.`, field);
  return list;
}

const mailAddress = (a: string): string => enc(a).replace(/%40/g, '@');

export function formatEmail(data: unknown): QRPayload {
  const d = requireObject(data, 'email');
  const to = emails(d.address, 'address', true);
  const cc = emails(d.cc, 'cc', false);
  const bcc = emails(d.bcc, 'bcc', false);
  const subject = optionalString(d.subject, 'subject', 'email');
  const body = optionalString(d.body, 'body', 'email');
  const query: string[] = [];
  if (cc.length) query.push(`cc=${cc.map(mailAddress).join(',')}`);
  if (bcc.length) query.push(`bcc=${bcc.map(mailAddress).join(',')}`);
  if (subject) query.push(`subject=${enc(subject)}`);
  if (body) query.push(`body=${enc(crlf(body))}`);
  return textPayload(`mailto:${to.map(mailAddress).join(',')}${query.length ? `?${query.join('&')}` : ''}`);
}

function phoneNumber(value: unknown, type: string): string {
  const raw = requireString(value, 'number', type);
  const cleaned = cleanPhone(raw);
  if (!cleaned) fail('INVALID_PHONE', `"${raw}" is not a valid phone number. Use 4 to 15 digits with an optional leading "+".`, 'number');
  return cleaned;
}

export function formatPhone(data: unknown): QRPayload {
  const d = requireObject(data, 'phone');
  return textPayload(`tel:${phoneNumber(d.number, 'phone')}`);
}

/** `sms:<number>?body=<message>` (RFC 5724), understood by the iOS and Android cameras. */
export function formatSms(data: unknown): QRPayload {
  const d = requireObject(data, 'sms');
  const number = phoneNumber(d.number, 'sms');
  const message = optionalString(d.message, 'message', 'sms');
  return textPayload(`sms:${number}${message ? `?body=${enc(message)}` : ''}`);
}

export function formatWhatsApp(data: unknown): QRPayload {
  const d = requireObject(data, 'whatsapp');
  const raw = requireString(d.number, 'number', 'whatsapp');
  const digits = raw.trim().replace(/^\+/, '').replace(/[\s().-]/g, '');
  if (!/^[1-9]\d{6,14}$/.test(digits))
    fail('INVALID_PHONE', `"${raw}" is not a valid WhatsApp number. Use the full international number, for example 919876543210.`, 'number');
  const message = optionalString(d.message, 'message', 'whatsapp');
  return textPayload(`https://wa.me/${digits}${message ? `?text=${enc(message)}` : ''}`);
}
