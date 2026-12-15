// Relay de respaldo: backend falso + portal falso en Node (sin red). El Bearer real exige kino.identity de Telegram.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { withConsts } from "./helpers/consts.js";
import { trialRoute } from "./trial-route.js";
import * as api from "../src/relay/api.js";
import { mintOnOpen } from "../src/relay/mint.js";
import { relayMode, setRelayMode, MODE_KEY, RETRY_MS } from "../src/relay/mode.js";
import { connect, resetSession, shouldRelay, inRelay } from "../src/auth.js";
import { PortalError } from "../src/portal.js";
import { relayHome, relaySearch } from "../src/relay/catalog.js";
import { browse, details } from "../src/catalog.js";
import { filterResults, filterSections } from "../src/filters.js";
import { PLUGIN_VERSION } from "../src/relay/config.js";
import { readFileSync } from "node:fs";
import { beginCall } from "../src/relay/flight.js";

const BACK = "https://x.xkplugins.site";
let map, backend, portal, log;

const json = (status, body, headers = {}) => ({ status, ok: status >= 200 && status < 300, headers, json: () => body, text: async () => JSON.stringify(body) });
const ptext = (s) => ({ status: 200, ok: true, headers: {}, text: async () => s });

function install(handler, extra = {}) {
  map = new Map();
  log = [];
  backend = [];
  portal = [];
  const fetch = async (url, o = {}) => {
    if (url.startsWith(BACK)) {
      const path = url.slice(BACK.length);
      const rec = { method: o.method, path, headers: o.headers, body: o.body && o.body.json, cookies: o.cookies };
      backend.push(rec);
      return handler(rec);
    }
    if (url.startsWith("https://portal.test/")) { portal.push({ url, body: o.body, headers: o.headers }); return ptext("ANS:" + o.body); }
    throw new Error("red inesperada " + url);
  };
  globalThis.kino = withConsts({
    crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
    error: (c, d, ex) => Object.assign(new Error(c + ": " + d), { code: c, ...(ex || {}) }),
    storage: { get: (k) => (map.has(k) ? map.get(k) : null), set: (k, v) => void map.set(k, String(v)), remove: (k) => void map.delete(k) },
    fetch, log: (...a) => log.push(a.join(" ")), appVersion: "1.0.0", lang: "es", config: { get: () => undefined },
    identity: { telegram: async ({ challenge }) => ({ token: "TG", deviceKey: "DK", signature: "SIG", author: "AU", codeHash: "CH", challenge }) },
    ...extra,
  });
  return fetch;
}
const sessionOk = (r) => (r.path === "/session/challenge" ? json(200, { challenge: "CH1" }) : r.path === "/session" ? json(200, { session: "BEARER1" }) : null);

beforeEach(() => { api._resetRateLimit(); api._resetEgress(); api._resetPrepare(); beginCall(); });

async function withBearer(handler) {
  install((r) => sessionOk(r) || handler(r));
  await api.clearBearer();
  await api.ensureBearer();
  backend.length = 0;
}

test("mint: challenge → identity → /session con pluginId telelatino-tv y cabeceras del contrato", async () => {
  install(sessionOk);
  await api.clearBearer();
  assert.equal(await api.ensureBearer(), "BEARER1");
  assert.equal(backend[0].path, "/session/challenge");
  assert.equal(backend[1].path, "/session");
  assert.equal(backend[1].body.pluginId, "telelatino-tv");
  assert.deepEqual(Object.keys(backend[1].body).sort(), ["author", "challenge", "codeHash", "deviceKey", "pluginId", "signature", "token"]);
  assert.equal(backend[1].headers["Content-Type"], "application/json");
  assert.equal(backend[1].headers["X-Plugin-Version"], PLUGIN_VERSION);
  assert.equal(PLUGIN_VERSION, JSON.parse(readFileSync(new URL("../kino-plugin.json", import.meta.url), "utf8")).version, "relay/config.js PLUGIN_VERSION debe seguir al manifest");
  assert.equal(backend[1].headers["X-Kino-Version"], "1.0.0");
  assert.equal(backend[1].cookies, false);
  assert.equal(map.get("tltv:relay:bearer"), "BEARER1");
});

