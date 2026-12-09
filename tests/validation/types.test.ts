// Type-level checks. `tsc -p tests` fails if a @ts-expect-error line stops being an error.
import { describe, expect, it } from 'vitest';
import { generateQR, type QRInput } from '../../src/core';

describe('discriminated union', () => {
  it('accepts correct shapes', () => {
    const inputs: QRInput[] = [
      { type: 'text', data: 'a' },
      { type: 'json', data: { a: 1 } },
      { type: 'number', data: 1 },
      { type: 'wifi', data: { ssid: 'x', password: 'password1', security: 'WPA3', hidden: true } },
      { type: 'binary', data: new Uint8Array([1]) },
      { type: 'custom', data: { x: 1 }, serializer: (d: { x: number }) => String(d.x) },
    ];
    expect(inputs).toHaveLength(6);
  });

  it('rejects wrong shapes at compile time', () => {
    const never = (_: QRInput) => undefined;
    // @ts-expect-error number is not a string
    never({ type: 'text', data: 5 });
    // @ts-expect-error unknown type
    never({ type: 'nope', data: 'x' });
    // @ts-expect-error wifi needs an object with ssid
    never({ type: 'wifi', data: 'Office' });
    // @ts-expect-error unknown security value
    never({ type: 'wifi', data: { ssid: 'x', security: 'WPA9' } });
    // @ts-expect-error boolean data must be boolean
    never({ type: 'boolean', data: 'true' });
    // @ts-expect-error latitude must be a number
    never({ type: 'location', data: { latitude: '1', longitude: 2 } });
    // @ts-expect-error object custom data needs a serializer
    never({ type: 'custom', data: { a: 1 } });
    // @ts-expect-error invalid option value
    never({ type: 'text', data: 'x', options: { errorCorrectionLevel: 'Z' } });
    // @ts-expect-error unsupported format
    never({ type: 'text', data: 'x', options: { format: 'gif' } });
    expect(typeof generateQR).toBe('function');
  });
});
