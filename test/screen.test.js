import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes as nodeRandomBytes } from "node:crypto";

const enc = (o) => ({ status: 200, headers: {}, text: async () => JSON.stringify(o) });
const b64url = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const IAT = Math.floor(Date.now() / 1000);
const JWT = `h.${b64url({ iat: IAT, exp: IAT + 12 * 3600 })}.s`;

const cfg = {};
let catalogList = [{ contentId: "C1", name: "Peli", seriesFlag: 0, imgUrl: "http://p/1.jpg", description: "Una sinopsis" }];
const _store = new Map();
let loginAns = { returnCode: "0", data: { userToken: "tok", userId: "u1", jwtToken: JWT, remainingDays: 5,
  authInfoList: [{ status: "1", invalidTime: "2030-12-13 18:11:20" }, { status: "0", invalidTime: "2027-01-01 00:00:00" }] } };
globalThis.kino = {
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  config: { get: (k) => cfg[k] },
  storage: { get: (k) => _store.get(k) ?? null, set: (k, v) => void _store.set(k, v), remove: (k) => void _store.delete(k) },
  fetch: async (url) => {
    const u = String(url);
    if (u.endsWith("/v3/filterGenre")) return enc({ returnCode: "0", data: { tags: ["Action", "Drama"] } });
    if (u.endsWith("/searchResourceOrPerson")) return enc({ returnCode: "0", data: { resourceResult: { list: catalogList } } });
    return enc(loginAns);
  },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
};

_store.set("welcomed", "{}"); // los tests de la pantalla parten de quien ya pasó la bienvenida con donación
const { accountMeta } = await import("../src/auth.js");
const { screen, screenEvent } = await import("../src/plugin.js");

test("accountMeta: exp del JWT y fin de la membresía activa", () => {
  const m = accountMeta(loginAns.data, 5);
  assert.equal(m.tokenExp, (IAT + 12 * 3600) * 1000);
  assert.equal(m.remainingDays, 5);
  assert.equal(m.memberUntil, "2030-12-13 18:11:20");
  assert.equal(accountMeta({}, 5).tokenExp, 0);
});

test("sin cuenta: open carga sin cuenta y la pantalla es la bienvenida", async () => {
  const ans = await screenEvent({ name: "open", state: {} });
  assert.equal(ans.state.account, null);
  const tree = JSON.stringify(await screen({ state: ans.state, route: { name: "main" } }));
  assert.match(tree, /toRegister/);
  assert.match(tree, /toLogin/);
});

test("login correcto guarda config, carga el catálogo y main dibuja el Home", async () => {
  const ans = await screenEvent({ name: "login", value: { email: " a@b.co ", password: "pw" }, state: {} });
  assert.deepEqual(ans.config, { email: "a@b.co", password: "pw" });
  assert.deepEqual(ans.route, { pop: true });
  assert.equal(ans.state.account.remainingDays, 5);
  assert.equal(ans.state.homeError, null);
  assert.equal(ans.state.home.length, 2);
  const tree = JSON.stringify(await screen({ state: { welcomed: true, ...ans.state }, route: { name: "main" } }));
  assert.match(tree, /titleRail/);
  assert.match(tree, /toSettings/);
  // Kino reinicia el runtime con la config nueva: account() reusa la sesión guardada sin otro login.
  Object.assign(cfg, ans.config);
  loginAns = { returnCode: "aaa001", errorMessage: "no debería llamarse" };
  const open = await screenEvent({ name: "open", state: {} });
  assert.equal(open.state.account.email, "a@b.co");
  assert.equal(open.state.home.length, 2);
  assert.match(JSON.stringify(await screen({ state: open.state, route: { name: "main" } })), /titleRail/);
  // Configuración: membresía, cambiar de cuenta y cerrar sesión.
  assert.deepEqual((await screenEvent({ name: "toSettings", state: open.state })).route, { push: "settings" });
  const set = JSON.stringify(await screen({ state: open.state, route: { name: "settings" } }));
  assert.match(set, /días restantes/); // membresía con el número grande (remainingDays) y la fecha
  assert.match(set, /hasta el 13\/12\/2030/);
  assert.match(set, /"text":"5"/);
  assert.match(set, /Cerrar sesión/);
  assert.match(set, /switchAccount/);
});

