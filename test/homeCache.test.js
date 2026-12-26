import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { trialRoute, epOf } from "./trial-route.js";
import { withConsts } from "./helpers/consts.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/home.json", import.meta.url), "utf8"));
const enc = (o) => ({ status: 200, headers: {}, text: async () => JSON.stringify(o) });
const asset = (id) => ({ contentId: id, name: "Peli " + id, type: "1", posterList: [{ fileUrl: "http://p/" + id + ".jpg", fileType: "poster" }] });

let homeBody, homeFails, portalCalls, games = [];
const _store = new Map();
globalThis.kino = withConsts({
  crypto: { randomBytes: (n) => "ab".repeat(n) },
  storage: { get: (k) => _store.get(k) ?? null, set: (k, v) => void _store.set(k, v), remove: (k) => void _store.delete(k) },
  fetch: async (url) => {
    if (/^https:\/\/(github\.com|raw\.githubusercontent\.com)\//.test(String(url))) { // el home: rama data por raw, o el Release
      if (homeFails) throw new Error("network");
      return enc(homeBody);
    }
    const ep = epOf(url);
    const tr = trialRoute(ep, 1);
    if (tr) return enc(tr);
    portalCalls.push(ep);
    if (ep === "getNextColumns") return enc({ returnCode: "0", data: { recommendList: [{ name: "Portal Fila", columnId: 1, assetList: [asset("P1")] }] } });
    if (ep === "v3/getRecommends") return enc({ returnCode: "0", data: { recommendList: [] } });
    if (/epg/.test(url)) return enc({ returnCode: "0", data: { teamList: games } });
    return enc({ returnCode: "1", errorMessage: "no route " + ep });
  },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
});

const { fetchHomeCache, writeLiveCache } = await import("../src/homeCache.js");
const { resetSession } = await import("../src/auth.js");
const { screen, screenEvent } = await import("../src/plugin.js");
const { default: BADGES } = await import("../src/badges.js");
const { home } = await import("../src/catalog.js");

// generatedAt fijo del fixture vencía a las 12 h (MAX_AGE_MS) y el test de "ok" pasaba a fallar solo: cada test lo pone fresco
beforeEach(() => { resetSession(); _store.clear(); _store.set("welcomed", "{}"); homeBody = { ...fixture(), generatedAt: new Date().toISOString() }; homeFails = false; portalCalls = []; games = []; });

test("fetchHomeCache: ok devuelve featured y rows", async () => {
  const c = await fetchHomeCache();
  assert.equal(c.rows[0].items.length, 2);
  assert.equal(c.featured[0].id, "F1");
});

test("fetchHomeCache: el home.json real (gen_home_v2, filas con ref filter:) pasa entero", async () => {
  homeBody = { ...real(), generatedAt: new Date().toISOString() };
  const c = await fetchHomeCache();
  assert.equal(c.rows.length, 12);
  assert.ok(c.rows.every((r) => r.ref.startsWith("filter:") && r.items.length));
  assert.equal(c.featured.length, 5);
});

// ── presupuesto del estado: Kino rechaza un patch de más de 64 KB y se queda con el estado viejo (livePending nunca se apaga) ──
const real = () => JSON.parse(readFileSync(new URL("./fixtures/home-real.json", import.meta.url), "utf8"));
const BUDGET = 56 * 1024;
const bytes = (o) => Buffer.byteLength(JSON.stringify(o));
// 15 partidos con escudos reales (mapa estático de TheSportsDB), nombres y liga: como los arma epgItems
const teams = Object.keys(BADGES).slice(0, 30);
const games15 = () => Array.from({ length: 15 }, (_, n) => ({ gameState: "in", gameName: `${teams[2 * n]} vs ${teams[2 * n + 1]}`, matchName: "UEFA Champions League",
  team_a: { teamName: teams[2 * n] }, team_b: { teamName: teams[2 * n + 1] }, channelInfoList: [{ channelCode: "CHANNEL" + String(n).padStart(9, "0") }] }));
const nodes = (n) => Array.isArray(n) ? n.reduce((a, x) => a + nodes(x), 0) : !n || typeof n !== "object" ? 0
  : (n.type ? 1 : 0) + Object.entries(n).reduce((a, [k, v]) => a + (k !== "items" && k !== "item" && typeof v === "object" ? nodes(v) : 0), 0);

// snap: el open sale del snapshot (sin top10/picks); sin él, de home.json (con top10/picks)
async function openWithLive(snap) {
  homeBody = { ...real(), generatedAt: new Date().toISOString() };
  games = games15();
  const warm = (await screenEvent({ name: "open", state: {} })).state; // deja la fila en vivo en storage (< 15 min: sale al abrir)
  await screenEvent({ name: "liveLoad", state: warm });
  resetSession();
  if (!snap) _store.delete("homeSnap");
  return (await screenEvent({ name: "open", state: {} })).state;
}

