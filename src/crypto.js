// Cripto del portal TeleLatino, port byte-idéntico de oleada/crypto.py.
// Puro JS (sin Buffer ni node:crypto) para correr también en QuickJS.
import { x25519 as x25519Curve } from "@noble/curves/ed25519.js";
import { md5 as md5Hash } from "@noble/hashes/legacy.js";
import { cbc, ecb } from "@noble/ciphers/aes.js";
import { needConsts } from "./consts.js";

// QuickJS (el runtime de Kino) NO trae TextEncoder/TextDecoder: utf8 a mano.
export function utf8Encode(str) {
  const s = String(str == null ? "" : str);
  const out = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      const c2 = s.charCodeAt(i + 1);
      if (c2 >= 0xdc00 && c2 <= 0xdfff) {
        c = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        i++;
        out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      } else out.push(0xef, 0xbf, 0xbd);
    } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
  }
  return new Uint8Array(out);
}

export function utf8Decode(bytes) {
  const b = bytes || [];
  let s = "";
  let i = 0;
  while (i < b.length) {
    const c = b[i++];
    if (c < 0x80) s += String.fromCharCode(c);
    else if (c >= 0xc0 && c < 0xe0) s += String.fromCharCode(((c & 0x1f) << 6) | (b[i++] & 0x3f));
    else if (c >= 0xe0 && c < 0xf0)
      s += String.fromCharCode(((c & 0x0f) << 12) | ((b[i++] & 0x3f) << 6) | (b[i++] & 0x3f));
    else if (c >= 0xf0) {
      const cp = ((c & 0x07) << 18) | ((b[i++] & 0x3f) << 12) | ((b[i++] & 0x3f) << 6) | (b[i++] & 0x3f);
      const u = cp - 0x10000;
      s += String.fromCharCode(0xd800 + (u >> 10), 0xdc00 + (u & 0x3ff));
    } else s += "�";
  }
  return s;
}

const utf8 = utf8Encode;

export function hexToBytes(hex) {
  if (hex.length % 2 !== 0) throw new Error("hex: longitud impar");
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    const v = parseInt(hex.substr(i * 2, 2), 16);
    if (Number.isNaN(v)) throw new Error("hex: carácter inválido");
    out[i] = v;
  }
  return out;
}

export function bytesToHex(b) {
  let s = "";
  for (let i = 0; i < b.length; i++) s += b[i].toString(16).padStart(2, "0");
  return s;
}

const COOKIE_S_MAGIC = new Uint8Array([0x6f, 0x31]);

export function md5(bytes) {
  return md5Hash(bytes);
}

export function md5Hex(input) {
  const b = typeof input === "string" ? utf8(input) : input;
  return bytesToHex(md5Hash(b));
}

export function x25519Base(scalar) {
  return x25519Curve.getPublicKey(scalar);
}

export function x25519(scalar, point) {
  return x25519Curve.getSharedSecret(scalar, point);
}

export function field164(scalar) {
  return x25519Base(scalar);
}

function concat(...arrs) {
  let n = 0;
  for (const a of arrs) n += a.length;
  const out = new Uint8Array(n);
  let o = 0;
  for (const a of arrs) {
    out.set(a, o);
    o += a.length;
  }
  return out;
}

// key_d = MD5( X25519(scalar, EDC005) || EDC005 || field164 )
export function deriveKeyD(scalar) {
  const EDC005 = hexToBytes(needConsts().edc005);
  const shared = x25519(scalar, EDC005);
  return md5Hash(concat(shared, EDC005, x25519Base(scalar)));
}

// ── custom base64 (6 bits por carácter, sin padding, alfabeto permutado) ──
let _rev = null;
let _revFor = "";
function rev() {
  const A = needConsts().b64;
  if (_revFor !== A) {
    _rev = {};
    for (let i = 0; i < A.length; i++) _rev[A[i]] = i;
    _revFor = A;
  }
  return _rev;
}

export function customB64Encode(bytes) {
  const B64_ALPHABET = needConsts().b64;
  let out = "";
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out +=
      B64_ALPHABET[(n >> 18) & 63] +
      B64_ALPHABET[(n >> 12) & 63] +
      B64_ALPHABET[(n >> 6) & 63] +
      B64_ALPHABET[n & 63];
  }
  const rem = bytes.length - i;
  if (rem === 1) {
    const n = bytes[i] << 16;
    out += B64_ALPHABET[(n >> 18) & 63] + B64_ALPHABET[(n >> 12) & 63];
  } else if (rem === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
    out +=
      B64_ALPHABET[(n >> 18) & 63] +
      B64_ALPHABET[(n >> 12) & 63] +
      B64_ALPHABET[(n >> 6) & 63];
  }
  return out;
}

export function customB64Decode(str) {
  let s = str;
  while (s.length > 0 && s[s.length - 1] === "=") s = s.slice(0, -1);
  if (s.length % 4 === 1) throw new Error("custom_b64: longitud inválida");
  const REV = rev();
  const out = new Uint8Array(Math.floor((s.length * 6) / 8));
  let acc = 0;
  let bits = 0;
  let o = 0;
  for (let i = 0; i < s.length; i++) {
    const v = REV[s[i]];
    if (v === undefined) throw new Error("custom_b64: carácter fuera de alfabeto");
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[o++] = (acc >> bits) & 0xff;
      acc &= (1 << bits) - 1;
    }
  }
  return out;
}

// AES-128-CBC key=iv=keyD, PKCS7 (default de noble), luego custom b64.
function contentEncryptJs(plain, keyD) {
  return customB64Encode(cbc(keyD, keyD).encrypt(plain));
}

