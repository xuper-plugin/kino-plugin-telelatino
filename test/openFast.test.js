import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { trialRoute, epOf } from "./trial-route.js";
import { withConsts, BLOB, C, encryptConsts } from "./helpers/consts.js";

const enc = (o) => ({ status: 200, headers: {}, text: async () => JSON.stringify(o) });
const hex = (n) => n.toString(16).padStart(32, "0").toUpperCase();
// home típico: 12 filas x 15 títulos, con las URLs de TMDB que trae el generador
const item = (r, i) => ({ id: hex(r * 100 + i), ref: `v:${hex(r * 100 + i)}:1`, title: `Título de ejemplo número ${r}-${i}`, kind: i % 3 ? "movie" : "series", year: "2024",
  poster: `https://image.tmdb.org/t/p/w342/abcdefghijklmnopqrstuvwxyz${r}${i}.jpg`, backdrop: `https://image.tmdb.org/t/p/w780/abcdefghijklmnopqrstuvwxyz${r}${i}.jpg`, backdropLarge: `https://image.tmdb.org/t/p/w1280/abcdefghijklmnopqrstuvwxyz${r}${i}.jpg` });
const homeJson = () => ({ v: 1, generatedAt: new Date().toISOString(),
  featured: [0, 1, 2, 3, 4].map((i) => ({ ...item(99, i), genre: "Acción" })),
  rows: Array.from({ length: 12 }, (_, r) => ({ id: "Fila_" + r, title: "Fila " + r, titleEn: "Row " + r, ref: "shelf:1:Fila " + r, items: Array.from({ length: 15 }, (_, i) => item(r, i)) })) });

