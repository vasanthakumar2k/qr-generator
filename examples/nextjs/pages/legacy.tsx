// Pages Router (visit /legacy). No directive needed.
import { QRCode } from '@akvasanthakumar/qr-generator';

export default function Legacy() {
  return <QRCode type="json" data={{ id: 101, name: 'Vasanth' }} width={220} />;
}
