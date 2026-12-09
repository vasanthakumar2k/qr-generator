import type { CSSProperties } from 'react';
import { memo } from 'react';
import { opacityOf, modelToPath } from '../../renderers/svg';
import { rgbHex } from '../../validation/options';
import type { QRInput, QRLogo } from '../../types';
import { useQRModel, type QRCodeOptionProps } from '../shared/useQRModel';

type InputProps = QRInput extends infer U ? (U extends { options?: unknown } ? Omit<U, 'options'> : never) : never;

export type QRCodeProps = InputProps &
  QRCodeOptionProps & {
    /** Centre logo (image URL or data URL). Needs error correction Q or H. */
    logo?: QRLogo;
    className?: string;
    style?: CSSProperties;
    /** Accessible label. Default: "QR code". */
    title?: string;
  };

/**
 * Renders a QR code as inline SVG. Safe for server rendering: no browser globals are used, and every type
 * except `encrypted` renders on the server. Add `'use client'` in the file that uses it only if you pass event handlers.
 */
function QRCodeBase(props: QRCodeProps) {
  const { type, data, className, style, title, onError, logo, width, height, errorCorrectionLevel, foregroundColor, backgroundColor, margin, skipReadabilityChecks } = props;
  const serializer = (props as { serializer?: unknown }).serializer;
  const input = { type, data, ...(serializer ? { serializer } : {}) } as unknown as Omit<QRInput, 'options'>;
  const options = { width, height, errorCorrectionLevel, foregroundColor, backgroundColor, margin, skipReadabilityChecks, ...(logo ? { logo } : {}) };
  for (const k of Object.keys(options) as (keyof typeof options)[]) if (options[k] === undefined) delete options[k];

  const model = useQRModel({ input, options, onError });
  if (!model) return null;

  const { total, logo: l } = model;
  const { fg, bg } = model.options;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={model.options.width}
      height={model.options.height}
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={title ?? 'QR code'}
      className={className}
      style={style}
    >
      {bg.a > 0 && <rect width={total} height={total} fill={rgbHex(bg)} fillOpacity={bg.a < 255 ? opacityOf(bg) : undefined} />}
      <path fill={rgbHex(fg)} d={modelToPath(model)} />
      {l?.config.backgroundColor && (
        <rect x={l.pad.x} y={l.pad.y} width={l.pad.w} height={l.pad.h} fill={l.config.backgroundColor.hex} fillOpacity={l.config.backgroundColor.rgba.a < 255 ? opacityOf(l.config.backgroundColor.rgba) : undefined} />
      )}
      {l && <image x={l.box.x} y={l.box.y} width={l.box.w} height={l.box.h} href={l.config.src} preserveAspectRatio="xMidYMid meet" />}
    </svg>
  );
}


export const QRCode = memo(QRCodeBase) as (props: QRCodeProps) => ReturnType<typeof QRCodeBase>;
