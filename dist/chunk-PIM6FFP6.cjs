'use strict';

var qrcode = require('qrcode-generator');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var qrcode__default = /*#__PURE__*/_interopDefault(qrcode);

// src/core/errors.ts
var QRError = class extends Error {
  constructor(code, message, field) {
    super(message);
    this.name = "QRError";
    this.code = code;
    this.field = field;
    Object.setPrototypeOf(this, new.target.prototype);
  }
};
var QRValidationError = class extends QRError {
  constructor(code, message, field) {
    super(code, message, field);
    this.name = "QRValidationError";
  }
};
var QRCapacityError = class extends QRError {
  constructor(message) {
    super("DATA_TOO_LARGE", message);
    this.name = "QRCapacityError";
  }
};
var QRRenderError = class extends QRError {
  constructor(code, message) {
    super(code, message);
    this.name = "QRRenderError";
  }
};
var QREncryptionError = class extends QRError {
  constructor(code, message) {
    super(code, message);
    this.name = "QREncryptionError";
  }
};
function fail(code, message, field) {
  throw new QRValidationError(code, message, field);
}

// src/core/bytes.ts
function utf8Encode(input) {
  const out = [];
  for (let i = 0; i < input.length; i++) {
    let cp = input.charCodeAt(i);
    if (cp >= 55296 && cp <= 56319 && i + 1 < input.length) {
      const next = input.charCodeAt(i + 1);
      if (next >= 56320 && next <= 57343) {
        cp = 65536 + (cp - 55296 << 10) + (next - 56320);
        i++;
      }
    }
    if (cp >= 55296 && cp <= 57343) cp = 65533;
    if (cp < 128) out.push(cp);
    else if (cp < 2048) out.push(192 | cp >> 6, 128 | cp & 63);
    else if (cp < 65536) out.push(224 | cp >> 12, 128 | cp >> 6 & 63, 128 | cp & 63);
    else out.push(240 | cp >> 18, 128 | cp >> 12 & 63, 128 | cp >> 6 & 63, 128 | cp & 63);
  }
  return Uint8Array.from(out);
}
function utf8Decode(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i++];
    let cp;
    if (b < 128) cp = b;
    else if (b >= 192 && b < 224) cp = (b & 31) << 6 | bytes[i++] & 63;
    else if (b >= 224 && b < 240) cp = (b & 15) << 12 | (bytes[i++] & 63) << 6 | bytes[i++] & 63;
    else cp = (b & 7) << 18 | (bytes[i++] & 63) << 12 | (bytes[i++] & 63) << 6 | bytes[i++] & 63;
    if (cp >= 65536) {
      cp -= 65536;
      out += String.fromCharCode(55296 + (cp >> 10), 56320 + (cp & 1023));
    } else out += String.fromCharCode(cp);
  }
  return out;
}
var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function bytesToBase64(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    out += B64[a >> 2] + B64[(a & 3) << 4 | (b ?? 0) >> 4];
    out += b === void 0 ? "=" : B64[(b & 15) << 2 | (c ?? 0) >> 6];
    out += c === void 0 ? "=" : B64[c & 63];
  }
  return out;
}
function base64ToBytes(input) {
  const clean = input.replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
  const out = [];
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < clean.length; i++) {
    const v = B64.indexOf(clean[i]);
    if (v < 0) throw new Error("Invalid Base64 character");
    buffer = buffer << 6 | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push(buffer >> bits & 255);
    }
  }
  return Uint8Array.from(out);
}
function bytesToBase64Url(bytes) {
  return bytesToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function concatBytes(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

// src/core/model.ts
var toLatin1 = (bytes) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode(...bytes.subarray(i, i + 4096));
  return s;
};
function payloadToBytes(payload) {
  return payload.kind === "text" ? utf8Encode(payload.text) : payload.bytes;
}
function overlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
function logoGeometry(count, options) {
  const config = options.logo;
  if (!config) return void 0;
  const { margin, width: W, height: H } = options;
  const total = count + 2 * margin;
  const unit = Math.min(W, H) / total;
  const lw = (config.width ?? Math.round(count * unit * 0.22)) / unit;
  const lh = (config.height ?? config.width ?? Math.round(count * unit * 0.22)) / unit;
  const pm = config.margin / unit;
  const cx = total / 2;
  const box = { x: cx - lw / 2, y: cx - lh / 2, w: lw, h: lh };
  const pad2 = { x: box.x - pm, y: box.y - pm, w: lw + 2 * pm, h: lh + 2 * pm };
  if (!options.skipChecks) {
    const level = options.errorCorrectionLevel;
    const maxShare = level === "H" ? 0.2 : 0.1;
    const share = pad2.w * pad2.h / (count * count);
    if (share > maxShare)
      throw new QRValidationError("LOGO_UNSAFE", `The logo (with its margin) covers ${(share * 100).toFixed(0)}% of the code. With level ${level} keep it under ${maxShare * 100}%. Use a smaller logo or a longer payload.`, "logo");
    const m = margin;
    const finders = [
      { x: m, y: m, w: 8, h: 8 },
      { x: m + count - 8, y: m, w: 8, h: 8 },
      { x: m, y: m + count - 8, w: 8, h: 8 }
    ];
    if (finders.some((f) => overlap(f, pad2)))
      throw new QRValidationError("LOGO_UNSAFE", "The logo touches a corner finder pattern. Use a smaller logo or a longer payload.", "logo");
  }
  return { box, pad: pad2, config };
}
function buildModel(payload, options) {
  const bytes = payloadToBytes(payload);
  if (bytes.length === 0) throw new QRValidationError("MISSING_DATA", "The payload is empty.", "data");
  let qr;
  try {
    qr = qrcode__default.default(0, options.errorCorrectionLevel);
    qr.addData(toLatin1(bytes), "Byte");
    qr.make();
  } catch {
    throw new QRCapacityError(
      `The payload is ${bytes.length} bytes, which does not fit in a QR code with error correction level ${options.errorCorrectionLevel} (maximum ${MAX_BYTES[options.errorCorrectionLevel]} bytes). Shorten the data or use a lower level.`
    );
  }
  const count = qr.getModuleCount();
  const logo = logoGeometry(count, options);
  const modules = new Uint8Array(count * count);
  const m = options.margin;
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!qr.isDark(r, c)) continue;
      if (logo && overlap({ x: m + c, y: m + r, w: 1, h: 1 }, logo.pad)) continue;
      modules[r * count + c] = 1;
    }
  }
  const model = {
    options,
    count,
    version: (count - 17) / 4,
    margin: m,
    total: count + 2 * m,
    modules,
    payloadBytes: bytes.length,
    payloadEncoding: payload.kind === "text" ? "utf8" : "binary"
  };
  if (logo) model.logo = logo;
  return model;
}
var MAX_BYTES = { L: 2953, M: 2331, Q: 1663, H: 1273 };

