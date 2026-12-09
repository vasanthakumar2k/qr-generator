import type { QRModel } from '../core/model';
import { rgbHex, type RGBA } from '../validation/options';

const num = (n: number): string => String(Math.round(n * 1000) / 1000);

export const escapeXml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** SVG path data for the dark modules (horizontal runs merged), in module units including the quiet zone. */
export function modelToPath(model: QRModel): string {
  const { count, margin, modules } = model;
  let d = '';
  for (let r = 0; r < count; r++) {
    let c = 0;
    while (c < count) {
      if (!modules[r * count + c]) {
        c++;
        continue;
      }
      const start = c;
      while (c < count && modules[r * count + c]) c++;
      d += `M${margin + start} ${margin + r}h${c - start}v1h-${c - start}z`;
    }
  }
  return d;
}

export const opacityOf = (c: RGBA): number => Math.round((c.a / 255) * 1000) / 1000;

export function renderSvg(model: QRModel): string {
  const { options, total, logo } = model;
  const { width, height, fg, bg } = options;
  let svg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR code">`;
  if (bg.a > 0) svg += `<rect width="${total}" height="${total}" fill="${rgbHex(bg)}"${bg.a < 255 ? ` fill-opacity="${opacityOf(bg)}"` : ''}/>`;
  svg += `<path fill="${rgbHex(fg)}" d="${modelToPath(model)}"/>`;
  if (logo) {
    if (logo.config.backgroundColor)
      svg += `<rect x="${num(logo.pad.x)}" y="${num(logo.pad.y)}" width="${num(logo.pad.w)}" height="${num(logo.pad.h)}" fill="${logo.config.backgroundColor.hex}"${logo.config.backgroundColor.rgba.a < 255 ? ` fill-opacity="${opacityOf(logo.config.backgroundColor.rgba)}"` : ''}/>`;
    const src = escapeXml(logo.config.src);
    svg += `<image x="${num(logo.box.x)}" y="${num(logo.box.y)}" width="${num(logo.box.w)}" height="${num(logo.box.h)}" href="${src}" xlink:href="${src}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  return `${svg}</svg>`;
}
