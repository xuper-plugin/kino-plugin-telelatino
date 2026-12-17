import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { trialRoute, epOf } from "./trial-route.js";
import { withConsts } from "./helpers/consts.js";

const enc = (o) => ({ status: 200, headers: {}, text: async () => JSON.stringify(o) });
const b64url = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const IAT = Math.floor(Date.now() / 1000);
const JWT = `h.${b64url({ iat: IAT, exp: IAT + 12 * 3600 })}.s`;

const asset = (id, extra) => ({ contentId: id, name: "Peli " + id, type: "1", releaseTime: "2022-01-04",
  posterList: [{ fileUrl: "http://p/" + id + ".jpg", fileType: "poster" }, { fileUrl: "http://p/s" + id + ".jpg", fileType: "stage" }], ...extra });
const ROWS = [
  { name: "2026 Películas", code: "c1", assetList: [asset("C1", { score: "8.2" }), asset("C2")] },
  { name: "Telenovelas", code: "c2", assetList: [asset("S1", { type: "0", name: "Novela T1" })] },
];
let rowsAns = ROWS;
let featAns = [];
let failTrial = false;
const _store = new Map();
globalThis.kino = withConsts({
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  storage: { get: (k) => _store.get(k) ?? null, set: (k, v) => void _store.set(k, v), remove: (k) => void _store.delete(k) },
  fetch: async (url) => {
    const ep = epOf(url);
    if (failTrial) throw new Error("network");
    const tr = trialRoute(ep, 1);
    if (tr) return enc(tr);
    if (ep === "getNextColumns") return enc({ returnCode: "0", data: { recommendList: rowsAns } });
    if (ep === "v3/getRecommends") return enc({ returnCode: "0", data: { recommendList: featAns } });
    if (ep === "blSearchByName") return enc({ returnCode: "0", data: { searchItemList: [{ itemList: [asset("X1"), asset("X2")] }] } });
    return enc({ returnCode: "1", errorMessage: "no route " + ep });
  },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
});

const { accountMeta, resetSession } = await import("../src/auth.js");
const { screen, screenEvent } = await import("../src/plugin.js");

beforeEach(() => { _store.set("welcomed", "{}"); _store.delete("homeSnap"); resetSession(); rowsAns = ROWS; featAns = []; failTrial = false; });
// la cache persistente de arte/logos TMDB (artCache) no pasa de un test a otro
const { resetArtCache, resetLogoCache } = await import("../src/artCache.js");
beforeEach(() => { _store.delete("tltv:art3"); _store.delete("tltv:logo1"); resetArtCache(); resetLogoCache(); });

test("accountMeta: exp del JWT y fin de la membresía activa", () => {
  const data = { jwtToken: JWT, remainingDays: 5, authInfoList: [{ status: "1", invalidTime: "2030-12-13 18:11:20" }, { status: "0", invalidTime: "2027-01-01 00:00:00" }] };
  const m = accountMeta(data, 5);
  assert.equal(m.tokenExp, (IAT + 12 * 3600) * 1000);
  assert.equal(m.remainingDays, 5);
  assert.equal(m.memberUntil, "2030-12-13 18:11:20");
  assert.equal(accountMeta({}, 5).tokenExp, 0);
});

test("open activa el trial anónimo, carga las filas reales del portal y main dibuja el Home", async () => {
  const ans = await screenEvent({ name: "open", state: {} });
  assert.equal(ans.state.account.remainingDays, 3);
  assert.equal(ans.state.homeError, null);
  assert.deepEqual(ans.state.home.map((r) => r.title), ["2026 Películas", "Telenovelas"]);
  const tree = JSON.stringify(await screen({ state: ans.state, route: { name: "main" } }));
  assert.match(tree, /titleRail/);
  // Configuración (sin icono en el UI, pero el handler/página siguen): sesión anónima y días de prueba
  assert.deepEqual((await screenEvent({ name: "toSettings", state: ans.state })).route, { push: "settings" });
  const set = JSON.stringify(await screen({ state: ans.state, route: { name: "settings" } }));
  assert.match(set, /días restantes/);
  assert.match(set, /"text":"3"/);
  assert.match(set, /Sesión anónima/);
});

test("sin red: open deja la pantalla de reintento", async () => {
  failTrial = true;
  const open = await screenEvent({ name: "open", state: {} });
  assert.equal(open.state.account, null);
  assert.ok(open.state.loadError);
  assert.match(JSON.stringify(await screen({ state: open.state, route: { name: "main" } })), /retry/);
});

test("el estado con 12 filas x 15 ítems cabe en el tope de 64 KB", async () => {
  const big = (i) => ({ name: "Fila " + i, code: "c" + i, assetList: Array.from({ length: 15 }, (_, j) => asset("C" + i + "_" + j, {
    name: "Una película con un título bastante largo " + j, description: "x".repeat(900),
    posterList: [{ fileUrl: "http://img.example.com/" + "p".repeat(150) + j + ".jpg", fileType: "poster" },
      { fileUrl: "http://img.example.com/" + "s".repeat(150) + j + ".jpg", fileType: "stage" }] })) });
  rowsAns = Array.from({ length: 12 }, (_, i) => big(i));
  const open = await screenEvent({ name: "open", state: {} });
  const st = open.state;
  assert.ok(st.home.length >= 4); // las 3 secciones devuelven las mismas filas: dedupe por nombre
  assert.equal(st.home[0].items.length, 15);
  const full = { ...st, home: Array.from({ length: 12 }, (_, i) => ({ ...st.home[0], id: "R" + i })) };
  assert.ok(JSON.stringify(full).length < 64000, String(JSON.stringify(full).length));
});

