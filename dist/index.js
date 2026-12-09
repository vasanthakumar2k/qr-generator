import { useQRModel } from './chunk-JTCJ43LZ.js';
import { opacityOf, rgbHex, modelToPath } from './chunk-HUSFUFR3.js';
export { MAX_BYTES, QRCapacityError, QREncryptionError, QRError, QRRenderError, QRValidationError, QR_TYPES, binaryPayload, decryptQRPayload, generateQR, generateQRBase64, generateQRDataURL, generateQRSVG, generateQRSync, getSupportedTypes, isValidEmail, isValidHexColor, isValidPhone, isValidUpiId, isValidUrl, registerQRType, textPayload, validateQRData } from './chunk-HUSFUFR3.js';
import { memo } from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

function QRCodeBase(props) {
  const { type, data, className, style, title, onError, logo, width, height, errorCorrectionLevel, foregroundColor, backgroundColor, margin, skipReadabilityChecks } = props;
  const serializer = props.serializer;
  const input = { type, data, ...serializer ? { serializer } : {} };
  const options = { width, height, errorCorrectionLevel, foregroundColor, backgroundColor, margin, skipReadabilityChecks, ...logo ? { logo } : {} };
  for (const k of Object.keys(options)) if (options[k] === void 0) delete options[k];
  const model = useQRModel({ input, options, onError });
  if (!model) return null;
  const { total, logo: l } = model;
  const { fg, bg } = model.options;
  return /* @__PURE__ */ jsxs(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      width: model.options.width,
      height: model.options.height,
      viewBox: `0 0 ${total} ${total}`,
      shapeRendering: "crispEdges",
      role: "img",
      "aria-label": title ?? "QR code",
      className,
      style,
      children: [
        bg.a > 0 && /* @__PURE__ */ jsx("rect", { width: total, height: total, fill: rgbHex(bg), fillOpacity: bg.a < 255 ? opacityOf(bg) : void 0 }),
        /* @__PURE__ */ jsx("path", { fill: rgbHex(fg), d: modelToPath(model) }),
        l?.config.backgroundColor && /* @__PURE__ */ jsx("rect", { x: l.pad.x, y: l.pad.y, width: l.pad.w, height: l.pad.h, fill: l.config.backgroundColor.hex, fillOpacity: l.config.backgroundColor.rgba.a < 255 ? opacityOf(l.config.backgroundColor.rgba) : void 0 }),
        l && /* @__PURE__ */ jsx("image", { x: l.box.x, y: l.box.y, width: l.box.w, height: l.box.h, href: l.config.src, preserveAspectRatio: "xMidYMid meet" })
      ]
    }
  );
}
var QRCode = memo(QRCodeBase);

export { QRCode };
//# sourceMappingURL=index.js.map
//# sourceMappingURL=index.js.map