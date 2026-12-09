import { fail, QREncryptionError } from '../core/errors';
import { base64ToBytes, bytesToBase64Url, concatBytes, utf8Decode, utf8Encode } from '../core/bytes';
import { textPayload, type QRPayload } from '../core/payload';
import type { CryptoLike } from '../types';
import { requireObject } from './util';

export const ENCRYPTED_PREFIX = 'QRENC1';
const DEFAULT_ITERATIONS = 600_000;
const MIN_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

function getCrypto(provided: unknown): CryptoLike {
  const c = (provided ?? (globalThis as unknown as { crypto?: CryptoLike }).crypto) as CryptoLike | undefined;
  if (!c || !c.subtle || typeof c.getRandomValues !== 'function')
    throw new QREncryptionError(
      'ENCRYPTION_UNAVAILABLE',
      'No Web Crypto implementation found. Browsers, Node 18+ and Next.js have one. On React Native pass a Web Crypto compatible object as data.crypto (for example from react-native-quick-crypto).',
    );
  return c;
}

async function deriveKey(c: CryptoLike, secret: string, salt: Uint8Array, iterations: number, usage: 'encrypt' | 'decrypt') {
  const material = await c.subtle.importKey('raw', utf8Encode(secret), 'PBKDF2', false, ['deriveKey']);
  return c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, [usage]);
}

export function validateEncrypted(data: unknown): { payload: string; key: string; iterations: number } {
  const d = requireObject(data, 'encrypted');
  if (typeof d.payload !== 'string' || d.payload === '') fail('MISSING_DATA', '"encrypted" needs a non-empty string "payload".', 'payload');
  if (typeof d.key !== 'string' || d.key === '') fail('MISSING_DATA', '"encrypted" needs "key". Provide your own secret, there is no default.', 'key');
  if (d.key.length < 8) fail('INVALID_OPTION', '"key" must be at least 8 characters. Use a long random secret.', 'key');
  if (d.algorithm !== undefined && d.algorithm !== 'AES-256-GCM') fail('INVALID_OPTION', 'Only "AES-256-GCM" is supported.', 'algorithm');
  const iterations = d.iterations === undefined ? DEFAULT_ITERATIONS : d.iterations;
  if (typeof iterations !== 'number' || !Number.isInteger(iterations) || iterations < MIN_ITERATIONS || iterations > 10_000_000)
    fail('INVALID_OPTION', `"iterations" must be an integer from ${MIN_ITERATIONS} to 10000000.`, 'iterations');
  return { payload: d.payload, key: d.key, iterations };
}

/**
 * AES-256-GCM with a key derived from `key` using PBKDF2-SHA-256 (random 16-byte salt) and a random
 * 12-byte nonce. Output: `QRENC1.AES-256-GCM.<iterations>.<base64url(salt|nonce|ciphertext|tag)>`.
 * This only protects the content. Anyone with the QR image can still copy it, and a weak key can be guessed offline.
 */
export async function formatEncrypted(data: unknown): Promise<QRPayload> {
  const { payload, key, iterations } = validateEncrypted(data);
  const c = getCrypto((data as { crypto?: unknown }).crypto);
  try {
    const salt = c.getRandomValues(new Uint8Array(SALT_BYTES));
    const iv = c.getRandomValues(new Uint8Array(IV_BYTES));
    const aesKey = await deriveKey(c, key, salt, iterations, 'encrypt');
    const cipher = new Uint8Array(await c.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, utf8Encode(payload)));
    return textPayload(`${ENCRYPTED_PREFIX}.AES-256-GCM.${iterations}.${bytesToBase64Url(concatBytes(salt, iv, cipher))}`);
  } catch (e) {
    if (e instanceof QREncryptionError) throw e;
    throw new QREncryptionError('ENCRYPTION_FAILED', 'Encryption failed.');
  }
}

/** Decrypts text produced by the `encrypted` type (for example the string scanned from the QR code). */
export async function decryptQRPayload(encoded: string, key: string, options: { crypto?: CryptoLike } = {}): Promise<string> {
  const parts = typeof encoded === 'string' ? encoded.split('.') : [];
  const iterations = Number(parts[2]);
  if (parts.length !== 4 || parts[0] !== ENCRYPTED_PREFIX || parts[1] !== 'AES-256-GCM' || !Number.isInteger(iterations) || iterations < MIN_ITERATIONS)
    throw new QREncryptionError('DECRYPTION_FAILED', 'Not a valid encrypted QR payload.');
  const c = getCrypto(options.crypto);
  try {
    const raw = base64ToBytes(parts[3]!);
    const aesKey = await deriveKey(c, key, raw.slice(0, SALT_BYTES), iterations, 'decrypt');
    const plain = await c.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(SALT_BYTES, SALT_BYTES + IV_BYTES) }, aesKey, raw.slice(SALT_BYTES + IV_BYTES));
    return utf8Decode(new Uint8Array(plain));
  } catch {
    throw new QREncryptionError('DECRYPTION_FAILED', 'Decryption failed. The key is wrong or the data was changed.');
  }
}
