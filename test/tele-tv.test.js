// "La tele en vivo" en la TV (tele.json): orden, foco (autofocus, cajas, filas, la vuelta), partidos, países, la página "En vivo",
// el respaldo sin archivo y los límites.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { checkScreenTree, countNodes } from "../sdk/screen.mjs";

const store = new Map();
let file = null;
globalThis.kino = { log() {}, storage: { get: (k) => store.get(k) ?? null, set: (k, v) => void store.set(k, v), remove: (k) => void store.delete(k) },
  fetch: async () => (file ? { status: 200, text: async () => JSON.stringify(file) } : { status: 404, text: async () => "" }) };

const { screen, screenEvent } = await import("../src/screen.js");
const { refreshTele, readTele, resetTele } = await import("../src/tele.js");

let seq = 0;
const item = (extra = {}) => { const n = ++seq, id = n.toString(16).padStart(32, "0");
  return { id, ref: `v:${id}:1`, title: "Título bastante largo de ejemplo " + n, kind: "movie", year: "2026", ids: { tmdb: n },
    poster: `https://image.tmdb.org/t/p/w342/p${n}.jpg`, backdrop: `https://image.tmdb.org/t/p/w780/b${n}.jpg`, ...extra }; };
const many = (n) => Array.from({ length: n }, () => item());
const ROWS = ["cine", "familia", "anime", "risa", "accion", "suspenso", "corea"];
const full = () => ({ v: 1, generatedAt: new Date().toISOString(),
  hero: Array.from({ length: 5 }, () => item({ tag: { es: "ESTRENO DE HOY", en: "NEW TODAY" } })), novela: item(),
  paises: ["mexico", "espana", "brasil"].map((id) => ({ id, title: id, titleEn: id, items: many(15) })),
  rows: ROWS.map((id) => ({ id, title: id, titleEn: id, ...(id === "familia" ? { wide: true } : {}), items: many(15) })) });

const match = (i, extra) => ({ id: "ch" + i, ref: "live:ch" + i, title: "Alfa vs Beta", kind: "live", teamA: "Brighton & Hove Albion", teamB: "Beta", crestA: "https://c/a.png", crestB: "https://c/b.png", league: "Liga X", state: "in", score: "2-1", ...extra });
const soon = (i) => match(i, { state: "pre", score: undefined, start: new Date(Date.now() + 3600e3).toISOString() });
const PLAYING = [match(0), match(1), soon(2), ...Array.from({ length: 12 }, (_, i) => soon(3 + i))];
const state = (matches = PLAYING, extra) => ({ ready: true, welcomed: true, account: { email: "a@b.co" }, featured: [],
  home: [...(matches.length ? [{ id: "en-vivo-ahora", title: "En vivo", items: matches }] : []), { id: "A", title: "Acción", ref: "g:A", items: [{ id: "C1", ref: "v:C1:1", title: "Peli", kind: "movie", poster: "https://p/1.jpg" }] }], ...extra });
const CAPS = ["immersive", "focusDetails", "focusLogo", "searchHere"];
const draw = (st = state()) => screen({ state: st, route: { name: "main" }, caps: CAPS, insets: { top: 0, bottom: 0 }, device: "tv" });
const nodes = (t, out = []) => { if (t && typeof t === "object") { if (typeof t.type === "string") out.push(t); for (const [k, v] of Object.entries(t)) if (k !== "go" && v && typeof v === "object") nodes(v, out); } return out; };
const byKey = (t, k) => nodes(t).find((n) => n.key === k);
const keys = (t) => byKey(t, "tvHome").children.map((n) => n.key);
const stops = (t) => nodes(t).filter((n) => n.onTap);
const autofocus = (t) => nodes(t).filter((n) => n.autofocus).map((n) => n.key);
const depth = (x) => (x && typeof x === "object" ? (x.type ? 1 : 0) + Math.max(0, ...Object.values(x).map(depth)) : 0);
const load = async (f = full()) => { file = f; store.clear(); resetTele(); assert.equal(await refreshTele(), true); return f; };

