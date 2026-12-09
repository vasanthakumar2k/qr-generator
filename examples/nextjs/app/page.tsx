// App Router, Client Component: QRCode uses hooks, so the file needs 'use client'.
// It still renders the real SVG in the server HTML.
'use client';

import { QRCode } from '@akvasanthakumar/qr-generator';

export default function Page() {
  return (
    <main>
      <h1>Client component</h1>
      <QRCode type="url" data="https://example.com" />
      <p>
        <a href="/server">Server component example</a>
      </p>
    </main>
  );
}
