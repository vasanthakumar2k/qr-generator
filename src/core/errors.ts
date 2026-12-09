export type QRErrorCode =
  | 'UNSUPPORTED_TYPE'
  | 'MISSING_DATA'
  | 'INVALID_DATA'
  | 'INVALID_URL'
  | 'INVALID_URI'
  | 'INVALID_EMAIL'
  | 'INVALID_PHONE'
  | 'INVALID_JSON'
  | 'INVALID_XML'
  | 'INVALID_CSV'
  | 'INVALID_BASE64'
  | 'INVALID_WIFI'
  | 'INVALID_COORDINATES'
  | 'INVALID_UPI'
  | 'INVALID_AMOUNT'
  | 'INVALID_DATE'
  | 'INVALID_COLOR'
  | 'INVALID_DIMENSIONS'
  | 'INVALID_MARGIN'
  | 'INVALID_OPTION'
  | 'UNSUPPORTED_FORMAT'
  | 'UNSUPPORTED_BINARY'
  | 'SERIALIZER_REQUIRED'
  | 'SYNC_NOT_SUPPORTED'
  | 'LOW_CONTRAST'
  | 'LOGO_UNSAFE'
  | 'LOGO_UNSUPPORTED'
  | 'DATA_TOO_LARGE'
  | 'ENCRYPTION_UNAVAILABLE'
  | 'ENCRYPTION_FAILED'
  | 'DECRYPTION_FAILED'
  | 'RENDER_FAILED';

/** Base class of every error thrown by this package. Check `code` for the reason. */
export class QRError extends Error {
  readonly code: QRErrorCode;
  /** The input field that caused the error, when known. */
  readonly field: string | undefined;

  constructor(code: QRErrorCode, message: string, field?: string) {
    super(message);
    this.name = 'QRError';
    this.code = code;
    this.field = field;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Input data or options are wrong. */
export class QRValidationError extends QRError {
  constructor(code: QRErrorCode, message: string, field?: string) {
    super(code, message, field);
    this.name = 'QRValidationError';
  }
}

/** The payload does not fit in a QR code with the chosen error correction level. */
export class QRCapacityError extends QRError {
  constructor(message: string) {
    super('DATA_TOO_LARGE', message);
    this.name = 'QRCapacityError';
  }
}

/** Drawing the QR code failed. */
export class QRRenderError extends QRError {
  constructor(code: QRErrorCode, message: string) {
    super(code, message);
    this.name = 'QRRenderError';
  }
}

/** Encryption or decryption failed. Messages never contain keys or plaintext. */
export class QREncryptionError extends QRError {
  constructor(code: QRErrorCode, message: string) {
    super(code, message);
    this.name = 'QREncryptionError';
  }
}

export function fail(code: QRErrorCode, message: string, field?: string): never {
  throw new QRValidationError(code, message, field);
}
