import { QROptions, QRError } from './core.cjs';

/** Options shared by the web and native components. They are the same as `QROptions`, as flat props. */
interface QRCodeOptionProps {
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

export type { QRCodeOptionProps as Q };
