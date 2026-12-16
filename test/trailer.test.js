// trailer(ref): tráiler de IMDb por la puerta "imdb"; todo fallo es null.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { resetSession } from "../src/auth.js";
import { trialRoute, epOf } from "./trial-route.js";
import { withConsts } from "./helpers/consts.js";
import { fetchHomeCache, resetIds } from "../src/homeCache.js";
import { rememberArt, saveArt, resetArtCache } from "../src/artCache.js";

const enc = (o) => ({ status: 200, headers: {}, text: async () => JSON.stringify(o) });
const _store = new Map();
let routes = {}, calls = [], handler;
globalThis.kino = withConsts({
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  storage: { get: (k) => (_store.has(k) ? _store.get(k) : null), set: (k, v) => void _store.set(k, v), remove: (k) => void _store.delete(k), keys: () => [..._store.keys()] },
  fetch: async (url) => {
    const u = String(url);
    const tr = trialRoute(epOf(u), 1);
    if (tr) return enc(tr);
    const key = Object.keys(routes).find((k) => u.endsWith("/" + k));
    return enc(key ? routes[key] : { returnCode: "1", errorMessage: "no route " + u });
  },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
  plugins: { call: async (alias, call, arg) => { calls.push([alias, call, arg]); return handler(call, arg); } },
});
const { trailer } = await import("../src/plugin.js");

const SRC = [{ url: "https://imdb-video.media-imdb.com/a.m3u8", mime: "application/x-mpegURL", height: 1080 }];
const OK = { sources: SRC, expiresInSeconds: 600, thumbnail: "https://m.media-amazon.com/t.jpg", name: "Peli: Trailer", subtitles: [{ url: "x" }] };
const portal = (kw, name = "Peli") => ({ "v4/getItemData": { returnCode: "0", data: { assetData: { contentId: "M1", name, keyWords: kw } } } });

beforeEach(() => { resetSession(); resetArtCache(); resetIds(); _store.clear(); calls = []; routes = portal("tt0133093"); handler = () => OK; });

test("cachedArt con tmdbId: fromTmdb (película / serie) y trailer, sin pedir el portal", async () => {
  rememberArt("M1", { title: "x", poster: "https://image.tmdb.org/t/p/w500/p.jpg", tmdbId: 603 }); saveArt();
  routes = {};
  handler = (c) => (c === "fromTmdb" ? { id: "tt0000603" } : OK);
  assert.deepEqual(await trailer("v:M1:1"), { sources: SRC, expiresInSeconds: 600, thumbnail: OK.thumbnail, title: "Peli: Trailer" });
  assert.deepEqual(calls, [["imdb", "fromTmdb", { tmdb: 603, kind: "movie" }], ["imdb", "trailer", { id: "tt0000603" }]]);
  calls = [];
  await trailer("v:M1:0");
  assert.deepEqual(calls[0][2], { tmdb: 603, kind: "series" });
});

test("sin cache: IMDb de keyWords del portal; título de respaldo y url/mime viejo", async () => {
  handler = () => ({ url: "https://imdb-video.media-imdb.com/a.mp4", mime: "video/mp4" });
  assert.deepEqual(await trailer("v:M1:1"), { sources: [{ url: "https://imdb-video.media-imdb.com/a.mp4", mime: "video/mp4" }], title: "Peli" });
  assert.deepEqual(calls, [["imdb", "trailer", { id: "tt0133093" }]]);
});

test("fromTmdb sin id cae a keyWords; ref envuelta plg1 aceptada", async () => {
  rememberArt("M1", { title: "x", poster: "https://image.tmdb.org/t/p/w500/p.jpg", tmdbId: 603 }); saveArt();
  handler = (c) => (c === "fromTmdb" ? null : OK);
  const wrapped = "plg1:telelatino-tv:" + Buffer.from(JSON.stringify({ id: "x", k: "item", r: "v:M1:1" })).toString("base64url");
  assert.ok(await trailer(wrapped));
  assert.deepEqual(calls[1], ["imdb", "trailer", { id: "tt0133093" }]);
});

test("refs que no son título -> null sin llamadas", async () => {
  for (const r of ["e:S1:1:E1", "shelf:7:Fila", "cat:Action", "live:X", "zzz", "", "v:M1:", null]) assert.equal(await trailer(r), null);
  assert.deepEqual(calls, []);
});

test("todo fallo es null", async () => {
  routes = portal("no-es-imdb"); assert.equal(await trailer("v:M1:1"), null);
  routes = {}; assert.equal(await trailer("v:M1:1"), null); // portal falla
  routes = portal("tt0133093");
  handler = () => null; assert.equal(await trailer("v:M1:1"), null);
  handler = () => ({ sources: [] }); assert.equal(await trailer("v:M1:1"), null);
  handler = () => { throw Object.assign(new Error("x"), { code: "provider_missing" }); }; assert.equal(await trailer("v:M1:1"), null);
  handler = () => { throw new Error("boom"); }; assert.equal(await trailer("v:M1:1"), null);
});

test("funciona sin setTimeout/clearTimeout (sandbox de Kino)", async () => {
  const saved = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  delete globalThis.setTimeout; delete globalThis.clearTimeout;
  try { assert.equal((await trailer("v:M1:1"))?.sources[0].height, 1080); } finally { Object.assign(globalThis, saved); }
});

const home = (items) => ({ status: 200, text: async () => JSON.stringify({ v: 1, generatedAt: new Date().toISOString(), rows: [{ id: "r", title: "R", items }] }) });
const hitem = (id, ids) => ({ id, ref: "v:" + id + ":1", title: "T" + id, ...(ids ? { ids } : {}) });

test("ruta 1: IMDb del home.json (sin fromTmdb ni portal, sobrevive a reinicio de memoria)", async () => {
  await fetchHomeCache({ fetchImpl: async () => home([hitem("M1", { imdb: "tt0000001", tmdb: 5 })]) });
  resetIds(); // solo queda kino.storage
  routes = {};
  assert.ok(await trailer("v:M1:1"));
  assert.deepEqual(calls, [["imdb", "trailer", { id: "tt0000001" }]]);
});

test("orden: home sin imdb pero con tmdb -> fromTmdb (antes que cachedArt); sin ninguno -> portal", async () => {
  await fetchHomeCache({ fetchImpl: async () => home([hitem("M1", { tmdb: 7 }), hitem("M2")]) });
  rememberArt("M1", { title: "x", poster: "https://image.tmdb.org/t/p/w500/p.jpg", tmdbId: 603 }); saveArt();
  handler = (c) => (c === "fromTmdb" ? { id: "tt0000007" } : OK);
  await trailer("v:M1:1");
  assert.deepEqual(calls.map((c) => [c[1], c[2]]), [["fromTmdb", { tmdb: 7, kind: "movie" }], ["trailer", { id: "tt0000007" }]]);
  calls = [];
  await trailer("v:M2:1"); // sin ids en el home -> keyWords del portal
  assert.deepEqual(calls, [["imdb", "trailer", { id: "tt0133093" }]]);
});
