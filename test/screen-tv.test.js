import { test } from "node:test";
import assert from "node:assert/strict";
import { withConsts } from "./helpers/consts.js";

globalThis.kino = withConsts({ storage: { get: () => null, set() {}, remove() {} }, fetch: async () => ({ status: 500, headers: {}, text: async () => "{}" }), error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }) });
const { screen, screenEvent } = await import("../src/plugin.js");

const item = (id, kind = "movie") => ({ id, ref: "ref:" + id, title: "T" + id, kind, poster: "https://p/" + id + ".jpg", year: "2022" });
const row = (id, n, extra) => ({ id, title: "Fila " + id, titleEn: "Row " + id, ref: "browse:" + id, img: "", items: Array.from({ length: n }, (_, i) => item(id + "-" + i)), ...extra });
const live = { id: "en-vivo-ahora", title: "En vivo ahora", titleEn: "Live now", img: "", items: [{ id: "L1", ref: "live:L1", title: "A vs B", kind: "live", teamA: "A", teamB: "B", crestA: "", crestB: "" }] };
const STATE = {
  ready: true, account: { remainingDays: 3 },
  home: [live, row("g1", 15), row("g2", 15), row("g3", 15), row("g4", 15)],
  featured: [{ id: "F1", ref: "ref:F1", title: "Destacada", kind: "movie", year: "2024", genre: "Acción", backdrop: "https://b/f1.jpg" }],
  top10: Array.from({ length: 10 }, (_, i) => ({ ...item("top" + i), score: 9 - i / 10 })),
  picks: [{ id: "P1", ref: "ref:P1", title: "Pick", kind: "movie", year: "2023", genre: "Drama", backdrop: "https://b/p1.jpg" }],
};
const FULL = ["immersive", "focusDetails", "searchHere"];
const tv = (state = STATE, caps = FULL) => screen({ state, route: { name: "main" }, caps, insets: { top: 0, bottom: 0, left: 0, right: 0 }, device: "tv" });
const walk = (n, f) => { if (n && typeof n === "object") { if (Array.isArray(n)) n.forEach((x) => walk(x, f)); else { if (n.type) f(n); Object.values(n).forEach((x) => walk(x, f)); } } };
const nodes = (t, pred) => { const out = []; walk(t, (n) => { if (!pred || pred(n)) out.push(n); }); return out; };
const byKey = (t, k) => nodes(t, (n) => n.key === k)[0];
const navOf = (t) => byKey(t, "tvNav").children;

test("TV: pestañas con secciones y Más, ícono Buscar", async () => {
  const t = await tv({ ...STATE, tvSection: "menu" });
  assert.equal(t.immersive, true);
  const c = navOf(t);
  const tabs = c.find((n) => n.type === "tabs");
  assert.equal(tabs.onChange, "nav");
  assert.deepEqual(tabs.tabs.map((x) => x.value), ["home", "peliculas", "series", "anime", "infantil", "explore", "menu"]);
  assert.deepEqual(tabs.tabs.map((x) => x.label), ["Inicio", "Películas", "Series", "Anime", "Infantil", "Explorar", "Más"]);
  const s = c.find((n) => n.key === "nav-search");
  assert.equal(s.type, "IconButton");
  assert.deepEqual(s.onPressed, { go: { search: { q: "" } } });
});

test("TV: screenEvent nav con value equivale a nav.<sección>", async () => {
  const a = await screenEvent({ name: "nav", value: "series", state: STATE });
  const b = await screenEvent({ name: "nav.series", state: STATE });
  assert.ok(a);
  assert.deepEqual(a, b);
});

test("TV: <= 600 nodos", async () => {
  const t = await tv();
  assert.ok(nodes(t).length <= 600, "nodos: " + nodes(t).length);
});

test("TV inmersivo: tvScrimTop va antes del cuerpo y de tvNav, sin descartes y ≤600 nodos; el teléfono no cambia", async () => {
  const { checkScreenTree } = await import("../sdk/screen.mjs");
  const t = await screen({ state: { ...STATE, tvSection: "menu" }, route: { name: "main" }, caps: FULL, insets: { top: 20, bottom: 0, left: 0, right: 0 }, device: "tv" });
  const kids = t.body.children.map((n) => n.key);
  const i = kids.indexOf("tvScrimTop");
  assert.ok(i === 0 && kids[kids.length - 1] === "tvNav" && i < kids.length - 2, kids.join()); // scrim < cuerpo < menú
  const r = checkScreenTree(t, "es", undefined, { apiVersion: 35 });
  assert.deepEqual(r.dropped, []);
  assert.ok(nodes(r.tree).length <= 600);
  const ph = await screen({ state: STATE, route: { name: "main" }, caps: FULL, insets: { top: 0, bottom: 0, left: 0, right: 0 }, device: "phone" });
  assert.equal(byKey(ph, "tvScrimTop"), undefined);
});

test("TV sin immersive: el menú de una sección va bajo la barra de Kino", async () => {
  const world = await tv({ ...STATE, tvSection: "series", secId: 3724, secItems: [item("s1")] }, []);
  assert.equal(world.immersive, undefined);
  assert.deepEqual(world.body.children.map((n) => n.key), ["tvNav", "cineContent"]);
  assert.deepEqual(navOf(world).find((n) => n.key === "nav-search").onPressed, { go: { searchScreen: true } });
});

