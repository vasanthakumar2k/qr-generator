type QRErrorCode = 'UNSUPPORTED_TYPE' | 'MISSING_DATA' | 'INVALID_DATA' | 'INVALID_URL' | 'INVALID_URI' | 'INVALID_EMAIL' | 'INVALID_PHONE' | 'INVALID_JSON' | 'INVALID_XML' | 'INVALID_CSV' | 'INVALID_BASE64' | 'INVALID_WIFI' | 'INVALID_COORDINATES' | 'INVALID_UPI' | 'INVALID_AMOUNT' | 'INVALID_DATE' | 'INVALID_COLOR' | 'INVALID_DIMENSIONS' | 'INVALID_MARGIN' | 'INVALID_OPTION' | 'UNSUPPORTED_FORMAT' | 'UNSUPPORTED_BINARY' | 'SERIALIZER_REQUIRED' | 'SYNC_NOT_SUPPORTED' | 'LOW_CONTRAST' | 'LOGO_UNSAFE' | 'LOGO_UNSUPPORTED' | 'DATA_TOO_LARGE' | 'ENCRYPTION_UNAVAILABLE' | 'ENCRYPTION_FAILED' | 'DECRYPTION_FAILED' | 'RENDER_FAILED';
/** Base class of every error thrown by this package. Check `code` for the reason. */
declare class QRError extends Error {
    readonly code: QRErrorCode;
    /** The input field that caused the error, when known. */
    readonly field: string | undefined;
    constructor(code: QRErrorCode, message: string, field?: string);
}
/** Input data or options are wrong. */
declare class QRValidationError extends QRError {
    constructor(code: QRErrorCode, message: string, field?: string);
}
/** The payload does not fit in a QR code with the chosen error correction level. */
declare class QRCapacityError extends QRError {
    constructor(message: string);
}
/** Drawing the QR code failed. */
declare class QRRenderError extends QRError {
    constructor(code: QRErrorCode, message: string);
}
/** Encryption or decryption failed. Messages never contain keys or plaintext. */
declare class QREncryptionError extends QRError {
    constructor(code: QRErrorCode, message: string);
}

/** QR error correction levels: ~7% (L), ~15% (M), ~25% (Q), ~30% (H) of the code can be damaged. */
type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';
/**
 * Output format.
 * - `png`: `data` is a PNG data URL and `bytes` holds the raw PNG.
 * - `svg`: `data` is the SVG markup.
 * - `base64`: `data` is the PNG as a plain Base64 string.
 * - `dataurl`: `data` is a PNG data URL.
 */
