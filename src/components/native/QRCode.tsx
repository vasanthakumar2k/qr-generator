import { memo, useMemo } from 'react';
import { Image, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import { pngLayout, renderPng } from '../../renderers/png';
import { pngToDataUrl } from '../../renderers/base64';
import type { QRInput, QRLogo } from '../../types';
import { useQRModel, type QRCodeOptionProps } from '../shared/useQRModel';

type InputProps = QRInput extends infer U ? (U extends { options?: unknown } ? Omit<U, 'options'> : never) : never;

export type NativeQRLogo = Omit<QRLogo, 'src'> & {
  /** A URL string, `{ uri }`, or `require('./logo.png')`. */
  src: string | number | { uri: string };
};

export type QRCodeProps = InputProps &
  QRCodeOptionProps & {
    logo?: NativeQRLogo;
    style?: StyleProp<ViewStyle>;
    /** Accessibility label. Default: "QR code". */
    title?: string;
  };

const toSource = (src: NativeQRLogo['src']): ImageSourcePropType => (typeof src === 'string' ? { uri: src } : src);

/**
 * React Native QR code. The code is drawn as a PNG (pure JavaScript, no canvas, no react-native-svg) and the logo is
 * an `Image` on top. No camera or other permissions are needed.
 */
function QRCodeBase(props: QRCodeProps) {
  const { type, data, style, title, onError, logo, width, height, errorCorrectionLevel, foregroundColor, backgroundColor, margin, skipReadabilityChecks } = props;
  const serializer = (props as { serializer?: unknown }).serializer;
  const input = { type, data, ...(serializer ? { serializer } : {}) } as unknown as Omit<QRInput, 'options'>;
  // The core only needs to know that a logo exists. The real image source stays here.
  const options = { width, height, errorCorrectionLevel, foregroundColor, backgroundColor, margin, skipReadabilityChecks, ...(logo ? { logo: { ...logo, src: 'native-logo' } } : {}) };
  for (const k of Object.keys(options) as (keyof typeof options)[]) if (options[k] === undefined) delete options[k];

  const model = useQRModel({ input, options, onError });
  const uri = useMemo(() => (model ? pngToDataUrl(renderPng(model)) : null), [model]);
  if (!model || !uri) return null;

  const { width: w, height: h } = model.options;
  const l = model.logo;
  let logoStyle: { position: 'absolute'; left: number; top: number; width: number; height: number; backgroundColor?: string } | undefined;
  if (l && logo) {
    const { moduleSize, offsetX, offsetY } = pngLayout(model);
    logoStyle = {
      position: 'absolute',
      left: offsetX + l.box.x * moduleSize,
      top: offsetY + l.box.y * moduleSize,
      width: l.box.w * moduleSize,
      height: l.box.h * moduleSize,
    };
  }
  return (
    <View style={[{ width: w, height: h }, style]} accessible accessibilityRole="image" accessibilityLabel={title ?? 'QR code'}>
      <Image source={{ uri }} style={{ width: w, height: h }} resizeMode="stretch" />
      {l && logo && logoStyle && (
        <>
          {l.config.backgroundColor && (() => {
            const { moduleSize, offsetX, offsetY } = pngLayout(model);
            return (
              <View
                style={{ position: 'absolute', left: offsetX + l.pad.x * moduleSize, top: offsetY + l.pad.y * moduleSize, width: l.pad.w * moduleSize, height: l.pad.h * moduleSize, backgroundColor: l.config.backgroundColor.hex }}
              />
            );
          })()}
          <Image source={toSource(logo.src)} style={logoStyle} resizeMode="contain" />
        </>
      )}
    </View>
  );
}

export const QRCode = memo(QRCodeBase) as (props: QRCodeProps) => ReturnType<typeof QRCodeBase>;