beforeEach(() => { store.clear(); resetTele(); file = null; });

test("orden y un solo autofocus en Ver; nada descartado, <= 560 nodos, 10 niveles, sin botón flotante", async (t) => {
  await load();
  for (const st of [state(), state([]), state([soon(0)])]) {
    const tree = await draw(st);
    assert.deepEqual(keys(tree), ["tvEntry", "tvCountries", "tvc-mexico-row", ...ROWS.flatMap((id) => ["tvh-" + id, `tvr-${id}-row`]), "tvEnd"]);
    assert.deepEqual(autofocus(tree), ["tvWatch"]);
    assert.ok(tree.immersive && !tree.floatingActionButton);
    const r = checkScreenTree(tree, "es", undefined, { apiVersion: 35 });
    assert.deepEqual(r.dropped, []);
    assert.deepEqual(checkScreenTree(tree, "en", undefined, { apiVersion: 35 }).dropped, []);
    assert.ok(countNodes(r.tree) <= 560, "nodos " + countNodes(r.tree));
    assert.ok(depth(tree) <= 10, "niveles " + depth(tree));
    t.diagnostic(`nodos ${countNodes(r.tree)}, niveles ${depth(tree)}`);
    for (const n of nodes(tree).filter((x) => x.type === "Image")) assert.ok((n.aspect || n.h) && !n.onTap, n.key);
    for (const n of nodes(tree).filter((x) => x.type === "Text")) assert.ok(n.text && n.textEn, n.key);
  }
});

test("foco: toda parada es una caja con radio y clave propia; lo que abre algo se queda con el foco; las filas son un Row", async () => {
  await load();
  const tree = await draw();
  const all = stops(tree).map((n) => n.key);
  assert.equal(new Set(all).size, all.length);
  for (const n of stops(tree)) {
    assert.ok(["Stack", "Row", "Column"].includes(n.type) && n.radius && n.key, n.type + " " + n.key);
    assert.deepEqual(n.onTap.ui, [{ focus: n.key }], n.key);
    assert.ok(n.onTap.go || n.onTap.event, n.key);
  }
  for (const s of nodes(tree).filter((n) => n.type === "SingleChildScrollView" && n.direction === "horizontal")) {
    assert.ok(s.children.length === 1 && s.children[0].type === "Row" && s.children[0].children.length > 1, s.key);
  }
  assert.equal(byKey(tree, "tvNav").type, "Row");
  assert.deepEqual(byKey(tree, "tvNav").children.map((n) => n.key.slice(6)), ["search", "home", "envivo", "peliculas", "series", "anime", "menu"]);
  assert.equal(byKey(tree, "tvEntry").children.at(-1).key, "tvDots"); // Arriba desde las píldoras: geometría, no un salto a una caja
  const cards = stops(tree).filter((n) => /^tv[rc]-/.test(n.key));
  assert.ok(cards.length > 50 && cards.every((n) => n.focusData.title));
  assert.equal(byKey(tree, "tvr-cine-" + readTele().rows[0].items[0].id).tooltip.endsWith("· Película · 2026"), true);
  // un archivo nuevo con los mismos títulos: las mismas claves
  await load({ ...file, generatedAt: new Date().toISOString() });
  assert.deepEqual(stops(await draw()).map((n) => n.key), all);
});

test("el estreno: sin PageView; los puntos lo cambian y el botón lo sigue", async () => {
  await load();
  const tree = await draw();
  assert.equal(nodes(tree).filter((n) => n.type === "PageView").length, 0);
  assert.equal(byKey(tree, "tvDots").children.length, 5);
  const { event: name, arg } = byKey(tree, "tvDot-2").onTap;
  const ans = await screenEvent({ name, arg, state: state(), device: "tv" });
  assert.deepEqual(ans, { state: { teleHero: 2 } });
  const third = await draw(state(PLAYING, ans.state));
  assert.equal(byKey(third, "tvWatch").onTap.go.title.id, readTele().hero[2].id);
  assert.equal(byKey(third, "tvName").text, readTele().hero[2].title);
});