type OutputFormat = 'png' | 'svg' | 'base64' | 'dataurl';
interface QRLogo {
    /** Image URL or data URL (SVG output and the `QRCode` components). */
    src: string;
    /** Logo width in output pixels. Default: about 22% of the QR size. */
    width?: number;
    /** Logo height in output pixels. Default: same as width. */
    height?: number;
    /** Clear space around the logo in output pixels. Default: 4. */
    margin?: number;
    /** Optional fill behind the logo (for example `#ffffff`). */
    backgroundColor?: string;
}
interface QROptions {
    /** Output width in pixels. Default 256. */
    width?: number;
    /** Output height in pixels. Default: same as width. */
    height?: number;
    /** Default `M`, or `H` when a logo is used. */
    errorCorrectionLevel?: ErrorCorrectionLevel;
    /** `#RGB`, `#RGBA`, `#RRGGBB` or `#RRGGBBAA`. Must be opaque. Default `#000000`. */
    foregroundColor?: string;
    /** Hex colour or `transparent`. Default `#ffffff`. */
    backgroundColor?: string;
    /** Quiet zone in modules. Default 4 (the QR standard). */
    margin?: number;
    /** Default `png`. */
    format?: OutputFormat;
    /** Centre logo. Needs error correction Q or H. */
    logo?: QRLogo;
    /** Skip the contrast, quiet-zone and logo-size safety checks. Not recommended. */
    skipReadabilityChecks?: boolean;
}
interface CryptoLike {
    subtle: {
        importKey(...args: any[]): Promise<any>;
        deriveKey(...args: any[]): Promise<any>;
        encrypt(...args: any[]): Promise<ArrayBuffer>;
        decrypt(...args: any[]): Promise<ArrayBuffer>;
    };
    getRandomValues<T extends ArrayBufferView>(array: T): T;
}
interface WifiData {
    ssid: string;
    password?: string;
    /** `WPA` (default, also covers WPA2), `WPA3`, `WEP`, or `nopass` / `open` / `none`. */
    security?: 'WPA' | 'WPA2' | 'WPA3' | 'WEP' | 'nopass' | 'open' | 'none';
    hidden?: boolean;
}
interface EmailData {
    address: string | string[];
    cc?: string | string[];
    bcc?: string | string[];
    subject?: string;
    body?: string;
}
interface PhoneData {
    number: string;
}
interface SmsData {
    number: string;
    message?: string;
}
interface WhatsAppData {
    /** International number. Digits only after removing `+`, spaces and dashes, for example `919876543210`. */
    number: string;
    message?: string;
}
interface VCardData {
    firstName?: string;
    lastName?: string;
    /** Overrides the formatted name. Default: `firstName lastName`. */
    fullName?: string;
    organization?: string;
    title?: string;
    phone?: string | string[];
    email?: string | string[];
    website?: string;
    address?: {
        street?: string;
        city?: string;
        state?: string;
        postalCode?: string;
        country?: string;
    };
    note?: string;
    /** Default `3.0`. */
    version?: '3.0' | '4.0';
}
interface MeCardData {
    /** Full name, or `{ firstName, lastName }`. */
    name: string | {
        firstName?: string;
        lastName?: string;
    };
    phone?: string | string[];
    email?: string | string[];
    url?: string;
    address?: string;
    note?: string;
    nickname?: string;
    /** `YYYYMMDD` or `YYYY-MM-DD`. */
    birthday?: string;
}
interface LocationData {
    latitude: number;
    longitude: number;
    altitude?: number;
    /** Uncertainty in metres. */
    uncertainty?: number;
}
interface GoogleMapsData {
    latitude: number;
    longitude: number;
    label?: string;
}
interface UpiData {
    /** Payee address (VPA), for example `name@okaxis`. */
    upiId: string;
    /** Payee name. */
    name: string;
    /** Optional amount. Positive, up to two decimals. */
    amount?: string | number;
    /** Only `INR` is valid for UPI. Default `INR`. */
    currency?: 'INR';
    note?: string;
    merchantCode?: string;
    transactionRef?: string;
}
interface CalendarData {
    title: string;
    /** ISO string or `Date`. Date-only strings (`2027-01-15`) make an all-day event. */
    start: string | Date;
    end?: string | Date;
    location?: string;
    description?: string;
    url?: string;
    /** IANA time zone applied to date strings that have no offset, for example `Asia/Kolkata`. */
    timezone?: string;
    /** Stable event id. Default: derived from the event fields. */
    uid?: string;
    allDay?: boolean;
}
interface EncryptedData {
    payload: string;
    /** Secret key or passphrase (at least 8 characters). Never hard-code it. */
    key: string;
    algorithm?: 'AES-256-GCM';
    /** PBKDF2 iterations. Default 600000, minimum 100000. */
    iterations?: number;
    /** Supply a Web Crypto compatible object where `globalThis.crypto` is missing (React Native). */
    crypto?: CryptoLike;
}
type BinaryData = Uint8Array | ArrayBuffer | readonly number[];
/**
 * Maps each QR `type` to the shape of its `data`. Augment this interface to add your own types
 * (then register a formatter with `registerQRType`).
 */
interface QRInputMap {
    text: string;
    url: string;
    object: Record<string, unknown>;
    array: unknown[];
    number: number;
    boolean: boolean;
    json: Record<string, unknown> | unknown[] | string;
    xml: string;
    csv: string | ReadonlyArray<ReadonlyArray<string | number | boolean | null>>;
    base64: string;
    binary: BinaryData;
    email: EmailData;
    phone: PhoneData;
    sms: SmsData;
    whatsapp: WhatsAppData;
    wifi: WifiData;
    vcard: VCardData;
    mecard: MeCardData;
    location: LocationData;
    'google-maps': GoogleMapsData;
    upi: UpiData;
    calendar: CalendarData;
    'custom-uri': string;
    'key-value': Record<string, string | number | boolean>;
    encrypted: EncryptedData;
    custom: string | BinaryData;
}
type QRType = keyof QRInputMap;
type InputFor<K extends keyof QRInputMap> = {
    type: K;
    data: QRInputMap[K];
    options?: QROptions;
};
/** Input for `generateQR`. `data` changes with `type`, so wrong combinations are compile errors. */
type QRInput = {
    [K in keyof QRInputMap]: InputFor<K>;
}[keyof QRInputMap] | {
    type: 'custom';
    /** Any value; `serializer` turns it into a string or bytes. */
    data: unknown;
    serializer: (data: any) => string | Uint8Array;
    options?: QROptions;
};
interface QRMetadata {
    width: number;
    height: number;
    errorCorrectionLevel: ErrorCorrectionLevel;
    /** QR version (1 to 40). */
    version: number;
    /** Modules per side, without the quiet zone. */
    moduleCount: number;
    payloadBytes: number;
    payloadEncoding: 'utf8' | 'binary';
}
interface QRResult {
    success: true;
    type: string;
    format: OutputFormat;
    /** The output, see {@link OutputFormat}. */
    data: string;
    mimeType: string;
    /** The exact payload stored in the QR code (Base64 for binary payloads). */
    encodedData: string;
    /** Raw PNG bytes, only for the `png` format. */
    bytes?: Uint8Array;
    metadata: QRMetadata;
}
type QRValidationResult = {
    valid: true;
    type: string;
    encodedData: string;
} | {
    valid: false;
    error: QRError;
};