test("featured: usa los destacados reales (banner) y, si no hay, deriva del Home", async () => {
  featAns = [{ recommendCode: "latinotvod_featured01", contentList: [asset("F1", { posterList: [
    { fileUrl: "http://p/pf.jpg", fileType: "poster" }, { fileUrl: "http://p/bf.jpg", fileType: "banner" }] })] }];
  let open = await screenEvent({ name: "open", state: {} });
  assert.equal(open.state.featured.length, 1);
  assert.equal(open.state.featured[0].id, "F1");
  assert.equal(open.state.featured[0].backdrop, "https://p/bf.jpg");
  featAns = [];
  resetSession(); _store.delete("homeSnap"); // el open usa el snapshot del home si lo hay
  open = await screenEvent({ name: "open", state: {} });
  assert.equal(open.state.featured[0].id, "C1"); // derivado de la primera fila
  assert.equal(open.state.featured[0].backdrop, "https://p/sC1.jpg");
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
  for (const t of ["PageView", "heroCard", "GridView", "Ver ahora", "7.5", '"q":""']) assert.ok(has(tree, t), t);
  // header como Megavideo: cápsulas surface (sin icono de ajustes)
  for (const k of ["brandPill", "searchHolder"]) assert.ok(has(tree, `"key":"${k}"`), k);
  assert.equal(has(tree, "settingsPill"), false); // icono de ajustes quitado del header
  assert.equal(has(tree, "searchScreen"), false);
  assert.equal(has(tree, '"close"'), false); // el Cerrar flotante es de Kino
});

test("Home sin immersive: appBar con mergeWithKinoBar y sin immersive ni fila de marca", async () => {
  const tree = await screen({ state: homeState(), route: { name: "main" } });
  assert.equal(tree.immersive, undefined);
  assert.equal(tree.appBar.mergeWithKinoBar, true);
  assert.ok(has(tree.appBar.actions, "searchScreen"));
  assert.equal(has(tree.appBar.actions, "toSettings"), false); // icono de ajustes quitado de la barra
  assert.equal(has(tree.body, "brandPill"), false);
});

test("openGenre carga la categoría con browse real y la pinta paginada", async () => {
  const ans = await screenEvent({ name: "openGenre", arg: "B", state: homeState() });
  assert.equal(ans.route.push, "category");
  assert.equal(ans.route.params.id, "B");
  assert.equal(ans.state.catId, "B"); // guardó el browse en el estado (no reusa el preview del home)
  // render con ítems cargados a mano (browse no corre sin sesión en el test)
  const st = homeState({ catId: "B", catItems: [item(1), item(2)], catNext: "2" });
  const tree = JSON.parse(JSON.stringify(await screen({ state: st, route: { name: "category", params: { id: "B" } } })));
  assert.equal(tree.appBar.title, "Drama");
  const grid = tree.body.children.find((n) => n.type === "titleGrid");
  assert.equal(grid.items.length, 2);
  assert.equal(grid.flex, 1);
  assert.equal(grid.columns, 3);
  // el titleGrid paginado no puede tener un SingleChildScrollView de ancestro (Kino lo dibujaría plano)
  const noScrollAncestor = (n, under) => n.type === "titleGrid" ? !under
    : (n.children || []).every((k) => noScrollAncestor(k, under || n.type === "SingleChildScrollView"));
  assert.ok(noScrollAncestor(tree, false));
  const tvTree = JSON.parse(JSON.stringify(await screen({ state: st, route: { name: "category", params: { id: "B" } }, device: "tv" })));
  assert.equal(tvTree.body.children.find((n) => n.type === "titleGrid").columns, 6);
  assert.ok(noScrollAncestor(tvTree, false));
  assert.deepEqual(grid.onEndReached, { event: "catMore" }); // pagina al llegar al final
  assert.equal(grid.done, false); // hay catNext
  assert.equal(await screenEvent({ name: "catMore", state: homeState({ catId: "B", catItems: [item(1)], catNext: null }) }), null); // sin next no pagina
});

