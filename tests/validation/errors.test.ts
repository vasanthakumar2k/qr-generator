import { describe, expect, it } from 'vitest';
import { generateQR, getSupportedTypes, registerQRType, textPayload, validateQRData, QRError, QRValidationError, type QRInput } from '../../src/core';

/** Cast helper: these inputs are deliberately wrong. */
const bad = (input: unknown): QRInput => input as QRInput;

function codeOf(input: unknown): string | undefined {
  const r = validateQRData(bad(input));
  return r.valid ? undefined : r.error.code;
}

describe('input errors have predictable codes', () => {
  const cases: [string, unknown, string][] = [
    ['unknown type', { type: 'qr', data: 'x' }, 'UNSUPPORTED_TYPE'],
    ['missing type', { data: 'x' }, 'MISSING_DATA'],
    ['missing data', { type: 'text' }, 'MISSING_DATA'],
    ['empty text', { type: 'text', data: '' }, 'MISSING_DATA'],
    ['not an object', 'text', 'INVALID_DATA'],
    ['text with a number', { type: 'text', data: 5 }, 'INVALID_DATA'],
    ['bad url', { type: 'url', data: 'example.com' }, 'INVALID_URL'],
    ['url with space', { type: 'url', data: 'https://exa mple.com' }, 'INVALID_URL'],
    ['ftp url', { type: 'url', data: 'ftp://example.com' }, 'INVALID_URL'],
    ['bad port', { type: 'url', data: 'https://example.com:99999' }, 'INVALID_URL'],
    ['array as object', { type: 'object', data: [] }, 'INVALID_DATA'],
    ['object as array', { type: 'array', data: {} }, 'INVALID_DATA'],
    ['NaN number', { type: 'number', data: NaN }, 'INVALID_DATA'],
    ['boolean as string', { type: 'boolean', data: 'true' }, 'INVALID_DATA'],
    ['bad json string', { type: 'json', data: '{oops' }, 'INVALID_JSON'],
    ['bad xml', { type: 'xml', data: '<a><b></a>' }, 'INVALID_XML'],
    ['xml with two roots', { type: 'xml', data: '<a/><b/>' }, 'INVALID_XML'],
    ['xml not xml', { type: 'xml', data: 'hello' }, 'INVALID_XML'],
    ['unclosed csv quote', { type: 'csv', data: 'a,"b' }, 'INVALID_CSV'],
    ['bad base64', { type: 'base64', data: 'not base64!' }, 'INVALID_BASE64'],
    ['binary from string', { type: 'binary', data: 'abc' }, 'UNSUPPORTED_BINARY'],
    ['binary with 300', { type: 'binary', data: [1, 300] }, 'UNSUPPORTED_BINARY'],
    ['bad email', { type: 'email', data: { address: 'nope' } }, 'INVALID_EMAIL'],
    ['email without address', { type: 'email', data: { subject: 's' } }, 'MISSING_DATA'],
    ['bad phone', { type: 'phone', data: { number: '12' } }, 'INVALID_PHONE'],
    ['phone with letters', { type: 'sms', data: { number: '+91abc' } }, 'INVALID_PHONE'],
    ['whatsapp with leading zero', { type: 'whatsapp', data: { number: '09876543210' } }, 'INVALID_PHONE'],
    ['wifi without ssid', { type: 'wifi', data: { password: 'password1' } }, 'MISSING_DATA'],
    ['wifi without password', { type: 'wifi', data: { ssid: 'x' } }, 'INVALID_WIFI'],
    ['wifi short password', { type: 'wifi', data: { ssid: 'x', password: 'short' } }, 'INVALID_WIFI'],
    ['open wifi with password', { type: 'wifi', data: { ssid: 'x', security: 'nopass', password: 'password1' } }, 'INVALID_WIFI'],
    ['wifi bad security', { type: 'wifi', data: { ssid: 'x', password: 'password1', security: 'WPA9' } }, 'INVALID_WIFI'],
    ['wifi long ssid', { type: 'wifi', data: { ssid: 'x'.repeat(33), password: 'password1' } }, 'INVALID_WIFI'],
    ['vcard without name', { type: 'vcard', data: { phone: '+919876543210' } }, 'MISSING_DATA'],
    ['vcard bad email', { type: 'vcard', data: { firstName: 'A', email: 'x' } }, 'INVALID_EMAIL'],
    ['mecard without name', { type: 'mecard', data: {} }, 'MISSING_DATA'],
    ['location out of range', { type: 'location', data: { latitude: 91, longitude: 0 } }, 'INVALID_COORDINATES'],
    ['location as strings', { type: 'location', data: { latitude: '11', longitude: '76' } }, 'INVALID_COORDINATES'],
    ['maps longitude', { type: 'google-maps', data: { latitude: 0, longitude: 181 } }, 'INVALID_COORDINATES'],
    ['upi bad id', { type: 'upi', data: { upiId: 'nobank', name: 'X' } }, 'INVALID_UPI'],
    ['upi without name', { type: 'upi', data: { upiId: 'ab.c@okaxis' } }, 'MISSING_DATA'],
    ['upi zero amount', { type: 'upi', data: { upiId: 'ab.c@okaxis', name: 'X', amount: 0 } }, 'INVALID_AMOUNT'],
    ['upi negative amount', { type: 'upi', data: { upiId: 'ab.c@okaxis', name: 'X', amount: '-5' } }, 'INVALID_AMOUNT'],
    ['upi 3 decimals', { type: 'upi', data: { upiId: 'ab.c@okaxis', name: 'X', amount: '5.123' } }, 'INVALID_AMOUNT'],
    ['upi USD', { type: 'upi', data: { upiId: 'ab.c@okaxis', name: 'X', currency: 'USD' } }, 'INVALID_UPI'],
    ['calendar bad date', { type: 'calendar', data: { title: 'T', start: 'tomorrow' } }, 'INVALID_DATE'],
    ['calendar impossible date', { type: 'calendar', data: { title: 'T', start: '2027-02-30T10:00:00' } }, 'INVALID_DATE'],
    ['calendar end before start', { type: 'calendar', data: { title: 'T', start: '2027-01-15T10:00:00', end: '2027-01-15T09:00:00' } }, 'INVALID_DATE'],
    ['calendar mixed styles', { type: 'calendar', data: { title: 'T', start: '2027-01-15T10:00:00', end: '2027-01-15T11:00:00Z' } }, 'INVALID_DATE'],
    ['calendar bad timezone', { type: 'calendar', data: { title: 'T', start: '2027-01-15T10:00:00', timezone: 'Mars/Base' } }, 'INVALID_DATE'],
    ['calendar without title', { type: 'calendar', data: { start: '2027-01-15' } }, 'MISSING_DATA'],
    ['custom-uri with space', { type: 'custom-uri', data: 'my app://x' }, 'INVALID_URI'],
    ['custom-uri javascript', { type: 'custom-uri', data: 'javascript:alert(1)' }, 'INVALID_URI'],
    ['custom-uri without scheme', { type: 'custom-uri', data: 'profile?id=1' }, 'INVALID_URI'],
    ['key-value nested', { type: 'key-value', data: { a: { b: 1 } } }, 'INVALID_DATA'],
    ['encrypted without key', { type: 'encrypted', data: { payload: 'x' } }, 'MISSING_DATA'],
    ['encrypted short key', { type: 'encrypted', data: { payload: 'x', key: 'abc' } }, 'INVALID_OPTION'],
    ['encrypted wrong algorithm', { type: 'encrypted', data: { payload: 'x', key: 'longenoughkey', algorithm: 'DES' } }, 'INVALID_OPTION'],
    ['encrypted few iterations', { type: 'encrypted', data: { payload: 'x', key: 'longenoughkey', iterations: 10 } }, 'INVALID_OPTION'],
    ['custom object without serializer', { type: 'custom', data: { a: 1 } }, 'SERIALIZER_REQUIRED'],
  ];
  for (const [name, input, code] of cases) it(`${name} -> ${code}`, () => expect(codeOf(input)).toBe(code));

  it('errors are QRError / QRValidationError with a message and field', async () => {
    const e = await generateQR(bad({ type: 'url', data: 'nope' })).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(QRError);
    expect(e).toBeInstanceOf(QRValidationError);
    expect(e).toMatchObject({ code: 'INVALID_URL', field: 'data', name: 'QRValidationError' });
    expect((e as Error).message).toMatch(/not a valid/);
  });

  it('does not silently convert: no coercion of wrong types', () => {
    expect(codeOf({ type: 'number', data: '5' })).toBe('INVALID_DATA');
    expect(codeOf({ type: 'text', data: ['a'] })).toBe('INVALID_DATA');
  });

  it('no secret ends up in error messages', async () => {
    const e = (await generateQR({ type: 'encrypted', data: { payload: 'top secret text', key: 'my-very-secret-key', iterations: 1 } }).catch((x: unknown) => x)) as Error;
    expect(e.message).not.toContain('my-very-secret-key');
    expect(e.message).not.toContain('top secret text');
  });
});

