import { QRLogo, QRInput } from './core.cjs';
export { BinaryData, CalendarData, CryptoLike, EmailData, EncryptedData, ErrorCorrectionLevel, GoogleMapsData, LocationData, MAX_BYTES, MeCardData, OutputFormat, PhoneData, QRCapacityError, QREncryptionError, QRError, QRErrorCode, QRFormatterEntry, QRInputMap, QRMetadata, QROptions, QRPayload, QRRenderError, QRResult, QRType, QRValidationError, QRValidationResult, QR_TYPES, SmsData, UpiData, VCardData, WhatsAppData, WifiData, binaryPayload, decryptQRPayload, generateQR, generateQRBase64, generateQRDataURL, generateQRSVG, generateQRSync, getSupportedTypes, isValidEmail, isValidHexColor, isValidPhone, isValidUpiId, isValidUrl, registerQRType, textPayload, validateQRData } from './core.cjs';
import * as react from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { Q as QRCodeOptionProps } from './useQRModel-qQ5YLHCT.cjs';

type InputProps = QRInput extends infer U ? (U extends {
    options?: unknown;
} ? Omit<U, 'options'> : never) : never;
type NativeQRLogo = Omit<QRLogo, 'src'> & {
    /** A URL string, `{ uri }`, or `require('./logo.png')`. */
    src: string | number | {
        uri: string;
    };
};
type QRCodeProps = InputProps & QRCodeOptionProps & {
    logo?: NativeQRLogo;
    style?: StyleProp<ViewStyle>;
    /** Accessibility label. Default: "QR code". */
    title?: string;
};
/**
 * React Native QR code. The code is drawn as a PNG (pure JavaScript, no canvas, no react-native-svg) and the logo is
 * an `Image` on top. No camera or other permissions are needed.
 */
declare function QRCodeBase(props: QRCodeProps): react.JSX.Element | null;
declare const QRCode: (props: QRCodeProps) => ReturnType<typeof QRCodeBase>;

export { QRCode, QRCodeOptionProps, QRInput, QRLogo };
export type { NativeQRLogo, QRCodeProps };
