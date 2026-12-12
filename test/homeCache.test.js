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
    if (String(url).startsWith("https://github.com/")) {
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

test("fetchHomeCache: viejo (>12h), corrupto o fetch que falla -> null", async () => {
  homeBody.generatedAt = new Date(Date.now() - 13 * 3600 * 1000).toISOString();
  assert.equal(await fetchHomeCache(), null);
  homeBody = { v: 1, generatedAt: new Date().toISOString(), rows: "x" };
  assert.equal(await fetchHomeCache(), null);
  homeFails = true;
  assert.equal(await fetchHomeCache(), null);
});

test("open con cache: pinta el cache sin llamar al portal y pide el tic liveLoad", async () => {
  homeBody.generatedAt = new Date().toISOString();
  const ans = await screenEvent({ name: "open", state: {} });
  assert.deepEqual(ans.state.home.map((r) => r.title), ["Body Horror"]);
  assert.equal(ans.state.featured[0].id, "F1");
  assert.equal(ans.state.enrichPending, false);
  assert.equal(ans.state.livePending, true);
  assert.deepEqual(portalCalls.filter((e) => !/xkplugins/.test(e)), []); // el mint del relay no es el portal
});

test("liveLoad antepone la fila en vivo y la cachea en storage", async () => {
  homeBody.generatedAt = new Date().toISOString();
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
  homeBody.generatedAt = new Date().toISOString();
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
