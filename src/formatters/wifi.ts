import { fail } from '../core/errors';
import { utf8Encode } from '../core/bytes';
import { textPayload, type QRPayload } from '../core/payload';
import { optionalString, requireObject, requireString } from './util';

const escapeWifi = (s: string): string => s.replace(/([\\,:";])/g, '\\$1');

export function formatWifi(data: unknown): QRPayload {
  const d = requireObject(data, 'wifi');
  const ssid = requireString(d.ssid, 'ssid', 'wifi');
  if (utf8Encode(ssid).length > 32) fail('INVALID_WIFI', 'Wi-Fi SSID can be at most 32 bytes.', 'ssid');
  const security = d.security === undefined ? 'WPA' : d.security;
  if (typeof security !== 'string' || !['WPA', 'WPA2', 'WPA3', 'WEP', 'nopass', 'open', 'none'].includes(security))
    fail('INVALID_WIFI', 'Wi-Fi "security" must be WPA, WPA2, WPA3, WEP, nopass, open or none.', 'security');
  const open = security === 'nopass' || security === 'open' || security === 'none';
  const password = optionalString(d.password, 'password', 'wifi');
  if (d.hidden !== undefined && typeof d.hidden !== 'boolean') fail('INVALID_WIFI', 'Wi-Fi "hidden" must be true or false.', 'hidden');

  if (open && password) fail('INVALID_WIFI', 'An open network cannot have a password. Remove "password" or choose WPA / WEP.', 'password');
  if (!open) {
    if (!password) fail('INVALID_WIFI', `Wi-Fi security "${security}" needs a password.`, 'password');
    if (security !== 'WEP' && (password.length < 8 || password.length > 63) && !/^[0-9a-fA-F]{64}$/.test(password))
      fail('INVALID_WIFI', 'A WPA password must be 8 to 63 characters (or 64 hex digits).', 'password');
  }
  const type = open ? 'nopass' : security === 'WPA3' ? 'SAE' : security === 'WEP' ? 'WEP' : 'WPA';
  let out = `WIFI:T:${type};S:${escapeWifi(ssid)};`;
  if (!open) out += `P:${escapeWifi(password!)};`;
  if (d.hidden === true) out += 'H:true;';
  return textPayload(`${out};`);
}
