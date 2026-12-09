import { fail } from '../core/errors';
import { textPayload, type QRPayload } from '../core/payload';
import { enc, optionalString, requireObject, requireString } from './util';

export const isValidUpiId = (value: string): boolean => /^[A-Za-z0-9._-]{2,256}@[A-Za-z][A-Za-z0-9]{1,63}$/.test(value);

const raw = (s: string): string => enc(s).replace(/%40/g, '@');

/**
 * `upi://pay?...` payment link. The QR code only carries the request. Whether a payment happens or
 * succeeds is decided by the payer's UPI app and bank, never by this package.
 */
export function formatUpi(data: unknown): QRPayload {
  const d = requireObject(data, 'upi');
  const upiId = requireString(d.upiId, 'upiId', 'upi').trim();
  if (!isValidUpiId(upiId)) fail('INVALID_UPI', `"${upiId}" is not a valid UPI ID. Expected something like name@bank.`, 'upiId');
  const name = requireString(d.name, 'name', 'upi').trim();
  const currency = d.currency === undefined ? 'INR' : d.currency;
  if (currency !== 'INR') fail('INVALID_UPI', 'UPI supports only the INR currency.', 'currency');
  const parts = [`pa=${raw(upiId)}`, `pn=${enc(name)}`];
  if (d.amount !== undefined && d.amount !== '') {
    if (typeof d.amount !== 'string' && typeof d.amount !== 'number') fail('INVALID_AMOUNT', 'amount must be a number or a numeric string.', 'amount');
    const text = String(d.amount).trim();
    if (!/^\d+(\.\d{1,2})?$/.test(text)) fail('INVALID_AMOUNT', 'amount must be a positive number with at most 2 decimals, for example "500.00".', 'amount');
    if (Number(text) <= 0) fail('INVALID_AMOUNT', 'amount must be greater than zero.', 'amount');
    parts.push(`am=${text}`);
  }
  parts.push(`cu=${currency}`);
  const note = optionalString(d.note, 'note', 'upi');
  if (note) parts.push(`tn=${enc(note)}`);
  const mc = optionalString(d.merchantCode, 'merchantCode', 'upi');
  if (mc) parts.push(`mc=${enc(mc)}`);
  const tr = optionalString(d.transactionRef, 'transactionRef', 'upi');
  if (tr) parts.push(`tr=${enc(tr)}`);
  return textPayload(`upi://pay?${parts.join('&')}`);
}