// src/validation/options.ts
var FORMATS = ["png", "svg", "base64", "dataurl"];
var LEVELS = ["L", "M", "Q", "H"];
var MAX_SIZE = 8192;
function parseColor(value, field) {
  if (typeof value !== "string") fail("INVALID_COLOR", `"${field}" must be a colour string like #000000.`, field);
  const v = value.trim().toLowerCase();
  if (v === "transparent") return { r: 255, g: 255, b: 255, a: 0 };
  const m = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(v);
  if (!m) fail("INVALID_COLOR", `"${field}" ("${value}") must be #RGB, #RGBA, #RRGGBB, #RRGGBBAA or "transparent".`, field);
  let h = m[1];
  if (h.length <= 4) h = h.split("").map((c) => c + c).join("");
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) : 255 };
}
var isValidHexColor = (value) => /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value);
var rgbHex = (c) => "#" + [c.r, c.g, c.b].map((n) => n.toString(16).padStart(2, "0")).join("");
function luminance(c) {
  const f = (n) => {
    const s = n / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}
function size(value, field) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > MAX_SIZE)
    fail("INVALID_DIMENSIONS", `"${field}" must be a whole number from 1 to ${MAX_SIZE}.`, field);
  return value;
}
function resolveLogo(logo) {
  if (typeof logo !== "object" || logo === null) fail("INVALID_OPTION", '"logo" must be an object with a "src".', "logo");
  const l = logo;
  if (typeof l.src !== "string" || l.src.trim() === "") fail("INVALID_OPTION", '"logo.src" must be a non-empty string.', "logo.src");
  if (/^\s*javascript:/i.test(l.src)) fail("INVALID_OPTION", '"logo.src" must be an image URL or data URL.', "logo.src");
  const out = { src: l.src, margin: 4 };
  if (l.width !== void 0) out.width = size(l.width, "logo.width");
  if (l.height !== void 0) out.height = size(l.height, "logo.height");
  if (l.margin !== void 0) {
    if (typeof l.margin !== "number" || !Number.isFinite(l.margin) || l.margin < 0 || l.margin > 512) fail("INVALID_OPTION", '"logo.margin" must be a number from 0 to 512.', "logo.margin");
    out.margin = l.margin;
  }
  if (l.backgroundColor !== void 0) {
    const rgba = parseColor(l.backgroundColor, "logo.backgroundColor");
    out.backgroundColor = { hex: rgbHex(rgba), rgba };
  }
  return out;
}
function resolveOptions(options) {
  const o = options ?? {};
  if (typeof o !== "object" || Array.isArray(o)) fail("INVALID_OPTION", '"options" must be an object.', "options");
  const hasW = o.width !== void 0;
  const hasH = o.height !== void 0;
  const width = hasW ? size(o.width, "width") : hasH ? size(o.height, "height") : 256;
  const height = hasH ? size(o.height, "height") : width;
  const format = o.format ?? "png";
  if (!FORMATS.includes(format)) fail("UNSUPPORTED_FORMAT", `Unsupported format "${String(format)}". Use ${FORMATS.join(", ")}.`, "format");
  const logo = o.logo === void 0 ? void 0 : resolveLogo(o.logo);
  const level = o.errorCorrectionLevel ?? (logo ? "H" : "M");
  if (!LEVELS.includes(level)) fail("INVALID_OPTION", `errorCorrectionLevel must be one of ${LEVELS.join(", ")}.`, "errorCorrectionLevel");
  const skipChecks = o.skipReadabilityChecks === true;
  const margin = o.margin ?? 4;
  if (typeof margin !== "number" || !Number.isInteger(margin) || margin < 0 || margin > 50) fail("INVALID_MARGIN", '"margin" must be a whole number of modules from 0 to 50.', "margin");
  if (margin < 4 && !skipChecks) fail("INVALID_MARGIN", "A quiet zone below 4 modules makes many scanners fail. Use 4 or more, or set skipReadabilityChecks.", "margin");
  const fg = parseColor(o.foregroundColor ?? "#000000", "foregroundColor");
  const bg = parseColor(o.backgroundColor ?? "#ffffff", "backgroundColor");
  if (fg.a !== 255) fail("INVALID_COLOR", '"foregroundColor" must be opaque.', "foregroundColor");
  if (bg.a === 255 && !skipChecks) {
    const lf = luminance(fg);
    const lb = luminance(bg);
    if (lf >= lb) fail("LOW_CONTRAST", "The foreground must be darker than the background. Inverted QR codes are not read by many scanners.", "foregroundColor");
    const ratio = (lb + 0.05) / (lf + 0.05);
    if (ratio < 3) fail("LOW_CONTRAST", `Foreground and background contrast is too low (${ratio.toFixed(1)}:1, need at least 3:1).`, "foregroundColor");
  }
  if (logo && !skipChecks && (level === "L" || level === "M")) fail("LOGO_UNSAFE", 'A logo hides part of the code. Use errorCorrectionLevel "Q" or "H".', "errorCorrectionLevel");
  const resolved = { width, height, errorCorrectionLevel: level, fg, bg, margin, format, skipChecks };
  if (logo) resolved.logo = logo;
  return resolved;
}

// src/core/payload.ts
var textPayload = (text) => ({ kind: "text", text });
var binaryPayload = (bytes) => ({ kind: "binary", bytes });

// src/formatters/util.ts
var isPlainObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof Date) && !ArrayBuffer.isView(v) && !(v instanceof ArrayBuffer);
function requireObject(data, type) {
  if (data === void 0 || data === null) fail("MISSING_DATA", `"${type}" needs a data object.`, "data");
  if (!isPlainObject(data)) fail("INVALID_DATA", `"${type}" data must be an object.`, "data");
  return data;
}
function requireString(value, field, type) {
  if (value === void 0 || value === null || value === "") fail("MISSING_DATA", `"${type}" needs "${field}".`, field);
  if (typeof value !== "string") fail("INVALID_DATA", `"${type}" field "${field}" must be a string.`, field);
  return value;
}
function optionalString(value, field, type) {
  if (value === void 0 || value === null || value === "") return void 0;
  if (typeof value !== "string") fail("INVALID_DATA", `"${type}" field "${field}" must be a string.`, field);
  return value;
}
function stringList(value, field, type) {
  if (value === void 0 || value === null) return [];
  const list = Array.isArray(value) ? value : [value];
  return list.map((v) => {
    if (typeof v !== "string" || v === "") fail("INVALID_DATA", `"${type}" field "${field}" must be a string or an array of strings.`, field);
    return v;
  });
}
var enc = (s) => encodeURIComponent(s);
var crlf = (s) => s.replace(/\r\n|\r|\n/g, "\r\n");
function validateEmail(value) {
  return /^[^\s@<>()[\]\\,;:"]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(value) && value.length <= 254;
}
function cleanPhone(value) {
  const cleaned = value.trim().replace(/[\s().-]/g, "");
  return /^\+?\d{4,15}$/.test(cleaned) ? cleaned : void 0;
}
function encodeNonAscii(s) {
  let out = "";
  for (const ch of s) out += ch.charCodeAt(0) > 126 ? encodeURIComponent(ch) : ch;
  return out;
}
function formatCoordinate(n) {
  return n.toFixed(8).replace(/0+$/, "").replace(/\.$/, "");
}
function checkCoordinates(lat, lon) {
  if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon))
    fail("INVALID_COORDINATES", "latitude and longitude must be finite numbers.", "latitude");
  if (lat < -90 || lat > 90) fail("INVALID_COORDINATES", "latitude must be between -90 and 90.", "latitude");
  if (lon < -180 || lon > 180) fail("INVALID_COORDINATES", "longitude must be between -180 and 180.", "longitude");
  return [lat, lon];
}

