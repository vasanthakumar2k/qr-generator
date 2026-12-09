# Examples

Small, copy-friendly apps for each platform. Each one depends on the package from this repository (`"@akvasanthakumar/qr-generator": "file:../.."`), so build the package first (`npm run build` in the repository root), then run `npm install` and the start command inside the example folder.

| Folder | Platform | Start |
| --- | --- | --- |
| `react/` | React (Vite) | `npm run dev` |
| `nextjs/` | Next.js, App Router and Pages Router | `npm run dev` |
| `react-native/` | React Native / Expo | `npx expo start` |

These examples are small source projects. They were written against the tested public API but have **not** been installed and run as part of this package's test suite.
note: example dependency versions (next, expo, react-native) are starting points; adjust to your toolchain.
