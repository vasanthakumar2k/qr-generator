import { useEffect, useMemo, useState } from 'react';
import { QRError } from '../../core/errors';
import { formatInput, formatInputSync } from '../../core/generateQR';
import { buildModel, type QRModel } from '../../core/model';
import { resolveOptions } from '../../validation/options';
import type { QRInput, QRLogo, QROptions } from '../../types';

/** Options shared by the web and native components. They are the same as `QROptions`, as flat props. */
export interface QRCodeOptionProps {
  width?: number;
  height?: number;
  errorCorrectionLevel?: QROptions['errorCorrectionLevel'];
  foregroundColor?: string;
  backgroundColor?: string;
  margin?: number;
  skipReadabilityChecks?: boolean;
  /** Called when the data or options are invalid. The component then renders nothing. */
  onError?: (error: QRError) => void;
}


export interface UseQRModelArgs {
  input: Omit<QRInput, 'options'>;
  options: QROptions;
  onError?: ((error: QRError) => void) | undefined;
}

function stableKey(value: unknown): string {
  return JSON.stringify(value, (_k, v) => {
    if (v instanceof Uint8Array) return `u8:${Array.from(v).join(',')}`;
    if (v instanceof ArrayBuffer) return `ab:${Array.from(new Uint8Array(v)).join(',')}`;
    if (v instanceof Date) return `date:${v.getTime()}`;
    if (typeof v === 'function') return 'fn';
    return v;
  });
}

type State = { model: QRModel } | { error: QRError } | { pending: true };

/**
 * Builds the QR model for a component. Types that do not need async work render synchronously,
 * so server rendering (Next.js, SSR) outputs the real code. `encrypted` resolves in an effect.
 */
export function useQRModel({ input, options, onError }: UseQRModelArgs): QRModel | null {
  const key = stableKey([input, options]);

  const sync = useMemo<State>(() => {
    try {
      const { payload } = formatInputSync({ ...input, options });
      return { model: buildModel(payload, resolveOptions(options)) };
    } catch (e) {
      if (e instanceof QRError && e.code === 'SYNC_NOT_SUPPORTED') return { pending: true };
      return { error: e instanceof QRError ? e : new QRError('RENDER_FAILED', 'Rendering the QR code failed.') };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const [async, setAsync] = useState<{ key: string; state: State } | null>(null);

  useEffect(() => {
    if (!('pending' in sync)) return;
    let cancelled = false;
    formatInput({ ...input, options })
      .then(({ payload }) => buildModel(payload, resolveOptions(options)))
      .then((model) => !cancelled && setAsync({ key, state: { model } }))
      .catch((e: unknown) => !cancelled && setAsync({ key, state: { error: e instanceof QRError ? e : new QRError('RENDER_FAILED', 'Rendering the QR code failed.') } }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, sync]);

  const state: State = 'pending' in sync ? (async && async.key === key ? async.state : sync) : sync;
  const error = 'error' in state ? state.error : undefined;

  useEffect(() => {
    if (error && onError) onError(error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  return 'model' in state ? state.model : null;
}

export type { QRLogo };
