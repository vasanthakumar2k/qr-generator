import { formatInputSync, buildModel, resolveOptions, QRError, formatInput } from './chunk-G2MWIPK3.js';
import { useMemo, useState, useEffect } from 'react';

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
  const sync = useMemo(() => {
    try {
      const { payload } = formatInputSync({ ...input, options });
      return { model: buildModel(payload, resolveOptions(options)) };
    } catch (e) {
      if (e instanceof QRError && e.code === "SYNC_NOT_SUPPORTED") return { pending: true };
      return { error: e instanceof QRError ? e : new QRError("RENDER_FAILED", "Rendering the QR code failed.") };
    }
  }, [key]);
  const [async, setAsync] = useState(null);
  useEffect(() => {
    if (!("pending" in sync)) return;
    let cancelled = false;
    formatInput({ ...input, options }).then(({ payload }) => buildModel(payload, resolveOptions(options))).then((model) => !cancelled && setAsync({ key, state: { model } })).catch((e) => !cancelled && setAsync({ key, state: { error: e instanceof QRError ? e : new QRError("RENDER_FAILED", "Rendering the QR code failed.") } }));
    return () => {
      cancelled = true;
    };
  }, [key, sync]);
  const state = "pending" in sync ? async && async.key === key ? async.state : sync : sync;
  const error = "error" in state ? state.error : void 0;
  useEffect(() => {
    if (error && onError) onError(error);
  }, [error]);
  return "model" in state ? state.model : null;
}

export { useQRModel };
//# sourceMappingURL=chunk-7QW43QKF.js.map
//# sourceMappingURL=chunk-7QW43QKF.js.map