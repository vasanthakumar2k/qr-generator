import { describe, expect, it } from 'vitest';
import { validateQRData, type QRInput } from '../../src/core';

/** What ends up inside the QR code for a given input. */
function payload(input: QRInput): string {
  const r = validateQRData(input);
  if (!r.valid) throw r.error;
  return r.encodedData;
}

describe('basic types', () => {
  it('serialises predictably', () => {
    expect(payload({ type: 'text', data: 'Hello World' })).toBe('Hello World');
    expect(payload({ type: 'object', data: { name: 'V', age: 24, active: true } })).toBe('{"name":"V","age":24,"active":true}');
    expect(payload({ type: 'array', data: ['a', 'b'] })).toBe('["a","b"]');
    expect(payload({ type: 'number', data: 123456 })).toBe('123456');
    expect(payload({ type: 'number', data: -1.5 })).toBe('-1.5');
    expect(payload({ type: 'boolean', data: false })).toBe('false');
    expect(payload({ type: 'json', data: { a: [1, 2] } })).toBe('{"a":[1,2]}');
    expect(payload({ type: 'json', data: '{ "a" : 1 }' })).toBe('{"a":1}');
    expect(payload({ type: 'csv', data: [['id', 'name'], [1, 'a,b'], [2, 'say "hi"']] })).toBe('id,name\n1,"a,b"\n2,"say ""hi"""');
    expect(payload({ type: 'base64', data: 'SGVsbG8gV29ybGQ=' })).toBe('SGVsbG8gV29ybGQ=');
    expect(payload({ type: 'binary', data: new Uint8Array([72, 101]) })).toBe('SGU='); // base64 of the bytes
  });

  it('url keeps the URL, encodes non-ASCII, and does not append a slash', () => {
    expect(payload({ type: 'url', data: 'https://example.com' })).toBe('https://example.com');
    expect(payload({ type: 'url', data: ' https://example.com/a?b=1#c ' })).toBe('https://example.com/a?b=1#c');
    expect(payload({ type: 'url', data: 'https://example.com/தமிழ்' })).toBe('https://example.com/%E0%AE%A4%E0%AE%AE%E0%AE%BF%E0%AE%B4%E0%AF%8D');
    expect(payload({ type: 'url', data: 'http://localhost:3000/x' })).toBe('http://localhost:3000/x');
  });

  it('key-value uses percent-encoded key=value pairs', () => {
    expect(payload({ type: 'key-value', data: { employeeId: 'EMP101', 'full name': 'A&B', n: 1, ok: true } })).toBe('employeeId=EMP101&full%20name=A%26B&n=1&ok=true');
  });

  it('custom accepts strings, bytes and a serializer', () => {
    expect(payload({ type: 'custom', data: 'ANY' })).toBe('ANY');
    expect(payload({ type: 'custom', data: { a: 1 }, serializer: (d: { a: number }) => `a=${d.a}` })).toBe('a=1');
    expect(payload({ type: 'custom-uri', data: 'myapp://profile?id=101' })).toBe('myapp://profile?id=101');
  });
});

describe('communication', () => {
  it('email', () => {
    expect(payload({ type: 'email', data: { address: 'support@example.com', subject: 'Support Request', body: 'I need assistance.' } })).toBe(
      'mailto:support@example.com?subject=Support%20Request&body=I%20need%20assistance.',
    );
    expect(payload({ type: 'email', data: { address: ['a@x.com', 'b@x.com'], cc: 'c@x.com', body: 'l1\nl2 & more' } })).toBe('mailto:a@x.com,b@x.com?cc=c@x.com&body=l1%0D%0Al2%20%26%20more');
  });

  it('phone, sms, whatsapp', () => {
    expect(payload({ type: 'phone', data: { number: '+91 98765-43210' } })).toBe('tel:+919876543210');
    expect(payload({ type: 'sms', data: { number: '+919876543210', message: 'Hello!' } })).toBe('sms:+919876543210?body=Hello!');
    expect(payload({ type: 'sms', data: { number: '+919876543210' } })).toBe('sms:+919876543210');
    expect(payload({ type: 'whatsapp', data: { number: '+91 98765 43210', message: 'Hello from QR!' } })).toBe('https://wa.me/919876543210?text=Hello%20from%20QR!');
  });
});

