import { test } from "node:test";
import assert from "node:assert/strict";
import { utf8Encode, utf8Decode } from "../src/crypto.js";

// Deben ser byte-idénticos a TextEncoder/TextDecoder (el AES del portal depende de los bytes exactos).
const SAMPLES = [
  "",
  "accion",
  "Acción policial — ¿niños?",
  "日本語テスト",
  "emoji 😀🎬 fin",
  JSON.stringify({ userName: "a@b.com", q: "Acción", n: 42, arr: ["á", "ñ"] }),
];

test("utf8Encode == TextEncoder", () => {
  const te = new TextEncoder();
  for (const s of SAMPLES) {
    assert.deepEqual(Array.from(utf8Encode(s)), Array.from(te.encode(s)), JSON.stringify(s));
  }
});

test("utf8Decode == TextDecoder", () => {
  const te = new TextEncoder();
  const td = new TextDecoder();
  for (const s of SAMPLES) {
    const bytes = te.encode(s);
    assert.equal(utf8Decode(bytes), td.decode(bytes), JSON.stringify(s));
  }
});

test("round-trip encode->decode", () => {
  for (const s of SAMPLES) assert.equal(utf8Decode(utf8Encode(s)), s);
});
