import { fail } from '../core/errors';
import { getFormatter } from '../core/registry';
import type { QRFormatterEntry } from '../core/payload';
import type { QRInput } from '../types';

/** Checks the outer shape of the input and returns the formatter for its type. */
export function checkInput(input: unknown): { input: QRInput; entry: QRFormatterEntry } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) fail('INVALID_DATA', 'generateQR expects an object like { type, data, options }.', 'input');
  const candidate = input as { type?: unknown; data?: unknown };
  if (candidate.type === undefined || candidate.type === null) fail('MISSING_DATA', 'Missing "type". Call getSupportedTypes() to see the options.', 'type');
  const entry = getFormatter(candidate.type);
  if (candidate.data === undefined || candidate.data === null) fail('MISSING_DATA', `Missing "data" for type "${String(candidate.type)}".`, 'data');
  return { input: input as QRInput, entry };
}