test("mintOnOpen: éxito; fallo → backoff en open, retry siempre prueba", async () => {
  install((r) => (r.path === "/session/challenge" ? json(500, {}) : null));
  await api.clearBearer();
  const a = await mintOnOpen({ now: 1000 });
  assert.equal(a.status, "failed");
  const n = backend.length;
  assert.equal((await mintOnOpen({ now: 2000 })).status, "skip");
  assert.equal(backend.length, n);
  assert.equal((await mintOnOpen({ now: 3000, force: true })).status, "failed");
  assert.ok(backend.length > n);
});

test("egress clásico: ticket al portal desde el teléfono, respuesta opaca al /search/step", async () => {
  await withBearer((r) => {
    if (r.path.startsWith("/search/egress")) return json(200, { egress: { method: "POST", url: "https://portal.test/a", headers: { h: "1" }, body: "CIPHER" }, step: "s1" });
    if (r.path === "/search/step") return json(200, { results: { resourceResult: { list: [{ contentId: "c1", name: "Peli", seriesFlag: 0 }] } } });
    return json(404, {});
  });
  const items = await relaySearch("peli");
  assert.equal(portal[0].body, "CIPHER");
  assert.equal(backend.find((b) => b.path === "/search/step").body.response, "ANS:CIPHER");
  assert.equal(backend[0].headers.Authorization, "Bearer BEARER1");
  assert.equal(items[0].id, "c1");
  assert.equal(items[0].ref, "v:c1:1");
});

test("resolve batch: tickets en paralelo, answers por id → stream", async () => {
  await withBearer((r) => {
    if (r.path.startsWith("/resolve/E1")) return json(200, { step: "b1", parallel: true, tickets: [{ id: "play", method: "POST", url: "https://portal.test/p", headers: {}, body: "P" }, { id: "slb", method: "POST", url: "https://portal.test/s", headers: {}, body: "S" }] });
    if (r.path === "/resolve/step") return json(200, { stream: { url: "https://cdn/x.m3u8", expiresAt: 0 } });
    return json(404, {});
  });
  const s = await api.relayResolve("E1?series=S1", undefined, false);
  assert.equal(s.url, "https://cdn/x.m3u8");
  assert.match(backend[0].path, /^\/resolve\/E1\?series=S1&batch=1$/);
  const step = backend[1].body;
  assert.deepEqual(step.answers, { play: { response: "ANS:P" }, slb: { response: "ANS:S" } });
});

test("409 trial_needed → /trial/egress (3 pasos) → se repite una vez", async () => {
  let secciones = 0;
  await withBearer((r) => {
    if (r.path.startsWith("/section/")) return ++secciones === 1 ? json(409, { detail: "trial_needed" }) : json(200, { rows: { recommendList: [{ name: "Fila", columnId: 7, assetList: [{ contentId: "m1", name: "M", seriesFlag: 0 }] }] } });
    if (r.path === "/trial/egress") return json(200, { egress: { method: "POST", url: "https://portal.test/t", headers: {}, body: "T1" }, step: "t1" });
    if (r.path === "/egress/step") return json(200, { results: { ready: true, expiresAt: Date.now() + 3600_000 } });
    return json(404, {});
  });
  const rows = await relayHome();
  assert.ok(backend.some((b) => b.path === "/trial/egress"));
  assert.equal(rows[0].title, "Fila");
  assert.equal(rows[0].ref, "shelf:7:Fila");
  assert.equal(rows[0].items[0].id, "m1");
});

test("ficha en modo alterno: póster y fondo de TMDB por el IMDb del portal", async () => {
  await withBearer((r) => (r.path.startsWith("/item/egress") ? json(200, { results: { detail: { contentId: "M9", name: "Peli", keyWords: "tt0000104" } } }) : json(404, {})));
  setRelayMode();
  globalThis.kino.tmdb = async (p) => (p === "/find/tt0000104" ? { movie_results: [{ id: 603, title: "Peli", poster_path: "/p.jpg", backdrop_path: "/b.jpg" }] } : {});
  const d = await details("v:M9:1");
  delete globalThis.kino.tmdb;
  assert.equal(d.poster, "https://image.tmdb.org/t/p/w342/p.jpg");
  assert.equal(d.backdrop, "https://image.tmdb.org/t/p/w1280/b.jpg");
});

