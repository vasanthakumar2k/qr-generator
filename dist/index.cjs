'use strict';

var chunkYMOQHAST_cjs = require('./chunk-YMOQHAST.cjs');
var chunkROIC5P27_cjs = require('./chunk-ROIC5P27.cjs');
var react = require('react');
var jsxRuntime = require('react/jsx-runtime');

function QRCodeBase(props) {
  const { type, data, className, style, title, onError, logo, width, height, errorCorrectionLevel, foregroundColor, backgroundColor, margin, skipReadabilityChecks } = props;
  const serializer = props.serializer;
  const input = { type, data, ...serializer ? { serializer } : {} };
  const options = { width, height, errorCorrectionLevel, foregroundColor, backgroundColor, margin, skipReadabilityChecks, ...logo ? { logo } : {} };
  for (const k of Object.keys(options)) if (options[k] === void 0) delete options[k];
  const model = chunkYMOQHAST_cjs.useQRModel({ input, options, onError });
  if (!model) return null;
  const { total, logo: l } = model;
  const { fg, bg } = model.options;
  return /* @__PURE__ */ jsxRuntime.jsxs(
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
        bg.a > 0 && /* @__PURE__ */ jsxRuntime.jsx("rect", { width: total, height: total, fill: chunkROIC5P27_cjs.rgbHex(bg), fillOpacity: bg.a < 255 ? chunkROIC5P27_cjs.opacityOf(bg) : void 0 }),
        /* @__PURE__ */ jsxRuntime.jsx("path", { fill: chunkROIC5P27_cjs.rgbHex(fg), d: chunkROIC5P27_cjs.modelToPath(model) }),
        l?.config.backgroundColor && /* @__PURE__ */ jsxRuntime.jsx("rect", { x: l.pad.x, y: l.pad.y, width: l.pad.w, height: l.pad.h, fill: l.config.backgroundColor.hex, fillOpacity: l.config.backgroundColor.rgba.a < 255 ? chunkROIC5P27_cjs.opacityOf(l.config.backgroundColor.rgba) : void 0 }),
        l && /* @__PURE__ */ jsxRuntime.jsx("image", { x: l.box.x, y: l.box.y, width: l.box.w, height: l.box.h, href: l.config.src, preserveAspectRatio: "xMidYMid meet" })
      ]
    }
  );
}
var QRCode = react.memo(QRCodeBase);

Object.defineProperty(exports, "MAX_BYTES", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.MAX_BYTES; }
});
Object.defineProperty(exports, "QRCapacityError", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.QRCapacityError; }
});
Object.defineProperty(exports, "QREncryptionError", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.QREncryptionError; }
});
Object.defineProperty(exports, "QRError", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.QRError; }
});
Object.defineProperty(exports, "QRRenderError", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.QRRenderError; }
});
Object.defineProperty(exports, "QRValidationError", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.QRValidationError; }
});
Object.defineProperty(exports, "QR_TYPES", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.QR_TYPES; }
});
Object.defineProperty(exports, "binaryPayload", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.binaryPayload; }
});
Object.defineProperty(exports, "decryptQRPayload", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.decryptQRPayload; }
});
Object.defineProperty(exports, "generateQR", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.generateQR; }
});
Object.defineProperty(exports, "generateQRBase64", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.generateQRBase64; }
});
Object.defineProperty(exports, "generateQRDataURL", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.generateQRDataURL; }
});
Object.defineProperty(exports, "generateQRSVG", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.generateQRSVG; }
});
Object.defineProperty(exports, "generateQRSync", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.generateQRSync; }
});
Object.defineProperty(exports, "getSupportedTypes", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.getSupportedTypes; }
});
Object.defineProperty(exports, "isValidEmail", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.isValidEmail; }
});
Object.defineProperty(exports, "isValidHexColor", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.isValidHexColor; }
});
Object.defineProperty(exports, "isValidPhone", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.isValidPhone; }
});
Object.defineProperty(exports, "isValidUpiId", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.isValidUpiId; }
});
Object.defineProperty(exports, "isValidUrl", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.isValidUrl; }
});
Object.defineProperty(exports, "registerQRType", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.registerQRType; }
});
Object.defineProperty(exports, "textPayload", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.textPayload; }
});
Object.defineProperty(exports, "validateQRData", {
  enumerable: true,
  get: function () { return chunkROIC5P27_cjs.validateQRData; }
});
exports.QRCode = QRCode;
//# sourceMappingURL=index.cjs.map
//# sourceMappingURL=index.cjs.map