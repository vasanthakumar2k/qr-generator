import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { QRCode } from '../../src';
import { decodeSvg } from '../helpers/decode';

describe('web QRCode (server render, no browser globals)', () => {
  it('runs without window or document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders a real, scannable SVG on the server', () => {
    const html = renderToStaticMarkup(<QRCode type="text" data="Hello React" width={250} height={250} />);
    expect(html).toMatch(/^<svg /);
    expect(html).toContain('width="250"');
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="QR code"');
    expect(decodeSvg(html)?.text).toBe('Hello React');
  });

  it('works for the Next.js example (url) and renders the same on repeat (hydration-safe)', () => {
    const a = renderToString(<QRCode type="url" data="https://example.com" />);
    const b = renderToString(<QRCode type="url" data="https://example.com" />);
    expect(a).toBe(b);
    expect(decodeSvg(a)?.text).toBe('https://example.com');
  });

  it('supports every structured type, colours, styling and a logo', () => {
    const html = renderToStaticMarkup(
      <QRCode
        type="wifi"
        data={{ ssid: 'Office_WiFi', password: 'Office@123' }}
        foregroundColor="#102a43"
        backgroundColor="#f0f4f8"
        className="qr"
        style={{ borderRadius: 8 }}
        title="Wi-Fi code"
      />,
    );
    expect(html).toContain('fill="#102a43"');
    expect(html).toContain('class="qr"');
    expect(html).toContain('aria-label="Wi-Fi code"');
    const withLogo = renderToStaticMarkup(
      <QRCode type="text" data="https://example.com/a-reasonably-long-address-so-the-code-has-room-for-a-logo?x=1" width={300} logo={{ src: 'https://example.com/logo.png', width: 40, backgroundColor: '#ffffff' }} />,
    );
    expect(withLogo).toContain('<image');
    expect(withLogo).toContain('href="https://example.com/logo.png"');
    expect(decodeSvg(withLogo)?.text).toContain('https://example.com/a-reasonably-long');
  });

  it('renders nothing for invalid data (and does not throw)', () => {
    expect(renderToStaticMarkup(<QRCode type="url" data="not a url" />)).toBe('');
  });

  it('encrypted renders nothing on the server (needs async work), without throwing', () => {
    expect(renderToStaticMarkup(<QRCode type="encrypted" data={{ payload: 'x', key: 'longenoughkey' }} />)).toBe('');
  });
});