test("401 borra el Bearer; 403 not_member congela; 451 no se reintenta; 429 hace backoff por familia", async () => {
  await withBearer(() => json(401, {}));
  await assert.rejects(api.authed("GET", "/section/x"), (e) => e.status === 401);
  assert.equal(await api.currentBearer(), null);

  await withBearer(() => json(403, { detail: "not_member" }));
  await assert.rejects(api.authed("GET", "/section/x"), (e) => api.isNotMember(e));
  assert.equal(api.notMemberActive(), true);
  backend.length = 0;
  await assert.rejects(api.authed("GET", "/section/x"), (e) => api.isNotMember(e));
  assert.equal(backend.length, 0, "congelado: sin petición");

  await withBearer(() => json(451, { detail: "region_blocked" }));
  await assert.rejects(api.authed("GET", "/section/x"), (e) => e.status === 451);
  assert.equal(backend.length, 1);

  await withBearer(() => json(429, {}, { "retry-after": "5" }));
  await assert.rejects(api.authed("GET", "/section/x"), (e) => api.isRateLimited(e));
  backend.length = 0;
  await assert.rejects(api.authed("GET", "/section/y"), (e) => api.isRateLimited(e));
  assert.equal(backend.length, 0, "backoff: sin petición");
  assert.ok(api.limitedUntil("section") - Date.now() >= 59_000);
});

test("426 guarda x-min-kino y falla con 'actualiza Kino'", async () => {
  install((r) => (r.path === "/session/challenge" ? json(426, {}, { "x-min-kino": "9.9.9" }) : null));
  await api.clearBearer();
  await assert.rejects(api.ensureBearer(), (e) => api.isNotMember(e) === false && /older than 9\.9\.9/.test(e.message));
});

function portalFetch(fail) {
  return async (url) => {
    const ep = String(url).split("/api/portalCore/")[1];
    const body = ep === "v3/snToken" && fail ? { returnCode: fail, errorMessage: "geo" } : trialRoute(ep, 1) || { returnCode: "0", data: {} };
    return { status: 200, headers: {}, text: async () => JSON.stringify(body) };
  };
}

test("modo: directo falla por portal100024 → relay; sin reintento antes de retryAt; vuelve a directo tras retryAt", async () => {
  install(() => json(404, {}));
  resetSession();
  const c1 = await connect({ fetchImpl: portalFetch("portal100024") });
  assert.equal(c1.relay, true);
  const m = relayMode();
  assert.ok(m.retryAt - m.since >= RETRY_MS - 5);
  assert.equal(inRelay(), true);
  // antes de retryAt: no toca el portal
  let hits = 0;
  const c2 = await connect({ fetchImpl: async () => { hits++; throw new Error("no debe llamarse"); } });
  assert.equal(c2.relay, true);
  assert.equal(hits, 0);
  // pasado retryAt: directo; si funciona, se borra el modo
  map.set(MODE_KEY, JSON.stringify({ ...m, retryAt: Date.now() - 1 }));
  const c3 = await connect({ fetchImpl: portalFetch(null) });
  assert.ok(c3.sess);
  assert.equal(relayMode(), null);
  assert.equal(inRelay(), false);
  resetSession();
});

test("shouldRelay: errores del portal sí, de red no", () => {
  assert.equal(shouldRelay(new PortalError("portal200001", "x", "v8/active")), true);
  assert.equal(shouldRelay(Object.assign(new Error("x"), { code: "no_token" })), true);
  assert.equal(shouldRelay(new PortalError("http503", "x", "p")), false);
  assert.equal(shouldRelay(new PortalError("decode", "x", "p")), false);
  assert.equal(shouldRelay(new Error("network")), false);
});

test("getFree negado dispara relay; fallo de red no", async () => {
  install(() => json(404, {}));
  resetSession();
  const denied = async (url) => {
    const ep = String(url).split("/api/portalCore/")[1];
    const b = ep === "v2/getFree" ? { returnCode: "portal100024", errorMessage: "x" } : trialRoute(ep, 1) || { returnCode: "0", data: {} };
    return { status: 200, headers: {}, text: async () => JSON.stringify(b) };
  };
  assert.equal((await connect({ fetchImpl: denied })).relay, true);
  map.clear();
  resetSession();
  await assert.rejects(connect({ fetchImpl: async () => { throw new Error("offline"); } }));
  assert.equal(relayMode(), null);
});

