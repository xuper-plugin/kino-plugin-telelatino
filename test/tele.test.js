// "La tele en vivo" (teléfono, tele.json): carga, forma, orden con y sin partidos, países, respaldo, TV intacta y límites.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkScreenTree, countNodes } from "../sdk/screen.mjs";
import { teleArt } from "../scripts/render-ui-art.mjs";

const store = new Map();
let net = () => null, calls = [];
globalThis.kino = { log() {}, storage: { get: (k) => store.get(k) ?? null, set: (k, v) => void store.set(k, v), remove: (k) => void store.delete(k) },
  fetch: async (url) => { calls.push(url); const b = net(url); if (!b) return { status: 404, text: async () => "" }; return { status: 200, text: async () => JSON.stringify(b) }; } };

const { screen, screenEvent } = await import("../src/screen.js");
const { parseTele, readTele, refreshTele, teleStale, resetTele, TELE_URL, TELE_RAW_URL } = await import("../src/tele.js");
(await import("../src/adultGate.js")).noteAdults({ adultsUnlocked: false });

let seq = 0;
const item = (extra = {}) => { const n = ++seq, id = n.toString(16).padStart(32, "0");
  return { id, ref: `v:${id}:1`, title: "Título bastante largo de ejemplo " + n, kind: "movie", year: "2026", ids: { tmdb: n },
    poster: `https://image.tmdb.org/t/p/w342/abcdefghijklmnopqrstuvwxyz${n}.jpg`, backdrop: `https://image.tmdb.org/t/p/w780/abcdefghijklmnopqrstuvwxyz${n}.jpg`, ...extra }; };
const many = (n) => Array.from({ length: n }, () => item());
const ROWS = [["cine", "Cine en español"], ["familia", "Para ver en familia"], ["anime", "Anime"], ["risa", "Para reír"], ["accion", "Acción"], ["suspenso", "Suspenso"], ["corea", "De Corea"]];
const file = (per = 8) => ({ v: 1, generatedAt: new Date().toISOString(),
  hero: Array.from({ length: 5 }, () => item({ tag: { es: "ESTRENO DE HOY", en: "NEW TODAY" } })), novela: item(),
  paises: [["mexico", "México", "Mexico"], ["espana", "España", "Spain"], ["brasil", "Brasil", "Brazil"]].map(([id, title, titleEn]) => ({ id, title, titleEn, items: many(per) })),
  rows: ROWS.map(([id, title]) => ({ id, title, titleEn: title, ...(id === "familia" ? { wide: true } : {}), items: many(per) })) });

const movie = (i) => ({ id: "C" + i, ref: "v:C" + i + ":1", title: "Peli " + i, kind: "movie", poster: "https://img.test/" + i + ".jpg" });
const match = (i) => ({ id: "ch" + i, ref: "live:ch" + i, title: "Alfa vs Beta", kind: "live", teamA: "Alfa", teamB: "Beta", crestA: "https://c/a.png", crestB: "https://c/b.png", league: "Liga X", state: "in" });
const soon = (i, days, h, extra) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, 0, 0, 0); return { ...match(i), state: "pre", start: d.toISOString(), ...extra }; };
const agenda = (items) => state({ home: [{ ...live(1), items }] }, 0);
const live = (n) => ({ id: "en-vivo-ahora", title: "En vivo", ref: "", items: Array.from({ length: n }, (_, i) => match(i)) });
const state = (extra, n = 3) => ({ ready: true, welcomed: true, account: { email: "a@b.co" }, home: [...(n ? [live(n)] : []), { id: "A", title: "Acción", ref: "g:A", items: [movie(1)] }],
  featured: [], top10: [1, 2, 3].map(movie), picks: [{ ...movie(9), backdrop: "https://img.test/b.jpg" }], ...extra });
const draw = (st, caps = ["immersive", "searchHere"], device = "phone", route = "main") => screen({ state: st, route: { name: route }, caps, insets: { top: 37, bottom: 0 }, device });
const nodes = (t, out = []) => { if (t && typeof t === "object") { if (typeof t.type === "string") out.push(t); for (const v of Object.values(t)) nodes(v, out); } return out; };
const byKey = (t, k) => nodes(t).find((n) => n.key === k);
const page = (t) => byKey(t, "teleScroll").items.map((n) => n.key).filter((k) => k !== "teleEnd");
const load = async (f = file()) => { net = (u) => (u === TELE_RAW_URL ? f : null); assert.equal(await refreshTele(), true); calls = []; return f; };

beforeEach(() => { store.clear(); store.set("pin1", "1"); resetTele(); calls = []; net = () => null; });

