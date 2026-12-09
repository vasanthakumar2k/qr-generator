import { describe, expect, it } from 'vitest';
import { generateQR, generateQRSync, generateQRBase64, generateQRDataURL, generateQRSVG, getSupportedTypes, QR_TYPES, type QRInput } from '../../src/core';
import { decodePng, decodeSvg } from '../helpers/decode';

const fast = { iterations: 100_000 };
const samples: QRInput[] = [
  { type: 'text', data: 'Hello World' },
  { type: 'url', data: 'https://example.com/a?b=1' },
  { type: 'object', data: { name: 'Vasanth', age: 24, active: true } },
  { type: 'array', data: ['React', 'Next.js', 'React Native'] },
  { type: 'number', data: 123456 },
  { type: 'boolean', data: true },
  { type: 'json', data: { userId: 101, name: 'Vasanth', skills: ['React', 'TypeScript'] } },
  { type: 'xml', data: '<user><name>Vasanth</name></user>' },
  { type: 'csv', data: 'id,name\n101,Vasanth' },
  { type: 'base64', data: 'SGVsbG8gV29ybGQ=' },
  { type: 'email', data: { address: 'support@example.com', subject: 'Support Request', body: 'I need assistance.' } },
  { type: 'phone', data: { number: '+919876543210' } },
  { type: 'sms', data: { number: '+919876543210', message: 'Hello!' } },
  { type: 'whatsapp', data: { number: '919876543210', message: 'Hello from QR!' } },
  { type: 'wifi', data: { ssid: 'Office_WiFi', password: 'Office@123', security: 'WPA', hidden: false } },
  { type: 'vcard', data: { firstName: 'Vasanth', lastName: 'Kumar', organization: 'Nerastech', title: 'Developer', phone: '+919876543210', email: 'vasanth@example.com', website: 'https://example.com' } },
  { type: 'mecard', data: { name: 'Vasanth Kumar', phone: '+919876543210', email: 'vasanth@example.com' } },
  { type: 'location', data: { latitude: 11.0168, longitude: 76.9558 } },
  { type: 'google-maps', data: { latitude: 11.0168, longitude: 76.9558, label: 'Coimbatore' } },
  { type: 'upi', data: { upiId: 'vasanth@okaxis', name: 'Vasanth Kumar', amount: '500.00', currency: 'INR', note: 'Product Payment' } },
  { type: 'calendar', data: { title: 'Project Meeting', start: '2027-01-15T10:00:00', end: '2027-01-15T11:00:00', location: 'Coimbatore Office', description: 'Discuss project updates' } },
  { type: 'custom-uri', data: 'myapp://profile?id=101' },
  { type: 'key-value', data: { employeeId: 'EMP101', employeeName: 'Vasanth', department: 'Development' } },
  { type: 'custom', data: 'ANY_CUSTOM_DATA_HERE' },
];

