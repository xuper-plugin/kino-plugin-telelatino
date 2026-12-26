// La bienvenida "La señal es de todos": voluntaria; "Encender la tele" (pwEnter) deja entrar sin pagar ni tocar la red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkScreenTree, countNodes } from "../sdk/screen.mjs";

const store = new Map();
globalThis.kino = { log() {}, storage: { get: (k) => store.get(k) ?? null, set: (k, v) => void store.set(k, v), remove: (k) => void store.delete(k) },
  fetch: async () => { throw new Error("sin red"); } };
const { screen, screenEvent } = await import("../src/screen.js");

const nodes = (t, out = []) => { if (t && typeof t === "object") { if (typeof t.type === "string") out.push(t); for (const v of Object.values(t)) nodes(v, out); } return out; };
const depth = (x) => (x && typeof x === "object" ? (x.type ? 1 : 0) + Math.max(0, ...Object.values(x).map(depth)) : 0);
const INSETS = { top: 24, bottom: 48, left: 0, right: 0 };
const size = (widthClass, heightClass) => ({ widthClass, heightClass });
const SHAPES = {
  phone: { device: "phone", caps: ["immersive"], insets: INSETS, size: size("compact", "medium") },
  "old Kino": { device: "phone" },
  landscape: { device: "phone", caps: ["immersive"], insets: INSETS, size: size("medium", "compact") },
  tablet: { device: "phone", caps: ["immersive"], insets: INSETS, size: size("expanded", "expanded") },
  tv: { device: "tv", size: size("expanded", "medium") },
  "tv immersive": { device: "tv", caps: ["immersive"], size: size("expanded", "medium") },
};

test("válida en todas las formas y en los dos idiomas: sin descartes, un solo autofocus, sin palabras de pago, QR de 184", async (t) => {
  for (const [name, shape] of Object.entries(SHAPES)) {
    const tree = await screen({ ...shape, state: { ready: true, welcomed: false }, route: { name: "main" } });
    for (const lang of ["es", "en"]) assert.deepEqual(checkScreenTree(tree, lang, undefined, { apiVersion: 35 }).dropped, [], name);
    assert.ok(countNodes(checkScreenTree(tree, "es").tree) <= 60 && depth(tree) <= 10, name);
    t.diagnostic(`${name}: ${nodes(tree).length} nodos, ${depth(tree)} niveles`);
    const all = nodes(tree), tv = shape.device === "tv";
    const keys = all.map((n) => n.key).filter(Boolean);
    assert.equal(new Set(keys).size, keys.length, name);
    for (const n of all.filter((x) => x.type === "Image")) assert.ok((n.aspect || n.h) && !n.onTap, `${name}: ${n.key}`);
    const taps = all.filter((n) => n.onTap);
    assert.deepEqual(taps.map((n) => n.onTap), tv ? ["pwEnter"] : ["pwKofi", "pwCafecito", "pwEnter"], name);
    for (const n of taps) assert.ok(n.type === "Row" && n.radius && n.key, name);
    assert.deepEqual(all.filter((n) => n.autofocus).map((n) => n.key), ["pwEnter"], name);
    const codes = all.filter((n) => n.type === "QrImage");
    assert.deepEqual(codes.map((n) => n.value), tv ? ["https://ko-fi.com/xuperplugins", "https://cafecito.app/xuperpluginx"] : [], name);
    for (const n of codes) assert.ok(n.positioned.width >= 184 && n.positioned.height >= 184, name);
    const said = all.flatMap((n) => [n.text, n.textEn, n.labelText, n.labelTextEn]).filter(Boolean).join(" ");
    assert.doesNotMatch(said, /cuota|alquil|cobr|\bpag[ao]|suscri|\brent|\bfee\b|\bpay|subscri/i);
    assert.match(said, /voluntario, desde 1 dólar/);
    assert.match(said, /voluntary, from 1 dollar/);
    assert.equal(all.some((n) => n.key === "pwSet"), name !== "landscape", name);
    assert.equal(!!tree.appBar, !tv && !shape.caps, name);
  }
});

test("mismos eventos: Ko-fi y Cafecito abren su dirección; Encender la tele guarda y entra", async () => {
  store.clear();
  assert.deepEqual(await screenEvent({ name: "pwKofi", state: {} }), { go: { url: { href: "https://ko-fi.com/xuperplugins", title: "TeleLatino" } } });
  assert.equal((await screenEvent({ name: "pwCafecito", state: {} })).go.url.href, "https://cafecito.app/xuperpluginx");
  assert.equal(store.get("welcomed"), undefined);
  assert.deepEqual(await screenEvent({ name: "pwEnter", state: {} }), { state: { welcomed: true } });
  assert.ok(store.get("welcomed"));
});