test("cuenta vencida: open deja la bienvenida con el aviso", async () => {
  Object.assign(cfg, { email: "a@b.co", password: "pw" });
  const { resetSession } = await import("../src/auth.js");
  resetSession();
  loginAns = { returnCode: "0", data: { userToken: "t", userId: "u1", jwtToken: JWT, remainingDays: 0,
    authInfoList: [{ status: "1", invalidTime: "2020-01-01 00:00:00" }] } };
  const open = await screenEvent({ name: "open", state: {} });
  assert.equal(open.state.account, null);
  assert.match(JSON.stringify(await screen({ state: open.state, route: { name: "main" } })), /Tu prueba terminó/);
  const ans = await screenEvent({ name: "login", value: { email: "a@b.co", password: "pw" }, state: {} });
  assert.equal(ans.config, undefined);
  assert.match(ans.state.loginError, /ya no tiene días de prueba/);
});

test("el estado con 6 filas x 15 ítems cabe en el tope de 64 KB", async () => {
  Object.assign(cfg, { email: "a@b.co", password: "pw" });
  const { resetSession } = await import("../src/auth.js");
  resetSession();
  loginAns = { returnCode: "0", data: { userToken: "t", userId: "u1", jwtToken: JWT, remainingDays: 5,
    authInfoList: [{ status: "1", invalidTime: "2030-12-13 18:11:20" }] } };
  catalogList = Array.from({ length: 25 }, (_, i) => ({
    contentId: "C" + i, name: "Una película con un título bastante largo " + i, seriesFlag: 0, releaseTime: "2022-01-04",
    description: "x".repeat(900),
    posterList: [{ fileUrl: "http://img.example.com/" + "p".repeat(150) + i + ".jpg", fileType: "poster" },
      { fileUrl: "http://img.example.com/" + "s".repeat(150) + i + ".jpg", fileType: "stage" }],
  }));
  const open = await screenEvent({ name: "open", state: {} });
  const rows = open.state.home;
  assert.equal(rows.length, 2);
  assert.equal(rows[0].items.length, 15);
  assert.equal(open.state.featured.length, 2);
  const big = { ...open.state, home: Array.from({ length: 6 }, (_, i) => ({ ...rows[0], id: "R" + i })),
    featured: Array.from({ length: 5 }, () => open.state.featured[0]),
    top10: Array.from({ length: 10 }, () => ({ ...open.state.featured[0], poster: rows[0].items[0].poster, ref: "v:C1:1", kind: "movie" })),
    picks: Array.from({ length: 8 }, () => ({ ...open.state.featured[0], genre: "Acción" })) };
  assert.ok(JSON.stringify(big).length < 60000, String(JSON.stringify(big).length));
  catalogList = [{ contentId: "C1", name: "Peli", seriesFlag: 0, imgUrl: "http://p/1.jpg" }];
});

test("login fallido deja el error en el formulario y no escribe config", async () => {
  loginAns = { returnCode: "1", errorMessage: "password error" };
  const ans = await screenEvent({ name: "login", value: { email: "x@y.co", password: "bad" }, state: {} });
  assert.equal(ans.config, undefined);
  assert.equal(ans.state.loginError, "Correo o contraseña incorrectos.");
});

