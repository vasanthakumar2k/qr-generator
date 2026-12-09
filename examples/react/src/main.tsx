import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QRCode, generateQR, type QRError } from 'universal-qr-generator';

function App() {
  const [wifiPassword, setWifiPassword] = useState('Office@123');
  const [download, setDownload] = useState<string>();
  const [error, setError] = useState<string>();

  async function makePng() {
    try {
      const result = await generateQR({ type: 'url', data: 'https://example.com', options: { width: 400 } });
      setDownload(result.data); // PNG data URL, usable in <img src> or <a download>
    } catch (e) {
      setError((e as QRError).message);
    }
  }

  return (
    <main style={{ fontFamily: 'system-ui', padding: 24, display: 'grid', gap: 24, maxWidth: 560 }}>
      <h1>universal-qr-generator</h1>

      <section>
        <h2>Text</h2>
        <QRCode type="text" data="Hello React" width={200} height={200} />
      </section>

      <section>
        <h2>Wi-Fi (live)</h2>
        <input value={wifiPassword} onChange={(e) => setWifiPassword(e.target.value)} aria-label="Wi-Fi password" />
        <QRCode type="wifi" data={{ ssid: 'Office_WiFi', password: wifiPassword, security: 'WPA' }} width={200} onError={(e) => setError(e.message)} />
      </section>

      <section>
        <h2>Styled</h2>
        <QRCode type="upi" data={{ upiId: 'vasanth@okaxis', name: 'Vasanth Kumar', amount: '500.00', note: 'Product Payment' }} foregroundColor="#1a365d" width={200} />
      </section>

      <section>
        <h2>PNG data URL</h2>
        <button onClick={makePng}>Generate PNG</button>
        {download && (
          <p>
            <a href={download} download="qr.png">Download</a>
            <br />
            <img src={download} width={120} alt="QR code" />
          </p>
        )}
      </section>

      {error && <p role="alert">{error}</p>}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