/** What a formatter produces: the exact content of the QR code. */
type QRPayload = {
    kind: 'text';
    text: string;
} | {
    kind: 'binary';
    bytes: Uint8Array;
};
declare const textPayload: (text: string) => QRPayload;
declare const binaryPayload: (bytes: Uint8Array) => QRPayload;
interface QRFormatterEntry {
    /** Turns `data` into a payload. May be async (encryption). Must throw `QRValidationError` on bad input. */
    format: (data: any, input: QRInput) => QRPayload | Promise<QRPayload>;
    /** Cheap synchronous check used by `validateQRData` for async formatters. */
    validate?: (data: any, input: QRInput) => void;
}

/** Synchronous version of `generateQR`. Not available for the async `encrypted` type. */
declare function generateQRSync(input: QRInput): QRResult;
/** Generates a QR code. Rejects with a `QRError` (check `error.code`) when the type, data or options are invalid. */
declare function generateQR(input: QRInput): Promise<QRResult>;
/** Shortcut: the PNG as a plain Base64 string. */
declare function generateQRBase64(input: QRInput): Promise<string>;
/** Shortcut: the SVG markup. */
declare function generateQRSVG(input: QRInput): Promise<string>;
/** Shortcut: a `data:` URL, PNG by default or SVG when `options.format` is `svg`. */
declare function generateQRDataURL(input: QRInput): Promise<string>;
/**
 * Checks the data and options without rendering anything. Never throws.
 * For the async `encrypted` type only the input shape is checked, not the encryption itself.
 */
declare function validateQRData(input: QRInput, options?: QROptions): QRValidationResult;

/** Every built-in type, in documentation order. */
declare const QR_TYPES: readonly ["text", "url", "object", "array", "number", "boolean", "json", "xml", "csv", "base64", "binary", "email", "phone", "sms", "whatsapp", "wifi", "vcard", "mecard", "location", "google-maps", "upi", "calendar", "custom-uri", "key-value", "encrypted", "custom"];
/** The type names that `generateQR` accepts, including types added with `registerQRType`. */
declare function getSupportedTypes(): string[];
/**
 * Adds a new data type. Also augment the `QRInputMap` interface to get TypeScript support for it.
 * Built-in types cannot be replaced.
 */
declare function registerQRType(type: string, entry: QRFormatterEntry): void;

/** Decrypts text produced by the `encrypted` type (for example the string scanned from the QR code). */
declare function decryptQRPayload(encoded: string, key: string, options?: {
    crypto?: CryptoLike;
}): Promise<string>;

declare function validateEmail(value: string): boolean;

declare const isValidEmail: typeof validateEmail;
declare const isValidPhone: (value: string) => boolean;

declare function isValidUrl(value: string): boolean;

declare const isValidUpiId: (value: string) => boolean;

declare const isValidHexColor: (value: string) => boolean;

/** Maximum payload size in bytes (version 40, byte mode). */
declare const MAX_BYTES: {
    readonly L: 2953;
    readonly M: 2331;
    readonly Q: 1663;
    readonly H: 1273;
};

export { MAX_BYTES, QRCapacityError, QREncryptionError, QRError, QRRenderError, QRValidationError, QR_TYPES, binaryPayload, decryptQRPayload, generateQR, generateQRBase64, generateQRDataURL, generateQRSVG, generateQRSync, getSupportedTypes, isValidEmail, isValidHexColor, isValidPhone, isValidUpiId, isValidUrl, registerQRType, textPayload, validateQRData };
export type { BinaryData, CalendarData, CryptoLike, EmailData, EncryptedData, ErrorCorrectionLevel, GoogleMapsData, LocationData, MeCardData, OutputFormat, PhoneData, QRErrorCode, QRFormatterEntry, QRInput, QRInputMap, QRLogo, QRMetadata, QROptions, QRPayload, QRResult, QRType, QRValidationResult, SmsData, UpiData, VCardData, WhatsAppData, WifiData };
