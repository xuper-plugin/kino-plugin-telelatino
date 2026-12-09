import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes as nodeRandomBytes } from "node:crypto";

const enc = (o) => ({ status: 200, headers: {}, text: async () => JSON.stringify(o) });
const b64url = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const IAT = Math.floor(Date.now() / 1000);
const JWT = `h.${b64url({ iat: IAT, exp: IAT + 12 * 3600 })}.s`;

const cfg = {};
const _store = new Map();
let loginAns = { returnCode: "0", data: { userToken: "tok", userId: "u1", jwtToken: JWT, remainingDays: 5,
  authInfoList: [{ status: "1", invalidTime: "2026-12-13 18:11:20" }, { status: "0", invalidTime: "2027-01-01 00:00:00" }] } };
globalThis.kino = {
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  config: { get: (k) => cfg[k] },
  storage: { get: (k) => _store.get(k) ?? null, set: (k, v) => void _store.set(k, v), remove: (k) => void _store.delete(k) },
  fetch: async () => enc(loginAns),
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
};

const { accountMeta } = await import("../src/auth.js");
const { screen, screenEvent } = await import("../src/plugin.js");

test("accountMeta: exp del JWT y fin de la membresía activa", () => {
  const m = accountMeta(loginAns.data, 5);
  assert.equal(m.tokenExp, (IAT + 12 * 3600) * 1000);
  assert.equal(m.remainingDays, 5);
  assert.equal(m.memberUntil, "2026-12-13 18:11:20");
  assert.equal(accountMeta({}, 5).tokenExp, 0);
});

test("sin cuenta: open carga sin cuenta y la pantalla es la bienvenida", async () => {
  const ans = await screenEvent({ name: "open", state: {} });
  assert.equal(ans.state.account, null);
  const tree = JSON.stringify(await screen({ state: ans.state, route: { name: "main" } }));
  assert.match(tree, /Crea tu cuenta/);
  assert.match(tree, /toLogin/);
});

test("login correcto guarda email/password con config y vuelve a mi cuenta", async () => {
  const ans = await screenEvent({ name: "login", value: { email: " a@b.co ", password: "pw" }, state: {} });
  assert.deepEqual(ans.config, { email: "a@b.co", password: "pw" });
  assert.deepEqual(ans.route, { pop: true });
  assert.equal(ans.state.account.remainingDays, 5);
  // Kino reinicia el runtime con la config nueva: account() reusa la sesión guardada sin otro login.
  Object.assign(cfg, ans.config);
  loginAns = { returnCode: "aaa001", errorMessage: "no debería llamarse" };
  const open = await screenEvent({ name: "open", state: {} });
  assert.equal(open.state.account.email, "a@b.co");
  assert.match(JSON.stringify(await screen({ state: open.state, route: { name: "main" } })), /quedan 5 días \(hasta el 13\/12\/2026\)/);
});

test("login fallido deja el error en el formulario y no escribe config", async () => {
  loginAns = { returnCode: "1", errorMessage: "password error" };
  const ans = await screenEvent({ name: "login", value: { email: "x@y.co", password: "bad" }, state: {} });
  assert.equal(ans.config, undefined);
  assert.equal(ans.state.loginError, "Correo o contraseña incorrectos.");
});

test("cerrar sesión vacía las credenciales", async () => {
  const ans = await screenEvent({ name: "logout", state: {} });
  assert.deepEqual(ans.config, { email: null, password: null });
  assert.equal(ans.state.account, null);
});

test("token vencido: la sesión guardada se renueva con un login automático", async () => {
  const { getSession, resetSession } = await import("../src/auth.js");
  Object.assign(cfg, { email: "a@b.co", password: "pw" });
  resetSession();
  const past = `h.${b64url({ iat: 1, exp: 2 })}.s`;
  loginAns = { returnCode: "0", data: { userToken: "viejo", jwtToken: past } };
  assert.equal((await getSession()).userToken, "viejo");
  loginAns = { returnCode: "0", data: { userToken: "nuevo", jwtToken: JWT } };
  assert.equal((await getSession()).userToken, "nuevo");
});