test("relay activo sin Bearer: home/search devuelven vacío (no revienta)", async () => {
  install(() => json(404, {}));
  await api.clearBearer();
  setRelayMode();
  assert.deepEqual(await relayHome(), []);
  assert.deepEqual(await relaySearch("x"), []);
});

test("mintOnOpen: la marca provisional existe mientras ensureBearer espera", async () => {
  let release = null;
  install((r) => (r.path === "/session/challenge" ? new Promise((res) => { release = () => res(json(500, {})); }) : null));
  await api.clearBearer();
  const p = mintOnOpen({ now: 5000 });
  try {
    for (let i = 0; !release && i < 50; i++) await new Promise((r) => setImmediate(r));
    assert.ok(release, "el challenge salió");
    assert.deepEqual(JSON.parse(map.get("tltv:relay:mintFail") || "null"), { at: 5000, n: 1, block: "unavailable" }, "si Kino corta aquí, el próximo open espera");
  } finally { if (release) release(); }
  assert.equal((await p).status, "failed");
  assert.deepEqual(JSON.parse(map.get("tltv:relay:mintFail")), { at: 5000, n: 1, block: "unavailable" });
});

test("mint: challenge en <= 5 s y /session en <= 6 s (mint + carga bajo los 15 s del open)", async () => {
  const seen = [];
  const f = install(sessionOk);
  globalThis.kino.fetch = async (url, o) => { seen.push(o.timeoutMs); return f(url, o); };
  await api.clearBearer();
  await mintOnOpen({ now: 1 });
  assert.deepEqual(seen, [5000, 6000]);
  assert.equal(map.get("tltv:relay:mintFail"), undefined, "éxito: sin marca");
  await api.clearBearer();
});

test("relay: browse de una fila filter:<cid>:<año>:<género> pagina el shelf <cid> sin el filtro", async () => {
  await withBearer((r) => {
    if (r.path.startsWith("/column/egress")) return json(405, {});
    if (r.path.startsWith("/column/3724?")) return json(200, { items: [{ contentId: "c1", name: "Peli", seriesFlag: 0 }], total: 1 });
    return json(404, {});
  });
  setRelayMode();
  resetSession();
  const r = await browse("filter:3724:2024:Action");
  assert.ok(backend.some((b) => b.path.startsWith("/column/egress?column_id=3724&page=1")), backend.map((b) => b.path).join());
  assert.ok(!backend.some((b) => /2024|Action/.test(b.path)), "sin año ni género");
  assert.equal(r.items.length, 1);
  await api.clearBearer();
});

test("relay: Filtrar lista la sección por el shelf del relay (sin facetas) en vez de lanzar relayOnly", async () => {
  await withBearer((r) => {
    if (r.path.startsWith("/column/egress")) return json(405, {});
    if (r.path.startsWith("/column/3724?")) return json(200, { items: [{ contentId: "c1", name: "Serie", seriesFlag: 1 }], total: 1 });
    return json(404, {});
  });
  setRelayMode();
  resetSession();
  assert.deepEqual((await filterSections()).map((s) => s.id), [3723, 3724, 3725, 71841]);
  const r = await filterResults({ columnId: 3724, tags: "Action" });
  assert.equal(r.items.length, 1);
  assert.ok(!backend.some((b) => /Action/.test(b.path)), "sin facetas");
  await api.clearBearer();
});

test("open solapado espera al mint en curso", async () => {
  let release = null;
  install((r) => (r.path === "/session/challenge" ? new Promise((res) => { release = () => res(json(200, { challenge: "CH1" })); })
    : r.path === "/session" ? json(200, { session: "BEARER1" }) : null));
  await api.clearBearer();
  const p1 = mintOnOpen({ now: 7000 });
  try { for (let i = 0; !release && i < 50; i++) await new Promise((r) => setImmediate(r)); } finally {
    const p2 = mintOnOpen({ now: 7001 }); // el segundo open llega con la marca provisional del primero ya escrita
    if (release) release();
    assert.deepEqual(await p2, { status: "ok" }, "no un falso unavailable");
  }
  assert.deepEqual(await p1, { status: "ok" });
  assert.equal(backend.filter((b) => b.path === "/session/challenge").length, 1, "un solo sign-in");
  await api.clearBearer();
});