describe('wifi', () => {
  it('formats WPA, WEP, WPA3, open and hidden networks', () => {
    expect(payload({ type: 'wifi', data: { ssid: 'Office_WiFi', password: 'Office@123', security: 'WPA', hidden: false } })).toBe('WIFI:T:WPA;S:Office_WiFi;P:Office@123;;');
    expect(payload({ type: 'wifi', data: { ssid: 'Home', password: 'pass1234', hidden: true } })).toBe('WIFI:T:WPA;S:Home;P:pass1234;H:true;;');
    expect(payload({ type: 'wifi', data: { ssid: 'Old', password: '12345', security: 'WEP' } })).toBe('WIFI:T:WEP;S:Old;P:12345;;');
    expect(payload({ type: 'wifi', data: { ssid: 'New', password: 'longpassword', security: 'WPA3' } })).toBe('WIFI:T:SAE;S:New;P:longpassword;;');
    expect(payload({ type: 'wifi', data: { ssid: 'Cafe', security: 'nopass' } })).toBe('WIFI:T:nopass;S:Cafe;;');
  });

  it('escapes \\ ; , : " in SSID and password', () => {
    const ssid = String.raw`a;b,c:d"e\f`;
    const password = String.raw`p;w:d,"\1234`;
    expect(payload({ type: 'wifi', data: { ssid, password } })).toBe(String.raw`WIFI:T:WPA;S:a\;b\,c\:d\"e\\f;P:p\;w\:d\,\"\\1234;;`);
  });
});

describe('contacts', () => {
  it('vCard 3.0', () => {
    const text = payload({
      type: 'vcard',
      data: { firstName: 'Vasanth', lastName: 'Kumar', organization: 'Nerastech', title: 'Developer', phone: '+919876543210', email: 'vasanth@example.com', website: 'https://example.com' },
    });
    expect(text.split('\r\n')).toEqual([
      'BEGIN:VCARD', 'VERSION:3.0', 'N:Kumar;Vasanth;;;', 'FN:Vasanth Kumar', 'ORG:Nerastech', 'TITLE:Developer',
      'TEL;TYPE=CELL:+919876543210', 'EMAIL;TYPE=INTERNET:vasanth@example.com', 'URL:https://example.com', 'END:VCARD',
    ]);
  });

  it('vCard 4.0 with address and escaping', () => {
    const lines = payload({ type: 'vcard', data: { version: '4.0', firstName: 'A', lastName: 'B', note: 'a;b,c\nd', address: { street: '1, Main St', city: 'Chennai' } } }).split('\r\n');
    expect(lines[1]).toBe('VERSION:4.0');
    expect(lines).toContain(String.raw`NOTE:a\;b\,c\nd`);
    expect(lines).toContain(String.raw`ADR;TYPE=work:;;1\, Main St;Chennai;;;`);
  });

  it('MeCard', () => {
    expect(payload({ type: 'mecard', data: { name: 'Vasanth Kumar', phone: '+919876543210', email: 'vasanth@example.com' } })).toBe('MECARD:N:Vasanth Kumar;TEL:+919876543210;EMAIL:vasanth@example.com;;');
    expect(payload({ type: 'mecard', data: { name: { firstName: 'Vasanth', lastName: 'Kumar' }, note: 'a;b', birthday: '1999-01-31' } })).toBe(String.raw`MECARD:N:Kumar,Vasanth;BDAY:19990131;NOTE:a\;b;;`);
  });
});

