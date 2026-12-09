'use strict';

var chunkI6VKUY3A_cjs = require('./chunk-I6VKUY3A.cjs');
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
      const { payload } = chunkI6VKUY3A_cjs.formatInputSync({ ...input, options });
      return { model: chunkI6VKUY3A_cjs.buildModel(payload, chunkI6VKUY3A_cjs.resolveOptions(options)) };
    } catch (e) {
      if (e instanceof chunkI6VKUY3A_cjs.QRError && e.code === "SYNC_NOT_SUPPORTED") return { pending: true };
      return { error: e instanceof chunkI6VKUY3A_cjs.QRError ? e : new chunkI6VKUY3A_cjs.QRError("RENDER_FAILED", "Rendering the QR code failed.") };
    }
  }, [key]);
  const [async, setAsync] = react.useState(null);
  react.useEffect(() => {
    if (!("pending" in sync)) return;
    let cancelled = false;
    chunkI6VKUY3A_cjs.formatInput({ ...input, options }).then(({ payload }) => chunkI6VKUY3A_cjs.buildModel(payload, chunkI6VKUY3A_cjs.resolveOptions(options))).then((model) => !cancelled && setAsync({ key, state: { model } })).catch((e) => !cancelled && setAsync({ key, state: { error: e instanceof chunkI6VKUY3A_cjs.QRError ? e : new chunkI6VKUY3A_cjs.QRError("RENDER_FAILED", "Rendering the QR code failed.") } }));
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
//# sourceMappingURL=chunk-LDI3KRRS.cjs.map
//# sourceMappingURL=chunk-LDI3KRRS.cjs.map