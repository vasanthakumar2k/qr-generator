import { useQRModel } from './chunk-53DGCW6Q.js';
import { pngToDataUrl, renderPng, pngLayout } from './chunk-53F3QVJ2.js';
export { MAX_BYTES, QRCapacityError, QREncryptionError, QRError, QRRenderError, QRValidationError, QR_TYPES, binaryPayload, decryptQRPayload, generateQR, generateQRBase64, generateQRDataURL, generateQRSVG, generateQRSync, getSupportedTypes, isValidEmail, isValidHexColor, isValidPhone, isValidUpiId, isValidUrl, registerQRType, textPayload, validateQRData } from './chunk-53F3QVJ2.js';
import { memo, useMemo } from 'react';
import { View, Image } from 'react-native';
import { jsxs, jsx, Fragment } from 'react/jsx-runtime';

var toSource = (src) => typeof src === "string" ? { uri: src } : src;
function QRCodeBase(props) {
  const { type, data, style, title, onError, logo, width, height, errorCorrectionLevel, foregroundColor, backgroundColor, margin, skipReadabilityChecks } = props;
  const serializer = props.serializer;
  const input = { type, data, ...serializer ? { serializer } : {} };
  const options = { width, height, errorCorrectionLevel, foregroundColor, backgroundColor, margin, skipReadabilityChecks, ...logo ? { logo: { ...logo, src: "native-logo" } } : {} };
  for (const k of Object.keys(options)) if (options[k] === void 0) delete options[k];
  const model = useQRModel({ input, options, onError });
  const uri = useMemo(() => model ? pngToDataUrl(renderPng(model)) : null, [model]);
  if (!model || !uri) return null;
  const { width: w, height: h } = model.options;
  const l = model.logo;
  let logoStyle;
  if (l && logo) {
    const { moduleSize, offsetX, offsetY } = pngLayout(model);
    logoStyle = {
      position: "absolute",
      left: offsetX + l.box.x * moduleSize,
      top: offsetY + l.box.y * moduleSize,
      width: l.box.w * moduleSize,
      height: l.box.h * moduleSize
    };
  }
  return /* @__PURE__ */ jsxs(View, { style: [{ width: w, height: h }, style], accessible: true, accessibilityRole: "image", accessibilityLabel: title ?? "QR code", children: [
    /* @__PURE__ */ jsx(Image, { source: { uri }, style: { width: w, height: h }, resizeMode: "stretch" }),
    l && logo && logoStyle && /* @__PURE__ */ jsxs(Fragment, { children: [
      l.config.backgroundColor && (() => {
        const { moduleSize, offsetX, offsetY } = pngLayout(model);
        return /* @__PURE__ */ jsx(
          View,
          {
            style: { position: "absolute", left: offsetX + l.pad.x * moduleSize, top: offsetY + l.pad.y * moduleSize, width: l.pad.w * moduleSize, height: l.pad.h * moduleSize, backgroundColor: l.config.backgroundColor.hex }
          }
        );
      })(),
      /* @__PURE__ */ jsx(Image, { source: toSource(logo.src), style: logoStyle, resizeMode: "contain" })
    ] })
  ] });
}
var QRCode = memo(QRCodeBase);

export { QRCode };
//# sourceMappingURL=native.js.map
//# sourceMappingURL=native.js.map