// src/formatters/basic.ts
function missing(data, type) {
  if (data === void 0 || data === null || data === "") fail("MISSING_DATA", `"${type}" needs data.`, "data");
}
function formatText(data) {
  missing(data, "text");
  if (typeof data !== "string") fail("INVALID_DATA", '"text" data must be a string.', "data");
  return textPayload(data);
}
var URL_RE = /^(https?):\/\/(?:([^\s/?#@]*)@)?(\[[0-9a-fA-F:.]+\]|[^\s/?#:@[\]]+)(?::(\d{1,5}))?([/?#]\S*)?$/i;
function isValidUrl(value) {
  const m = URL_RE.exec(value.trim());
  if (!m) return false;
  const host = m[3];
  if (host.startsWith(".") || host.endsWith(".") || host.includes("..")) return false;
  return m[4] === void 0 || Number(m[4]) <= 65535;
}
function formatUrl(data) {
  missing(data, "url");
  if (typeof data !== "string") fail("INVALID_DATA", '"url" data must be a string.', "data");
  const value = data.trim();
  if (/\s/.test(value)) fail("INVALID_URL", "URL must not contain spaces.", "data");
  if (!isValidUrl(value)) fail("INVALID_URL", `"${value}" is not a valid http(s) URL. Use "custom-uri" for other schemes.`, "data");
  return textPayload(encodeNonAscii(value));
}
function stringify(value, type) {
  try {
    const out = JSON.stringify(value);
    if (out === void 0) fail("INVALID_DATA", `"${type}" data cannot be converted to JSON.`, "data");
    return out;
  } catch (e) {
    if (e instanceof Error && e.name === "QRValidationError") throw e;
    return fail("INVALID_DATA", `"${type}" data cannot be converted to JSON (circular reference or BigInt?).`, "data");
  }
}
function formatObject(data) {
  missing(data, "object");
  if (!isPlainObject(data)) fail("INVALID_DATA", '"object" data must be a plain object.', "data");
  return textPayload(stringify(data, "object"));
}
function formatArray(data) {
  missing(data, "array");
  if (!Array.isArray(data)) fail("INVALID_DATA", '"array" data must be an array.', "data");
  return textPayload(stringify(data, "array"));
}
function formatNumber(data) {
  missing(data, "number");
  if (typeof data !== "number" || !Number.isFinite(data)) fail("INVALID_DATA", '"number" data must be a finite number.', "data");
  return textPayload(String(data));
}
function formatBoolean(data) {
  if (typeof data !== "boolean") fail("INVALID_DATA", '"boolean" data must be true or false.', "data");
  return textPayload(data ? "true" : "false");
}
function formatJson(data) {
  missing(data, "json");
  if (typeof data === "string") {
    try {
      return textPayload(JSON.stringify(JSON.parse(data)));
    } catch {
      return fail("INVALID_JSON", '"json" data is a string that is not valid JSON.', "data");
    }
  }
  if (!isPlainObject(data) && !Array.isArray(data)) fail("INVALID_JSON", '"json" data must be an object, an array or a JSON string.', "data");
  return textPayload(stringify(data, "json"));
}
function formatXml(data) {
  missing(data, "xml");
  if (typeof data !== "string") fail("INVALID_DATA", '"xml" data must be a string.', "data");
  const xml = data.trim();
  if (!xml.startsWith("<")) fail("INVALID_XML", 'XML must start with "<".', "data");
  const stripped = xml.replace(/<!--[\s\S]*?-->/g, "").replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "").replace(/<\?[\s\S]*?\?>/g, "").replace(/<!DOCTYPE[^>]*>/gi, "");
  const stack = [];
  let roots = 0;
  const tag = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
  let last = 0;
  let m;
  while (m = tag.exec(stripped)) {
    if (/[<>]/.test(stripped.slice(last, m.index).replace(/&[a-z]+;/g, ""))) fail("INVALID_XML", 'XML has a stray "<" or ">".', "data");
    last = tag.lastIndex;
    const [, closing, name, , selfClosing] = m;
    if (closing) {
      if (stack.pop() !== name) fail("INVALID_XML", `XML closing tag </${name}> does not match.`, "data");
    } else {
      if (stack.length === 0) roots++;
      if (!selfClosing) stack.push(name);
    }
    if (stack.length === 0 && roots > 1) fail("INVALID_XML", "XML must have a single root element.", "data");
  }
  if (/[<>]/.test(stripped.slice(last).replace(/&[a-z]+;/g, ""))) fail("INVALID_XML", 'XML has a stray "<" or ">".', "data");
  if (stack.length > 0 || roots !== 1) fail("INVALID_XML", "XML tags are not balanced.", "data");
  return textPayload(xml);
}
function csvCell(value) {
  const s = value === null ? "" : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function formatCsv(data) {
  missing(data, "csv");
  if (Array.isArray(data)) {
    const rows = data.map((row) => {
      if (!Array.isArray(row)) fail("INVALID_CSV", '"csv" rows must be arrays.', "data");
      return row.map((cell) => {
        if (cell !== null && !["string", "number", "boolean"].includes(typeof cell)) fail("INVALID_CSV", '"csv" cells must be strings, numbers, booleans or null.', "data");
        return csvCell(cell);
      }).join(",");
    });
    return textPayload(rows.join("\n"));
  }
  if (typeof data !== "string") fail("INVALID_DATA", '"csv" data must be a string or an array of rows.', "data");
  if ((data.match(/"/g) ?? []).length % 2 !== 0) fail("INVALID_CSV", "CSV has an unclosed quote.", "data");
  return textPayload(data);
}
function formatBase64(data) {
  missing(data, "base64");
  if (typeof data !== "string") fail("INVALID_DATA", '"base64" data must be a string.', "data");
  const value = data.trim();
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value) || value.length % 4 === 1 || value.includes("=") && value.length % 4 !== 0)
    fail("INVALID_BASE64", '"base64" data is not valid Base64. Use "binary" to encode raw bytes.', "data");
  return textPayload(value);
}
function toBytes(data, type) {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (Array.isArray(data)) {
    if (!data.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) fail("UNSUPPORTED_BINARY", `"${type}" number arrays must contain integers from 0 to 255.`, "data");
    return Uint8Array.from(data);
  }
  return fail("UNSUPPORTED_BINARY", `"${type}" data must be a Uint8Array, an ArrayBuffer or an array of byte values.`, "data");
}
function formatBinary(data) {
  missing(data, "binary");
  const bytes = toBytes(data, "binary");
  if (bytes.length === 0) fail("MISSING_DATA", '"binary" data is empty.', "data");
  return binaryPayload(bytes);
}
function formatCustomUri(data) {
  missing(data, "custom-uri");
  if (typeof data !== "string") fail("INVALID_DATA", '"custom-uri" data must be a string.', "data");
  const value = data.trim();
  if (/[\s\u0000-\u001f]/.test(value)) fail("INVALID_URI", "URI must not contain spaces or control characters.", "data");
  const m = /^([A-Za-z][A-Za-z0-9+.-]*):(.+)$/.exec(value);
  if (!m) fail("INVALID_URI", 'URI must look like "scheme:rest", for example "myapp://profile?id=101".', "data");
  if (m[1].toLowerCase() === "javascript") fail("INVALID_URI", 'The "javascript:" scheme is not allowed.', "data");
  return textPayload(encodeNonAscii(value));
}
function formatKeyValue(data) {
  missing(data, "key-value");
  if (!isPlainObject(data)) fail("INVALID_DATA", '"key-value" data must be an object.', "data");
  const entries = Object.entries(data);
  if (entries.length === 0) fail("MISSING_DATA", '"key-value" data has no keys.', "data");
  const parts = entries.map(([k, v]) => {
    if (k === "") fail("INVALID_DATA", '"key-value" keys must not be empty.', "data");
    if (!["string", "number", "boolean"].includes(typeof v) || typeof v === "number" && !Number.isFinite(v))
      fail("INVALID_DATA", `"key-value" value for "${k}" must be a string, number or boolean.`, k);
    return `${enc(k)}=${enc(String(v))}`;
  });
  return textPayload(parts.join("&"));
}
function formatCustom(data, serializer) {
  missing(data, "custom");
  if (serializer !== void 0) {
    if (typeof serializer !== "function") fail("INVALID_OPTION", '"serializer" must be a function.', "serializer");
    const out = serializer(data);
    if (typeof out === "string") return out === "" ? fail("MISSING_DATA", "serializer returned an empty string.", "serializer") : textPayload(out);
    if (out instanceof Uint8Array && out.length > 0) return binaryPayload(out);
    return fail("INVALID_DATA", "serializer must return a non-empty string or Uint8Array.", "serializer");
  }
  if (typeof data === "string") return textPayload(data);
  if (data instanceof Uint8Array || data instanceof ArrayBuffer) return binaryPayload(toBytes(data, "custom"));
  return fail("SERIALIZER_REQUIRED", '"custom" accepts strings and binary data. For other values pass a "serializer" function.', "serializer");
}

// src/formatters/communication.ts
var isValidEmail = validateEmail;
var isValidPhone = (value) => cleanPhone(value) !== void 0;
function emails(value, field, required) {
  const list = stringList(value, field, "email").map((a) => a.trim());
  if (required && list.length === 0) fail("MISSING_DATA", '"email" needs "address".', field);
  for (const a of list) if (!validateEmail(a)) fail("INVALID_EMAIL", `"${a}" is not a valid email address.`, field);
  return list;
}
var mailAddress = (a) => enc(a).replace(/%40/g, "@");
function formatEmail(data) {
  const d = requireObject(data, "email");
  const to = emails(d.address, "address", true);
  const cc = emails(d.cc, "cc", false);
  const bcc = emails(d.bcc, "bcc", false);
  const subject = optionalString(d.subject, "subject", "email");
  const body = optionalString(d.body, "body", "email");
  const query = [];
  if (cc.length) query.push(`cc=${cc.map(mailAddress).join(",")}`);
  if (bcc.length) query.push(`bcc=${bcc.map(mailAddress).join(",")}`);
  if (subject) query.push(`subject=${enc(subject)}`);
  if (body) query.push(`body=${enc(crlf(body))}`);
  return textPayload(`mailto:${to.map(mailAddress).join(",")}${query.length ? `?${query.join("&")}` : ""}`);
}
function phoneNumber(value, type) {
  const raw2 = requireString(value, "number", type);
  const cleaned = cleanPhone(raw2);
  if (!cleaned) fail("INVALID_PHONE", `"${raw2}" is not a valid phone number. Use 4 to 15 digits with an optional leading "+".`, "number");
  return cleaned;
}
function formatPhone(data) {
  const d = requireObject(data, "phone");
  return textPayload(`tel:${phoneNumber(d.number, "phone")}`);
}
function formatSms(data) {
  const d = requireObject(data, "sms");
  const number = phoneNumber(d.number, "sms");
  const message = optionalString(d.message, "message", "sms");
  return textPayload(`sms:${number}${message ? `?body=${enc(message)}` : ""}`);
}
function formatWhatsApp(data) {
  const d = requireObject(data, "whatsapp");
  const raw2 = requireString(d.number, "number", "whatsapp");
  const digits = raw2.trim().replace(/^\+/, "").replace(/[\s().-]/g, "");
  if (!/^[1-9]\d{6,14}$/.test(digits))
    fail("INVALID_PHONE", `"${raw2}" is not a valid WhatsApp number. Use the full international number, for example 919876543210.`, "number");
  const message = optionalString(d.message, "message", "whatsapp");
  return textPayload(`https://wa.me/${digits}${message ? `?text=${enc(message)}` : ""}`);
}

// src/formatters/upi.ts
var isValidUpiId = (value) => /^[A-Za-z0-9._-]{2,256}@[A-Za-z][A-Za-z0-9]{1,63}$/.test(value);
var raw = (s) => enc(s).replace(/%40/g, "@");
function formatUpi(data) {
  const d = requireObject(data, "upi");
  const upiId = requireString(d.upiId, "upiId", "upi").trim();
  if (!isValidUpiId(upiId)) fail("INVALID_UPI", `"${upiId}" is not a valid UPI ID. Expected something like name@bank.`, "upiId");
  const name = requireString(d.name, "name", "upi").trim();
  const currency = d.currency === void 0 ? "INR" : d.currency;
  if (currency !== "INR") fail("INVALID_UPI", "UPI supports only the INR currency.", "currency");
  const parts = [`pa=${raw(upiId)}`, `pn=${enc(name)}`];
  if (d.amount !== void 0 && d.amount !== "") {
    if (typeof d.amount !== "string" && typeof d.amount !== "number") fail("INVALID_AMOUNT", "amount must be a number or a numeric string.", "amount");
    const text = String(d.amount).trim();
    if (!/^\d+(\.\d{1,2})?$/.test(text)) fail("INVALID_AMOUNT", 'amount must be a positive number with at most 2 decimals, for example "500.00".', "amount");
    if (Number(text) <= 0) fail("INVALID_AMOUNT", "amount must be greater than zero.", "amount");
    parts.push(`am=${text}`);
  }
  parts.push(`cu=${currency}`);
  const note = optionalString(d.note, "note", "upi");
  if (note) parts.push(`tn=${enc(note)}`);
  const mc = optionalString(d.merchantCode, "merchantCode", "upi");
  if (mc) parts.push(`mc=${enc(mc)}`);
  const tr = optionalString(d.transactionRef, "transactionRef", "upi");
  if (tr) parts.push(`tr=${enc(tr)}`);
  return textPayload(`upi://pay?${parts.join("&")}`);
}

// src/formatters/encrypted.ts
var ENCRYPTED_PREFIX = "QRENC1";
var DEFAULT_ITERATIONS = 6e5;
var MIN_ITERATIONS = 1e5;
var SALT_BYTES = 16;
var IV_BYTES = 12;
function getCrypto(provided) {
  const c = provided ?? globalThis.crypto;
  if (!c || !c.subtle || typeof c.getRandomValues !== "function")
    throw new QREncryptionError(
      "ENCRYPTION_UNAVAILABLE",
      "No Web Crypto implementation found. Browsers, Node 18+ and Next.js have one. On React Native pass a Web Crypto compatible object as data.crypto (for example from react-native-quick-crypto)."
    );
  return c;
}
async function deriveKey(c, secret, salt, iterations, usage) {
  const material = await c.subtle.importKey("raw", utf8Encode(secret), "PBKDF2", false, ["deriveKey"]);
  return c.subtle.deriveKey({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, material, { name: "AES-GCM", length: 256 }, false, [usage]);
}
function validateEncrypted(data) {
  const d = requireObject(data, "encrypted");
  if (typeof d.payload !== "string" || d.payload === "") fail("MISSING_DATA", '"encrypted" needs a non-empty string "payload".', "payload");
  if (typeof d.key !== "string" || d.key === "") fail("MISSING_DATA", '"encrypted" needs "key". Provide your own secret, there is no default.', "key");
  if (d.key.length < 8) fail("INVALID_OPTION", '"key" must be at least 8 characters. Use a long random secret.', "key");
  if (d.algorithm !== void 0 && d.algorithm !== "AES-256-GCM") fail("INVALID_OPTION", 'Only "AES-256-GCM" is supported.', "algorithm");
  const iterations = d.iterations === void 0 ? DEFAULT_ITERATIONS : d.iterations;
  if (typeof iterations !== "number" || !Number.isInteger(iterations) || iterations < MIN_ITERATIONS || iterations > 1e7)
    fail("INVALID_OPTION", `"iterations" must be an integer from ${MIN_ITERATIONS} to 10000000.`, "iterations");
  return { payload: d.payload, key: d.key, iterations };
}
async function formatEncrypted(data) {
  const { payload, key, iterations } = validateEncrypted(data);
  const c = getCrypto(data.crypto);
  try {
    const salt = c.getRandomValues(new Uint8Array(SALT_BYTES));
    const iv = c.getRandomValues(new Uint8Array(IV_BYTES));
    const aesKey = await deriveKey(c, key, salt, iterations, "encrypt");
    const cipher = new Uint8Array(await c.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, utf8Encode(payload)));
    return textPayload(`${ENCRYPTED_PREFIX}.AES-256-GCM.${iterations}.${bytesToBase64Url(concatBytes(salt, iv, cipher))}`);
  } catch (e) {
    if (e instanceof QREncryptionError) throw e;
    throw new QREncryptionError("ENCRYPTION_FAILED", "Encryption failed.");
  }
}
async function decryptQRPayload(encoded, key, options = {}) {
  const parts = typeof encoded === "string" ? encoded.split(".") : [];
  const iterations = Number(parts[2]);
  if (parts.length !== 4 || parts[0] !== ENCRYPTED_PREFIX || parts[1] !== "AES-256-GCM" || !Number.isInteger(iterations) || iterations < MIN_ITERATIONS)
    throw new QREncryptionError("DECRYPTION_FAILED", "Not a valid encrypted QR payload.");
  const c = getCrypto(options.crypto);
  try {
    const raw2 = base64ToBytes(parts[3]);
    const aesKey = await deriveKey(c, key, raw2.slice(0, SALT_BYTES), iterations, "decrypt");
    const plain = await c.subtle.decrypt({ name: "AES-GCM", iv: raw2.slice(SALT_BYTES, SALT_BYTES + IV_BYTES) }, aesKey, raw2.slice(SALT_BYTES + IV_BYTES));
    return utf8Decode(new Uint8Array(plain));
  } catch {
    throw new QREncryptionError("DECRYPTION_FAILED", "Decryption failed. The key is wrong or the data was changed.");
  }
}

// src/formatters/contacts.ts
function phones(value, type) {
  return stringList(value, "phone", type).map((p) => {
    const cleaned = cleanPhone(p);
    if (!cleaned) fail("INVALID_PHONE", `"${p}" is not a valid phone number.`, "phone");
    return cleaned;
  });
}
function emails2(value, type) {
  return stringList(value, "email", type).map((e) => {
    if (!validateEmail(e.trim())) fail("INVALID_EMAIL", `"${e}" is not a valid email address.`, "email");
    return e.trim();
  });
}
function website(value, type) {
  const url = optionalString(value, type === "vcard" ? "website" : "url", type);
  if (url !== void 0 && !isValidUrl(url)) fail("INVALID_URL", `"${url}" is not a valid http(s) URL.`, type === "vcard" ? "website" : "url");
  return url?.trim();
}
var escapeVCard = (s) => s.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
function formatVCard(data) {
  const d = requireObject(data, "vcard");
  const first = optionalString(d.firstName, "firstName", "vcard") ?? "";
  const last = optionalString(d.lastName, "lastName", "vcard") ?? "";
  const org = optionalString(d.organization, "organization", "vcard");
  const fullName = optionalString(d.fullName, "fullName", "vcard") ?? `${first} ${last}`.trim();
  if (!fullName && !org) fail("MISSING_DATA", '"vcard" needs at least firstName, lastName, fullName or organization.', "firstName");
  const version = d.version === void 0 ? "3.0" : d.version;
  if (version !== "3.0" && version !== "4.0") fail("INVALID_DATA", '"vcard" version must be "3.0" or "4.0".', "version");
  const cell = version === "4.0" ? "cell" : "CELL";
  const lines = ["BEGIN:VCARD", `VERSION:${version}`, `N:${escapeVCard(last)};${escapeVCard(first)};;;`, `FN:${escapeVCard(fullName || org)}`];
  if (org) lines.push(`ORG:${escapeVCard(org)}`);
  const title = optionalString(d.title, "title", "vcard");
  if (title) lines.push(`TITLE:${escapeVCard(title)}`);
  for (const p of phones(d.phone, "vcard")) lines.push(`TEL;TYPE=${cell}:${p}`);
  for (const e of emails2(d.email, "vcard")) lines.push(`EMAIL;TYPE=${version === "4.0" ? "work" : "INTERNET"}:${e}`);
  const url = website(d.website, "vcard");
  if (url) lines.push(`URL:${url}`);
  if (d.address !== void 0) {
    const a = requireObject(d.address, "vcard");
    const part = (k) => escapeVCard(optionalString(a[k], `address.${k}`, "vcard") ?? "");
    const adr = [part("street"), part("city"), part("state"), part("postalCode"), part("country")];
    if (adr.some(Boolean)) lines.push(`ADR;TYPE=${version === "4.0" ? "work" : "WORK"}:;;${adr.join(";")}`);
  }
  const note = optionalString(d.note, "note", "vcard");
  if (note) lines.push(`NOTE:${escapeVCard(note)}`);
  lines.push("END:VCARD");
  return textPayload(lines.join("\r\n"));
}
var escapeMe = (s) => s.replace(/([\\,:";])/g, "\\$1");
function formatMeCard(data) {
  const d = requireObject(data, "mecard");
  let name;
  if (typeof d.name === "string" && d.name !== "") name = escapeMe(d.name);
  else if (d.name && typeof d.name === "object") {
    const n = d.name;
    const first = optionalString(n.firstName, "name.firstName", "mecard") ?? "";
    const last = optionalString(n.lastName, "name.lastName", "mecard") ?? "";
    if (!first && !last) fail("MISSING_DATA", '"mecard" name needs firstName or lastName.', "name");
    name = last && first ? `${escapeMe(last)},${escapeMe(first)}` : escapeMe(last || first);
  } else fail("MISSING_DATA", '"mecard" needs "name".', "name");
  let out = `MECARD:N:${name};`;
  for (const p of phones(d.phone, "mecard")) out += `TEL:${p};`;
  for (const e of emails2(d.email, "mecard")) out += `EMAIL:${escapeMe(e)};`;
  const url = website(d.url, "mecard");
  if (url) out += `URL:${escapeMe(url)};`;
  const address = optionalString(d.address, "address", "mecard");
  if (address) out += `ADR:${escapeMe(address)};`;
  const nickname = optionalString(d.nickname, "nickname", "mecard");
  if (nickname) out += `NICKNAME:${escapeMe(nickname)};`;
  const birthday = optionalString(d.birthday, "birthday", "mecard");
  if (birthday) {
    const compact = birthday.replace(/-/g, "");
    if (!/^\d{8}$/.test(compact)) fail("INVALID_DATE", "MeCard birthday must be YYYYMMDD or YYYY-MM-DD.", "birthday");
    out += `BDAY:${compact};`;
  }
  const note = optionalString(d.note, "note", "mecard");
  if (note) out += `NOTE:${escapeMe(note)};`;
  return textPayload(`${out};`);
}

// src/formatters/location.ts
function formatLocation(data) {
  const d = requireObject(data, "location");
  const [lat, lon] = checkCoordinates(d.latitude, d.longitude);
  let out = `geo:${formatCoordinate(lat)},${formatCoordinate(lon)}`;
  if (d.altitude !== void 0) {
    if (typeof d.altitude !== "number" || !Number.isFinite(d.altitude)) fail("INVALID_COORDINATES", "altitude must be a finite number.", "altitude");
    out += `,${formatCoordinate(d.altitude)}`;
  }
  if (d.uncertainty !== void 0) {
    if (typeof d.uncertainty !== "number" || !Number.isFinite(d.uncertainty) || d.uncertainty < 0) fail("INVALID_COORDINATES", "uncertainty must be a number of metres, 0 or more.", "uncertainty");
    out += `?u=${formatCoordinate(d.uncertainty)}`;
  }
  return textPayload(out);
}
function formatGoogleMaps(data) {
  const d = requireObject(data, "google-maps");
  const [lat, lon] = checkCoordinates(d.latitude, d.longitude);
  const label = optionalString(d.label, "label", "google-maps");
  const coords = `${formatCoordinate(lat)},${formatCoordinate(lon)}`;
  return textPayload(label ? `https://www.google.com/maps?q=${coords}(${enc(label)})` : `https://www.google.com/maps/search/?api=1&query=${coords}`);
}

// src/formatters/wifi.ts
var escapeWifi = (s) => s.replace(/([\\,:";])/g, "\\$1");
function formatWifi(data) {
  const d = requireObject(data, "wifi");
  const ssid = requireString(d.ssid, "ssid", "wifi");
  if (utf8Encode(ssid).length > 32) fail("INVALID_WIFI", "Wi-Fi SSID can be at most 32 bytes.", "ssid");
  const security = d.security === void 0 ? "WPA" : d.security;
  if (typeof security !== "string" || !["WPA", "WPA2", "WPA3", "WEP", "nopass", "open", "none"].includes(security))
    fail("INVALID_WIFI", 'Wi-Fi "security" must be WPA, WPA2, WPA3, WEP, nopass, open or none.', "security");
  const open = security === "nopass" || security === "open" || security === "none";
  const password = optionalString(d.password, "password", "wifi");
  if (d.hidden !== void 0 && typeof d.hidden !== "boolean") fail("INVALID_WIFI", 'Wi-Fi "hidden" must be true or false.', "hidden");
  if (open && password) fail("INVALID_WIFI", 'An open network cannot have a password. Remove "password" or choose WPA / WEP.', "password");
  if (!open) {
    if (!password) fail("INVALID_WIFI", `Wi-Fi security "${security}" needs a password.`, "password");
    if (security !== "WEP" && (password.length < 8 || password.length > 63) && !/^[0-9a-fA-F]{64}$/.test(password))
      fail("INVALID_WIFI", "A WPA password must be 8 to 63 characters (or 64 hex digits).", "password");
  }
  const type = open ? "nopass" : security === "WPA3" ? "SAE" : security === "WEP" ? "WEP" : "WPA";
  let out = `WIFI:T:${type};S:${escapeWifi(ssid)};`;
  if (!open) out += `P:${escapeWifi(password)};`;
  if (d.hidden === true) out += "H:true;";
  return textPayload(`${out};`);
}

// src/formatters/calendar.ts
var pad = (n, w = 2) => String(n).padStart(w, "0");
var formatUtc = (ms) => {
  const d = new Date(ms);
  return `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
};
var DATE_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/;
function parseDate(value, field, timezone, forceDateOnly) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) fail("INVALID_DATE", `"${field}" is an invalid Date.`, field);
    return forceDateOnly ? { ms: Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()), kind: "date", text: `${pad(value.getUTCFullYear(), 4)}${pad(value.getUTCMonth() + 1)}${pad(value.getUTCDate())}` } : { ms: value.getTime(), kind: "utc", text: formatUtc(value.getTime()) };
  }
  if (typeof value !== "string") fail("INVALID_DATE", `"${field}" must be an ISO date string or a Date.`, field);
  const m = DATE_RE.exec(value.trim());
  if (!m) fail("INVALID_DATE", `"${field}" ("${value}") is not a valid ISO date like 2027-01-15T10:00:00.`, field);
  const [y, mo, d, hh, mm, ss] = [m[1], m[2], m[3], m[4] ?? "0", m[5] ?? "0", m[6] ?? "0"].map(Number);
  const base = Date.UTC(y, mo - 1, d, hh, mm, ss);
  const check = new Date(base);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d || hh > 23 || mm > 59 || ss > 59)
    fail("INVALID_DATE", `"${field}" ("${value}") is not a real calendar date.`, field);
  if (m[4] === void 0 || forceDateOnly) return { ms: Date.UTC(y, mo - 1, d), kind: "date", text: `${pad(y, 4)}${pad(mo)}${pad(d)}` };
  const local = `${pad(y, 4)}${pad(mo)}${pad(d)}T${pad(hh)}${pad(mm)}${pad(ss)}`;
  const zone = m[7];
  if (zone === void 0) return timezone ? { ms: base, kind: "tz", text: local } : { ms: base, kind: "floating", text: local };
  if (zone === "Z") return { ms: base, kind: "utc", text: `${local}Z` };
  const sign = zone[0] === "-" ? -1 : 1;
  const digits = zone.slice(1).replace(":", "");
  const offsetMin = sign * (Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2)));
  const ms = base - offsetMin * 6e4;
  return { ms, kind: "utc", text: formatUtc(ms) };
}
function checkTimezone(tz) {
  if (!/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)*$/.test(tz)) fail("INVALID_DATE", `"${tz}" is not a valid IANA time zone.`, "timezone");
  try {
    if (typeof Intl !== "undefined" && typeof Intl.DateTimeFormat === "function") new Intl.DateTimeFormat("en", { timeZone: tz });
  } catch {
    fail("INVALID_DATE", `"${tz}" is not a known IANA time zone.`, "timezone");
  }
}
var escapeText = (s) => s.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
function fold(line) {
  if (utf8Encode(line).length <= 75) return line;
  const parts = [];
  let current = "";
  let size2 = 0;
  let limit = 75;
  for (const ch of line) {
    const n = utf8Encode(ch).length;
    if (size2 + n > limit) {
      parts.push(current);
      current = "";
      size2 = 0;
      limit = 74;
    }
    current += ch;
    size2 += n;
  }
  parts.push(current);
  return parts.join("\r\n ");
}
function hash(text) {
  let h = 2166136261;
  for (const b of utf8Encode(text)) {
    h ^= b;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
function formatCalendar(data) {
  const d = requireObject(data, "calendar");
  const title = requireString(d.title, "title", "calendar");
  const timezone = optionalString(d.timezone, "timezone", "calendar");
  if (timezone) checkTimezone(timezone);
  if (d.start === void 0 || d.start === null) fail("MISSING_DATA", '"calendar" needs "start".', "start");
  if (d.allDay !== void 0 && typeof d.allDay !== "boolean") fail("INVALID_DATA", '"allDay" must be true or false.', "allDay");
  const allDay = d.allDay === true;
  const start = parseDate(d.start, "start", timezone, allDay);
  const allDayEvent = start.kind === "date";
  let end;
  if (d.end === void 0 || d.end === null) {
    const ms = start.ms + (allDayEvent ? 864e5 : 36e5);
    end = allDayEvent ? { ms, kind: "date", text: formatUtc(ms).slice(0, 8) } : start.kind === "utc" ? { ms, kind: "utc", text: formatUtc(ms) } : { ms, kind: start.kind, text: formatUtc(ms).slice(0, 15) };
  } else {
    end = parseDate(d.end, "end", timezone, allDayEvent);
    if (end.kind !== start.kind) fail("INVALID_DATE", '"start" and "end" must use the same style (both date-only, both with an offset, or both without).', "end");
    if (end.ms <= start.ms) fail("INVALID_DATE", '"end" must be after "start".', "end");
  }
  const prop = (name, p) => p.kind === "date" ? `${name};VALUE=DATE:${p.text}` : p.kind === "tz" ? `${name};TZID=${timezone}:${p.text}` : `${name}:${p.text}`;
  const url = optionalString(d.url, "url", "calendar");
  if (url !== void 0 && !isValidUrl(url)) fail("INVALID_URL", `"${url}" is not a valid http(s) URL.`, "url");
  const location = optionalString(d.location, "location", "calendar");
  const description = optionalString(d.description, "description", "calendar");
  const uid = optionalString(d.uid, "uid", "calendar") ?? `${hash(`${title}|${start.text}|${end.text}|${location ?? ""}`)}@universal-qr-generator`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//universal-qr-generator//EN",
    "BEGIN:VEVENT",
    `UID:${escapeText(uid)}`,
    `DTSTAMP:${formatUtc(Date.now())}`,
    prop("DTSTART", start),
    prop("DTEND", end),
    `SUMMARY:${escapeText(title)}`
  ];
  if (location) lines.push(`LOCATION:${escapeText(location)}`);
  if (description) lines.push(`DESCRIPTION:${escapeText(description)}`);
  if (url) lines.push(`URL:${url}`);
  lines.push("END:VEVENT", "END:VCALENDAR");
  return textPayload(lines.map(fold).join("\r\n"));
}

// src/core/registry.ts
var QR_TYPES = [
  "text",
  "url",
  "object",
  "array",
  "number",
  "boolean",
  "json",
  "xml",
  "csv",
  "base64",
  "binary",
  "email",
  "phone",
  "sms",
  "whatsapp",
  "wifi",
  "vcard",
  "mecard",
  "location",
  "google-maps",
  "upi",
  "calendar",
  "custom-uri",
  "key-value",
  "encrypted",
  "custom"
];
var registry = /* @__PURE__ */ new Map([
  ["text", { format: formatText }],
  ["url", { format: formatUrl }],
  ["object", { format: formatObject }],
  ["array", { format: formatArray }],
  ["number", { format: formatNumber }],
  ["boolean", { format: formatBoolean }],
  ["json", { format: formatJson }],
  ["xml", { format: formatXml }],
  ["csv", { format: formatCsv }],
  ["base64", { format: formatBase64 }],
  ["binary", { format: formatBinary }],
  ["email", { format: formatEmail }],
  ["phone", { format: formatPhone }],
  ["sms", { format: formatSms }],
  ["whatsapp", { format: formatWhatsApp }],
  ["wifi", { format: formatWifi }],
  ["vcard", { format: formatVCard }],
  ["mecard", { format: formatMeCard }],
  ["location", { format: formatLocation }],
  ["google-maps", { format: formatGoogleMaps }],
  ["upi", { format: formatUpi }],
  ["calendar", { format: formatCalendar }],
  ["custom-uri", { format: formatCustomUri }],
  ["key-value", { format: formatKeyValue }],
  ["encrypted", { format: formatEncrypted, validate: (d) => void validateEncrypted(d) }],
  ["custom", { format: (data, input) => formatCustom(data, input.serializer) }]
]);
function getSupportedTypes() {
  return [...registry.keys()];
}
function getFormatter(type) {
  const entry = typeof type === "string" ? registry.get(type) : void 0;
  if (!entry) {
    fail("UNSUPPORTED_TYPE", `Unsupported QR type "${String(type)}". Supported types: ${getSupportedTypes().join(", ")}.`, "type");
  }
  return entry;
}
function registerQRType(type, entry) {
  if (typeof type !== "string" || !/^[a-z][a-z0-9-]*$/.test(type)) fail("INVALID_OPTION", "Type names must be lowercase letters, digits and dashes.", "type");
  if (registry.has(type)) fail("INVALID_OPTION", `Type "${type}" is already registered.`, "type");
  registry.set(type, entry);
}

// src/renderers/png.ts
function pngLayout(model) {
  const { width, height } = model.options;
  const moduleSize = Math.floor(Math.min(width, height) / model.total);
  if (moduleSize < 1)
    throw new QRRenderError("INVALID_DIMENSIONS", `Output ${width}x${height} is too small for this QR code. It needs at least ${model.total}px (${model.count} modules plus quiet zone), or use the svg format.`);
  const qrPixels = moduleSize * model.total;
  return { moduleSize, qrPixels, offsetX: Math.floor((width - qrPixels) / 2), offsetY: Math.floor((height - qrPixels) / 2) };
}
var CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes) {
  let c = 4294967295;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ c >>> 8;
  return (c ^ 4294967295) >>> 0;
}
function adler32(bytes) {
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]) % 65521;
    b = (b + a) % 65521;
  }
  return (b << 16 | a) >>> 0;
}
var u32 = (n) => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
function chunk(type, data) {
  const out = new Uint8Array(12 + data.length);
  out.set(u32(data.length), 0);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  out.set(u32(crc32(out.subarray(4, 8 + data.length))), 8 + data.length);
  return out;
}
function zlibStored(raw2) {
  const blocks = Math.max(1, Math.ceil(raw2.length / 65535));
  const out = new Uint8Array(2 + raw2.length + blocks * 5 + 4);
  out[0] = 120;
  out[1] = 1;
  let o = 2;
  for (let i = 0; i < blocks; i++) {
    const start = i * 65535;
    const len = Math.min(65535, raw2.length - start);
    out[o++] = i === blocks - 1 ? 1 : 0;
    out[o++] = len & 255;
    out[o++] = len >> 8;
    out[o++] = ~len & 255;
    out[o++] = ~len >> 8 & 255;
    out.set(raw2.subarray(start, start + len), o);
    o += len;
  }
  out.set(u32(adler32(raw2)), o);
  return out;
}
function renderPng(model) {
  const { width, height, fg, bg } = model.options;
  const { moduleSize, offsetX, offsetY } = pngLayout(model);
  const { count, margin, modules } = model;
  const rowBytes = Math.ceil(width / 8);
  const raw2 = new Uint8Array(height * (1 + rowBytes));
  const qrTop = offsetY + margin * moduleSize;
  const qrLeft = offsetX + margin * moduleSize;
  const rowBits = new Uint8Array(rowBytes);
  for (let r = 0; r < count; r++) {
    rowBits.fill(0);
    for (let c = 0; c < count; c++) {
      if (!modules[r * count + c]) continue;
      const x0 = qrLeft + c * moduleSize;
      for (let x = x0; x < x0 + moduleSize; x++) rowBits[x >> 3] |= 128 >> (x & 7);
    }
    for (let py = 0; py < moduleSize; py++) {
      const y = qrTop + r * moduleSize + py;
      raw2.set(rowBits, y * (1 + rowBytes) + 1);
    }
  }
  const header = new Uint8Array([...u32(width), ...u32(height), 1, 3, 0, 0, 0]);
  const palette = (c) => [c.r, c.g, c.b];
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("PLTE", new Uint8Array([...palette(bg), ...palette(fg)]))
  ];
  if (bg.a < 255 || fg.a < 255) parts.push(chunk("tRNS", new Uint8Array([bg.a, fg.a])));
  parts.push(chunk("IDAT", zlibStored(raw2)), chunk("IEND", new Uint8Array(0)));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

// src/renderers/svg.ts
var num = (n) => String(Math.round(n * 1e3) / 1e3);
var escapeXml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
function modelToPath(model) {
  const { count, margin, modules } = model;
  let d = "";
  for (let r = 0; r < count; r++) {
    let c = 0;
    while (c < count) {
      if (!modules[r * count + c]) {
        c++;
        continue;
      }
      const start = c;
      while (c < count && modules[r * count + c]) c++;
      d += `M${margin + start} ${margin + r}h${c - start}v1h-${c - start}z`;
    }
  }
  return d;
}
var opacityOf = (c) => Math.round(c.a / 255 * 1e3) / 1e3;
function renderSvg(model) {
  const { options, total, logo } = model;
  const { width, height, fg, bg } = options;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR code">`;
  if (bg.a > 0) svg += `<rect width="${total}" height="${total}" fill="${rgbHex(bg)}"${bg.a < 255 ? ` fill-opacity="${opacityOf(bg)}"` : ""}/>`;
  svg += `<path fill="${rgbHex(fg)}" d="${modelToPath(model)}"/>`;
  if (logo) {
    if (logo.config.backgroundColor)
      svg += `<rect x="${num(logo.pad.x)}" y="${num(logo.pad.y)}" width="${num(logo.pad.w)}" height="${num(logo.pad.h)}" fill="${logo.config.backgroundColor.hex}"${logo.config.backgroundColor.rgba.a < 255 ? ` fill-opacity="${opacityOf(logo.config.backgroundColor.rgba)}"` : ""}/>`;
    const src = escapeXml(logo.config.src);
    svg += `<image x="${num(logo.box.x)}" y="${num(logo.box.y)}" width="${num(logo.box.w)}" height="${num(logo.box.h)}" href="${src}" xlink:href="${src}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  return `${svg}</svg>`;
}

// src/renderers/base64.ts
var PNG_MIME = "image/png";
var SVG_MIME = "image/svg+xml";
var pngToBase64 = (png) => bytesToBase64(png);
var pngToDataUrl = (png) => `data:${PNG_MIME};base64,${bytesToBase64(png)}`;

// src/validation/input.ts
function checkInput(input) {
  if (typeof input !== "object" || input === null || Array.isArray(input)) fail("INVALID_DATA", "generateQR expects an object like { type, data, options }.", "input");
  const candidate = input;
  if (candidate.type === void 0 || candidate.type === null) fail("MISSING_DATA", 'Missing "type". Call getSupportedTypes() to see the options.', "type");
  const entry = getFormatter(candidate.type);
  if (candidate.data === void 0 || candidate.data === null) fail("MISSING_DATA", `Missing "data" for type "${String(candidate.type)}".`, "data");
  return { input, entry };
}

// src/core/generateQR.ts
var encodedText = (payload) => payload.kind === "text" ? payload.text : bytesToBase64(payload.bytes);
function toResult(type, payload, model) {
  const { format, width, height, errorCorrectionLevel } = model.options;
  const base = {
    success: true,
    type,
    format,
    encodedData: encodedText(payload),
    metadata: {
      width,
      height,
      errorCorrectionLevel,
      version: model.version,
      moduleCount: model.count,
      payloadBytes: model.payloadBytes,
      payloadEncoding: model.payloadEncoding
    }
  };
  try {
    if (format === "svg") return { ...base, data: renderSvg(model), mimeType: SVG_MIME };
    if (model.logo) {
      throw new QRValidationError(
        "LOGO_UNSUPPORTED",
        `Logos are drawn in the "svg" format and in the QRCode components. The "${format}" format cannot embed an image without a canvas, so use format "svg" or the <QRCode> component.`,
        "logo"
      );
    }
    const png = renderPng(model);
    if (format === "base64") return { ...base, data: pngToBase64(png), mimeType: PNG_MIME };
    if (format === "dataurl") return { ...base, data: pngToDataUrl(png), mimeType: PNG_MIME };
    return { ...base, data: pngToDataUrl(png), mimeType: PNG_MIME, bytes: png };
  } catch (e) {
    if (e instanceof QRError) throw e;
    throw new QRError("RENDER_FAILED", "Rendering the QR code failed.");
  }
}
function formatInputSync(input) {
  const checked = checkInput(input);
  const payload = checked.entry.format(checked.input.data, checked.input);
  if (payload instanceof Promise) {
    payload.catch(() => void 0);
    fail("SYNC_NOT_SUPPORTED", `Type "${checked.input.type}" needs async work. Use generateQR() with await.`, "type");
  }
  return { input: checked.input, payload };
}
async function formatInput(input) {
  const checked = checkInput(input);
  const payload = await checked.entry.format(checked.input.data, checked.input);
  return { input: checked.input, payload };
}
function generateQRSync(input) {
  const { input: checked, payload } = formatInputSync(input);
  return toResult(checked.type, payload, buildModel(payload, resolveOptions(checked.options)));
}
async function generateQR(input) {
  const { input: checked, payload } = await formatInput(input);
  return toResult(checked.type, payload, buildModel(payload, resolveOptions(checked.options)));
}
var withFormat = (input, format) => ({ ...input, options: { ...input.options, format } });
async function generateQRBase64(input) {
  return (await generateQR(withFormat(input, "base64"))).data;
}
async function generateQRSVG(input) {
  return (await generateQR(withFormat(input, "svg"))).data;
}
async function generateQRDataURL(input) {
  if (input.options?.format === "svg") {
    const svg = await generateQR(input);
    return `data:${SVG_MIME};base64,${bytesToBase64(payloadToBytes({ kind: "text", text: svg.data }))}`;
  }
  return (await generateQR(withFormat(input, "dataurl"))).data;
}
function validateQRData(input, options) {
  try {
    const checked = checkInput(input);
    const data = checked.input.data;
    const opts = resolveOptions(options ?? checked.input.options);
    if (checked.entry.validate) {
      checked.entry.validate(data, checked.input);
      return { valid: true, type: checked.input.type, encodedData: "" };
    }
    const payload = checked.entry.format(data, checked.input);
    buildModel(payload, opts);
    return { valid: true, type: checked.input.type, encodedData: encodedText(payload) };
  } catch (e) {
    return { valid: false, error: e instanceof QRError ? e : new QRError("INVALID_DATA", e instanceof Error ? e.message : "Invalid input.") };
  }
}

exports.MAX_BYTES = MAX_BYTES;
exports.QRCapacityError = QRCapacityError;
exports.QREncryptionError = QREncryptionError;
exports.QRError = QRError;
exports.QRRenderError = QRRenderError;
exports.QRValidationError = QRValidationError;
exports.QR_TYPES = QR_TYPES;
exports.binaryPayload = binaryPayload;
exports.buildModel = buildModel;
exports.decryptQRPayload = decryptQRPayload;
exports.formatInput = formatInput;
exports.formatInputSync = formatInputSync;
exports.generateQR = generateQR;
exports.generateQRBase64 = generateQRBase64;
exports.generateQRDataURL = generateQRDataURL;
exports.generateQRSVG = generateQRSVG;
exports.generateQRSync = generateQRSync;
exports.getSupportedTypes = getSupportedTypes;
exports.isValidEmail = isValidEmail;
exports.isValidHexColor = isValidHexColor;
exports.isValidPhone = isValidPhone;
exports.isValidUpiId = isValidUpiId;
exports.isValidUrl = isValidUrl;
exports.modelToPath = modelToPath;
exports.opacityOf = opacityOf;
exports.pngLayout = pngLayout;
exports.pngToDataUrl = pngToDataUrl;
exports.registerQRType = registerQRType;
exports.renderPng = renderPng;
exports.resolveOptions = resolveOptions;
exports.rgbHex = rgbHex;
exports.textPayload = textPayload;
exports.validateQRData = validateQRData;
//# sourceMappingURL=chunk-PIM6FFP6.cjs.map
//# sourceMappingURL=chunk-PIM6FFP6.cjs.map