test("estado del open cabe con margen: home.json real + 15 partidos <= 56 KB, teléfono y TV", async (t) => {
  for (const snap of [false, true]) {
    const st = await openWithLive(snap);
    assert.equal(st.home[0].id, "en-vivo-ahora");
    assert.equal(st.home[0].items.length, 15);
    // TV: el tic logoEnrich puede dejar un logo en cada título que home.json no trae
    const tv = { ...st, tvSection: "home", home: st.home.map((r) => ({ ...r, items: r.items.map((i) => (i.kind === "live" || i.lg ? i : { ...i, lg: "/" + "x".repeat(27) + ".png" })) })) };
    t.diagnostic(`${snap ? "snapshot" : "home.json"}: open ${bytes(st)} B, TV con logos ${bytes(tv)} B`);
    assert.ok(bytes(st) <= BUDGET, `open: ${bytes(st)} B`);
    assert.ok(bytes(tv) <= BUDGET, `open TV con logos: ${bytes(tv)} B`);
    for (const device of ["phone", "tv"]) {
      const tree = await screen({ state: device === "tv" ? tv : st, route: { name: "main" }, caps: ["focusLogo", "focusDetails"], insets: {}, device });
      assert.ok(nodes(tree) <= 600, `${device}: ${nodes(tree)} nodos`);
    }
  }
});

test("estado tras el tic liveLoad cabe con margen (home.json real + 15 partidos)", async (t) => {
  const st = await openWithLive(false);
  games = games15();
  const r = await screenEvent({ name: "liveLoad", state: st });
  assert.equal(r.state.livePending, false);
  const after = { ...st, ...r.state };
  assert.equal(after.home.filter((x) => x.id === "en-vivo-ahora").length, 1);
  t.diagnostic(`liveLoad: ${bytes(after)} B (patch ${bytes(r.state)} B)`);
  assert.ok(bytes(after) <= BUDGET, `liveLoad: ${bytes(after)} B`);
});

test("agenda 4 en juego + 10 próximos: cabe, se guarda con sus campos; la TV y home() ven solo los en juego", async (t) => {
  const st = await openWithLive(false);
  games = games15().slice(0, 14).map((g, i) => ({ ...g, gameState: i < 4 ? "in" : "pre", score: i < 4 ? "1-0" : "0-0", gameTime: "2026-12-26 15:00" }));
  const phone = { ...st, ...(await screenEvent({ name: "liveLoad", state: st, device: "phone" })).state };
  const row = phone.home[0];
  assert.deepEqual([row.items.length, row.items[0].state, row.items[0].score, row.items[13].state], [14, "in", "1-0", "pre"]);
  assert.equal(row.items[13].start, "2026-12-26T15:00:00.000Z");
  t.diagnostic(`agenda 4 in + 10 pre: ${bytes(phone)} B`);
  assert.ok(bytes(phone) <= BUDGET);
  const cached = JSON.parse(_store.get("tltv:liveCache")).items;
  assert.deepEqual([cached[0].state, cached[0].score, cached[0].start], ["in", "1-0", "2026-12-26T15:00:00.000Z"]);
  homeBody = { ...real(), generatedAt: new Date().toISOString() };
  const native = (await home())[0].items;
  assert.equal(native.length, 4);
  assert.ok(native.every((i) => !("state" in i) && !("score" in i) && !("start" in i)));
  const tv = (await screenEvent({ name: "liveLoad", state: st, device: "tv" })).state.home[0].items;
  assert.equal(tv.length, 4);
  assert.ok(tv.every((i) => i.state === undefined));
});

test("packItem/unpackItem ida y vuelta: home.json real y partidos en vivo", async () => {
  const { slimHome, packItem, unpackItem } = await import("../src/screen.js");
  const { liveRow } = await import("../src/homeCache.js");
  const crest = (k) => BADGES[teams[k]];
  const lives = [
    { id: "L1", title: "A vs B", ref: "live:L1", poster: crest(1), logo: crest(1), teamA: "A", teamB: "B", crestA: crest(0), crestB: crest(1), league: "Liga" },
    { id: "L2", title: "A vs B", ref: "live:L2", poster: crest(0), logo: crest(0), teamA: "A", crestA: crest(0) }, // solo escudo A
    { id: "L3", title: "A vs B", ref: "live:L3", poster: "https://cdn/m.png", logo: "https://cdn/m.png" }, // matchLogo, sin escudos
    { id: "L4", title: "A vs B", ref: "live:L4", crestB: "http://x/b.png" }, // escudo no https: sin póster
  ];
  const s = slimHome([liveRow(lives), ...real().rows.map((r) => ({ ...r, titleEn: r.titleEn || r.title }))]);
  const norm = (o) => JSON.parse(JSON.stringify(o));
  const xs = [...s.home.flatMap((r) => r.items), ...s.top10, ...s.picks, ...s.featured].map((i) => norm(unpackItem(i))); // título entero
  for (const x of [...xs, ...lives]) {
    const p = norm(packItem(x));
    assert.deepEqual(unpackItem(p), x);
    assert.deepEqual(norm(packItem(unpackItem(p))), p); // compactar de nuevo no cambia nada
  }
  assert.ok(xs.some((x) => x.ref.startsWith("v:") && x.poster && x.poster.startsWith("https://image.tmdb.org/t/p/w342/")));
});

