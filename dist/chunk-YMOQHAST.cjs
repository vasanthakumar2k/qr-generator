'use strict';

var chunkROIC5P27_cjs = require('./chunk-ROIC5P27.cjs');
var react = require('react');

function stableKey(value) {
  return JSON.stringify(value, (_k, v) => {
    if (v instanceof Uint8Array) return `u8:${Array.from(v).join(",")}`;
    if (v instanceof ArrayBuffer) return `ab:${Array.from(new Uint8Array(v)).join(",")}`;
    if (v instanceof Date) return `date:${v.getTime()}`;
    if (typeof v === "function") return "fn";
    return v;
  });
}
function useQRModel({ input, options, onError }) {
  const key = stableKey([input, options]);
  const sync = react.useMemo(() => {
    try {
      const { payload } = chunkROIC5P27_cjs.formatInputSync({ ...input, options });
      return { model: chunkROIC5P27_cjs.buildModel(payload, chunkROIC5P27_cjs.resolveOptions(options)) };
    } catch (e) {
      if (e instanceof chunkROIC5P27_cjs.QRError && e.code === "SYNC_NOT_SUPPORTED") return { pending: true };
      return { error: e instanceof chunkROIC5P27_cjs.QRError ? e : new chunkROIC5P27_cjs.QRError("RENDER_FAILED", "Rendering the QR code failed.") };
    }
  }, [key]);
  const [async, setAsync] = react.useState(null);
  react.useEffect(() => {
    if (!("pending" in sync)) return;
    let cancelled = false;
    chunkROIC5P27_cjs.formatInput({ ...input, options }).then(({ payload }) => chunkROIC5P27_cjs.buildModel(payload, chunkROIC5P27_cjs.resolveOptions(options))).then((model) => !cancelled && setAsync({ key, state: { model } })).catch((e) => !cancelled && setAsync({ key, state: { error: e instanceof chunkROIC5P27_cjs.QRError ? e : new chunkROIC5P27_cjs.QRError("RENDER_FAILED", "Rendering the QR code failed.") } }));
    return () => {
      cancelled = true;
    };
  }, [key, sync]);
  const state = "pending" in sync ? async && async.key === key ? async.state : sync : sync;
  const error = "error" in state ? state.error : void 0;
  react.useEffect(() => {
    if (error && onError) onError(error);
  }, [error]);
  return "model" in state ? state.model : null;
}

exports.useQRModel = useQRModel;
//# sourceMappingURL=chunk-YMOQHAST.cjs.map
//# sourceMappingURL=chunk-YMOQHAST.cjs.map