test("forma: v y fecha reciente; 5 de hero; nada repetido entre hero, novela, países y filas; sin póster fuera", () => {
  const f = file();
  assert.ok(parseTele(f));
  assert.equal(parseTele({ ...f, v: 2 }), null);
  assert.equal(parseTele({ ...f, generatedAt: new Date(Date.now() - 13 * 3600e3).toISOString() }), null);
  assert.equal(parseTele({ ...f, hero: [] }), null);
  const [h] = f.hero;
  f.hero.push(item());
  f.paises[0].items.push(h, item({ poster: undefined }), item({ ids: { tmdb: h.ids.tmdb } }));
  f.rows[0].items.push(f.novela, f.paises[1].items[0]);
  const out = parseTele(f);
  assert.equal(out.hero.length, 5);
  assert.equal(out.paises[0].items.length, 8);
  assert.equal(out.rows[0].items.length, 8);
  assert.deepEqual(out.rows.map((r) => r.id), ROWS.map((r) => r[0]));
});

test("carga: raw primero y luego el Release; copia en storage; fresca no vuelve a la red; >= 2 h sí", async (t) => {
  const f = file();
  net = (u) => (u === TELE_URL ? f : null);
  assert.equal(await refreshTele(), true);
  assert.deepEqual(calls, [TELE_RAW_URL, TELE_URL]);
  resetTele(); calls = [];
  assert.equal(readTele().hero[0].ref, f.hero[0].ref);
  assert.equal(readTele().rows[0].items[0].poster, f.rows[0].items[0].poster);
  assert.equal(await refreshTele(), false);
  assert.deepEqual(calls, []);
  assert.equal(teleStale(Date.now() + 2 * 3600e3), true);
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() + 3 * 3600e3 });
  net = () => null;
  assert.equal(await refreshTele(), false);
  assert.ok(readTele());
});

test("orden con partidos: marca, tele, partido, demás partidos, agregar a inicio, novelas, filas; menú completo", async () => {
  await load();
  store.delete("pin1");
  const tree = await draw(state());
  assert.deepEqual(page(tree), ["header", "tele", "match", "matches", "home-pin", "phead", "countries", "crow-mexico", "teleMenu",
    ...ROWS.flatMap(([id]) => ["rhead-" + id, "rrow-" + id])]);
  assert.deepEqual(byKey(tree, "header").children.map((n) => n.key), ["brand", "teleSearch", "teleMenuBtn"]);
  const pager = byKey(tree, "telePages5");
  assert.deepEqual([pager.autoPlayMs, pager.viewportFraction, pager.children.length], [7000, undefined, 5]);
  assert.equal(pager.children[0].onTap.go.title.id, readTele().hero[0].id);
  const card = byKey(tree, "match");
  assert.ok(JSON.stringify(card).includes('"EN VIVO · Liga X"'));
  assert.deepEqual(byKey(card, "match-go").onTap.go.play, { ref: "live:ch0", kind: "live", id: "ch0", title: "Alfa vs Beta" });
  assert.equal(byKey(tree, "matches").children.length, 2);
  assert.equal(byKey(tree, "crow-mexico").children[0].w, 240);
  assert.equal(byKey(tree, "rrow-familia").children[0].w, 240);
  assert.equal(byKey(tree, "rrow-familia").children[0].children.length, 1);
  assert.equal(byKey(tree, "rrow-cine").children[0].w, 120);
  assert.deepEqual(byKey(tree, "teleMenu").items.map((i) => i.label), ["Géneros", "Filtrar", "+18", "Ajustes"]);
  assert.deepEqual(nodes(tree).filter((n) => n.type === "Image" && !n.aspect && !n.h).map((n) => n.key), []);
  assert.deepEqual(calls, []);
});

test("en juego primero con su marcador; las chicas: marcador y liga, o la hora local y los equipos; máximo 10", async () => {
  await load();
  const items = [{ ...match(0), score: "2-1" }, { ...match(1), score: "0-1" }, soon(2, 0, 16), soon(3, 1, 16), ...Array.from({ length: 12 }, (_, i) => soon(4 + i, 2, 9))];
  const tree = await draw(agenda(items));
  assert.equal(byKey(tree, "match-mid").text, "2 – 1");
  const cards = byKey(tree, "matches").children.map((c) => nodes(c).filter((n) => n.type === "Text").map((n) => n.text));
  assert.equal(cards.length, 10);
  assert.deepEqual(cards.slice(0, 2), [["EN VIVO · 0 – 1", "Alfa vs Beta"], ["4:00 p. m.", "Alfa vs Beta"]]);
  assert.equal(cards[2][0], "Mañana 4:00 p. m.");
  assert.match(cards[3][0], /^(Domingo|Lunes|Martes|Miércoles|Jueves|Viernes|Sábado) 9:00 a\. m\.$/);
  const en = nodes(byKey(tree, "matches").children[1]).find((n) => n.type === "Text");
  assert.equal(en.textEn, "4:00 PM");
});

test("sin ninguno en juego: el próximo partido, sin EN VIVO ni punto rojo, y la novela no sale", async () => {
  await load();
  const tree = await draw(agenda([soon(0, 0, 15), soon(1, 0, 18)]));
  const card = JSON.stringify(byKey(tree, "match"));
  assert.ok(card.includes('"PRÓXIMO PARTIDO · Liga X"') && card.includes("Ver el canal") && !card.includes("EN VIVO"));
  assert.equal(byKey(tree, "match-mid").text, "3:00 p. m.");
  assert.equal(nodes(byKey(tree, "match")).filter((n) => n.type === "Image").length, 4); // tamaño, fondo y dos escudos
  assert.equal(byKey(tree, "novela"), undefined);
});