describe('option errors', () => {
  const run = (options: object) => generateQR({ type: 'text', data: 'x', options } as QRInput).then(() => 'ok', (e: QRError) => e.code);

  it('rejects bad options with specific codes', async () => {
    expect(await run({ format: 'jpeg' })).toBe('UNSUPPORTED_FORMAT');
    expect(await run({ width: 0 })).toBe('INVALID_DIMENSIONS');
    expect(await run({ width: 1.5 })).toBe('INVALID_DIMENSIONS');
    expect(await run({ width: 100000 })).toBe('INVALID_DIMENSIONS');
    expect(await run({ width: 10 })).toBe('INVALID_DIMENSIONS'); // smaller than the module count
    expect(await run({ foregroundColor: 'red' })).toBe('INVALID_COLOR');
    expect(await run({ backgroundColor: '#12' })).toBe('INVALID_COLOR');
    expect(await run({ foregroundColor: '#00000080' })).toBe('INVALID_COLOR');
    expect(await run({ errorCorrectionLevel: 'X' })).toBe('INVALID_OPTION');
    expect(await run({ margin: -1 })).toBe('INVALID_MARGIN');
    expect(await run({ margin: 1 })).toBe('INVALID_MARGIN');
  });

  it('refuses unreadable colour combinations, and can be overridden', async () => {
    expect(await run({ foregroundColor: '#ffffff', backgroundColor: '#000000' })).toBe('LOW_CONTRAST');
    expect(await run({ foregroundColor: '#888888', backgroundColor: '#999999' })).toBe('LOW_CONTRAST');
    expect(await run({ foregroundColor: '#ffffff', backgroundColor: '#000000', skipReadabilityChecks: true })).toBe('ok');
    expect(await run({ margin: 1, skipReadabilityChecks: true })).toBe('ok');
    expect(await run({ foregroundColor: '#0a0', backgroundColor: '#fff' })).toBe('ok');
  });

  it('width alone sets a square, height alone too', async () => {
    const a = await generateQR({ type: 'text', data: 'x', options: { width: 200 } });
    const b = await generateQR({ type: 'text', data: 'x', options: { height: 200 } });
    expect([a.metadata.width, a.metadata.height, b.metadata.width, b.metadata.height]).toEqual([200, 200, 200, 200]);
  });
});

describe('extending with new types', () => {
  it('registerQRType adds a type; built-ins cannot be replaced', async () => {
    registerQRType('shout', { format: (d) => textPayload(String(d).toUpperCase()) });
    expect(getSupportedTypes()).toContain('shout');
    const r = await generateQR({ type: 'shout', data: 'hey' } as unknown as QRInput);
    expect(r.encodedData).toBe('HEY');
    expect(() => registerQRType('text', { format: () => textPayload('x') })).toThrowError(/already registered/);
    expect(() => registerQRType('Bad Name', { format: () => textPayload('x') })).toThrowError(/lowercase/);
  });
});