// ── ruta nativa (kino.crypto, síncrona): evita AES/base64 en JS puro, lento en QuickJS ARMv7 ──
// customB64 = base64 estándar con alfabeto permutado y sin padding: se traduce por carácter (A[i] <-> STD[i]).
// Tablas por código de carácter y salida en un Uint8Array: lineal. (Armar el string con `out += c` es cuadrático en el QuickJS de
// Kino: 1,6 s para una respuesta de 61 KB en el TV.)
let _mapFor = "";
let _toStd = null;
let _toCustom = null;
function maps() {
  const A = needConsts().b64;
  if (_mapFor !== A) {
    _toStd = new Int16Array(128).fill(-1);
    _toCustom = new Int16Array(128).fill(-1);
    for (let i = 0; i < 64; i++) {
      _toStd[A.charCodeAt(i)] = STD_B64.charCodeAt(i);
      _toCustom[STD_B64.charCodeAt(i)] = A.charCodeAt(i);
    }
    _mapFor = A;
  }
}
function codesToString(u8) {
  let out = "";
  for (let i = 0; i < u8.length; i += 8192) out += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
  return out;
}
function translate(str, n, table, padTo4) {
  const pad = padTo4 ? (4 - (n % 4)) % 4 : 0;
  const out = new Uint8Array(n + pad);
  for (let i = 0; i < n; i++) {
    const c = str.charCodeAt(i);
    const v = c < 128 ? table[c] : -1;
    if (v < 0) throw new Error("custom_b64: carácter fuera de alfabeto");
    out[i] = v;
  }
  out.fill(61, n); // "="
  return codesToString(out);
}
function customToStd(str) {
  let n = str.length;
  while (n > 0 && str.charCodeAt(n - 1) === 61) n--;
  if (n % 4 === 1) throw new Error("custom_b64: longitud inválida");
  maps();
  return translate(str, n, _toStd, true);
}
function stdToCustom(b64) {
  let n = b64.length;
  while (n > 0 && b64.charCodeAt(n - 1) === 61) n--;
  maps();
  return translate(b64, n, _toCustom, false);
}
function nativeFn(name) {
  const c = globalThis.kino && globalThis.kino.crypto;
  return c && typeof c[name] === "function" ? c : null;
}
const AES = "aes-128-cbc";
// Descifra con kino.crypto; devuelve el string en outputEncoding, o null si no hay nativo o falla (el llamador cae a JS).
export function contentDecryptNative(blob, keyD, outputEncoding) {
  const c = nativeFn("decrypt");
  if (!c) return null;
  try {
    const k = bytesToHex(keyD);
    const r = c.decrypt(AES, { key: k, keyEncoding: "hex", iv: k, ivEncoding: "hex", data: customToStd(blob), inputEncoding: "base64", outputEncoding });
    return typeof r === "string" ? r : null;
  } catch (_) {
    return null;
  }
}

export function contentEncrypt(plain, keyD) {
  const c = nativeFn("encrypt");
  if (c) {
    try {
      const k = bytesToHex(keyD);
      const r = c.encrypt(AES, { key: k, keyEncoding: "hex", iv: k, ivEncoding: "hex", data: stdB64Encode(plain), inputEncoding: "base64", outputEncoding: "base64" });
      if (typeof r === "string") return stdToCustom(r);
    } catch (_) {
      // cae a JS
    }
  }
  return contentEncryptJs(plain, keyD);
}

// base64 ESTÁNDAR (alfabeto normal + padding). Distinto del customB64 (alfabeto permutado).
const STD_B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
export function stdB64Encode(bytes) {
  let out = "";
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out += STD_B64[(n >> 18) & 63] + STD_B64[(n >> 12) & 63] + STD_B64[(n >> 6) & 63] + STD_B64[n & 63];
  }
  const rem = bytes.length - i;
  if (rem === 1) {
    const n = bytes[i] << 16;
    out += STD_B64[(n >> 18) & 63] + STD_B64[(n >> 12) & 63] + "==";
  } else if (rem === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
    out += STD_B64[(n >> 18) & 63] + STD_B64[(n >> 12) & 63] + STD_B64[(n >> 6) & 63] + "=";
  }
  return out;
}

// pwd de v2/bindEmail = md5(pwd+salt) + Base64(AES-128-ECB-PKCS7(pwd, key)); key = primeros 16 del salt.
// Reverseado de nb.j.e (nb.j.c + nb.a.a), verificado byte a byte contra captura viva.
export function bindPassword(pwd, salt) {
  const md5 = md5Hex(pwd + salt);
  const key = utf8(salt).slice(0, 16);
  return md5 + stdB64Encode(ecb(key).encrypt(utf8(pwd)));
}

export function contentDecrypt(blob, keyD) {
  const hex = contentDecryptNative(blob, keyD, "hex");
  return hex !== null ? hexToBytes(hex) : cbc(keyD, keyD).decrypt(customB64Decode(blob));
}

export function mintCookieS(f164) {
  return customB64Encode(concat(COOKIE_S_MAGIC, f164));
}

export function mintCookieD(scalar) {
  return contentEncrypt(utf8(needConsts().cookieHeaders), deriveKeyD(scalar));
}

export function randomScalar() {
  const k = globalThis.kino;
  // Kino: randomBytes devuelve un string hex (no bytes).
  if (k && k.crypto && typeof k.crypto.randomBytes === "function") {
    return hexToBytes(k.crypto.randomBytes(32));
  }
  // Solo Node/tests (QuickJS no tiene globalThis.crypto).
  const out = new Uint8Array(32);
  globalThis.crypto.getRandomValues(out);
  return out;
}
