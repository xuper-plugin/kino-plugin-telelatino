import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withConsts, SKIP_VECTORS } from "./helpers/consts.js";
import {
  hexToBytes,
  bytesToHex,
  x25519Base,
  field164,
  deriveKeyD,
  customB64Encode,
  customB64Decode,
  contentEncrypt,
  contentDecrypt,
  mintCookieS,
  mintCookieD,
  md5Hex,
  randomScalar,
} from "../src/crypto.js";
globalThis.kino = withConsts({});

const SCALAR = hexToBytes(
  "4a5f3c2b1908d7e6f5c4b3a2918077665544332211000f1e2d3c4b5a69788796",
);
const enc = (s) => new TextEncoder().encode(s);
const dec = (b) => new TextDecoder().decode(b);

test("x25519Base vector", () => {
  assert.equal(
    bytesToHex(x25519Base(SCALAR)),
    "7785515e6ca9442830c3759b9c3b54b22515af7691cef2eebe4f9046ed868a76",
  );
});

test("deriveKeyD vector", { skip: SKIP_VECTORS }, () => {
  assert.equal(bytesToHex(deriveKeyD(SCALAR)), "5d4c397dddc4859f933d18b6b1cb7b01");
});

test("customB64Encode vector", { skip: SKIP_VECTORS }, () => {
  assert.equal(
    customB64Encode(enc("TeleLatino-0123456789")),
    "xCxPTVumOC-GQy56b1nDE7VNEDRH",
  );
});

test("customB64Decode vector", { skip: SKIP_VECTORS }, () => {
  assert.equal(dec(customB64Decode("xCxPTVumOC-GQy56b1nDE7VNEDRH")), "TeleLatino-0123456789");
});

test("contentEncrypt vector", { skip: SKIP_VECTORS }, () => {
  assert.equal(
    contentEncrypt(enc('{"hello":"mundo","n":42}'), deriveKeyD(SCALAR)),
    "gu3daCmyPOvpatngFRTtu4NQ5Ajv2989PUt0-gl5_Fn",
  );
});

test("contentDecrypt vector", { skip: SKIP_VECTORS }, () => {
  assert.equal(
    dec(contentDecrypt("gu3daCmyPOvpatngFRTtu4NQ5Ajv2989PUt0-gl5_Fn", deriveKeyD(SCALAR))),
    '{"hello":"mundo","n":42}',
  );
});

test("mintCookieS vector", { skip: SKIP_VECTORS }, () => {
  assert.equal(
    mintCookieS(field164(SCALAR)),
    "QDtsmxtIQi-Yi777OTGokvly9JFrOg3kzG_Z1HWCKSpiOR",
  );
});

test("mintCookieD vector", { skip: SKIP_VECTORS }, () => {
  assert.equal(
    mintCookieD(SCALAR),
    "GxshapUfRBw11S9e661KtVoSeye3ys6X_027msCo9VMCwTHL4cqXoZrn1A2Aj4i-1KNaBuyvykO3-kEO7kZguGWaSZk8pZ0Wrb6rIJwm8Zgf4v2ytQAVxqfAiuDkpgg7MRZID6eBBVMn8nI89UjRs4JQup60lt031USvDOrbjMvJlnJMEdn9-QoLwtEMr-r1qLXsYOVkC9Kgy1JxX76eTc",
  );
});

test("customB64 roundtrip", () => {
  for (let len = 0; len < 40; len++) {
    const x = new Uint8Array(len).map((_, i) => (i * 37 + len * 11) & 0xff);
    assert.deepEqual(customB64Decode(customB64Encode(x)), x);
  }
});

test("content roundtrip", () => {
  const k = deriveKeyD(SCALAR);
  const p = enc("hola mundo ñandú");
  assert.deepEqual(contentDecrypt(contentEncrypt(p, k), k), p);
});

test("md5Hex", () => {
  assert.equal(md5Hex("abc"), "900150983cd24fb0d6963f7d28e17f72");
});

test("randomScalar 32 bytes", () => {
  assert.equal(randomScalar().length, 32);
});

test("randomScalar con kino.crypto.randomBytes (hex) devuelve bytes exactos", () => {
  const HEX = "00112233445566778899aabbccddeeff0123456789abcdef0f1e2d3c4b5a6978";
  const prev = globalThis.kino;
  globalThis.kino = { crypto: { randomBytes: (n) => (n === 32 ? HEX : "") } };
  try {
    const r = randomScalar();
    assert.ok(r instanceof Uint8Array);
    assert.equal(r.length, 32);
    assert.deepEqual(Array.from(r), Array.from(hexToBytes(HEX)));
  } finally {
    globalThis.kino = prev;
  }
});

test("no_buffer_usage", () => {
  const src = readFileSync(new URL("../src/crypto.js", import.meta.url), "utf8")
    .replace(/\/\/.*$/gm, ""); // quita comentarios de línea
  assert.ok(!/\bBuffer\b/.test(src), "no usar Buffer de Node");
});