const store = new Map();
let log, vault, vaultOpen, netDown;
const base = withConsts({ crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") } });
globalThis.kino = {
  ...base,
  storage: { get: (k) => (store.has(k) ? store.get(k) : null), set: (k, v) => void store.set(k, v), remove: (k) => void store.delete(k) },
  vault: { get: async () => { log.push("vault:start"); const b = await vault(); log.push("vault:end"); return b; } },
  fetch: async (url) => {
    if (netDown) throw new Error("network");
    if (String(url).startsWith("https://github.com/")) { log.push("homeJson"); return enc(homeJson()); }
    const ep = epOf(url);
    if (!vaultOpen()) throw new Error("network"); // simula constantes malas: el portal no contesta hasta que llegan las nuevas
    const tr = trialRoute(ep, 1);
    if (tr) return enc(tr);
    log.push("portal:" + ep);
    return enc({ returnCode: "0", data: { recommendList: [] } });
  },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
};

const { resetSession } = await import("../src/auth.js");
const { _resetConsts } = await import("../src/consts.js");
const { resetArtCache } = await import("../src/artCache.js");
const { screenEvent } = await import("../src/plugin.js");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const catalogCalls = () => log.filter((x) => x === "homeJson" || x === "portal:getNextColumns" || x === "portal:v3/getRecommends");
beforeEach(() => {
  store.clear(); store.set("welcomed", "{}"); store.set("tltv:consts", BLOB);
  netDown = false; log = []; vaultOpen = () => true; vault = async () => JSON.parse(BLOB);
  _resetConsts(); resetSession(); resetArtCache();
});

test("con blob guardado, open no espera al vault: la carga empieza antes de que resuelva", async () => {
  vault = async () => { await sleep(80); return JSON.parse(BLOB); };
  const ans = await screenEvent({ name: "open", state: {} });
  assert.ok(ans.state.home.length > 0);
  assert.ok(log.indexOf("homeJson") > -1 && log.indexOf("homeJson") < log.indexOf("vault:end"), log.join());
});

test("la carga con las constantes guardadas falla y el vault trae otras: reintenta una vez con las nuevas", async () => {
  const fresh = encryptConsts(C, Buffer.alloc(16, 9));
  let opened = false;
  vaultOpen = () => opened;
  vault = async () => { await sleep(40); opened = true; return fresh; };
  const ans = await screenEvent({ name: "open", state: {} });
  assert.equal(ans.state.homeError, null);
  assert.ok(!ans.state.loadError && ans.state.home.length > 0);
  assert.equal(JSON.parse(store.get("tltv:consts")).iv, fresh.iv);
});

test("primera vez, sin blob: en serie (nada de red antes de que resuelva el vault)", async () => {
  store.delete("tltv:consts");
  vault = async () => { await sleep(40); return JSON.parse(BLOB); };
  const ans = await screenEvent({ name: "open", state: {} });
  assert.ok(ans.state.home.length > 0);
  assert.ok(log.indexOf("vault:end") > -1 && log.indexOf("vault:end") < log.indexOf("homeJson"), log.join());
});

test("snapshot fresco: open no baja home.json ni pide el catálogo al portal", async () => {
  const first = await screenEvent({ name: "open", state: {} });
  assert.ok(store.has("homeSnap"));
  log = [];
  const ans = await screenEvent({ name: "open", state: {} });
  assert.deepEqual(catalogCalls(), []);
  assert.deepEqual(ans.state.home, first.state.home);
  assert.equal(ans.state.livePending, true);
});

const age = (ms) => { const o = JSON.parse(store.get("homeSnap")); store.set("homeSnap", JSON.stringify({ ...o, at: Date.now() - ms })); };

test("snapshot fresco: sin marca homeRefreshPending", async () => {
  await screenEvent({ name: "open", state: {} });
  assert.equal((await screenEvent({ name: "open", state: {} })).state.homeRefreshPending, false);
});

test("snapshot viejo (> 2 h): open lo usa sin bajar el catálogo y deja homeRefreshPending", async () => {
  const first = await screenEvent({ name: "open", state: {} });
  age(3 * 3600 * 1000);
  log = [];
  const ans = await screenEvent({ name: "open", state: {} });
  assert.deepEqual(catalogCalls(), []);
  assert.equal(ans.state.homeRefreshPending, true);
  assert.deepEqual(ans.state.home, first.state.home);
});

test("tic homeRefresh: reemplaza el home, conserva la fila en vivo, reescribe el snapshot y apaga la marca", async () => {
  await screenEvent({ name: "open", state: {} });
  age(3 * 3600 * 1000);
  const ans = await screenEvent({ name: "open", state: {} });
  const liveRow = { id: "en-vivo-ahora", title: "En vivo", items: [{ id: "L1", kind: "live", title: "x" }] };
  log = [];
  const r = await screenEvent({ name: "homeRefresh", state: { ...ans.state, home: [liveRow, ...ans.state.home], catItems: [1] } });
  assert.ok(catalogCalls().includes("homeJson"));
  assert.equal(r.state.homeRefreshPending, false);
  assert.equal(r.state.home[0].id, "en-vivo-ahora");
  assert.equal(r.state.home.length, ans.state.home.length + 1);
  assert.equal(r.state.catItems, undefined); // no toca la navegación
  assert.ok(Date.now() - JSON.parse(store.get("homeSnap")).at < 60000);
  assert.ok(!store.get("homeSnap").includes("en-vivo-ahora"));
});

test("tic homeRefresh que falla: queda el snapshot y se apaga la marca, sin error", async () => {
  await screenEvent({ name: "open", state: {} });
  age(3 * 3600 * 1000);
  const ans = await screenEvent({ name: "open", state: {} });
  const at = JSON.parse(store.get("homeSnap")).at;
  netDown = true;
  const r = await screenEvent({ name: "homeRefresh", state: ans.state });
  assert.deepEqual(r.state, { homeRefreshPending: false });
  assert.equal(JSON.parse(store.get("homeSnap")).at, at);
});

test("retry ignora el snapshot", async () => {
  await screenEvent({ name: "open", state: {} });
  log = [];
  await screenEvent({ name: "retry", state: {} });
  assert.ok(catalogCalls().includes("homeJson"));
});

test("el snapshot de un home típico (12 filas x 15) pesa <= 80 KB", async () => {
  await screenEvent({ name: "open", state: {} });
  const n = store.get("homeSnap").length;
  console.log("homeSnap bytes:", n);
  assert.ok(n > 0 && n <= 80 * 1024);
});

test("el tic enrich guarda el home enriquecido en el snapshot (la próxima apertura sale con pósters TMDB)", async () => {
  await screenEvent({ name: "open", state: {} }); // sesión y constantes listas, como en el TV
  store.delete("homeSnap");
  await screenEvent({ name: "enrich", state: { enrichPending: true, home: [] } });
  const snap = store.get("homeSnap");
  assert.ok(snap, "snapshot escrito");
  const s = JSON.parse(snap);
  assert.ok(Array.isArray(s.home) && s.home.length && s.at > 0);
});

test("constantes renovadas hace < 24 h: open no pide el vault; viejas o retry sí", async () => {
  store.set("tltv:consts:at", String(Date.now()));
  await screenEvent({ name: "open", state: {} });
  assert.ok(!log.includes("vault:start"), log.join());
  log = [];
  await screenEvent({ name: "retry", state: {} });
  assert.ok(log.includes("vault:start"), "retry renueva");
  log = [];
  store.set("tltv:consts:at", String(Date.now() - 25 * 3600 * 1000));
  await screenEvent({ name: "open", state: {} });
  assert.ok(log.includes("vault:start"), "más de 24 h: renueva");
  assert.ok(Date.now() - Number(store.get("tltv:consts:at")) < 60000, "la marca se actualiza");
});

test("constantes frescas pero la carga falla: open pide el vault igual", async () => {
  store.set("tltv:consts:at", String(Date.now()));
  store.delete("homeSnap");
  netDown = true;
  await screenEvent({ name: "open", state: {} });
  assert.ok(log.includes("vault:start"), log.join());
});

test("home() de Kino (al instalar) baja el catálogo de GitHub y lo deja como snapshot: la primera apertura no lo descarga", async () => {
  const { home } = await import("../src/plugin.js");
  store.delete("homeSnap");
  await home();
  assert.ok(log.includes("homeJson"), "bajó el catálogo");
  assert.ok(store.get("homeSnap"), "quedó el snapshot");
  log = [];
  await home(); // el Inicio de Kino llama seguido: con snapshot fresco no vuelve a bajar
  assert.ok(!log.includes("homeJson"), log.join());
  const ans = await screenEvent({ name: "open", state: {} });
  assert.ok(Array.isArray(ans.state.home) && ans.state.home.length);
  assert.ok(!log.includes("homeJson"), "la apertura usa el snapshot");
});

test("open pinta la fila En vivo guardada si tiene < 15 min; más vieja no", async () => {
  const live = [{ id: "L1", ref: "L1", title: "Partido", kind: "live", poster: "https://x/p.jpg" }];
  store.set("tltv:liveCache", JSON.stringify({ at: Date.now() - 5 * 60000, items: live }));
  let ans = await screenEvent({ name: "open", state: {} });
  assert.equal(ans.state.home[0].id, "en-vivo-ahora");
  assert.equal(ans.state.livePending, true, "el tic la refresca igual");
  resetSession(); _resetConsts();
  store.set("tltv:liveCache", JSON.stringify({ at: Date.now() - 20 * 60000, items: live }));
  ans = await screenEvent({ name: "open", state: {} });
  assert.ok(!ans.state.home.some((r) => r.id === "en-vivo-ahora"));
});

test("primera vez, sin blob: la credencial (mint) arranca sin esperar al vault", async () => {
  store.delete("tltv:consts");
  vault = async () => { await sleep(60); return JSON.parse(BLOB); };
  const f0 = globalThis.kino.fetch;
  globalThis.kino.fetch = async (url, o) => { if (/xkplugins/.test(String(url))) { log.push("mint"); throw new Error("network"); } return f0(url, o); };
  try {
    const ans = await screenEvent({ name: "open", state: {} });
    assert.ok(Array.isArray(ans.state.home) && ans.state.home.length > 0);
    assert.ok(log.indexOf("mint") > -1 && log.indexOf("mint") < log.indexOf("vault:end"), log.join());
  } finally { globalThis.kino.fetch = f0; }
});

test("open directo no espera al backend colgado", async () => {
  const f0 = globalThis.kino.fetch;
  globalThis.kino.fetch = async (url, o) => {
    if (/xkplugins/.test(String(url))) { await sleep(300); log.push("backend:end"); throw new Error("network"); }
    log.push("net:" + epOf(url));
    return f0(url, o);
  };
  try {
    const ans = await screenEvent({ name: "open", state: {} });
    assert.equal(ans.state.ready, true);
    assert.ok(Array.isArray(ans.state.home) && ans.state.home.length > 0);
    const end = log.indexOf("backend:end");
    assert.ok(end > -1, log.join());
    assert.ok(log.indexOf("net:v8/active") > -1 && log.indexOf("net:v8/active") < end, "el portal antes que el backend: " + log.join());
    assert.ok(log.indexOf("homeJson") > -1 && log.indexOf("homeJson") < end, "home.json antes que el backend: " + log.join());
  } finally { globalThis.kino.fetch = f0; }
});
