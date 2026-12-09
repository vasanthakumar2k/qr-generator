// App Router, Server Component: no hooks and no client JavaScript. Import from the /core entry.
import { generateQRDataURL } from '@akvasanthakumar/qr-generator/core';

export default async function ServerQR() {
  const src = await generateQRDataURL({
    type: 'vcard',
    data: { firstName: 'Vasanth', lastName: 'Kumar', phone: '+919876543210', email: 'vasanth@example.com' },
    options: { width: 256 },
  });
  return (
    <main>
      <h1>Server component</h1>
      <img src={src} width={256} height={256} alt="Contact QR code" />
    </main>
  );
}
