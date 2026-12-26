import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { resetSession, activate, getSession } from "../src/auth.js";
import { contentDecrypt } from "../src/crypto.js";
import { trialRoute, epOf, fakeFetch as trialFetch } from "./trial-route.js";
import { withConsts } from "./helpers/consts.js";

let seen = [];
let games = [];
let cols = [{ id: 78830, name: "Todos" }, { id: 79049, name: "18+", restricted: "1" }];
let liveData = () => ({ returnCode: "0", data: { channelList: [] } }); // (bean, opts) -> cuerpo
globalThis.kino = withConsts({
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
  fetch: async (url, opts) => {
    const ep = epOf(url);
    seen.push((opts?.method || "?") + " " + ep);
    const body = trialRoute(ep, 1)
      || (ep.startsWith("epg/v4/getNearestMatch") ? { returnCode: "0", data: { teamList: games } }
        : ep === "v3/getColumnContents" ? { returnCode: "0", data: { childColumnList: cols } }
        : ep === "v4/getLiveData" ? liveData(JSON.parse(new TextDecoder().decode(contentDecrypt(opts.body, (await getSession()).keyD))), opts)
        : { returnCode: "1", errorMessage: "no route " + ep });
    return { status: 200, headers: {}, text: async () => JSON.stringify(body) };
  },
});
const { liveCategories, liveChannels, liveSearch } = await import("../src/plugin.js");
const { _resetLiveIndex } = await import("../src/live.js");

beforeEach(async () => { resetSession(); _resetLiveIndex(); seen = []; games = []; await activate({ fetchImpl: trialFetch() }); seen = []; });

test("liveCategories antepone ⚽ En vivo ahora solo si hay partidos", async () => {
  games = [{ gameName: "A vs B", gameState: "in", channelInfoList: [{ channelCode: "CH1" }] }];
  const cats = await liveCategories();
  assert.deepEqual(cats.map((c) => c.id), ["epg-now", "78830"]);
  assert.match(cats[0].title, /En vivo ahora/);
});

test("liveCategories NO muestra epg-now cuando no hay partidos", async () => {
  games = [];
  assert.deepEqual((await liveCategories()).map((c) => c.id), ["78830"]);
});

test("liveCategories excluye la columna 18+ (restricted:1)", async () => {
  games = [];
  assert.ok(!(await liveCategories()).some((c) => c.id === "79049"));
});

test("liveChannels epg-now: partidos en juego, un canal por partido, sin duplicados, por GET", async () => {
  games = [
    { gameName: "A vs B", gameState: "in", channelInfoList: [{ channelCode: "CH1", channelName: "ESPN" }, { channelCode: "CH9" }] },
    { gameName: "C vs D", gameState: "in", channelInfoList: [{ channelCode: "CH1", channelName: "ESPN" }] },
    { gameName: "E vs F", gameState: "pre", channelInfoList: [{ channelCode: "CH2" }] },
    { gameName: "G vs H", gameState: "in", channelInfoList: [{ channelCode: "CH3" }] },
  ];
  const r = await liveChannels({ categoryId: "epg-now" });
  assert.deepEqual(r.items, [{ id: "CH1", title: "A vs B", ref: "live:CH1" }, { id: "CH3", title: "G vs H", ref: "live:CH3" }]);
  assert.ok(seen.some((s) => s.startsWith("GET epg/v4/getNearestMatch?appId=")));
  assert.ok(!seen.some((s) => s.includes("getLiveData")));
  games = [{ gameName: "E vs F", gameState: "pre", channelInfoList: [{ channelCode: "CH2" }] }];
  assert.deepEqual((await liveChannels({ categoryId: "epg-now" })).items.map((i) => i.ref), ["live:CH2"]); // sin "in": los "pre"
});

