import { fail } from '../core/errors';
import { textPayload, type QRPayload } from '../core/payload';
import { checkCoordinates, enc, formatCoordinate, optionalString, requireObject } from './util';

/** RFC 5870 `geo:` URI. */
export function formatLocation(data: unknown): QRPayload {
  const d = requireObject(data, 'location');
  const [lat, lon] = checkCoordinates(d.latitude, d.longitude);
  let out = `geo:${formatCoordinate(lat)},${formatCoordinate(lon)}`;
  if (d.altitude !== undefined) {
    if (typeof d.altitude !== 'number' || !Number.isFinite(d.altitude)) fail('INVALID_COORDINATES', 'altitude must be a finite number.', 'altitude');
    out += `,${formatCoordinate(d.altitude)}`;
  }
  if (d.uncertainty !== undefined) {
    if (typeof d.uncertainty !== 'number' || !Number.isFinite(d.uncertainty) || d.uncertainty < 0) fail('INVALID_COORDINATES', 'uncertainty must be a number of metres, 0 or more.', 'uncertainty');
    out += `?u=${formatCoordinate(d.uncertainty)}`;
  }
  return textPayload(out);
}

/** Opens the pin in Google Maps. With a label, `q=lat,lon(label)` names the pin on most clients. */
export function formatGoogleMaps(data: unknown): QRPayload {
  const d = requireObject(data, 'google-maps');
  const [lat, lon] = checkCoordinates(d.latitude, d.longitude);
  const label = optionalString(d.label, 'label', 'google-maps');
  const coords = `${formatCoordinate(lat)},${formatCoordinate(lon)}`;
  return textPayload(label ? `https://www.google.com/maps?q=${coords}(${enc(label)})` : `https://www.google.com/maps/search/?api=1&query=${coords}`);
}