describe('location, payments, calendar', () => {
  it('location and google-maps', () => {
    expect(payload({ type: 'location', data: { latitude: 11.0168, longitude: 76.9558 } })).toBe('geo:11.0168,76.9558');
    expect(payload({ type: 'location', data: { latitude: -33.8, longitude: 151.2, altitude: 10, uncertainty: 5 } })).toBe('geo:-33.8,151.2,10?u=5');
    expect(payload({ type: 'google-maps', data: { latitude: 11.0168, longitude: 76.9558 } })).toBe('https://www.google.com/maps/search/?api=1&query=11.0168,76.9558');
    expect(payload({ type: 'google-maps', data: { latitude: 11.0168, longitude: 76.9558, label: 'Coimbatore' } })).toBe('https://www.google.com/maps?q=11.0168,76.9558(Coimbatore)');
  });

  it('upi', () => {
    expect(payload({ type: 'upi', data: { upiId: 'vasanth@okaxis', name: 'Vasanth Kumar', amount: '500.00', currency: 'INR', note: 'Product Payment' } })).toBe(
      'upi://pay?pa=vasanth@okaxis&pn=Vasanth%20Kumar&am=500.00&cu=INR&tn=Product%20Payment',
    );
    expect(payload({ type: 'upi', data: { upiId: 'shop.1@ybl', name: 'Shop & Co', amount: 99.5 } })).toBe('upi://pay?pa=shop.1@ybl&pn=Shop%20%26%20Co&am=99.5&cu=INR');
    expect(payload({ type: 'upi', data: { upiId: 'a.b@paytm', name: 'X' } })).toBe('upi://pay?pa=a.b@paytm&pn=X&cu=INR');
  });

  it('calendar: floating, timezone, UTC and all-day', () => {
    const lines = (data: Parameters<typeof payload>[0]) => payload(data).split('\r\n');
    const floating = lines({ type: 'calendar', data: { title: 'Project Meeting', start: '2027-01-15T10:00:00', end: '2027-01-15T11:00:00', location: 'Coimbatore Office', description: 'Discuss project updates' } });
    expect(floating).toEqual(expect.arrayContaining(['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'DTSTART:20270115T100000', 'DTEND:20270115T110000', 'SUMMARY:Project Meeting', 'LOCATION:Coimbatore Office', 'DESCRIPTION:Discuss project updates', 'END:VEVENT', 'END:VCALENDAR']));
    expect(floating.find((l) => l.startsWith('DTSTAMP:'))).toMatch(/^DTSTAMP:\d{8}T\d{6}Z$/);

    const tz = lines({ type: 'calendar', data: { title: 'T', start: '2027-01-15T10:00:00', timezone: 'Asia/Kolkata' } });
    expect(tz).toEqual(expect.arrayContaining(['DTSTART;TZID=Asia/Kolkata:20270115T100000', 'DTEND;TZID=Asia/Kolkata:20270115T110000']));

    const utc = lines({ type: 'calendar', data: { title: 'T', start: '2027-01-15T10:00:00+05:30', end: new Date('2027-01-15T12:00:00Z') } });
    expect(utc).toEqual(expect.arrayContaining(['DTSTART:20270115T043000Z', 'DTEND:20270115T120000Z']));

    const allDay = lines({ type: 'calendar', data: { title: 'T', start: '2027-01-15' } });
    expect(allDay).toEqual(expect.arrayContaining(['DTSTART;VALUE=DATE:20270115', 'DTEND;VALUE=DATE:20270116']));
  });

  it('calendar escapes text and folds long lines at 75 octets', () => {
    const text = payload({ type: 'calendar', data: { title: String.raw`A, B; C\D`, start: '2027-01-15T10:00:00', description: `line1\nவணக்கம் ${'x'.repeat(120)}` } });
    expect(text).toContain(String.raw`SUMMARY:A\, B\; C\\D`);
    for (const line of text.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(text.replace(/\r\n /g, '')).toContain(String.raw`DESCRIPTION:line1\nவணக்கம் ` + 'x'.repeat(120));
  });

  it('calendar uid is stable for the same event', () => {
    const d = { title: 'T', start: '2027-01-15T10:00:00' };
    const uid = (t: string) => t.split('\r\n').find((l) => l.startsWith('UID:'));
    expect(uid(payload({ type: 'calendar', data: d }))).toBe(uid(payload({ type: 'calendar', data: d })));
    expect(uid(payload({ type: 'calendar', data: { ...d, title: 'U' } }))).not.toBe(uid(payload({ type: 'calendar', data: d })));
  });
});
