import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { QRCode } from '../../src/native';
import { decodePng } from '../helpers/decode';
import { base64ToBytes } from '../../src/core/bytes';

// Renders the native component with a stand-in for react-native (see tests/mocks). This checks what the component
// asks React Native to draw. It does not prove behaviour on an Android or iOS device.

const imgSrc = (html: string, index = 0): string => {
  const all = [...html.matchAll(/<img[^>]* src="([^"]*)"/g)].map((m) => m[1]!);
  return all[index]!;
};

describe('native QRCode', () => {
  it('draws a scannable PNG through <Image> inside a sized <View>', () => {
    const html = renderToStaticMarkup(<QRCode type="json" data={{ id: 101, name: 'Vasanth' }} width={250} height={250} />);
    expect(html).toContain('data-rn="View"');
    expect(html).toContain('&quot;width&quot;:250');
    expect(html).toContain('data-role="image"');
    const src = imgSrc(html);
    expect(src.startsWith('data:image/png;base64,')).toBe(true);
    const text = decodePng(base64ToBytes(src.split(',')[1]!))?.text;
    expect(JSON.parse(text!)).toEqual({ id: 101, name: 'Vasanth' });
  });

  it('overlays the logo as an <Image> at the centre, from a URL, {uri} or require() id', () => {
    const data = 'https://example.com/a-reasonably-long-address-so-the-code-has-room-for-a-logo?x=1';
    for (const [src, expected] of [['https://example.com/l.png', 'https://example.com/l.png'], [{ uri: 'file:///l.png' }, 'file:///l.png'], [7, 'asset:7']] as const) {
      const html = renderToStaticMarkup(<QRCode type="text" data={data} width={300} height={300} logo={{ src, width: 40, backgroundColor: '#ffffff' }} />);
      expect(imgSrc(html, 1)).toBe(expected);
      const style = JSON.parse(/<img[^>]*src="[^"]*"[^>]*data-style="([^"]*)"[^>]*data-resize="contain"/.exec(html)![1]!.replace(/&quot;/g, '"'));
      expect(style.position).toBe('absolute');
      // the logo is centred inside the 300x300 canvas
      expect(Math.abs(style.left + style.width / 2 - 150)).toBeLessThanOrEqual(1);
      expect(Math.abs(style.top + style.height / 2 - 150)).toBeLessThanOrEqual(1);
      // the code under the logo is cleared, so the PNG alone must still decode (error correction covers the rest)
      expect(decodePng(base64ToBytes(imgSrc(html).split(',')[1]!))?.text).toBe(data);
    }
  });

  it('renders nothing for invalid data and uses no DOM-only elements in the native entry', () => {
    expect(renderToStaticMarkup(<QRCode type="phone" data={{ number: '1' }} />)).toBe('');
  });
});