test("lazy: la pantalla de género pide el tic y catEnrich mete pósters de TMDB (sin bloquear el open)", async () => {
  const log = [];
  globalThis.kino.tmdb = tmdbFake(log);
  try {
    const st = homeState({ catId: "B", catItems: [{ id: "x", title: "Peli", year: "2022", kind: "movie", poster: "https://p/x.jpg" }], catNext: null, catEnrichPending: true });
    const tree = await screen({ state: st, route: { name: "category", params: { id: "B" } } });
    assert.deepEqual(tree.every, { ms: 1200, event: "catEnrich" }); // el render pide el tic, no enriquece inline
    const out = (await screenEvent({ name: "catEnrich", state: st })).state;
    assert.equal(out.catEnrichPending, false); // el tic apaga el timer (una vez)
    assert.equal(out.catItems[0].poster, "https://image.tmdb.org/t/p/w342/p.jpg");
    assert.equal((await screen({ state: out, route: { name: "category", params: { id: "B" } } })).every, undefined); // ya enriquecido: no repite
  } finally { delete globalThis.kino.tmdb; }
});

test("mosaicos de género: Card con Stack (imagen de fondo + capa + texto); sin imagen solo el texto", async () => {
  (await import("../src/adultGate.js")).noteAdults({ adultsUnlocked: false }); // un Kino que informa su bloqueo +18: el +18 se ofrece
  const st = homeState();
  st.home[0].img = "https://p/b1.jpg";
  const tree = JSON.parse(JSON.stringify(await screen({ state: st, route: { name: "main" } })));
  const kids = tree.body.children[0].children;
  const cards = kids.find((n) => n.type === "GridView").children;
  assert.deepEqual(cards.map((c) => c.key), ["genre-A", "genre-B", "genre-adult"]);
  assert.deepEqual(cards[1].onTap, { event: "openGenre", arg: "B" });
  assert.equal(cards[2].onTap, "toAdult"); // el tile +18 siempre está y abre el gate
  const stack = cards[0].children[0];
  assert.equal(stack.type, "Stack");
  assert.deepEqual(stack.children.map((n) => n.type), ["Image", "Column", "Text"]);
  assert.equal(stack.children[0].url, "https://p/b1.jpg");
  assert.equal(has(cards[0], "Row"), false);
  assert.deepEqual(cards[1].children[0].children.map((n) => n.type), ["Text"]); // sin imagen
  assert.deepEqual(kids.filter((n) => n.type === "titleRail").map((n) => n.size), ["large", "medium"]);
});