describe('all types round-trip through an independent decoder', () => {
  it('covers every built-in type', () => {
    const covered = new Set<string>([...samples.map((s) => s.type), 'binary', 'encrypted']);
    expect([...QR_TYPES].filter((t) => !covered.has(t))).toEqual([]);
    expect(getSupportedTypes()).toEqual(expect.arrayContaining([...QR_TYPES]));
    expect(QR_TYPES).toHaveLength(26);
  });

  for (const sample of samples) {
    it(`${sample.type}: PNG and SVG decode back to encodedData`, async () => {
      const png = await generateQR({ ...sample, options: { format: 'png', width: 400 } } as QRInput);
      expect(png.success).toBe(true);
      expect(png.mimeType).toBe('image/png');
      expect(png.data.startsWith('data:image/png;base64,')).toBe(true);
      expect(decodePng(png.bytes!)?.text).toBe(png.encodedData);

      const svg = await generateQR({ ...sample, options: { format: 'svg' } } as QRInput);
      expect(svg.mimeType).toBe('image/svg+xml');
      expect(decodeSvg(svg.data)?.text).toBe(svg.encodedData);
      expect(svg.encodedData).toBe(png.encodedData);
    });
  }

  it('binary: raw bytes survive', async () => {
    const bytes = Uint8Array.from([0, 1, 2, 72, 101, 108, 108, 111, 200, 255]);
    const r = await generateQR({ type: 'binary', data: bytes, options: { width: 300 } });
    expect(r.metadata.payloadEncoding).toBe('binary');
    expect(Array.from(decodePng(r.bytes!)!.bytes)).toEqual(Array.from(bytes));
  });

  it('encrypted: decodes to an opaque string that decrypts with the key', async () => {
    const { decryptQRPayload } = await import('../../src/core');
    const r = await generateQR({ type: 'encrypted', data: { payload: 'Sensitive information', key: 'correct horse battery', ...fast }, options: { width: 500 } });
    const scanned = decodePng(r.bytes!)!.text;
    expect(scanned.startsWith('QRENC1.AES-256-GCM.100000.')).toBe(true);
    expect(scanned).not.toContain('Sensitive');
    expect(await decryptQRPayload(scanned, 'correct horse battery')).toBe('Sensitive information');
    await expect(decryptQRPayload(scanned, 'wrong key entirely')).rejects.toMatchObject({ code: 'DECRYPTION_FAILED' });
    expect(JSON.stringify(r)).not.toContain('correct horse');
  });
});

describe('output formats', () => {
  const input: QRInput = { type: 'text', data: 'Hello World' };

  it('base64, data URL and shortcuts agree', async () => {
    const b64 = await generateQRBase64(input);
    expect(b64).not.toContain('data:');
    expect(Buffer.from(b64, 'base64').subarray(1, 4).toString()).toBe('PNG');
    const url = await generateQRDataURL(input);
    expect(url).toBe(`data:image/png;base64,${b64}`);
    expect(await generateQRSVG(input)).toMatch(/^<svg /);
    expect(await generateQRDataURL({ ...input, options: { format: 'svg' } })).toMatch(/^data:image\/svg\+xml;base64,/);
  });

  it('result metadata is filled in', async () => {
    const r = await generateQR({ ...input, options: { width: 300, height: 300, errorCorrectionLevel: 'H' } });
    expect(r).toMatchObject({ success: true, type: 'text', format: 'png', encodedData: 'Hello World' });
    expect(r.metadata).toMatchObject({ width: 300, height: 300, errorCorrectionLevel: 'H', payloadEncoding: 'utf8', payloadBytes: 11 });
    expect(r.metadata.version).toBeGreaterThanOrEqual(1);
  });

  it('sync API matches async', async () => {
    expect(generateQRSync(input).data).toBe((await generateQR(input)).data);
    expect(() => generateQRSync({ type: 'encrypted', data: { payload: 'x', key: 'longenoughkey' } })).toThrowError(/async/);
  });

  it('PNG has the requested pixel size, also for non-square output', async () => {
    const r = await generateQR({ ...input, options: { width: 321, height: 200 } });
    const png = Buffer.from(r.bytes!);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([321, 200]);
    expect(decodePng(r.bytes!)?.text).toBe('Hello World');
  });

  it('transparent background is written as PNG alpha and still decodes', async () => {
    const r = await generateQR({ ...input, options: { backgroundColor: 'transparent' } });
    expect(Buffer.from(r.bytes!).includes(Buffer.from('tRNS'))).toBe(true);
    expect(decodePng(r.bytes!)?.text).toBe('Hello World');
    expect((await generateQR({ ...input, options: { backgroundColor: 'transparent', format: 'svg' } })).data).not.toContain('<rect');
  });

  it('custom colours work and decode', async () => {
    const r = await generateQR({ ...input, options: { foregroundColor: '#1a365d', backgroundColor: '#fef3c7' } });
    expect(decodePng(r.bytes!)?.text).toBe('Hello World');
  });
});