test("liveNow all: en juego y luego los próximos por hora, con state, score y start; sin all, lo de siempre", async () => {
  const { liveNow } = await import("../src/live.js");
  const g = (gameName, gameState, gameTime, score, code) => ({ gameName, gameState, gameTime, score, channelInfoList: [{ channelCode: code }] });
  games = [g("E vs F", "pre", "2026-12-26 20:00", "0-0", "CH1"), g("C vs D", "pre", "2026-12-26 18:30", "0-0", "CH2"),
    g("A vs B", "in", "2026-12-26 15:00", "0-1", "CH1"), g("G vs H", "in", "mal", "x", "CH3"), g("I vs J", "pre", "2026-13-40 10:00", "0-0", "CH4")];
  const all = await liveNow({ all: true });
  assert.deepEqual(all.map((i) => [i.title, i.state, i.score, i.start]), [
    ["A vs B", "in", "0-1", "2026-12-26T15:00:00.000Z"], ["G vs H", "in", undefined, undefined],
    ["C vs D", "pre", undefined, "2026-12-26T18:30:00.000Z"], ["E vs F", "pre", undefined, "2026-12-26T20:00:00.000Z"], ["I vs J", "pre", undefined, undefined]]);
  assert.deepEqual(await liveNow(), [{ id: "CH1", title: "A vs B", ref: "live:CH1" }, { id: "CH3", title: "G vs H", ref: "live:CH3" }]);
});

test("sin sesión epg-now devuelve vacío sin red", async () => {
  resetSession();
  seen = [];
  assert.deepEqual(await liveChannels({ categoryId: "epg-now" }), { items: [] });
  assert.deepEqual(seen, []);
});

test("resolve en vivo mete las tablas o3 del vault en el signContext (y sign() las usa)", async () => {
  const { resolve } = await import("../src/live.js");
  const { sign } = await import("../src/sign-o3.js");
  const { C } = await import("./helpers/consts.js");
  const prevFetch = globalThis.kino.fetch;
  const auth = "http://cdn.example/live?token=abc123&sign_type=cfl&app_ver=1";
  globalThis.kino.fetch = async (url, opts) => {
    const ep = epOf(url);
    if (ep === "v4/startPlayLive") return { status: 200, headers: {}, text: async () => JSON.stringify({ returnCode: "0", data: { liveAddressList: [{ playCode: "PC", license: "LIC" }] } }) };
    if (ep === "v15/getSlbInfo") return { status: 200, headers: {}, text: async () => JSON.stringify({ returnCode: "0", data: { cdn_list: [{ tag: "live", main_addr: "cdn.example", url_list: [{ url: auth }] }] } }) };
    return prevFetch(url, opts);
  };
  try {
    const r = await resolve("live:CH1");
    const ctx = JSON.parse(r.signContext);
    assert.deepEqual(ctx.o3, C.o3);
    assert.ok(r.signContext.length < 4096);
    assert.match(sign({ context: r.signContext }).headers["Content-Auth"], /sign2=[0-9a-f]{32}$/);
  } finally {
    globalThis.kino.fetch = prevFetch;
  }
});

// --- liveSearch ---
const MAIN = Array.from({ length: 160 }, (_, i) => ({ channelCode: "CH" + i, name: "Canal " + i, posterList: [{ type: "icon", fileUrl: "http://img/" + i + ".png" }] }));
MAIN[120].name = "Cámara ESPN Deportes"; // página 3
MAIN[5].name = "Adulto ESPN XXX"; // también está en la columna +18
const pageOf = (all, b) => ({ returnCode: "0", data: { channelList: all.slice((b.pageNum - 1) * 50, b.pageNum * 50) } });
const routes = (restricted = [MAIN[5]]) => (b) => pageOf(b.columnId === 79049 ? restricted : MAIN, b);
const liveCalls = () => seen.filter((s) => s.endsWith("v4/getLiveData")).length;

test("liveSearch encuentra un canal de la página 3, sin acentos ni mayúsculas, con el mismo id/ref/logo que liveChannels", async () => {
  liveData = routes();
  const r = await liveSearch({ query: "CAMARA espn" });
  assert.deepEqual(r.items.map((i) => i.id), ["CH120"]);
  const page3 = (await liveChannels({ categoryId: "78830", cursor: "3" })).items.find((i) => i.id === "CH120");
  assert.deepEqual(r.items[0], page3);
  assert.equal(r.items[0].logo, "https://img/120.png");
});