test("TV: nav de mundo, Explorar y Más", async () => {
  (await import("../src/adultGate.js")).noteAdults({ adultsUnlocked: false }); // un Kino que informa su bloqueo +18: el +18 se ofrece
  const e = await screenEvent({ name: "nav.nope", state: STATE });
  assert.equal(e, null);
  const more = await tv({ ...STATE, tvSection: "menu" });
  assert.equal(more.onBack, "nav.home");
  assert.equal(navOf(more).find((n) => n.type === "tabs").value, "menu");
  assert.deepEqual(byKey(more, "menu").children.filter((n) => n.type === "ListTile").map((n) => n.onTap), ["toGenres", "nav.infantil", "nav.explore", "toSettings", "toAdult"]);
  const items = Array.from({ length: 12 }, (_, i) => item("m" + i));
  const w = await tv({ ...STATE, tvSection: "peliculas", secId: 3723, secItems: items, secNext: true });
  assert.equal(w.onBack, "nav.home");
  assert.equal(navOf(w).find((n) => n.type === "tabs").value, "peliculas");
  const g = byKey(w, "sec-3723");
  assert.equal(g.columns, 6);
  assert.deepEqual(g.onEndReached, { event: "secMore" });
  assert.equal(g.done, false);
  assert.equal((await screenEvent({ name: "nav.home", state: {} })).state.tvSection, "home");
  const ex = await tv({ ...STATE, tvSection: "explore", filterSections: [{ id: 3723, name: "Películas" }], filterFacets: { genres: [], countries: [], years: [], audios: [] }, filterResults: items, filterTotal: 12 });
  assert.equal(ex.onBack, "nav.home");
  assert.equal(navOf(ex).find((n) => n.type === "tabs").value, "explore");
  assert.ok(byKey(ex, "fres"));
});

test("secMore sin más páginas no hace nada", async () => {
  assert.equal(await screenEvent({ name: "secMore", state: { secNext: false } }), null);
});

test("teléfono: device phone y sin device dan el mismo árbol, sin menú TV", async () => {
  const args = { state: STATE, route: { name: "main" }, caps: FULL, insets: {} };
  const a = await screen({ ...args, device: "phone" }), b = await screen(args);
  assert.deepEqual(a, b);
  assert.equal(nodes(a, (n) => n.key === "tvNav").length, 0);
  assert.ok(byKey(a, "teleScroll"));
});

test("TV: una película del inicio lleva su propio fondo en el focusData (slimHome guarda bd)", async () => {
  const { slimHome } = await import("../src/screen.js");
  const raw = [{ id: "g9", title: "Fila 9", ref: "browse:g9", items: [{ ...item("m9"), backdrop: "https://b/m9.jpg" }, ...Array.from({ length: 11 }, (_, i) => item("x" + i))] }];
  const s = slimHome(raw);
  assert.equal(s.home[0].items[0].bd, "https://b/m9.jpg");
  const t = await tv({ ...STATE, home: [...STATE.home, ...s.home] });
  assert.equal(byKey(t, "tvr-g9-m9").focusData.backdrop, "https://b/m9.jpg");
});

test("TV: el fondo de TMDB se guarda corto (/<id>.jpg); uno largo que no es de TMDB no se guarda", async () => {
  const { slimHome } = await import("../src/screen.js");
  const url = "https://image.tmdb.org/t/p/w780/abc123.jpg";
  const s = slimHome([{ id: "t1", title: "T", ref: "x", items: [{ id: "A1", ref: "v:A1:1", title: "A", kind: "movie", poster: "https://p/a.jpg", backdrop: url }] }]);
  assert.equal(s.home[0].items[0].bd, "/abc123.jpg");
  assert.equal(slimHome([{ id: "t2", title: "T", ref: "x", items: [{ id: "A2", ref: "v:A2:1", title: "A", kind: "movie", backdrop: "https://x/" + "y".repeat(200) }] }]).home[0].items[0].bd, undefined);
});

test("TV mundo: secMoreHint solo con secNext, sin descartes y ≤600 nodos", async () => {
  const { checkScreenTree } = await import("../sdk/screen.mjs");
  const items = Array.from({ length: 12 }, (_, i) => item("m" + i));
  const w = await tv({ ...STATE, tvSection: "peliculas", secId: 3723, secItems: items, secNext: true });
  assert.equal(byKey(w, "secMoreHint").text, "Cargando más contenido…");
  assert.equal(byKey(w, "sec-3723").flex, 1);
  const r = checkScreenTree(w, "es", undefined, { apiVersion: 35 });
  assert.deepEqual(r.dropped, []);
  assert.ok(nodes(r.tree).length <= 600);
  assert.equal(byKey(await tv({ ...STATE, tvSection: "peliculas", secId: 3723, secItems: items, secNext: false }), "secMoreHint"), undefined);
});

test("bienvenida: válida en el SDK sin descartes (TV y teléfono, ocupada y libre)", async () => {
  const { checkScreenTree } = await import("../sdk/screen.mjs");
  for (const device of ["tv", "phone"]) for (const state of [{}, { ready: true, welcomed: false, account: null }]) {
    const r = checkScreenTree(await screen({ state, route: { name: "main" }, device }), "es", undefined, { apiVersion: 35 });
    assert.deepEqual(r.dropped, [], device);
  }
});