describe('error correction levels and capacity', () => {
  for (const level of ['L', 'M', 'Q', 'H'] as const) {
    it(`level ${level} decodes`, async () => {
      const r = await generateQR({ type: 'text', data: 'level test '.repeat(8), options: { errorCorrectionLevel: level, width: 500 } });
      expect(r.metadata.errorCorrectionLevel).toBe(level);
      expect(decodePng(r.bytes!)?.text).toBe('level test '.repeat(8));
    });
  }

  it('large payload at the limit works, one byte more fails with DATA_TOO_LARGE', async () => {
    const ok = await generateQR({ type: 'text', data: 'a'.repeat(1273), options: { errorCorrectionLevel: 'H', format: 'svg' } });
    expect(ok.metadata.version).toBe(40);
    expect(decodeSvg(ok.data, 4)?.text).toBe('a'.repeat(1273));
    await expect(generateQR({ type: 'text', data: 'a'.repeat(1274), options: { errorCorrectionLevel: 'H' } })).rejects.toMatchObject({ code: 'DATA_TOO_LARGE', name: 'QRCapacityError' });
    await expect(generateQR({ type: 'text', data: 'a'.repeat(2954), options: { errorCorrectionLevel: 'L' } })).rejects.toMatchObject({ code: 'DATA_TOO_LARGE' });
  });
});

describe('unicode', () => {
  const texts = ['வணக்கம் உலகம்', 'Hello வணக்கம் 你好 مرحبا 😀', 'नमस्ते'];
  for (const text of texts) {
    it(`keeps "${text}"`, async () => {
      const r = await generateQR({ type: 'text', data: text, options: { width: 500 } });
      expect(decodePng(r.bytes!)?.text).toBe(text);
      expect(decodeSvg((await generateQR({ type: 'text', data: text, options: { format: 'svg' } })).data)?.text).toBe(text);
    });
  }

  it('Tamil inside structured formats', async () => {
    const wifi = await generateQR({ type: 'wifi', data: { ssid: 'வீடு', password: 'கடவுச்சொல்123' }, options: { width: 500 } });
    expect(decodePng(wifi.bytes!)?.text).toBe('WIFI:T:WPA;S:வீடு;P:கடவுச்சொல்123;;');
    const vc = await generateQR({ type: 'vcard', data: { firstName: 'வசந்த்', lastName: 'குமார்' }, options: { width: 500 } });
    expect(decodePng(vc.bytes!)?.text).toContain('FN:வசந்த் குமார்');
  });
});

describe('logo', () => {
  const logo = { src: 'data:image/svg+xml;base64,PHN2Zy8+', width: 40, margin: 4 };
  const data = 'https://example.com/a-reasonably-long-address-so-the-code-has-room-for-a-logo?x=1';

  it('SVG embeds the logo, clears the area and still decodes', async () => {
    const r = await generateQR({ type: 'text', data, options: { format: 'svg', width: 400, logo: { ...logo, backgroundColor: '#ffffff' } } });
    expect(r.data).toContain('<image');
    expect(r.metadata.errorCorrectionLevel).toBe('H');
    expect(decodeSvg(r.data)?.text).toBe(data);
  });

  it('PNG with a logo is refused with a clear error', async () => {
    await expect(generateQR({ type: 'text', data, options: { logo } })).rejects.toMatchObject({ code: 'LOGO_UNSUPPORTED' });
  });

  it('rejects unsafe logos', async () => {
    await expect(generateQR({ type: 'text', data, options: { format: 'svg', errorCorrectionLevel: 'M', logo } })).rejects.toMatchObject({ code: 'LOGO_UNSAFE' });
    await expect(generateQR({ type: 'text', data, options: { format: 'svg', logo: { ...logo, width: 300 } } })).rejects.toMatchObject({ code: 'LOGO_UNSAFE' });
    await expect(generateQR({ type: 'text', data: 'hi', options: { format: 'svg', logo: { src: logo.src, width: 90, height: 90 } } })).rejects.toMatchObject({ code: 'LOGO_UNSAFE' });
  });

  it('escapes the logo src', async () => {
    const r = await generateQR({ type: 'text', data, options: { format: 'svg', logo: { src: 'a.png" onload="x', width: 30 } } });
    expect(r.data).not.toContain('onload="x"');
    expect(r.data).toContain('&quot;');
  });
});
