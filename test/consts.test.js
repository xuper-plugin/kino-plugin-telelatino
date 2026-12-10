import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { withConsts, C, BLOB, encryptConsts } from "./helpers/consts.js";
import { consts, hasConsts, refreshConsts, _resetConsts } from "../src/consts.js";
import { hasSession, resetSession } from "../src/auth.js";

const store = new Map();
let vault;
const mk = () => {
  const k = withConsts({
    storage: { get: (x) => (store.has(x) ? store.get(x) : null), set: (x, v) => void store.set(x, v), remove: (x) => void store.delete(x) },
    vault: { get: async () => vault() },
    config: { get: (x) => ({ email: "u@example.com", password: "p" })[x] },
  });
  // sin blob de entrada: el helper lo inyecta en storage, así que lo desactivamos aquí
  k.storage.get = (x) => (store.has(x) ? store.get(x) : null);
  return k;
};
beforeEach(() => {
  store.clear();
  _resetConsts();
  resetSession();
  globalThis.kino = mk();
});
const coded = (code) => Object.assign(new Error(code), { code });

test("blob ausente -> consts() null y hasConsts false", () => {
  assert.equal(consts(), null);
  assert.equal(hasConsts(), false);
});

test("consts() descifra, valida y memoiza", () => {
  store.set("tltv:consts", BLOB);
  assert.deepEqual(consts(), C);
  store.clear(); // el memo sigue sirviendo
  assert.equal(consts(), consts());
  assert.deepEqual(consts(), C);
});

test("blob al que le falta un campo -> null", () => {
  const { salt, ...rest } = C;
  store.set("tltv:consts", JSON.stringify(encryptConsts(rest)));
  assert.equal(consts(), null);
});

test("refresh ok guarda el blob cifrado tal cual, nunca el texto plano", async () => {
  const blob = encryptConsts();
  vault = () => blob;
  assert.deepEqual(await refreshConsts(), { ok: true });
  assert.ok(!store.get("tltv:consts").includes(C.edc005));
  assert.deepEqual(consts(), C);
});

test("refresh not_member sin caché -> ok:false con code", async () => {
  vault = () => { throw coded("not_member"); };
  assert.deepEqual(await refreshConsts(), { ok: false, code: "not_member" });
  assert.equal(hasConsts(), false);
});

test("blob del vault que no descifra no pisa la caché y falla", async () => {
  vault = () => ({ v: 1, iv: "00".repeat(16), data: "AAAA" });
  assert.equal((await refreshConsts()).ok, false);
  assert.equal(store.has("tltv:consts"), false);
});

test("refresh falla pero hay caché válida -> ok", async () => {
  store.set("tltv:consts", BLOB);
  vault = () => { throw coded("rate_limited"); };
  assert.deepEqual(await refreshConsts(), { ok: true });
});

test("blob con o3 malformado -> null", () => {
  store.set("tltv:consts", JSON.stringify(encryptConsts({ ...C, o3: { ...C.o3, k: [1, 2] } })));
  assert.equal(consts(), null);
});

test("hasSession es false sin consts aunque haya sesión guardada", () => {
  const sess = JSON.stringify({ scalar: "11".repeat(32), sn: "s", userToken: "t", userId: "u", meta: { tokenExp: Date.now() + 1e7 } });
  store.set("tltv:session", sess);
  assert.equal(hasSession(), false);
  store.set("tltv:consts", BLOB);
  assert.equal(hasSession(), true);
});
