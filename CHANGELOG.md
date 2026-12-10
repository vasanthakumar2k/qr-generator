# Changelog

## 1.0.1

- README now links to the companion scanner package, `qr-scanner-studio`.
- README images are served from the package via jsDelivr.

## 1.0.0

First release.

- One API for React, Next.js and React Native: `generateQR({ type, data, options })`.
- 26 data types: text, url, object, array, number, boolean, json, xml, csv, base64, binary, email, phone, sms, whatsapp, wifi, vcard, mecard, location, google-maps, upi, calendar, custom-uri, key-value, encrypted, custom. New types can be added with `registerQRType`.
- Type-safe input: `data` changes with `type`, so wrong combinations fail at compile time.
- Validation with predictable error codes (`QRError.code`), no silent conversion, no silent truncation.
- Output: PNG (with raw bytes), SVG, Base64 and Data URL. Colours, size, quiet zone, error correction level, transparent background and a centre logo (SVG and components).
- Readability guards for contrast, quiet zone and logo size (can be switched off with `skipReadabilityChecks`).
- `QRCode` component for the web (inline SVG, server-render safe) and for React Native (`qr-gen-studio/native`, PNG plus logo overlay, no extra dependencies).
- AES-256-GCM `encrypted` type (PBKDF2 key derivation, random salt and nonce) and `decryptQRPayload`.
- Pure JavaScript PNG encoder, so it works the same on every platform. Single runtime dependency: `qrcode-generator` (MIT).
