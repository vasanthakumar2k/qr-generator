/** QR error correction levels: ~7% (L), ~15% (M), ~25% (Q), ~30% (H) of the code can be damaged. */
export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

/**
 * Output format.
 * - `png`: `data` is a PNG data URL and `bytes` holds the raw PNG.
 * - `svg`: `data` is the SVG markup.
 * - `base64`: `data` is the PNG as a plain Base64 string.
 * - `dataurl`: `data` is a PNG data URL.
 */
export type OutputFormat = 'png' | 'svg' | 'base64' | 'dataurl';

export interface QRLogo {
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

export interface QROptions {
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

export interface CryptoLike {
  subtle: {
    importKey(...args: any[]): Promise<any>;
    deriveKey(...args: any[]): Promise<any>;
    encrypt(...args: any[]): Promise<ArrayBuffer>;
    decrypt(...args: any[]): Promise<ArrayBuffer>;
  };
  getRandomValues<T extends ArrayBufferView>(array: T): T;
}

export interface WifiData {
  ssid: string;
  password?: string;
  /** `WPA` (default, also covers WPA2), `WPA3`, `WEP`, or `nopass` / `open` / `none`. */
  security?: 'WPA' | 'WPA2' | 'WPA3' | 'WEP' | 'nopass' | 'open' | 'none';
  hidden?: boolean;
}

export interface EmailData {
  address: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  subject?: string;
  body?: string;
}

export interface PhoneData {
  number: string;
}

export interface SmsData {
  number: string;
  message?: string;
}

export interface WhatsAppData {
  /** International number. Digits only after removing `+`, spaces and dashes, for example `919876543210`. */
  number: string;
  message?: string;
}

export interface VCardData {
  firstName?: string;
  lastName?: string;
  /** Overrides the formatted name. Default: `firstName lastName`. */
  fullName?: string;
  organization?: string;
  title?: string;
  phone?: string | string[];
  email?: string | string[];
  website?: string;
  address?: { street?: string; city?: string; state?: string; postalCode?: string; country?: string };
  note?: string;
  /** Default `3.0`. */
  version?: '3.0' | '4.0';
}

export interface MeCardData {
  /** Full name, or `{ firstName, lastName }`. */
  name: string | { firstName?: string; lastName?: string };
  phone?: string | string[];
  email?: string | string[];
  url?: string;
  address?: string;
  note?: string;
  nickname?: string;
  /** `YYYYMMDD` or `YYYY-MM-DD`. */
  birthday?: string;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  altitude?: number;
  /** Uncertainty in metres. */
  uncertainty?: number;
}

export interface GoogleMapsData {
  latitude: number;
  longitude: number;
  label?: string;
}

export interface UpiData {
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

export interface CalendarData {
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

export interface EncryptedData {
  payload: string;
  /** Secret key or passphrase (at least 8 characters). Never hard-code it. */
  key: string;
  algorithm?: 'AES-256-GCM';
  /** PBKDF2 iterations. Default 600000, minimum 100000. */
  iterations?: number;
  /** Supply a Web Crypto compatible object where `globalThis.crypto` is missing (React Native). */
  crypto?: CryptoLike;
}

export type BinaryData = Uint8Array | ArrayBuffer | readonly number[];

/**
 * Maps each QR `type` to the shape of its `data`. Augment this interface to add your own types
 * (then register a formatter with `registerQRType`).
 */
export interface QRInputMap {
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

export type QRType = keyof QRInputMap;

type InputFor<K extends keyof QRInputMap> = { type: K; data: QRInputMap[K]; options?: QROptions };

/** Input for `generateQR`. `data` changes with `type`, so wrong combinations are compile errors. */
export type QRInput =
  | { [K in keyof QRInputMap]: InputFor<K> }[keyof QRInputMap]
  | {
      type: 'custom';
      /** Any value; `serializer` turns it into a string or bytes. */
      data: unknown;
      serializer: (data: any) => string | Uint8Array;
      options?: QROptions;
    };

export interface QRMetadata {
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

export interface QRResult {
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

export type QRValidationResult =
  | { valid: true; type: string; encodedData: string }
  | { valid: false; error: import('../core/errors').QRError };
