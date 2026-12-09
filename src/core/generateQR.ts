import { fail, QRError, QRValidationError } from './errors';
import { bytesToBase64 } from './bytes';
import { buildModel, payloadToBytes, type QRModel } from './model';
import type { QRPayload } from './payload';
import { renderPng } from '../renderers/png';
import { renderSvg } from '../renderers/svg';
import { PNG_MIME, SVG_MIME, pngToBase64, pngToDataUrl } from '../renderers/base64';
import { resolveOptions } from '../validation/options';
import { checkInput } from '../validation/input';
import type { OutputFormat, QRInput, QROptions, QRResult, QRValidationResult } from '../types';

const encodedText = (payload: QRPayload): string => (payload.kind === 'text' ? payload.text : bytesToBase64(payload.bytes));

function toResult(type: string, payload: QRPayload, model: QRModel): QRResult {
  const { format, width, height, errorCorrectionLevel } = model.options;
  const base = {
    success: true as const,
    type,
    format,
    encodedData: encodedText(payload),
    metadata: {
      width,
      height,
      errorCorrectionLevel,
      version: model.version,
      moduleCount: model.count,
      payloadBytes: model.payloadBytes,
      payloadEncoding: model.payloadEncoding,
    },
  };
  try {
    if (format === 'svg') return { ...base, data: renderSvg(model), mimeType: SVG_MIME };
    if (model.logo) {
      throw new QRValidationError(
        'LOGO_UNSUPPORTED',
        `Logos are drawn in the "svg" format and in the QRCode components. The "${format}" format cannot embed an image without a canvas, so use format "svg" or the <QRCode> component.`,
        'logo',
      );
    }
    const png = renderPng(model);
    if (format === 'base64') return { ...base, data: pngToBase64(png), mimeType: PNG_MIME };
    if (format === 'dataurl') return { ...base, data: pngToDataUrl(png), mimeType: PNG_MIME };
    return { ...base, data: pngToDataUrl(png), mimeType: PNG_MIME, bytes: png };
  } catch (e) {
    if (e instanceof QRError) throw e;
    throw new QRError('RENDER_FAILED', 'Rendering the QR code failed.');
  }
}

/** Formats the input synchronously. Throws `SYNC_NOT_SUPPORTED` for async types (`encrypted`). */
export function formatInputSync(input: unknown): { input: QRInput; payload: QRPayload } {
  const checked = checkInput(input);
  const payload = checked.entry.format((checked.input as { data: unknown }).data, checked.input);
  if (payload instanceof Promise) {
    payload.catch(() => undefined);
    fail('SYNC_NOT_SUPPORTED', `Type "${checked.input.type}" needs async work. Use generateQR() with await.`, 'type');
  }
  return { input: checked.input, payload };
}

export async function formatInput(input: unknown): Promise<{ input: QRInput; payload: QRPayload }> {
  const checked = checkInput(input);
  const payload = await checked.entry.format((checked.input as { data: unknown }).data, checked.input);
  return { input: checked.input, payload };
}

/** Synchronous version of `generateQR`. Not available for the async `encrypted` type. */
export function generateQRSync(input: QRInput): QRResult {
  const { input: checked, payload } = formatInputSync(input);
  return toResult(checked.type, payload, buildModel(payload, resolveOptions(checked.options)));
}

/** Generates a QR code. Rejects with a `QRError` (check `error.code`) when the type, data or options are invalid. */
export async function generateQR(input: QRInput): Promise<QRResult> {
  const { input: checked, payload } = await formatInput(input);
  return toResult(checked.type, payload, buildModel(payload, resolveOptions(checked.options)));
}

const withFormat = (input: QRInput, format: OutputFormat): QRInput => ({ ...input, options: { ...input.options, format } }) as QRInput;

/** Shortcut: the PNG as a plain Base64 string. */
export async function generateQRBase64(input: QRInput): Promise<string> {
  return (await generateQR(withFormat(input, 'base64'))).data;
}

/** Shortcut: the SVG markup. */
export async function generateQRSVG(input: QRInput): Promise<string> {
  return (await generateQR(withFormat(input, 'svg'))).data;
}

/** Shortcut: a `data:` URL, PNG by default or SVG when `options.format` is `svg`. */
export async function generateQRDataURL(input: QRInput): Promise<string> {
  if (input.options?.format === 'svg') {
    const svg = await generateQR(input);
    return `data:${SVG_MIME};base64,${bytesToBase64(payloadToBytes({ kind: 'text', text: svg.data }))}`;
  }
  return (await generateQR(withFormat(input, 'dataurl'))).data;
}

/**
 * Checks the data and options without rendering anything. Never throws.
 * For the async `encrypted` type only the input shape is checked, not the encryption itself.
 */
export function validateQRData(input: QRInput, options?: QROptions): QRValidationResult {
  try {
    const checked = checkInput(input);
    const data = (checked.input as { data: unknown }).data;
    const opts = resolveOptions(options ?? checked.input.options);
    if (checked.entry.validate) {
      checked.entry.validate(data, checked.input);
      return { valid: true, type: checked.input.type, encodedData: '' };
    }
    const payload = checked.entry.format(data, checked.input) as QRPayload;
    buildModel(payload, opts);
    return { valid: true, type: checked.input.type, encodedData: encodedText(payload) };
  } catch (e) {
    return { valid: false, error: e instanceof QRError ? e : new QRError('INVALID_DATA', e instanceof Error ? e.message : 'Invalid input.') };
  }
}