test("cerrar sesión y cambiar de cuenta vacían las credenciales y vuelven a la bienvenida", async () => {
  for (const [name, toast] of [["logout", "Sesión cerrada"], ["switchAccount", "Entra con otra cuenta"]]) {
    const ans = await screenEvent({ name, state: {} });
    assert.deepEqual(ans.config, { email: null, password: null });
    assert.equal(ans.state.account, null);
    assert.deepEqual(ans.route, { pop: true });
    assert.equal(ans.toast, toast);
    assert.match(JSON.stringify(await screen({ state: { ready: true, welcomed: true, ...ans.state }, route: { name: "main" } })), /toRegister/);
  }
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

// Estado a mano para el Home D: 2 filas, 2 destacados.
const item = (i) => ({ id: "C" + i, ref: "v:C" + i + ":1", title: "Peli " + i, kind: "movie", poster: "http://p/" + i + ".jpg", year: "2022" });
const homeState = (extra) => ({
  ready: true, welcomed: true, account: { email: "a@b.co", remainingDays: 5, memberUntil: "2030-12-13 18:11:20" },
  home: [{ id: "A", title: "Acción", ref: "g:A", items: [item(1)] }, { id: "B", title: "Drama", ref: "g:B", items: [item(2)] }],
  featured: [{ id: "C1", ref: "v:C1:1", title: "Peli 1", kind: "movie", year: "2022", score: 7.46, backdrop: "http://p/s1.jpg", genre: "Acción" }],
  ...extra,
});
const has = (tree, t) => JSON.stringify(tree).includes(t);

test("Home inmersivo: Scaffold immersive sin appBar, con hero, chips, engranaje y días", async () => {
  const tree = await screen({ state: homeState(), route: { name: "main" }, caps: ["immersive", "searchHere"], insets: { top: 37, bottom: 24, left: 0, right: 0 } });
  assert.equal(tree.type, "Scaffold");
  assert.equal(tree.immersive, true);
  assert.equal(tree.appBar, undefined);
  for (const t of ["PageView", "heroCard", "GridView", "toSettings", "Ver ahora", "7.5", '"q":""']) assert.ok(has(tree, t), t);
  // header como Megavideo: cápsulas surface; los días van dentro de la píldora de ajustes, no como insignia
  for (const k of ["brandPill", "searchHolder", "settingsPill"]) assert.ok(has(tree, `"key":"${k}"`), k);
  assert.match(JSON.stringify(tree), /"text":"\d+d"/);
  assert.equal(has(tree, "searchScreen"), false);
  assert.equal(has(tree, '"close"'), false); // el Cerrar flotante es de Kino
});

test("Home sin immersive: appBar con mergeWithKinoBar y sin immersive ni fila de marca", async () => {
  const tree = await screen({ state: homeState(), route: { name: "main" } });
  assert.equal(tree.immersive, undefined);
  assert.equal(tree.appBar.mergeWithKinoBar, true);
  assert.ok(has(tree.appBar.actions, "searchScreen"));
  assert.ok(has(tree.appBar.actions, "toSettings"));
  assert.equal(has(tree.body, "positioned"), false);
});

test("openGenre abre la pantalla de la categoría (titleGrid)", async () => {
  const ans = await screenEvent({ name: "openGenre", arg: "B", state: homeState() });
  assert.deepEqual(ans, { route: { push: "category", params: { id: "B" } } });
  const tree = JSON.parse(JSON.stringify(await screen({ state: homeState(), route: { name: "category", params: { id: "B" } } })));
  assert.equal(tree.appBar.title, "Drama");
  const grid = tree.body.children[0].children.find((n) => n.type === "titleGrid");
  assert.equal(grid.ref, "g:B");
  assert.equal(grid.items.length, 1);
});

test("mosaicos de género: un Card por fila que navega (openGenre+arg) con miniatura circular", async () => {
  const tree = JSON.parse(JSON.stringify(await screen({ state: homeState(), route: { name: "main" } })));
  const kids = tree.body.children[0].children;
  const cards = kids.find((n) => n.type === "GridView").children;
  assert.deepEqual(cards.map((c) => c.key), ["genre-A", "genre-B"]);
  assert.deepEqual(cards[1].onTap, { event: "openGenre", arg: "B" });
  const img = cards[0].children[0].children.find((n) => n.type === "Image");
  assert.equal(img.radius, "full"); // miniatura circular
  assert.equal(img.aspect, "1:1");
  assert.deepEqual(kids.filter((n) => n.type === "titleRail").map((n) => n.size), ["large", "medium"]);
});

const rich = (n, score, extra) => ({ ...item(n), score, backdrop: "http://p/b" + n + ".jpg", ...extra });
test("slimHome: top10 por score sin repetir y picks sin featured, con backdrop", async () => {
  const { slimHome } = await import("../src/screen.js");
  const mk = (a, b) => Array.from({ length: b - a }, (_, i) => rich(a + i, 5 + ((a + i) % 7) / 10));
  const r = slimHome([{ id: "A", title: "Acción", ref: "g:A", items: mk(1, 9) }, { id: "B", title: "Drama", ref: "g:B", items: [...mk(5, 16), item(99)] }]);
  assert.equal(r.top10.length, 10);
  assert.equal(new Set(r.top10.map((i) => i.id)).size, 10);
  assert.ok(r.top10.every((i, k) => k === 0 || r.top10[k - 1].score >= i.score));
  assert.ok(r.picks.length > 0 && r.picks.length <= 8);
  assert.ok(r.picks.every((p) => p.backdrop && !r.featured.some((f) => f.id === p.id)));
  assert.equal(new Set(r.picks.map((p) => p.id)).size, r.picks.length);
  const few = slimHome([{ id: "A", title: "Acción", ref: "g:A", items: [rich(1, 8), rich(2, 7), item(3)] }]);
  assert.equal(few.top10.length, 2);
  const tree = await screen({ state: homeState({ top10: few.top10 }), route: { name: "main" } });
  assert.equal(has(tree, "Top 10 en TeleLatino"), false);
  assert.ok(has(await screen({ state: homeState({ top10: r.top10, picks: r.picks }), route: { name: "main" } }), "Para ver hoy"));
});

test("featured: backdrop de cada fila, o el póster si ninguno tiene backdrop", async () => {
  Object.assign(cfg, { email: "a@b.co", password: "pw" });
  const { resetSession } = await import("../src/auth.js");
  resetSession();
  loginAns = { returnCode: "0", data: { userToken: "t", userId: "u1", jwtToken: JWT, remainingDays: 5,
    authInfoList: [{ status: "1", invalidTime: "2030-12-13 18:11:20" }] } };
  catalogList = [{ contentId: "C1", name: "Peli", seriesFlag: 0, score: "8.2", releaseTime: "2022-01-04",
    posterList: [{ fileUrl: "http://p/p.jpg", fileType: "poster" }, { fileUrl: "http://p/s.jpg", fileType: "stage" }] }];
  let open = await screenEvent({ name: "open", state: {} });
  assert.equal(open.state.featured.length, 1); // C1 está en las 2 filas: el carrusel no lo repite
  assert.deepEqual(open.state.featured[0], { id: "C1", ref: "v:C1:1", title: "Peli", kind: "movie", year: "2022", score: 8.2, backdrop: "http://p/s.jpg", genre: open.state.home[0].title });
  catalogList = [{ contentId: "C1", name: "Peli", seriesFlag: 0, imgUrl: "http://p/p.jpg" }];
  open = await screenEvent({ name: "open", state: {} });
  assert.equal(open.state.featured[0].backdrop, "http://p/p.jpg");
  assert.equal(open.state.featured[0].score, undefined);
  catalogList = [{ contentId: "C1", name: "Peli", seriesFlag: 0, imgUrl: "http://p/1.jpg" }];
});

test("paywall: primera apertura sin marca muestra la bienvenida con donación", async () => {
  _store.delete("welcomed");
  const open = await screenEvent({ name: "open", state: {} });
  assert.equal(open.state.welcomed, false);
  const tree = await screen({ state: open.state, route: { name: "main" } });
  for (const k of ["pwEnter", "pwKofi", "pwCafecito"]) assert.ok(has(tree, k), k);
  assert.equal(has(tree, "QrImage"), false);
  // register/login no se tapan
  assert.ok(has(await screen({ state: open.state, route: { name: "login" } }), '"login"'));
});

test("registro: indicador de 3 pasos y botón Reenviar sin value (cae a state.registerEmail)", async () => {
  const st = { welcomed: true, ready: true, registerEmail: "a@b.co", codeValidated: false };
  const tree = JSON.parse(JSON.stringify(await screen({ state: st, route: { name: "register" } })));
  const kids = tree.body.children[0].children;
  const steps = kids.find((n) => n.key === "steps");
  assert.equal(steps.children.length, 3); // una columna por paso, cada una con su barra
  assert.ok(steps.children.every((c) => c.children.some((n) => n.type === "LinearProgressIndicator")));
  assert.match(JSON.stringify(steps), /✓ Correo/); // paso 1 ya hecho en el paso del código
  const resend = kids.find((n) => n.key === "resend");
  assert.equal(resend.onPressed, "sendCode"); // sin payload value (Kino lo descartaría)
  // login enlaza al registro
  assert.ok(has(await screen({ state: { welcomed: true, ready: true }, route: { name: "login" } }), '"toRegister"'));
});

test("paywall: pwEnter guarda la marca y deja el flujo de siempre (login sin cuenta, Home con cuenta)", async () => {
  _store.delete("welcomed");
  const ans = await screenEvent({ name: "pwEnter", state: {} });
  assert.deepEqual(ans, { state: { welcomed: true } });
  assert.ok(JSON.parse(_store.get("welcomed")).at > 0);
  assert.match(JSON.stringify(await screen({ state: { ready: true, account: null, ...ans.state }, route: { name: "main" } })), /toRegister/);
  assert.match(JSON.stringify(await screen({ state: homeState(ans.state), route: { name: "main" } })), /titleRail/);
  // y al reabrir, la marca persiste
  assert.equal((await screenEvent({ name: "open", state: {} })).state.welcomed, true);
});

test("paywall: pwKofi y pwCafecito abren la URL", async () => {
  assert.deepEqual(await screenEvent({ name: "pwKofi", state: {} }), { go: { url: { href: "https://ko-fi.com/xuperplugins", title: "TeleLatino" } } });
  assert.equal((await screenEvent({ name: "pwCafecito", state: {} })).go.url.href, "https://cafecito.app/xuperpluginx");
});

test("paywall: en TV hay códigos QR", async () => {
  const tree = await screen({ state: { ready: true, welcomed: false }, route: { name: "main" }, device: "tv" });
  assert.ok(has(tree, "QrImage"));
  assert.ok(has(tree, '"autofocus":true'));
});