test("snapshot de 0.13.0 sigue funcionando: refs v: y pósters w342 enteros", async () => {
  const { slimHome } = await import("../src/screen.js");
  const { home: rows, featured } = slimHome(real().rows.map((r) => ({ ...r, titleEn: r.titleEn || r.title })));
  const full = (i) => ({ ...i, ref: `v:${i.id}:${i.kind === "series" ? 0 : 1}`, ...(i.poster ? { poster: "https://image.tmdb.org/t/p/w342" + i.poster } : {}) });
  const old = { v: 1, at: Date.now(), home: rows.map((r) => ({ ...r, items: r.items.map(full) })), featured: featured.map(full) };
  _store.set("homeSnap", JSON.stringify(old));
  homeFails = true; // sin home.json: solo el snapshot
  const st = (await screenEvent({ name: "open", state: {} })).state;
  assert.equal(st.home.length, 12);
  assert.ok(bytes(st) < bytes(old), "se compacta al leerlo");
  for (const device of ["phone", "tv"]) {
    const tree = JSON.stringify(await screen({ state: st, route: { name: "main" }, caps: ["focusLogo", "focusDetails"], insets: {}, device }));
    assert.ok(tree.includes('"ref":"v:') && tree.includes("/t/p/w342/"), device);
  }
  assert.equal(JSON.parse(_store.get("homeSnap")).v, 1, "no lo reescribe (sigue fresco)");
});

test("tope en runtime: home de 20 filas -> el estado cabe en STATE_BUDGET y la fila en vivo queda", async () => {
  const { STATE_BUDGET } = await import("../src/fitState.js"); // el umbral de fitHome (el de 56 KB es la meta con datos reales)
  const r0 = real();
  const extra = r0.rows.slice(0, 8).map((r, k) => ({ ...r, id: r.id + "-x" + k, items: r.items.map((i) => ({ ...i, id: i.id + "X" + k, ref: i.ref.replace(i.id, i.id + "X" + k) })) }));
  homeBody = { ...r0, rows: [...r0.rows, ...extra], generatedAt: new Date().toISOString() };
  games = games15();
  const logs = [];
  globalThis.kino.log = (m) => logs.push(m);
  try {
    const warm = (await screenEvent({ name: "open", state: {} })).state;
    const r = await screenEvent({ name: "liveLoad", state: warm });
    for (const st of [warm, { ...warm, ...r.state }]) {
      assert.ok(bytes(st) <= STATE_BUDGET, `${bytes(st)} B`);
      assert.ok(st.home.length < 20 && st.home.length >= 12);
    }
    assert.equal(r.state.home[0].id, "en-vivo-ahora");
    assert.equal(r.state.home[0].items.length, 15);
    assert.equal(logs.filter((m) => /filas fuera por el tope/.test(m)).length, 2); // una vez por estado recortado
  } finally { delete globalThis.kino.log; }
});

test("fitHome no suelta filas si el estado cabe bajo STATE_BUDGET", async () => {
  const { STATE_BUDGET } = await import("../src/fitState.js");
  const st = await openWithLive(false);
  const rows = st.home.length;
  // "Ver todo" abierto: fitList deja crecer catItems hasta STATE_BUDGET; el estado queda en ~59 KB (sobre 56 KB, bajo 60.000 B)
  const catItems = [];
  for (let n = 0; bytes({ ...st, catItems }) < 59000; n++) catItems.push({ id: "C" + n, ref: "v:C" + n + ":1", title: "Título " + n, kind: "movie", poster: "https://image.tmdb.org/t/p/w342/" + "p".repeat(27) + ".jpg" });
  const prev = { ...st, catId: "accion", catItems };
  games = games15();
  const logs = [];
  globalThis.kino.log = (m) => logs.push(m);
  try {
    const r = await screenEvent({ name: "liveLoad", state: prev });
    const after = { ...prev, ...r.state };
    assert.ok(bytes(after) > 56 * 1024 && bytes(after) <= STATE_BUDGET, `${bytes(after)} B`);
    assert.equal(r.state.home.length, rows);
    assert.equal(logs.filter((m) => /filas fuera por el tope/.test(m)).length, 0);
  } finally { delete globalThis.kino.log; }
});

