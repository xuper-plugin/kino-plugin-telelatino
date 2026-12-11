import { test } from "node:test";
import assert from "node:assert/strict";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import { withConsts } from "./helpers/consts.js";
import { hexToBytes, contentEncrypt, contentDecrypt, customB64Encode, utf8Encode } from "../src/crypto.js";
import { decodeResponse, PortalError } from "../src/portal.js";
import { needConsts } from "../src/consts.js";

const KEYD = hexToBytes("5d4c397dddc4859f933d18b6b1cb7b01");
const cryptoErr = (m) => Object.assign(new Error(m), { code: "crypto_error" });

// Mock fiel a la doc: encodings, PKCS7, errores con code "crypto_error".
const calls = { decrypt: 0, encrypt: 0, gunzip: 0 };
function mock(extra = {}) {
  const buf = (s, e) => Buffer.from(s, e || "utf8");
  return {
    decrypt(alg, o) {
      calls.decrypt++;
      if (alg !== "aes-128-cbc") throw cryptoErr("alg");
      try {
        const d = createDecipheriv(alg, buf(o.key, o.keyEncoding), buf(o.iv, o.ivEncoding));
        const out = Buffer.concat([d.update(buf(o.data, o.inputEncoding || "base64")), d.final()]);
        return out.toString(o.outputEncoding || "utf8");
      } catch (e) {
        throw cryptoErr(e.message);
      }
    },
    encrypt(alg, o) {
      calls.encrypt++;
      if (alg !== "aes-128-cbc") throw cryptoErr("alg");
      try {
        const c = createCipheriv(alg, buf(o.key, o.keyEncoding), buf(o.iv, o.ivEncoding));
        const out = Buffer.concat([c.update(buf(o.data, o.inputEncoding || "utf8")), c.final()]);
        return out.toString(o.outputEncoding || "base64");
      } catch (e) {
        throw cryptoErr(e.message);
      }
    },
    gunzip(b64) {
      calls.gunzip++;
      try {
        return gunzipSync(Buffer.from(b64, "base64")).toString("utf8");
      } catch (e) {
        throw cryptoErr(e.message);
      }
    },
    ...extra,
  };
}
// withConsts mete su propio crypto.decrypt (solo para el blob de constantes, key = marcador secret).
const base = withConsts({});
const constsDecrypt = base.crypto.decrypt;
const withNative = (fn, extra) => {
  const m = mock(extra);
  const dec = m.decrypt;
  m.decrypt = (alg, o) => (o.key && typeof o.key === "object" ? constsDecrypt(alg, o) : dec(alg, o));
  globalThis.kino = { ...base, crypto: m };
  try { return fn(); } finally { globalThis.kino = pure; }
};
// JS puro: sin crypto.decrypt/encrypt (las constantes ya están cacheadas por el primer uso).
const pure = { ...base, crypto: {} };
const js = (fn) => { globalThis.kino = pure; return fn(); };

globalThis.kino = base;
needConsts(); // cachea las constantes con el kino de test
const SIZES = [0, 1, 15, 16, 17, 50000];
const plain = (n) => new Uint8Array(randomBytes(n));
const json = (n) => JSON.stringify({ returnCode: "0", pad: "é€😀".repeat(n) });

test("contentEncrypt/contentDecrypt nativo == JS para varios tamaños", () => {
  for (const n of SIZES) {
    const p = plain(n);
    const a = js(() => contentEncrypt(p, KEYD));
    const b = withNative(() => contentEncrypt(p, KEYD));
    assert.equal(b, a, "encrypt " + n);
    const d = withNative(() => contentDecrypt(a, KEYD));
    assert.deepEqual(Buffer.from(d), Buffer.from(p), "decrypt " + n);
  }
  assert.ok(calls.encrypt > 0 && calls.decrypt > 0);
});

test("decodeResponse nativo == JS, con y sin gzip", () => {
  for (const n of [0, 1, 5, 16, 17, 20000]) {
    const text = json(n);
    for (const raw of [Buffer.from(text), gzipSync(Buffer.from(text))]) {
      const wire = js(() => contentEncrypt(new Uint8Array(raw), KEYD));
      const a = js(() => decodeResponse(wire, KEYD));
      const g0 = calls.gunzip;
      const b = withNative(() => decodeResponse(wire, KEYD));
      assert.deepEqual(b, a);
      if (raw[0] === 0x1f) assert.equal(calls.gunzip, g0 + 1);
    }
  }
});

test("nativo lanza => cae a JS con el mismo resultado", () => {
  const wire = js(() => contentEncrypt(utf8Encode(json(3)), KEYD));
  const boom = () => { throw cryptoErr("boom"); };
  const a = js(() => decodeResponse(wire, KEYD));
  assert.deepEqual(withNative(() => decodeResponse(wire, KEYD), { decrypt: boom }), a);
  const gz = js(() => contentEncrypt(new Uint8Array(gzipSync(Buffer.from(json(3)))), KEYD));
  assert.deepEqual(withNative(() => decodeResponse(gz, KEYD), { gunzip: boom }), a);
  const p = plain(33);
  const e = js(() => contentEncrypt(p, KEYD));
  assert.equal(withNative(() => contentEncrypt(p, KEYD), { encrypt: boom }), e);
  assert.deepEqual(Buffer.from(withNative(() => contentDecrypt(e, KEYD), { decrypt: boom })), Buffer.from(p));
});

test("sin gunzip nativo => JS; basura => PortalError decode", () => {
  const gz = js(() => contentEncrypt(new Uint8Array(gzipSync(Buffer.from(json(2)))), KEYD));
  const a = js(() => decodeResponse(gz, KEYD));
  assert.deepEqual(withNative(() => decodeResponse(gz, KEYD), { gunzip: undefined }), a);
  const bad = customB64Encode(plain(32));
  for (const run of [js, withNative]) {
    assert.throws(() => run(() => decodeResponse(bad, KEYD)), (e) => e instanceof PortalError && e.returnCode === "decode");
  }
});

test("mock parcial de kino.crypto ({ randomBytes }) sigue por JS", () => {
  globalThis.kino = { ...base, crypto: { randomBytes: () => "00" } };
  const p = plain(20);
  const w = contentEncrypt(p, KEYD);
  assert.deepEqual(Buffer.from(contentDecrypt(w, KEYD)), Buffer.from(p));
  globalThis.kino = pure;
});
