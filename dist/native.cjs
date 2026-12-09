'use strict';

var chunkLDI3KRRS_cjs = require('./chunk-LDI3KRRS.cjs');
var chunkI6VKUY3A_cjs = require('./chunk-I6VKUY3A.cjs');
var react = require('react');
var reactNative = require('react-native');
var jsxRuntime = require('react/jsx-runtime');

var toSource = (src) => typeof src === "string" ? { uri: src } : src;
function QRCodeBase(props) {
  const { type, data, style, title, onError, logo, width, height, errorCorrectionLevel, foregroundColor, backgroundColor, margin, skipReadabilityChecks } = props;
  const serializer = props.serializer;
  const input = { type, data, ...serializer ? { serializer } : {} };
  const options = { width, height, errorCorrectionLevel, foregroundColor, backgroundColor, margin, skipReadabilityChecks, ...logo ? { logo: { ...logo, src: "native-logo" } } : {} };
  for (const k of Object.keys(options)) if (options[k] === void 0) delete options[k];
  const model = chunkLDI3KRRS_cjs.useQRModel({ input, options, onError });
  const uri = react.useMemo(() => model ? chunkI6VKUY3A_cjs.pngToDataUrl(chunkI6VKUY3A_cjs.renderPng(model)) : null, [model]);
  if (!model || !uri) return null;
  const { width: w, height: h } = model.options;
  const l = model.logo;
  let logoStyle;
  if (l && logo) {
    const { moduleSize, offsetX, offsetY } = chunkI6VKUY3A_cjs.pngLayout(model);
    logoStyle = {
      position: "absolute",
      left: offsetX + l.box.x * moduleSize,
      top: offsetY + l.box.y * moduleSize,
      width: l.box.w * moduleSize,
      height: l.box.h * moduleSize
    };
  }
  return /* @__PURE__ */ jsxRuntime.jsxs(reactNative.View, { style: [{ width: w, height: h }, style], accessible: true, accessibilityRole: "image", accessibilityLabel: title ?? "QR code", children: [
    /* @__PURE__ */ jsxRuntime.jsx(reactNative.Image, { source: { uri }, style: { width: w, height: h }, resizeMode: "stretch" }),
    l && logo && logoStyle && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
      l.config.backgroundColor && (() => {
        const { moduleSize, offsetX, offsetY } = chunkI6VKUY3A_cjs.pngLayout(model);
        return /* @__PURE__ */ jsxRuntime.jsx(
          reactNative.View,
          {
            style: { position: "absolute", left: offsetX + l.pad.x * moduleSize, top: offsetY + l.pad.y * moduleSize, width: l.pad.w * moduleSize, height: l.pad.h * moduleSize, backgroundColor: l.config.backgroundColor.hex }
          }
        );
      })(),
      /* @__PURE__ */ jsxRuntime.jsx(reactNative.Image, { source: toSource(logo.src), style: logoStyle, resizeMode: "contain" })
    ] })
  ] });
}
var QRCode = react.memo(QRCodeBase);

Object.defineProperty(exports, "MAX_BYTES", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.MAX_BYTES; }
});
Object.defineProperty(exports, "QRCapacityError", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.QRCapacityError; }
});
Object.defineProperty(exports, "QREncryptionError", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.QREncryptionError; }
});
Object.defineProperty(exports, "QRError", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.QRError; }
});
Object.defineProperty(exports, "QRRenderError", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.QRRenderError; }
});
Object.defineProperty(exports, "QRValidationError", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.QRValidationError; }
});
Object.defineProperty(exports, "QR_TYPES", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.QR_TYPES; }
});
Object.defineProperty(exports, "binaryPayload", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.binaryPayload; }
});
Object.defineProperty(exports, "decryptQRPayload", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.decryptQRPayload; }
});
Object.defineProperty(exports, "generateQR", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.generateQR; }
});
Object.defineProperty(exports, "generateQRBase64", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.generateQRBase64; }
});
Object.defineProperty(exports, "generateQRDataURL", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.generateQRDataURL; }
});
Object.defineProperty(exports, "generateQRSVG", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.generateQRSVG; }
});
Object.defineProperty(exports, "generateQRSync", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.generateQRSync; }
});
Object.defineProperty(exports, "getSupportedTypes", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.getSupportedTypes; }
});
Object.defineProperty(exports, "isValidEmail", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.isValidEmail; }
});
Object.defineProperty(exports, "isValidHexColor", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.isValidHexColor; }
});
Object.defineProperty(exports, "isValidPhone", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.isValidPhone; }
});
Object.defineProperty(exports, "isValidUpiId", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.isValidUpiId; }
});
Object.defineProperty(exports, "isValidUrl", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.isValidUrl; }
});
Object.defineProperty(exports, "registerQRType", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.registerQRType; }
});
Object.defineProperty(exports, "textPayload", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.textPayload; }
});
Object.defineProperty(exports, "validateQRData", {
  enumerable: true,
  get: function () { return chunkI6VKUY3A_cjs.validateQRData; }
});
exports.QRCode = QRCode;
//# sourceMappingURL=native.cjs.map
//# sourceMappingURL=native.cjs.map