test("fetchHomeCache: viejo (>12h), corrupto o fetch que falla -> null", async () => {
  homeBody.generatedAt = new Date(Date.now() - 13 * 3600 * 1000).toISOString();
  assert.equal(await fetchHomeCache(), null);
  homeBody = { v: 1, generatedAt: new Date().toISOString(), rows: "x" };
  assert.equal(await fetchHomeCache(), null);
  homeFails = true;
  assert.equal(await fetchHomeCache(), null);
});

test("open con cache: pinta el cache sin llamar al portal y pide el tic liveLoad", async () => {
  const ans = await screenEvent({ name: "open", state: {} });
  assert.deepEqual(ans.state.home.map((r) => r.title), ["Body Horror"]);
  assert.equal(ans.state.featured[0].id, "F1");
  assert.equal(ans.state.enrichPending, false);
  assert.equal(ans.state.livePending, true);
  assert.deepEqual(portalCalls.filter((e) => !/xkplugins/.test(e)), []); // el mint del relay no es el portal
});

test("liveLoad antepone la fila en vivo y la cachea en storage", async () => {
  const st = (await screenEvent({ name: "open", state: {} })).state;
  games = [{ gameState: "in", gameName: "A vs B", team_a: { teamName: "A" }, team_b: { teamName: "B" }, channelInfoList: [{ channelCode: "CH1" }] }];
  const r = await screenEvent({ name: "liveLoad", state: st });
  assert.equal(r.state.livePending, false);
  assert.deepEqual(r.state.home.map((x) => x.id), ["en-vivo-ahora", "Body_Horror"]);
  assert.equal(r.state.home[0].items[0].kind, "live");
  assert.equal(JSON.parse(_store.get("tltv:liveCache")).items[0].id, "CH1");
  games = [];
  const r0 = await screenEvent({ name: "liveLoad", state: st }); // sin partidos: no antepone, apaga el tic
  assert.equal(r0.state.livePending, false);
  assert.equal(r0.state.home, undefined);
});

test("home() nativo: cache + live de storage; sin cache cae al portal", async () => {
  await screenEvent({ name: "open", state: {} }); // activa sesión
  writeLiveCache([{ id: "m1", ref: "live:m1", title: "A vs B", teamA: "A", teamB: "B" }]);
  portalCalls.length = 0;
  const rows = await home();
  assert.deepEqual(rows.map((r) => r.id), ["en-vivo-ahora", "Body_Horror"]);
  assert.equal(rows[0].items[0].kind, "live");
  assert.deepEqual(portalCalls, []);
  homeFails = true;
  const fb = await home();
  assert.deepEqual(fb.map((r) => r.title), ["Portal Fila"]);
});

test("fetchHomeCache: primero la rama data por raw (rápida); si falla o está vieja, el Release", async () => {
  const { HOME_URL, HOME_RAW_URL } = await import("../src/homeCache.js");
  const home = (ageMs) => JSON.stringify({ v: 1, generatedAt: new Date(Date.now() - ageMs).toISOString(), featured: [],
    rows: [{ id: "r1", title: "Fila", items: [{ id: "0123456789ABCDEF0123456789ABCDEF", ref: "v:0123456789ABCDEF0123456789ABCDEF:1", title: "Uno" }] }] });
  const run = async (answers) => {
    const asked = [];
    const out = await fetchHomeCache({ fetchImpl: async (url, opts) => { asked.push([url, opts.timeoutMs]); const a = answers[url]; if (a instanceof Error) throw a; return { status: a[0], text: async () => a[1] }; } });
    return { out, asked };
  };
  const fresh = await run({ [HOME_RAW_URL]: [200, home(0)], [HOME_URL]: [200, home(0)] });
  assert.ok(fresh.out && fresh.out.rows.length === 1);
  assert.deepEqual(fresh.asked.map((a) => a[0]), [HOME_RAW_URL], "raw bastó: el Release no se pide");
  assert.ok(fresh.asked[0][1] > 0, "raw con un límite corto");
  for (const raw of [[404, "Not Found"], new Error("timeout"), [200, home(13 * 3600 * 1000)], [200, "{"]]) {
    const r = await run({ [HOME_RAW_URL]: raw, [HOME_URL]: [200, home(0)] });
    assert.ok(r.out && r.out.rows.length === 1, "cae al Release");
    assert.deepEqual(r.asked.map((a) => a[0]), [HOME_RAW_URL, HOME_URL]);
  }
});
