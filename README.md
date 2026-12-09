<p align="center">
  <img src="https://cdn.jsdelivr.net/npm/@akvasanthakumar/qr-generator@1/docs/images/hero.png" alt="@akvasanthakumar/qr-generator: one QR code API for React, Next.js and React Native" width="100%" />
</p>

# qr-generator

[![npm](https://img.shields.io/npm/v/@akvasanthakumar/qr-generator.svg)](https://www.npmjs.com/package/@akvasanthakumar/qr-generator)
[![downloads](https://img.shields.io/npm/dm/@akvasanthakumar/qr-generator.svg)](https://www.npmjs.com/package/@akvasanthakumar/qr-generator)
[![license](https://img.shields.io/npm/l/@akvasanthakumar/qr-generator.svg)](LICENSE)
![platforms](https://img.shields.io/badge/platforms-Web%20%7C%20Next.js%20%7C%20iOS%20%7C%20Android%20%7C%20Node-blue)
![dependencies](https://img.shields.io/badge/dependencies-1-brightgreen)
![typescript](https://img.shields.io/badge/TypeScript-ready-3178C6)

**One QR code API for React, Next.js and React Native.** Pick a `type`, pass your `data`, and get a valid QR code. The package formats, validates and escapes the data for you.

```ts
import { generateQR } from '@akvasanthakumar/qr-generator';

const result = await generateQR({
  type: 'wifi',
  data: { ssid: 'Office_WiFi', password: 'Office@123', security: 'WPA' },
  options: { width: 300, format: 'png' },
});

result.data; // 'data:image/png;base64,...' (ready for <img src> or React Native <Image>)
```

<p align="center">
  <img src="https://cdn.jsdelivr.net/npm/@akvasanthakumar/qr-generator@1/docs/images/demo.gif" alt="Demo: the same API producing a QR code for text, URL, Wi-Fi, vCard, UPI, calendar, location and WhatsApp" width="560" />
</p>

This package only **generates** QR codes. It is not a scanner, never asks for camera permission and is not a barcode library.

## Contents

[Features](#features) · [Install](#install) · [Version support](#version-support) · [React](#react) · [Next.js](#nextjs) · [React Native](#react-native) · [Data types](#data-types) · [Styling options](#styling-options) · [Output formats](#output-formats) · [TypeScript](#typescript) · [Validation and errors](#validation-and-errors) · [Platform compatibility](#platform-compatibility) · [Troubleshooting](#troubleshooting) · [API reference](#api-reference) · [License](#license)

## Features

- 26 data types, from plain text to Wi-Fi, vCard, UPI, calendar events and encrypted payloads.
- `data` is typed per `type`, so `{ type: 'wifi', data: 'Office' }` is a compile error.
- Validation with clear messages and stable error codes. Wrong input is rejected, never silently changed or cut off.
- PNG, SVG, Base64 and Data URL output. Colours, size, quiet zone, error correction, transparent background and centre logo.
- Safety checks so styling cannot make the code unreadable (contrast, quiet zone, logo size).
- Unicode safe (Tamil, Hindi, Arabic, CJK, emoji). Special characters are escaped per format.
- Works on web, Node, Next.js and React Native with the same results. The PNG encoder is plain JavaScript, so there is no canvas or native module.
- One runtime dependency: [`qrcode-generator`](https://www.npmjs.com/package/qrcode-generator) (MIT, zero dependencies).

![Platforms: React, Next.js and React Native](https://cdn.jsdelivr.net/npm/@akvasanthakumar/qr-generator@1/docs/images/platforms.png)

## Install

```bash
npm install @akvasanthakumar/qr-generator
```

```bash
yarn add @akvasanthakumar/qr-generator
```

```bash
npx expo install @akvasanthakumar/qr-generator
```

No linking, no `pod install`, no Gradle changes.

## Version support

The package has no native code, so the limits come from your React, React Native and Node versions. Minimum is the declared range. Maximum is what the package is developed against.

| Tool / Platform | Minimum | Maximum (developed against) |
| --- | --- | --- |
| Node.js | 18 | 24 |
| npm | 9.x (bundled with Node 18) | 11.x |
| nvm | any, for example `nvm install 18` | any, for example `nvm install 24` |
| React | 18.0.0 | 19.x |
| React Native (components only) | 0.72.0 | 0.88.1 |
| TypeScript (optional) | 5.0 | 5.9 |
| Expo (optional) | SDK 49 (React Native 0.72) | latest |
| Browsers | any with ES2020 | latest |
| JDK, Gradle, Android SDK, Xcode | not required by this package, set by your app | not required by this package |

The core API (`@akvasanthakumar/qr-generator/core`) needs no React at all.

## React

```tsx
import { QRCode, generateQR } from '@akvasanthakumar/qr-generator';

// 1. Component (inline SVG)
<QRCode type="text" data="Hello React" width={250} height={250} />

// 2. Function
const result = await generateQR({ type: 'text', data: 'Hello React' });
<img src={result.data} width={250} height={250} alt="QR code" />
```

Component props: `type`, `data`, plus the [styling options](#styling-options) as props (`width`, `height`, `errorCorrectionLevel`, `foregroundColor`, `backgroundColor`, `margin`, `logo`), and `className`, `style`, `title` (accessible label) and `onError`. The component only re-renders the code when the type, data or options really change, even if you pass a new object each render.

## Next.js

`QRCode` uses React hooks, so import it from a **client component**. It still renders the real SVG in the server HTML. It uses no browser globals and gives identical output on every render.

```tsx
// app/page.tsx (App Router)
'use client';
import { QRCode } from '@akvasanthakumar/qr-generator';

export default function Page() {
  return <QRCode type="url" data="https://example.com" />;
}
```

```tsx
// pages/index.tsx (Pages Router): no directive needed
import { QRCode } from '@akvasanthakumar/qr-generator';

export default function Home() {
  return <QRCode type="url" data="https://example.com" />;
}
```

In a **Server Component** or route handler, use the function API from the core entry (no React imported):

```tsx
// app/qr/page.tsx (Server Component)
import { generateQRDataURL } from '@akvasanthakumar/qr-generator/core';

export default async function Page() {
  const src = await generateQRDataURL({ type: 'url', data: 'https://example.com' });
  return <img src={src} width={256} height={256} alt="QR code" />;
}
```

The `encrypted` type needs async work, so the component fills it in after mount. It renders nothing during server rendering.

## React Native

```tsx
import { QRCode } from '@akvasanthakumar/qr-generator'; // Metro should pick the native build (see below)

export default function App() {
  return <QRCode type="json" data={{ id: 101, name: 'Vasanth' }} width={250} height={250} />;
}
```

The package declares a `react-native` export condition (used by Metro in React Native 0.79 and newer) and a `package.json#react-native` field for older versions. If your setup still loads the web build, import it explicitly from `@akvasanthakumar/qr-generator/native`.

- It draws a PNG with `<Image>` and puts the logo on top as another `<Image>`. It needs no canvas, no `react-native-svg` and no permissions.
- Logos accept a URL, `{ uri }` or `require('./logo.png')`.
- The `encrypted` type needs Web Crypto, which React Native does not have. Pass a compatible object, for example from `react-native-quick-crypto`: `data={{ payload, key, crypto }}`.

## Data types

![Eight of the 26 supported data types rendered as QR codes](https://cdn.jsdelivr.net/npm/@akvasanthakumar/qr-generator@1/docs/images/types.png)

Every example below is a complete input for `generateQR`. Use `getSupportedTypes()` for the list at runtime.

### Basic

| Type | `data` | What is encoded |
| --- | --- | --- |
| `text` | `'Hello World'` | the text as-is |
| `url` | `'https://example.com'` | the URL (http or https). Non-ASCII characters are percent-encoded. No slash is added. |
| `object` | `{ name: 'Vasanth', age: 24 }` | JSON |
| `array` | `['React', 'Next.js']` | JSON |
| `number` | `123456` | `"123456"` |
| `boolean` | `true` | `"true"` or `"false"` |
| `json` | object, array, or a JSON string | minified JSON (strings are parsed and checked) |
| `xml` | `'<user><name>V</name></user>'` | the XML. A basic well-formedness check runs (balanced tags, one root). It is not a full XML parser. |
| `csv` | `'id,name\n101,V'` or `[['id','name'],[101,'V']]` | CSV. Arrays are quoted per RFC 4180. |
| `base64` | `'SGVsbG8gV29ybGQ='` | the Base64 text as-is (validated) |
| `binary` | `new Uint8Array([72, 101])`, `ArrayBuffer` or `number[]` | raw bytes (byte mode) |
| `custom` | string, `Uint8Array`, or any value plus `serializer` | as-is |

```ts
await generateQR({ type: 'custom', data: { id: 7 }, serializer: (d) => `ID:${d.id}` });
```

Objects are never guessed: without a `serializer`, `custom` rejects them with `SERIALIZER_REQUIRED`. Use `object` or `json` for JSON.

### Communication

```ts
await generateQR({ type: 'email', data: { address: 'support@example.com', subject: 'Support Request', body: 'I need assistance.' } });
// mailto:support@example.com?subject=Support%20Request&body=I%20need%20assistance.   (also: cc, bcc, address arrays)

await generateQR({ type: 'phone', data: { number: '+91 98765 43210' } });            // tel:+919876543210
await generateQR({ type: 'sms', data: { number: '+919876543210', message: 'Hello!' } });   // sms:+919876543210?body=Hello!
await generateQR({ type: 'whatsapp', data: { number: '919876543210', message: 'Hello from QR!' } });
// https://wa.me/919876543210?text=Hello%20from%20QR!
```

### Wi-Fi

```ts
await generateQR({ type: 'wifi', data: { ssid: 'Office_WiFi', password: 'Office@123', security: 'WPA', hidden: false } });
// WIFI:T:WPA;S:Office_WiFi;P:Office@123;;
```

`security`: `WPA` (default, also WPA2), `WPA3` (written as `SAE`), `WEP`, or `nopass` / `open` / `none`. Backslash, semicolon, comma, colon and double quote are escaped in the SSID and password. Open networks must not have a password, and WPA passwords must be 8 to 63 characters.

### Contacts

```ts
await generateQR({
  type: 'vcard', // version '3.0' (default) or '4.0'
  data: { firstName: 'Vasanth', lastName: 'Kumar', organization: 'Nerastech', title: 'Developer', phone: '+919876543210', email: 'vasanth@example.com', website: 'https://example.com' },
});
await generateQR({ type: 'mecard', data: { name: 'Vasanth Kumar', phone: '+919876543210', email: 'vasanth@example.com' } });
// MECARD:N:Vasanth Kumar;TEL:+919876543210;EMAIL:vasanth@example.com;;
```

vCard lines end with CRLF and are not folded. `vcard` also takes `address`, `note` and `fullName`. `mecard` takes `url`, `address`, `note`, `nickname` and `birthday`.

### Location

```ts
await generateQR({ type: 'location', data: { latitude: 11.0168, longitude: 76.9558 } });   // geo:11.0168,76.9558
await generateQR({ type: 'google-maps', data: { latitude: 11.0168, longitude: 76.9558, label: 'Coimbatore' } });
// https://www.google.com/maps?q=11.0168,76.9558(Coimbatore)
```

Without a label, `google-maps` uses the documented `maps/search/?api=1&query=lat,lon` link. With a label it uses `q=lat,lon(label)`, which most clients show as the pin name.

### UPI payment

```ts
await generateQR({ type: 'upi', data: { upiId: 'vasanth@okaxis', name: 'Vasanth Kumar', amount: '500.00', currency: 'INR', note: 'Product Payment' } });
// upi://pay?pa=vasanth@okaxis&pn=Vasanth%20Kumar&am=500.00&cu=INR&tn=Product%20Payment
```

`upiId`, `name` are required. `amount` is optional, must be positive with at most two decimals. Only `INR` is valid. Optional: `merchantCode`, `transactionRef`.

> The QR code only carries a payment **request**. It never means a payment happened. The payer's UPI app and bank decide that, so confirm payments on your server.

### Calendar

```ts
await generateQR({
  type: 'calendar',
  data: { title: 'Project Meeting', start: '2027-01-15T10:00:00', end: '2027-01-15T11:00:00', location: 'Coimbatore Office', description: 'Discuss project updates', timezone: 'Asia/Kolkata' },
});
```

Produces an iCalendar `VCALENDAR` with one `VEVENT`. Text is escaped and long lines are folded at 75 bytes.

- Strings with `Z` or an offset (`+05:30`) and `Date` objects are stored in UTC.
- Strings without an offset use `timezone` (`TZID=...`), or are "floating" local time when there is none.
- Date-only values (`2027-01-15`) make an all-day event.
- Without `end`, the event lasts one hour (one day for all-day events). `end` must be after `start` and use the same style.
- No `VTIMEZONE` block is included. Most calendar apps accept IANA names without it.

### Developer types

```ts
await generateQR({ type: 'custom-uri', data: 'myapp://profile?id=101' });
await generateQR({ type: 'key-value', data: { employeeId: 'EMP101', employeeName: 'Vasanth', department: 'Development' } });
// employeeId=EMP101&employeeName=Vasanth&department=Development
```

`key-value` writes `key=value` pairs joined by `&`, in insertion order, with every key and value percent-encoded. Values must be strings, numbers or booleans. `custom-uri` needs `scheme:rest`, no spaces, and refuses `javascript:`.

### Encrypted

```ts
import { generateQR, decryptQRPayload } from '@akvasanthakumar/qr-generator';

const qr = await generateQR({
  type: 'encrypted',
  data: { payload: 'Sensitive information', key: process.env.QR_SECRET! }, // never hard-code the key
});

// later, with the text you scanned:
const text = await decryptQRPayload(scannedText, process.env.QR_SECRET!);
```

- AES-256-GCM. The key is derived from your secret with PBKDF2-SHA-256 (600,000 iterations by default, random 16-byte salt) and every code gets a fresh random 12-byte nonce.
- Output: `QRENC1.AES-256-GCM.<iterations>.<base64url(salt|nonce|ciphertext|tag)>`. A scanned code is useless without the key, and any change to it makes decryption fail.
- There is no default key. The key must be at least 8 characters, and a weak key can still be guessed offline, so use a long random secret. Keys and plaintext never appear in results or error messages.
- Encoding is not encryption. Every other type is readable by anyone who scans the code.
- Where to keep the key: server environment variables or a secrets manager. On mobile use the Keychain (iOS) or Keystore (Android), for example through `expo-secure-store`. A key shipped inside a web or app bundle can be extracted.
- Needs Web Crypto: browsers, Node 18+ and Next.js have it. On React Native pass `crypto` (see [React Native](#react-native)).

## Styling options

![Colours, error correction, centre logo and transparent background](https://cdn.jsdelivr.net/npm/@akvasanthakumar/qr-generator@1/docs/images/styling.png)

```ts
await generateQR({
  type: 'text',
  data: 'Hello World',
  options: {
    width: 300,
    height: 300,
    errorCorrectionLevel: 'H',
    foregroundColor: '#1a365d',
    backgroundColor: '#ffffff',
    margin: 4,
    format: 'png',
  },
});
```

| Option | Default | Notes |
| --- | --- | --- |
| `width`, `height` | `256` | Whole pixels, 1 to 8192. One alone makes a square. The code is centred and keeps square modules. PNG needs at least one pixel per module. |
| `errorCorrectionLevel` | `'M'` (`'H'` with a logo) | `L` ~7%, `M` ~15%, `Q` ~25%, `H` ~30% damage tolerance. Higher levels hold less data. |
| `foregroundColor` | `#000000` | `#RGB`, `#RGBA`, `#RRGGBB`, `#RRGGBBAA`. Must be opaque. |
| `backgroundColor` | `#ffffff` | Same formats, or `'transparent'`. |
| `margin` | `4` | Quiet zone in modules. |
| `format` | `'png'` | `png`, `svg`, `base64`, `dataurl` |
| `logo` | none | `{ src, width?, height?, margin?, backgroundColor? }` |
| `skipReadabilityChecks` | `false` | Turns off the checks below. |

**Readability checks.** To protect scanning, these are errors unless you set `skipReadabilityChecks`:

- the foreground must be darker than the background, with at least 3:1 contrast (inverted codes fail on many scanners)
- `margin` of at least 4
- a logo needs level `Q` or `H`, may cover at most 10% (`Q`) or 20% (`H`) of the code including its margin, and must not touch the corner finder patterns
- with a transparent background the contrast cannot be checked, so make sure it sits on a light surface

**Logo.** `logo.src` is an image URL or data URL. It works in the `svg` format and in both `QRCode` components. The `png`, `base64` and `dataurl` formats cannot embed an image without a canvas, so they reject a logo with `LOGO_UNSUPPORTED`. Render the logo with SVG or the component instead. Modules under the logo are cleared, and error correction covers them.

## Output formats

`generateQR` always resolves to the same shape:

```ts
interface QRResult {
  success: true;
  type: string;                 // the type you asked for
  format: 'png' | 'svg' | 'base64' | 'dataurl';
  data: string;                 // the output, see below
  mimeType: string;             // 'image/png' or 'image/svg+xml'
  encodedData: string;          // the exact text stored in the QR code (Base64 for binary payloads)
  bytes?: Uint8Array;           // raw PNG, only for format 'png'
  metadata: { width; height; errorCorrectionLevel; version; moduleCount; payloadBytes; payloadEncoding };
}
```

| `format` | `data` |
| --- | --- |
| `png` | PNG data URL (`data:image/png;base64,...`), plus `bytes` |
| `svg` | SVG markup |
| `base64` | the PNG as a plain Base64 string |
| `dataurl` | PNG data URL |

Shortcuts: `generateQRBase64(input)`, `generateQRSVG(input)`, `generateQRDataURL(input)` (SVG data URL when `options.format` is `'svg'`).

PNG files are 1-bit indexed images stored without compression, so a 300 px code is roughly 11 kB (about 15 kB as Base64). Use `svg` when size matters. The same input gives the same output on every platform.

**Platform differences:** in React Native use the PNG data URL with `<Image source={{ uri: result.data }} />`. On the web, `result.data` works in `<img>`, and the SVG markup can be inlined. The `QRCode` components handle this for you.

## TypeScript

`data` follows `type`, so mistakes are caught while you type:

```ts
generateQR({ type: 'text', data: 5 });                       // error: number is not a string
generateQR({ type: 'wifi', data: 'Office' });                // error: needs { ssid, ... }
generateQR({ type: 'wifi', data: { ssid: 'x', security: 'WPA9' } }); // error: unknown security
generateQR({ type: 'custom', data: { a: 1 } });              // error: object data needs a serializer
generateQR({ type: 'text', data: 'x', options: { format: 'gif' } }); // error: unsupported format
```

Exported types: `QRInput`, `QRInputMap`, `QRType`, `QROptions`, `QRLogo`, `QRResult`, `QRMetadata`, `QRValidationResult`, `ErrorCorrectionLevel`, `OutputFormat`, `QRErrorCode` and one data type per format (`WifiData`, `EmailData`, `VCardData`, `UpiData`, `CalendarData` and so on).

**Adding your own type:**

```ts
import { registerQRType, textPayload, generateQR } from '@akvasanthakumar/qr-generator';

declare module '@akvasanthakumar/qr-generator' {
  interface QRInputMap { 'ticket': { id: string } }
}

registerQRType('ticket', { format: (d) => textPayload(`TICKET:${d.id}`) });
await generateQR({ type: 'ticket', data: { id: 'A-17' } });
```

## Validation and errors

`generateQR` rejects with a `QRError`. Check `error.code` (stable) rather than the message. `error.field` names the input field when known.

```ts
import { generateQR, QRError } from '@akvasanthakumar/qr-generator';

try {
  await generateQR({ type: 'email', data: { address: 'nope' } });
} catch (e) {
  if (e instanceof QRError) console.log(e.code, e.field, e.message);
  // INVALID_EMAIL address "nope" is not a valid email address.
}
```

To check without rendering, use `validateQRData`. It never throws:

```ts
const check = validateQRData({ type: 'url', data: 'example.com' });
if (!check.valid) console.log(check.error.code); // INVALID_URL
```

| Code | Meaning |
| --- | --- |
| `UNSUPPORTED_TYPE` | unknown `type` |
| `MISSING_DATA` | `type`, `data` or a required field is missing or empty |
| `INVALID_DATA` | wrong JavaScript type for `data` or a field |
| `INVALID_URL`, `INVALID_URI` | bad web URL or custom URI |
| `INVALID_EMAIL`, `INVALID_PHONE` | bad address or number |
| `INVALID_JSON`, `INVALID_XML`, `INVALID_CSV`, `INVALID_BASE64` | content does not match the type |
| `INVALID_WIFI`, `INVALID_UPI`, `INVALID_AMOUNT` | bad Wi-Fi configuration, UPI id or amount |
| `INVALID_COORDINATES`, `INVALID_DATE` | bad latitude or longitude, date, or time zone |
| `UNSUPPORTED_BINARY`, `SERIALIZER_REQUIRED` | binary or custom data cannot be used as given |
| `INVALID_COLOR`, `INVALID_DIMENSIONS`, `INVALID_MARGIN`, `INVALID_OPTION`, `UNSUPPORTED_FORMAT` | bad option |
| `LOW_CONTRAST`, `LOGO_UNSAFE`, `LOGO_UNSUPPORTED` | readability checks and logo limits |
| `DATA_TOO_LARGE` | does not fit (see below) |
| `ENCRYPTION_UNAVAILABLE`, `ENCRYPTION_FAILED`, `DECRYPTION_FAILED` | encryption problems |
| `SYNC_NOT_SUPPORTED` | `generateQRSync` used with an async type |
| `RENDER_FAILED` | drawing failed |

Error classes: `QRError` (base), `QRValidationError`, `QRCapacityError`, `QRRenderError`, `QREncryptionError`.

**Capacity.** The maximum payload (version 40, bytes of the encoded text) is 2953 bytes at level L, 2331 at M, 1663 at Q and 1273 at H. Tamil and most non-Latin characters take 3 bytes each. Data that does not fit is rejected with `DATA_TOO_LARGE`, never cut. Lower the level or shorten the data.

## Platform compatibility

| Platform | How it works | How it was checked |
| --- | --- | --- |
| React (web) | `QRCode` renders inline SVG | rendered in a browser DOM (jsdom) and scanned back |
| Next.js, server rendering | the same component renders the real SVG into the HTML | rendered with `react-dom/server` in plain Node, with no `window` or `document`, and scanned back |
| Node, Next.js route handlers, Server Components | `generateQR` from `@akvasanthakumar/qr-generator/core` | run in Node 24 against the built package (ESM and CommonJS) |
| React Native (Android, iOS), Expo | `QRCode` draws a PNG `<Image>` plus a logo `<Image>` | rendered against a stand-in for `react-native`, and the PNG it produces is scanned back |

Every type's PNG and SVG output is decoded with an independent decoder ([jsQR](https://github.com/cozmo/jsQR)) in the test suite, and the decoded text is compared with the expected payload.

> **What is not tested:** there are no automated tests on a real Android or iOS device or in a running Next.js app. The React Native and Next.js rows rely on the component tests above plus the fact that the code uses only standard React and React Native components. If you find a device-specific problem, please report it.

Implementation notes: no `window`, `document`, `canvas`, `btoa`, `Buffer` or `TextEncoder` is used in the library, so the code itself needs nothing platform specific. The only exception is the `encrypted` type, which needs Web Crypto.

## Troubleshooting

- **`DATA_TOO_LARGE`**: shorten the data or lower the error correction level. See the capacity numbers above.
- **`INVALID_DIMENSIONS` for a small PNG**: a PNG needs at least one pixel per module. Raise `width`, or use `format: 'svg'` which scales to any size.
- **Code is hard to scan**: keep dark on light, a quiet zone of 4 or more, and avoid large logos. Print at least 2 cm wide.
- **`LOGO_UNSUPPORTED`**: use `format: 'svg'` or the `QRCode` component.
- **Next.js: "You're importing a component that needs useState / useMemo"**: add `'use client'` to the file that imports `QRCode`, or use `generateQRDataURL` from `@akvasanthakumar/qr-generator/core` in Server Components.
- **React Native: `ENCRYPTION_UNAVAILABLE`**: pass a Web Crypto compatible `crypto` in `data`.
- **React Native: Metro picks the web build**: import from `@akvasanthakumar/qr-generator/native`.
- **Wi-Fi code not accepted**: the phone camera needs the exact security type. Check `security` and the password length.
- **Calendar event on the wrong time**: add `timezone`, or include an offset (`+05:30`) or `Z` in the date string.

## API reference

| Export | Description |
| --- | --- |
| `generateQR(input)` | async. Resolves to a `QRResult` or rejects with a `QRError`. |
| `generateQRSync(input)` | the same, synchronous. Not available for `encrypted`. |
| `generateQRBase64(input)` | PNG as Base64 string |
| `generateQRSVG(input)` | SVG markup |
| `generateQRDataURL(input)` | PNG data URL (SVG data URL with `options.format: 'svg'`) |
| `validateQRData(input, options?)` | `{ valid: true, type, encodedData }` or `{ valid: false, error }`. Never throws. |
| `getSupportedTypes()` | names of all supported types |
| `registerQRType(type, { format, validate? })` | add a type |
| `decryptQRPayload(text, key, { crypto? })` | reverse of the `encrypted` type |
| `QRCode` | React component (web and `/native` builds) |
| `QR_TYPES`, `MAX_BYTES` | constants |
| `isValidEmail`, `isValidPhone`, `isValidUrl`, `isValidUpiId`, `isValidHexColor` | format checks |
| `QRError`, `QRValidationError`, `QRCapacityError`, `QRRenderError`, `QREncryptionError` | error classes |

Entry points: `@akvasanthakumar/qr-generator` (functions and web component), `@akvasanthakumar/qr-generator/native` (functions and React Native component), `@akvasanthakumar/qr-generator/core` (functions only, no React).

## License

MIT. Built on [`qrcode-generator`](https://github.com/kazuhikoarase/qrcode-generator) (MIT). "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.