test("fila en vivo: tarjetas escudo-vs-escudo con go.play y nombres (no titleRail)", async () => {
  const live = { id: "en-vivo-ahora", title: "⚽ En vivo ahora", titleEn: "⚽ Live now", ref: "", items: [
    { id: "ch1", ref: "live:ch1", title: "Alfa vs Beta", kind: "live", teamA: "Alfa", teamB: "Beta", crestA: "https://c/a.png", crestB: "https://c/b.png" } ] };
  const st = homeState({ home: [live, { id: "A", title: "Acción", ref: "g:A", items: [item(1)] }] });
  const kids = JSON.parse(JSON.stringify(await screen({ state: st, route: { name: "main" } }))).body.children[0].children;
  const grid = kids.find((n) => n.key === "live-grid");
  assert.ok(grid, "live-grid presente");
  const card = JSON.stringify(grid.children[0]);
  assert.match(card, /"play":\{"ref":"live:ch1","kind":"live"/); // go.play reproduce el canal
  assert.match(card, /Alfa/); assert.match(card, /Beta/); // nombres debajo
  assert.match(card, /c\/a\.png/); assert.match(card, /c\/b\.png/); // ambos escudos
  assert.equal(kids.some((n) => n.type === "titleRail" && n.key === "row-en-vivo-ahora"), false); // no como titleRail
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


test("pwKofi y pwCafecito abren la URL", async () => {
  assert.deepEqual(await screenEvent({ name: "pwKofi", state: {} }), { go: { url: { href: "https://ko-fi.com/xuperplugins", title: "TeleLatino" } } });
  assert.equal((await screenEvent({ name: "pwCafecito", state: {} })).go.url.href, "https://cafecito.app/xuperpluginx");
});

// ── enriquecido TMDB de la pantalla ──
const tmdbFake = (log) => async (path, params) => {
  log.push([path, params]);
  const q = params.query;
  if (q === "Sin match") return { results: [] };
  const tv = path === "/search/tv";
  return { results: [{ id: 7, [tv ? "name" : "title"]: q, poster_path: "/p.jpg", backdrop_path: "/b.jpg", popularity: 5 }] };
};

test("lazy: open pinta portal y pide el tic; el tic enrich mete TMDB (w342/w780/w1280) y apaga el timer", async () => {
  const log = [];
  globalThis.kino.tmdb = tmdbFake(log);
  rowsAns = [{ name: "Fila", code: "c1", assetList: [asset("C1"), asset("S1", { type: "0", name: "Novela T1" }), asset("N1", { name: "Sin match" })] }];
  try {
    // open: imágenes del portal (rápido, sin TMDB) y pide el tic de fondo
    const open = (await screenEvent({ name: "open", state: {} })).state;
    assert.equal(open.home[0].items[0].poster, "https://p/C1.jpg");
    assert.equal(open.enrichPending, true);
    const tree = await screen({ state: open, route: { name: "main" }, caps: [], insets: {} });
    assert.deepEqual(tree.every, { ms: 1500, event: "enrich" });
    // tic enrich: TMDB con tamaños por superficie, y apaga enrichPending
    const st = (await screenEvent({ name: "enrich", state: open })).state;
    assert.equal(st.enrichPending, false);
    const items = Object.fromEntries(st.home[0].items.map((i) => [i.id, i]));
    assert.equal(items.C1.poster, "/p.jpg"); // el estado guarda el póster TMDB w342 corto; screen() lo rearma
    assert.ok(has(await screen({ state: { ...open, ...st }, route: { name: "main" }, caps: [], insets: {} }), '"poster":"https://image.tmdb.org/t/p/w342/p.jpg"'));
    assert.equal(items.N1.poster, "https://p/N1.jpg");
    assert.equal(st.home[0].img, "https://image.tmdb.org/t/p/w780/b.jpg");
    assert.equal(st.featured[0].backdrop, "https://image.tmdb.org/t/p/w1280/b.jpg");
    assert.ok(log.some(([p, q]) => p === "/search/tv" && q.first_air_date_year === "2022"));
    assert.ok(log.some(([p, q]) => p === "/search/movie" && q.year === "2022"));
    // ya enriquecido: screen() no vuelve a pedir el tic
    assert.equal((await screen({ state: st, route: { name: "main" }, caps: [], insets: {} })).every, undefined);
  } finally { delete globalThis.kino.tmdb; }
});

test("open sin kino.tmdb: todo cae a la imagen del portal", async () => {
  const st = (await screenEvent({ name: "open", state: {} })).state;
  assert.equal(st.home[0].items[0].poster, "https://p/C1.jpg");
  assert.equal(st.home[0].img, "https://p/sC1.jpg");
});

test("enrichArt: tope MAX=40 y respeta el deadline", async () => {
  const { enrichArt } = await import("../src/screen.js");
  const mk = () => [{ id: "R", items: Array.from({ length: 60 }, (_, i) => ({ id: "I" + i, title: "T" + i, kind: "movie", poster: "x" })) }];
  let n = 0;
  const tmdb = { art: async () => { n++; return { poster: "P", backdrop: "B", backdropLarge: "L" }; } };
  const rows = mk();
  await enrichArt(rows, [], tmdb, Date.now() + 9000);
  assert.equal(n, 40);
  assert.equal(rows[0].items[0].poster, "P");
  assert.equal(rows[0].items[59].poster, "x");
  n = 0;
  await enrichArt(mk(), [], tmdb, Date.now() + 100); // menos de 500 ms: nada
  assert.equal(n, 0);
  await enrichArt(mk(), [], { art: async () => { throw new Error("x"); } }); // no rompe
});

// ── Filtrar ──
test("Filtrar: toFilter carga secciones+facetas+resultados; setFilter/setSection re-consultan", async () => {
  const seen = [];
  const prev = globalThis.kino.fetch;
  globalThis.kino.fetch = async (url, opts) => {
    const ep = epOf(url);
    if (ep === "v3/getColumnContents") return enc({ returnCode: "0", data: { childColumnList: [3721, 3723, 3724, 3725, 71841].map((columnId) => ({ columnId })) } });
    if (ep === "v3/filterGenre") return enc({ returnCode: "0", data: { tags: ["Action"], originalCountry: ["US"], year: ["2026"], audio: [{ key: "spa", value: "Spanish" }] } });
    if (ep === "v3/filterByContent") { seen.push(ep); return enc({ returnCode: "0", data: { totalSize: 1, assetList: [{ contentId: 5, name: "F", programType: "movie", posterList: [{ fileUrl: "http://p/5.jpg", fileType: "icon" }] }] } }); }
    return prev(url, opts);
  };
  try {
    const open = (await screenEvent({ name: "open", state: {} })).state;
    const a = await screenEvent({ name: "toFilter", state: open });
    assert.deepEqual(a.route, { push: "filtrar" });
    assert.deepEqual(a.state.filterSections.map((s) => s.id), [3723, 3724, 3725, 71841]);
    const st = { ...open, ...a.state };
    const tree = JSON.stringify(await screen({ state: st, route: { name: "filtrar" } }));
    for (const x of ["titleGrid", "pickFacet", "setSection", "Género", "https://p/5.jpg"]) assert.ok(tree.includes(x), x);
    const b = await screenEvent({ name: "setFilter", arg: "spa", state: st, route: { name: "filterPick", params: { facet: "audio" } } });
    assert.deepEqual(b.route, { pop: true });
    assert.equal(b.state.filter.audio, "spa");
    assert.equal(b.state.filter.columnId, 3723);
    const st2 = { ...st, ...b.state };
    assert.ok(JSON.stringify(await screen({ state: st2, route: { name: "filtrar" } })).includes("Spanish"));
    assert.ok(JSON.stringify(await screen({ state: st2, route: { name: "filterPick", params: { facet: "audio" } } })).includes("setFilter"));
    const c = await screenEvent({ name: "setSection", arg: 3724, state: st2 });
    assert.equal(c.state.filter.columnId, 3724);
    assert.equal(c.state.filter.audio, "spa");
    const d = await screenEvent({ name: "clearFilter", state: { ...st2, ...c.state } });
    assert.deepEqual(d.state.filter, { columnId: 3724, tags: "", year: "", audio: "", originalCountry: "" });
    assert.equal(seen.length, 4); // 1 filterByContent por cambio
  } finally { globalThis.kino.fetch = prev; }
});

test("+18: lo gobierna el bloqueo nativo de Kino (adultsUnlocked del contexto, go.adultUnlock); sin ajuste ni código del plugin", async () => {
  const { resetAdults } = await import("../src/adultGate.js");
  const removed = [];
  const store = new Map([["tltv:adultOk", "1"]]); // el desbloqueo sin código de 0.6.29: ya no cuenta
  globalThis.kino.storage = { get: (k) => store.get(k) ?? null, set: (k, v) => void store.set(k, v), remove: (k) => { removed.push(k); store.delete(k); } };
  const m = JSON.parse((await import("node:fs")).readFileSync(new URL("../kino-plugin.json", import.meta.url), "utf8"));
  assert.ok(!m.settings.some((s) => s.key === "parental"), "sin ajuste propio de control parental");
  // un Kino que no informa su bloqueo: el +18 no se ofrece
  resetAdults();
  assert.equal(await screenEvent({ name: "toAdult", state: {} }), null);
  // Kino bloqueado: aviso; "Desbloquear" abre la sección y pide el código nativo (go.adultUnlock)
  const r = await screenEvent({ name: "toAdult", state: {}, adultsUnlocked: false });
  assert.ok(r.dialog && !r.route);
  assert.ok(removed.includes("tltv:adultOk") && !store.has("tltv:adultOk"), "la marca vieja se borra");
  assert.deepEqual(r.dialog.buttons.map((b) => b.event), ["adultGate", undefined]);
  assert.deepEqual(await screenEvent({ name: "adultGate", state: {}, adultsUnlocked: false }), { route: { push: "adultos" }, go: { adultUnlock: true } });
  const locked = JSON.stringify(await screen({ route: { name: "adultos" }, state: { account: {}, adultCats: [{ id: "1", name: "X" }] }, adultsUnlocked: false }));
  assert.match(locked, /"onPressed":\{"go":\{"adultUnlock":true\}\}/);
  assert.doesNotMatch(locked, /acat-1/, "nada del +18 a la vista");
  assert.equal(await screenEvent({ name: "adultSearch", value: "x", state: {}, adultsUnlocked: false }), null);
  assert.equal(await screenEvent({ name: "openAdultCat", arg: "1", state: {}, adultsUnlocked: false }), null);
  assert.equal(await screenEvent({ name: "adultLoad", state: {}, adultsUnlocked: false }), null);
  // Kino desbloqueado (aceptó su código y redibujó): la sección pide sus categorías sola y entrar va directo
  const open = await screen({ route: { name: "adultos" }, state: { account: {} }, adultsUnlocked: true });
  assert.deepEqual(open.every, { ms: 1000, event: "adultLoad" });
  const loaded = await screenEvent({ name: "adultLoad", state: {}, adultsUnlocked: true });
  assert.ok(Array.isArray(loaded.state.adultCats));
  assert.deepEqual(await screenEvent({ name: "toAdult", state: { adultCats: [] }, adultsUnlocked: true }), { route: { push: "adultos" } });
  resetAdults();
  globalThis.kino.storage = withConsts({ storage: { get: (k) => _store.get(k) ?? null, set: (k, v) => void _store.set(k, v), remove: (k) => void _store.delete(k) } }).storage;
});

test("adultSearch: parcha adultSearchItems; vacio no rompe", async () => {
  const { noteAdults, resetAdults } = await import("../src/adultGate.js");
  noteAdults({ adultsUnlocked: true }); // el +18 de Kino desbloqueado
  try {
  const r = await screenEvent({ name: "adultSearch", value: "hola", state: {} });
  assert.deepEqual(r.state.adultSearchItems.map((i) => i.id), ["X1", "X2"]);
  assert.equal(await screenEvent({ name: "adultSearch", value: "  ", state: {} }), null);
  assert.deepEqual((await screenEvent({ name: "adultClear", state: {} })).state.adultSearchItems, null);
  } finally { resetAdults(); }
});

test("openAdultCat: arg string empuja la ruta con ese id (no objeto)", async () => {
  const { noteAdults, resetAdults } = await import("../src/adultGate.js");
  noteAdults({ adultsUnlocked: true }); // el +18 de Kino desbloqueado
  try {
  const r = await screenEvent({ name: "openAdultCat", arg: "4030", state: { adultCats: [{ id: "4030", name: "X" }] } });
  assert.equal(r.route.push, "adultos-cat");
  assert.equal(r.route.params.id, "4030"); // arg objeto daría "[object Object]"
  assert.equal(await screenEvent({ name: "openAdultCat", arg: "", state: {} }), null);
  } finally { resetAdults(); }
});

test("género: aviso catMoreHint solo con catNext (teléfono y TV)", async () => {
  const { checkScreenTree } = await import("../sdk/screen.mjs");
  for (const device of ["phone", "tv"]) {
    const get = async (catNext) => JSON.parse(JSON.stringify(await screen({ device, state: homeState({ catId: "B", catItems: [item(1), item(2)], catNext }), route: { name: "category", params: { id: "B" } } })));
    const full = await get("2");
    const kids = full.body.children;
    const btn = kids.find((n) => n.key === "catMoreHint");
    assert.equal(btn.text, "Cargando más contenido…", device);
    assert.ok(kids.indexOf(btn) > kids.findIndex((n) => n.type === "titleGrid"), "debajo del grid");
    assert.equal(kids.find((n) => n.type === "titleGrid").key, "cat-B");
    assert.deepEqual(checkScreenTree(full, "es", undefined, { apiVersion: 35 }).dropped, [], device);
    assert.ok(!(await get(null)).body.children.some((n) => n.key === "catMoreHint"), device + " sin catNext");
  }
});

test("catEnrich: TMDB rechaza (rate_limited) → sigue pendiente y espera 10 s antes de otra ronda; tras 6 rondas para", async () => {
  const items = Array.from({ length: 12 }, (_, n) => ({ id: "rl" + n, ref: "r" + n, title: "Sin respuesta " + n, kind: "movie", poster: "https://portal/p.jpg" }));
  const had = globalThis.kino.tmdb;
  globalThis.kino.tmdb = async () => { throw Object.assign(new Error("rate_limited"), { code: "rate_limited" }); };
  try {
    const a = await screenEvent({ name: "catEnrich", state: { catItems: items, catEnrichPending: true } });
    assert.equal(a.state.catEnrichPending, true);
    assert.equal(a.state.catEnrichRound, 1);
    assert.ok(a.state.catEnrichAt > 0);
    assert.equal(a.state.catItems.length, 12, "the page is kept");
    assert.equal(await screenEvent({ name: "catEnrich", state: { catItems: items, catEnrichPending: true, catEnrichRound: 1, catEnrichAt: Date.now() } }), null, "inside the 10 s window: no call");
    const last = await screenEvent({ name: "catEnrich", state: { catItems: items, catEnrichPending: true, catEnrichRound: 5, catEnrichAt: Date.now() - 11000 } });
    assert.equal(last.state.catEnrichPending, false, "6 rounds at most");
  } finally { globalThis.kino.tmdb = had; }
});

const isWelcomedT = () => _store.has("welcomed");
const enterBtn = (tree) => { let hit; const walk = (n) => { if (!n || typeof n !== "object" || hit) return; if (n.key === "pwEnter") { hit = n; return; } Object.values(n).forEach(walk); }; walk(tree); return hit; };

test("bienvenida: solo la primera vez; primer cuadro, open carga detrás, Ingresar muestra el inicio", async () => {
  _store.delete("welcomed");
  let tree = await screen({ state: {}, device: "tv" });
  assert.ok(has(tree, "pwEnter") && has(tree, "pwQr") && !has(tree, '"key":"loading"'));
  assert.equal(enterBtn(tree).loading, undefined); // enfocable: un botón con loading no toma el foco
  assert.equal(enterBtn(tree).labelText, "Cargando…");
  const open = await screenEvent({ name: "open", state: {} });
  assert.equal(open.state.welcomed, false);
  assert.equal(open.focus, "pwEnter");
  assert.ok(Array.isArray(open.state.home) && open.state.home.length);
  tree = await screen({ state: open.state, device: "tv" });
  assert.ok(has(tree, "pwEnter") && !has(tree, "pwKofi") && !has(tree, "pwLogo") && has(tree, "pwQr"));
  assert.equal(enterBtn(tree).loading, undefined);
  assert.equal(enterBtn(tree).labelText, "Ingresar a TeleLatino");
  assert.equal(enterBtn(tree).labelTextEn, "Enter TeleLatino");
  const st = { ...open.state, ...(await screenEvent({ name: "pwEnter", state: open.state })).state };
  assert.equal(isWelcomedT(), true);
  tree = await screen({ state: st });
  assert.ok(!has(tree, "pwEnter") && !has(tree, '"key":"loading"'));
  assert.ok(!has(await screen({ state: {} }), "pwEnter")); // la segunda vez no sale, ni en el primer cuadro
  assert.equal((await screenEvent({ name: "open", state: {} })).state.welcomed, true);
  assert.ok(has(await screen({ state: {}, device: "phone" }), "pwEnter") === false);
});

test("bienvenida: el error sale tras Ingresar; el teléfono conserva Ko-fi/Cafecito", async () => {
  _store.delete("welcomed");
  const bad = { ready: true, welcomed: false, constsError: "not_member", account: null };
  assert.ok(has(await screen({ state: bad }), "pwEnter"));
  assert.ok(has(await screen({ state: bad }), "pwKofi") && has(await screen({ state: bad }), "pwCafecito"));
  assert.ok(has(await screen({ state: { ...bad, welcomed: true } }), "retry"));
});

test("open sin constantes (vault no disponible) muestra la página de activación con retry", async () => {
  const { _resetConsts } = await import("../src/consts.js");
  const prev = globalThis.kino;
  globalThis.kino = { ...prev, storage: { get: () => null, set() {}, remove() {} }, vault: { get: async () => { throw Object.assign(new Error("x"), { code: "not_member" }); } } };
  _resetConsts();
  try {
    const ans = await screenEvent({ name: "open", state: {} });
    assert.equal(ans.state.constsError, "not_member");
    assert.match(JSON.stringify(await screen({ state: ans.state, route: null })), /pwEnter/); // sin storage: bienvenida primero
    const tree = JSON.stringify(await screen({ state: { ...ans.state, welcomed: true }, route: null, caps: [], insets: {} }));
    assert.match(tree, /miembros del grupo de Kino/);
    assert.match(tree, /"onPressed":"retry"/);
  } finally {
    globalThis.kino = prev;
    _resetConsts();
  }
});

test("bienvenida: Ingresar pulsado mientras open carga: open no vuelve a mostrar la bienvenida", async () => {
  _store.delete("welcomed");
  const pending = screenEvent({ name: "open", state: {} });
  await screenEvent({ name: "pwEnter", state: {} });
  const open = await pending;
  assert.equal(open.state.welcomed, true);
  assert.equal(open.focus, undefined);
});

// ── TMDB por defecto con cache (artCache) ──
test("enrichArt: cache persistente; sin match recordado; un fallo de TMDB no se recuerda", async () => {
  const { enrichArt } = await import("../src/screen.js");
  const { cachedArt, resetArtCache } = await import("../src/artCache.js");
  let n = 0;
  const mk = () => [{ id: "R", items: [{ id: "A", title: "A", kind: "movie", poster: "x" }, { id: "B", title: "B", kind: "movie", poster: "x" }, { id: "F", title: "F", kind: "movie", poster: "x" }] }];
  const tmdb = { artRaw: async ({ title }) => { n++; if (title === "A") return { poster: "https://image.tmdb.org/t/p/w342/a.jpg", backdrop: "https://image.tmdb.org/t/p/w780/a.jpg", backdropLarge: "https://image.tmdb.org/t/p/w1280/a.jpg" }; if (title === "B") return null; return undefined; } };
  const r1 = mk();
  await enrichArt(r1, [], tmdb, Date.now() + 9000);
  assert.equal(r1[0].items[0].poster, "https://image.tmdb.org/t/p/w342/a.jpg");
  assert.equal(r1[0].items[1].poster, "x");
  assert.equal(cachedArt("B"), null);
  assert.equal(cachedArt("F"), undefined);
  resetArtCache(); // relee de kino.storage
  n = 0;
  const r2 = mk();
  await enrichArt(r2, [], tmdb, Date.now() + 9000);
  assert.equal(r2[0].items[0].poster, "https://image.tmdb.org/t/p/w342/a.jpg"); // de la cache
  assert.equal(n, 1); // solo F se reintenta
});

test("artCache: rutas de cualquier tamaño (w500/w1280) se cachean; entrada dañada = desconocida; art vacío no pisa el portal", async () => {
  const { rememberArt, cachedArt: ca, resetArtCache: reset } = await import("../src/artCache.js");
  reset();
  rememberArt("W1", { poster: "https://image.tmdb.org/t/p/w500/p.jpg", backdrop: "https://image.tmdb.org/t/p/w1280/b.jpg" });
  assert.equal(ca("W1").poster, "https://image.tmdb.org/t/p/w342/p.jpg");
  assert.equal(ca("W1").backdropLarge, "https://image.tmdb.org/t/p/w1280/b.jpg");
  rememberArt("W2", { poster: "", backdrop: "" });
  assert.equal(ca("W2"), undefined);
  const { withCachedArt } = await import("../src/catalog.js");
  rememberArt("W3", { poster: "", backdrop: "https://image.tmdb.org/t/p/w780/b.jpg" });
  const [i] = withCachedArt([{ id: "W3", kind: "movie", poster: "https://portal/p.jpg" }]);
  assert.equal(i.poster, "https://portal/p.jpg");
});

test("artCache: tope de 300 entradas en art3 y logo1 (caben en los 256 KB del storage)", async () => {
  const ac = await import("../src/artCache.js");
  ac.resetArtCache(); ac.resetLogoCache();
  for (let i = 0; i < 310; i++) { ac.rememberArt("A" + i, { poster: `https://image.tmdb.org/t/p/w342/p${i}.jpg`, backdrop: "" }); ac.rememberLogo("A" + i, `/l${i}.png`); }
  ac.saveArt(); ac.saveLogos();
  assert.equal(Object.keys(JSON.parse(_store.get("tltv:art3"))).length, 300);
  assert.equal(Object.keys(JSON.parse(_store.get("tltv:logo1"))).length, 300);
  assert.equal(ac.cachedArt("A0"), undefined, "sale la más vieja");
  assert.ok(ac.cachedArt("A309"));
});

test("logoRound: el logo de home.json se respeta; solo se buscan en TMDB los títulos sin lg", async () => {
  const { logoRound } = await import("../src/screen.js");
  const asked = [];
  const tmdb = { artRaw: async ({ title }) => { asked.push(title); return { tmdbId: 5, poster: "https://image.tmdb.org/t/p/w342/q.jpg" }; }, logo: async () => "/l.png" };
  const home = [{ id: "R", items: [{ id: "LG1", title: "Con logo", kind: "movie", lg: "/hj.png" }, { id: "LG2", title: "Sin logo", kind: "movie" }, { id: "LV", title: "A vs B", kind: "live" }] }];
  const out = (await logoRound({ home }, tmdb)).state;
  assert.deepEqual(asked, ["Sin logo"]);
  assert.equal(out.home[0].items[0].lg, "/hj.png");
  assert.equal(out.home[0].items[1].lg, "/l.png");
  assert.equal(out.home[0].items[2].lg, undefined);
  assert.equal(out.logoEnrichPending, false);
  const tree = await screen({ state: { ready: true, welcomed: true, account: { remainingDays: 3 }, home: [{ id: "R", items: [{ id: "LG2", title: "Sin logo", kind: "movie", poster: "p" }] }] }, route: { name: "main" }, device: "tv", caps: ["focusLogo", "focusDetails"], insets: {} });
  assert.deepEqual(tree.every, { ms: 1200, event: "logoEnrich" });
});

// ── modo relay (backend) en la pantalla ──
const RELAY_KEYS = ["tltv:mode", "tltv:relay:notmember", "tltv:relay:mintFail", "tltv:relay:minKino"];
const inRelayMode = async (f) => {
  const { setRelayMode } = await import("../src/relay/mode.js");
  setRelayMode();
  try { return await f(); } finally { RELAY_KEYS.forEach((k) => _store.delete(k)); }
};

test("relayBlock: not_member muestra el aviso del grupo", async () => {
  await inRelayMode(async () => {
    _store.set("tltv:relay:notmember", "1");
    const ans = await screenEvent({ name: "open", state: {} });
    assert.equal(ans.state.account, null);
    assert.equal(ans.state.constsError, "not_member");
    const tree = JSON.stringify(await screen({ state: ans.state, route: { name: "main" }, caps: [], insets: {} }));
    assert.match(tree, /miembros del grupo de Kino/);
    assert.match(tree, /"onPressed":"retry"/);
  });
});

test("kinoTooOld → updateKinoView", async () => {
  const had = globalThis.kino.appVersion;
  globalThis.kino.appVersion = "0.9.0";
  try {
    await inRelayMode(async () => {
      const ans = await screenEvent({ name: "open", state: {} });
      assert.equal(ans.state.constsError, "update_kino");
      const { updateKinoView } = await import("../src/relay/kinoGate.js");
      assert.deepEqual(await screen({ state: ans.state, route: { name: "main" }, caps: [], insets: {} }), updateKinoView());
    });
  } finally { if (had === undefined) delete globalThis.kino.appVersion; else globalThis.kino.appVersion = had; }
});

test('settings en modo relay muestra "Modo alterno activo"', async () => {
  const tree = JSON.stringify(await screen({ state: { ready: true, welcomed: true, account: { relay: true } }, route: { name: "settings" } }));
  assert.match(tree, /Modo alterno activo/);
  assert.match(tree, /TeleLatino TV está usando el servidor alterno/);
  assert.doesNotMatch(tree, /días restantes/);
});

test("invitación de pantalla de inicio: celular una vez arriba, TV nunca, pinYes/pinNo la cierran", async () => {
  _store.delete("pin1");
  const count = (tree) => JSON.stringify(tree).split('"key":"home-pin"').length - 1;
  const phone = await screen({ state: homeState(), route: { name: "main" } });
  assert.equal(count(phone), 1);
  assert.ok(has(phone, "Agrega TeleLatino TV a tu pantalla de inicio"));
  assert.equal(phone.body.children[0].children[0].key, "home-pin"); // lo primero bajo la barra
  assert.equal(count(await screen({ state: homeState(), route: { name: "main" }, device: "tv" })), 0);
  const yes = await screenEvent({ name: "pinYes", state: homeState() });
  assert.deepEqual(yes.go, { addShortcut: true });
  assert.ok(yes.state);
  assert.equal(count(await screen({ state: homeState(), route: { name: "main" } })), 0);
  _store.delete("pin1");
  const no = await screenEvent({ name: "pinNo", state: homeState() });
  assert.equal(no.go, undefined);
  assert.ok(no.state);
  assert.equal(count(await screen({ state: homeState(), route: { name: "main" } })), 0);
});

test("invitación: no sale mientras el home tiene un tic de fondo pendiente (Kino descartaría el atajo de un toque en fila)", async () => {
  _store.delete("pin1");
  const count = (tree) => JSON.stringify(tree).split('"key":"home-pin"').length - 1;
  for (const busy of [{ livePending: true }, { homeRefreshPending: true }, { enrichPending: true }, { bgLoad: true }]) {
    assert.equal(count(await screen({ state: homeState(busy), route: { name: "main" } })), 0, JSON.stringify(busy));
  }
  assert.equal(count(await screen({ state: homeState(), route: { name: "main" } })), 1);
  assert.deepEqual((await screenEvent({ name: "pinYes", state: homeState() })).state, { pinDone: 1 });
});