test("partidos: en juego con marcador y las dos siguientes; por jugar con su hora; sin ninguno, la novela", async () => {
  await load();
  let tree = await draw();
  assert.equal(byKey(tree, "tvScore").text, "2 – 1");
  assert.equal(byKey(tree, "tvHead").text, "EN VIVO · Liga X");
  assert.deepEqual(byKey(tree, "tvMatch").onTap.go.play, { ref: "live:ch0", kind: "live", id: "ch0", title: "Alfa vs Beta" });
  assert.ok(byKey(tree, "tvNext-0") && byKey(tree, "tvNext-1") && !byKey(tree, "tvNext-2") && !byKey(tree, "tvSoap"));
  assert.equal(byKey(tree, "tvNext-0-when").text, "2 – 1");
  tree = await draw(state([soon(0)]));
  assert.equal(byKey(tree, "tvHead").text, "PRÓXIMO PARTIDO · Liga X");
  assert.match(byKey(tree, "tvScore").text, /[ap]\. m\.$/);
  assert.equal(byKey(tree, "tvLive"), undefined);
  tree = await draw(state([]));
  assert.ok(byKey(tree, "tvNovela") && !byKey(tree, "tvMatch"));
});

test("país: la píldora conserva su clave y el foco", async () => {
  await load();
  const pill = byKey(await draw(), "country-brasil");
  assert.deepEqual(pill.onTap, { ui: [{ focus: "country-brasil" }], event: "country", arg: "brasil" });
  const tree = await draw(state(PLAYING, { country: "brasil" }));
  assert.equal(byKey(tree, "country-brasil-b").background, "primary");
  // Kino rehace (y le quita el foco) un Stack que gana o pierde su último hijo `positioned`
  for (const id of ["mexico", "espana", "brasil"]) assert.ok(byKey(tree, "country-" + id).children.some((x) => x.positioned), id);
  assert.ok(byKey(tree, "tvc-brasil-row") && !byKey(tree, "tvc-mexico-row"));
});

test("En vivo: todos los partidos, de a dos; vuelve al Inicio con el foco en su sección; el menú guarda lo que falta", async () => {
  await load();
  assert.deepEqual(await screenEvent({ name: "nav.envivo", state: state(), device: "tv" }), { state: { tvSection: "envivo" } });
  const tree = await draw(state(PLAYING, { tvSection: "envivo" }));
  assert.equal(tree.onBack, "nav.home");
  assert.equal(stops(tree).filter((n) => n.key.startsWith("tvGame-")).length, PLAYING.length);
  assert.deepEqual(autofocus(tree), ["tvGame-ch0-1"]);
  assert.deepEqual(checkScreenTree(tree, "es", undefined, { apiVersion: 35 }).dropped, []);
  assert.ok(byKey(await draw(state([], { tvSection: "envivo" })), "tvNoGames"));
  const back = await screenEvent({ name: "nav.home", state: { tvSection: "envivo" }, device: "tv" });
  assert.deepEqual(autofocus(await draw(state(PLAYING, back.state))), ["tvNav-envivo"]);
  const menuTree = await draw(state(PLAYING, { tvSection: "menu" })), menu = JSON.stringify(menuTree);
  assert.deepEqual(checkScreenTree(menuTree, "es", undefined, { apiVersion: 35 }).dropped, []);
  for (const k of ["toGenres", "nav.infantil", "nav.explore", "toSettings"]) assert.ok(menu.includes(k), k);
});

test("la TV pide tele.json; sin él, el diseño con las filas del catálogo", async () => {
  const before = await draw(state(PLAYING, { telePending: true }));
  assert.ok(byKey(before, "tvHome") && byKey(before, "tvr-A-row"));
  assert.deepEqual(before.every, { ms: 1500, event: "teleLoad" });
  file = full();
  const ans = await screenEvent({ name: "teleLoad", state: {}, device: "tv" });
  assert.equal(ans.state.telePending, false);
  assert.ok(ans.state.teleAt);
  assert.ok(byKey(await draw(), "tvc-mexico-row"));
});
