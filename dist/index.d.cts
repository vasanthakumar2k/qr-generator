import { QRInput, QRLogo } from './core.cjs';
export { BinaryData, CalendarData, CryptoLike, EmailData, EncryptedData, ErrorCorrectionLevel, GoogleMapsData, LocationData, MAX_BYTES, MeCardData, OutputFormat, PhoneData, QRCapacityError, QREncryptionError, QRError, QRErrorCode, QRFormatterEntry, QRInputMap, QRMetadata, QROptions, QRPayload, QRRenderError, QRResult, QRType, QRValidationError, QRValidationResult, QR_TYPES, SmsData, UpiData, VCardData, WhatsAppData, WifiData, binaryPayload, decryptQRPayload, generateQR, generateQRBase64, generateQRDataURL, generateQRSVG, generateQRSync, getSupportedTypes, isValidEmail, isValidHexColor, isValidPhone, isValidUpiId, isValidUrl, registerQRType, textPayload, validateQRData } from './core.cjs';
import * as react from 'react';
import { CSSProperties } from 'react';
import { Q as QRCodeOptionProps } from './useQRModel-qQ5YLHCT.cjs';

type InputProps = QRInput extends infer U ? (U extends {
    options?: unknown;
} ? Omit<U, 'options'> : never) : never;
type QRCodeProps = InputProps & QRCodeOptionProps & {
    /** Centre logo (image URL or data URL). Needs error correction Q or H. */
    logo?: QRLogo;
    className?: string;
    style?: CSSProperties;
    /** Accessible label. Default: "QR code". */
    title?: string;
};
/**
 * Renders a QR code as inline SVG. Safe for server rendering: no browser globals are used, and every type
 * except `encrypted` renders on the server. Add `'use client'` in the file that uses it only if you pass event handlers.
 */
declare function QRCodeBase(props: QRCodeProps): react.JSX.Element | null;
declare const QRCode: (props: QRCodeProps) => ReturnType<typeof QRCodeBase>;

export { QRCode, QRCodeOptionProps, QRInput, QRLogo };
export type { QRCodeProps };