test("la agenda es solo del Inicio nuevo del teléfono: la TV y la pantalla de antes ven un solo grupo, igual que antes", async () => {
  const both = [match(0), soon(1, 0, 18)], only = [{ ...match(0), state: undefined }];
  for (const device of ["tv", "phone"]) assert.deepEqual(await draw(agenda(both), [], device), await draw(agenda(only), [], device), device);
});

test("sin partidos: la novela de hoy en el lugar del partido", async () => {
  const f = await load();
  const tree = await draw(state({}, 0));
  assert.deepEqual(page(tree).slice(0, 5), ["header", "tele", "novela", "phead", "countries"]);
  const card = JSON.stringify(byKey(tree, "novela"));
  assert.ok(card.includes("LA NOVELA DE HOY") && card.includes(f.novela.title) && card.includes(f.novela.backdrop));
});

test("cambiar de país redibuja la fila sin red", async () => {
  await load();
  const ans = await screenEvent({ name: "country", arg: "brasil", state: state() });
  assert.deepEqual(ans, { state: { country: "brasil" } });
  const tree = await draw(state(ans.state));
  assert.ok(byKey(tree, "crow-brasil"));
  assert.equal(byKey(tree, "crow-mexico"), undefined);
  assert.equal(byKey(tree, "country-brasil").background, "primary");
  assert.deepEqual(calls, []);
  assert.equal(await screenEvent({ name: "country", arg: "x", state: state() }), null);
});

test("menú Géneros: los géneros, el Top 10 y Para ver hoy del Inicio de antes", async () => {
  assert.deepEqual(await screenEvent({ name: "toGenres", state: state() }), { route: { push: "generos" } });
  const s = JSON.stringify(await draw(state(), [], "phone", "generos"));
  for (const k of ['"genre-A"', '"genre-en-vivo-ahora"', '"top10"', '"picks"']) assert.ok(s.includes(k), k);
});

test("toda tarjeta abre al tocarla: ninguna Image con onTap, cada parada es una caja con radio y clave propia; la página es un ListView", async () => {
  await load();
  const tree = await draw(state());
  assert.equal(byKey(tree, "teleScroll").type, "ListView");
  assert.deepEqual(nodes(tree).filter((n) => n.type === "Image" && n.onTap).map((n) => n.key), []);
  const stops = nodes(tree).filter((n) => n.onTap && n.key);
  assert.equal(new Set(stops.map((n) => n.key)).size, stops.length);
  for (const n of stops) assert.ok(["Stack", "Row", "Column"].includes(n.type) && n.radius, n.key);
});

test("sin tele.json: la pantalla de hoy, y el tic lo pide una vez", async () => {
  const before = await draw(state());
  assert.equal(byKey(before, "teleScroll"), undefined);
  assert.ok(JSON.stringify(before).includes('"genres"'));
  const pend = await draw(state({ telePending: true }));
  assert.deepEqual(pend.every, { ms: 1500, event: "teleLoad" });
  assert.deepEqual(await screenEvent({ name: "teleLoad", state: {} }), { state: { telePending: false } });
});

test("la TV queda idéntica con tele.json guardado", async () => {
  const before = await draw(state({ telePending: true }), [], "tv");
  await load();
  assert.deepEqual(await draw(state({ telePending: true }), [], "tv"), before);
});

test("límites con todo lleno: nada descartado por el SDK, <= 600 nodos, 10 niveles, estado chico", async (t) => {
  await load(file(15));
  store.delete("pin1");
  for (const [caps, n] of [[["immersive", "searchHere"], 15], [[], 15], [[], 0]]) {
    const st = state({ country: "brasil" }, n);
    const tree = await draw(st, caps);
    const r = checkScreenTree(tree, "es", undefined, { apiVersion: 35 });
    assert.deepEqual(r.dropped.filter((d) => !/avatar image/.test(d)), []);
    assert.equal(page(tree).filter((k) => k.startsWith("rrow-")).length, 7);
    const depth = (x) => (x && typeof x === "object" ? (x.type ? 1 : 0) + Math.max(0, ...Object.values(x).map(depth)) : 0);
    t.diagnostic(`partidos ${n}: nodos ${countNodes(r.tree)}, niveles ${depth(tree)}, estado ${Buffer.byteLength(JSON.stringify(st))} B, copia ${store.get("tltv:tele").length} B, árbol ${JSON.stringify(tree).length} B`);
    assert.ok(countNodes(r.tree) <= 600);
    assert.ok(depth(tree) <= 10);
  }
  assert.ok(store.get("tltv:tele").length <= 80 * 1024);
});

test("src/ui/teleArt.js es la salida del script", () => {
  assert.equal(readFileSync(new URL("../src/ui/teleArt.js", import.meta.url), "utf8").replace(/\r\n/g, "\n"), teleArt());
});