test("liveSearch: segunda búsqueda sin red, orden exacta > empieza por > contiene, tope de 100", async () => {
  liveData = routes([]);
  await liveSearch({ query: "canal" });
  seen = [];
  const r = await liveSearch({ query: "canal 1" });
  assert.deepEqual(seen, []);
  assert.equal(r.items[0].title, "Canal 1");
  const all = await liveSearch({ query: "canal" });
  assert.equal(all.items.length, 100);
  assert.deepEqual(seen, []);
});

test("liveSearch nunca devuelve canales de columnas +18, aunque estén en Todos", async () => {
  liveData = routes();
  assert.deepEqual((await liveSearch({ query: "adulto" })).items, []);
});

test("liveSearch: si falla la lectura de las columnas +18 lanza y no devuelve nada", async () => {
  liveData = routes();
  const prev = globalThis.kino.fetch;
  globalThis.kino.fetch = async (url, o) => (epOf(url) === "v3/getColumnContents" ? { status: 500, headers: {}, text: async () => "" } : prev(url, o));
  try { await assert.rejects(liveSearch({ query: "canal" })); } finally { globalThis.kino.fetch = prev; }
  liveData = (b) => (b.columnId === 79049 ? { returnCode: "1", errorMessage: "boom" } : routes()(b)); // fallan los canales +18
  await assert.rejects(liveSearch({ query: "canal" }));
});

test("liveSearch: una columna +18 que no existe (portal100023) cuenta como vacía", async () => {
  liveData = (b) => (b.columnId === 79049 ? { returnCode: "portal100023", errorMessage: "x" } : routes()(b));
  assert.deepEqual((await liveSearch({ query: "adulto" })).items.map((i) => i.id), ["CH5"]);
});

test("liveSearch: una página que falla no tira los hits y se reintenta en la siguiente búsqueda", async () => {
  let fail = true;
  liveData = (b) => (fail && b.columnId === 78830 && b.pageNum === 3 ? { returnCode: "1", errorMessage: "boom" } : routes()(b));
  assert.equal((await liveSearch({ query: "canal 7" })).items.length, 11); // CH7 y CH70-79 (páginas 1-2)
  assert.equal((await liveSearch({ query: "camara" })).items.length, 0); // CH120 aún sin cargar
  fail = false;
  assert.deepEqual((await liveSearch({ query: "camara" })).items.map((i) => i.id), ["CH120"]);
});

test("liveSearch: si falla todo y no hay nada en el índice, lanza", async () => {
  liveData = (b) => (b.columnId === 78830 ? { returnCode: "1", errorMessage: "boom" } : routes()(b));
  await assert.rejects(liveSearch({ query: "canal" }));
});

test("liveSearch sin sesión no hace red", async () => {
  resetSession();
  seen = [];
  assert.deepEqual(await liveSearch({ query: "espn" }), { items: [] });
  assert.deepEqual(seen, []);
});

test("liveSearch respeta el presupuesto de tiempo (reloj falso) y limita timeoutMs por petición", async () => {
  const realNow = Date.now, realFetch = globalThis.kino.fetch;
  let clock = 1e12, outs = [];
  Date.now = () => clock;
  cols = [{ id: 78831, name: "Otra" }];
  liveData = (b, o) => { outs.push(o.timeoutMs); clock += 4000; return routes()(b); }; // cada página "tarda" 4 s
  try {
    const r = await liveSearch({ query: "canal 1" });
    assert.equal(liveCalls(), 3); // tras el primer lote ya pasaron 10 s: no empieza otro
    assert.ok(r.items.length > 0);
    assert.ok(outs.every((t) => t >= 1000 && t <= 4000));
    assert.ok(clock - 1e12 < 13000);
  } finally { Date.now = realNow; globalThis.kino.fetch = realFetch; cols = [{ id: 78830, name: "Todos" }, { id: 79049, name: "18+", restricted: "1" }]; }
});

test("liveSearch: columnas +18 ilegibles (sin lista, vacía o con id no válido) lanzan y la siguiente búsqueda buena funciona", async () => {
  liveData = routes();
  for (const bad of [undefined, [], [{ id: "x1", name: "18+", restricted: "1" }]]) {
    cols = bad;
    await assert.rejects(liveSearch({ query: "canal" }));
  }
  cols = [{ id: 78830, name: "Todos" }, { id: 79049, name: "18+", restricted: "1" }];
  assert.ok((await liveSearch({ query: "canal" })).items.length > 0);
});
