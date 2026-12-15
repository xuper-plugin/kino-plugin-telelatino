import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { resetSession, activate } from "../src/auth.js";
import { trialRoute, epOf } from "./trial-route.js";
import { withConsts } from "./helpers/consts.js";

const enc = (o) => ({ status: 200, headers: {}, text: async () => JSON.stringify(o) });

// Shim del contrato real de Kino: randomBytes -> hex, storage síncrono, sin set-cookie.
const _store = new Map();
let routes = {};
globalThis.kino = withConsts({
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  storage: {
    get: (k) => (_store.has(k) ? _store.get(k) : null),
    set: (k, v) => void _store.set(k, v),
    remove: (k) => void _store.delete(k),
    keys: () => [..._store.keys()],
  },
  fetch: async (url) => {
    const u = String(url);
    const tr = trialRoute(epOf(u), 1);
    if (tr) return enc(tr);
    const key = Object.keys(routes).find((k) => u.endsWith("/" + k));
    return enc(key ? routes[key] : { returnCode: "1", errorMessage: "no route " + u });
  },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
});

const plugin = await import("../src/plugin.js");

const PLAY = {
  returnCode: "0",
  data: {
    name: "Peli",
    episodeList: [
      {
        totalMovieList: [
          { quality: "1080p", movieList: [{ contentId: "MC1", quality: "1080p", licenseList: [{ license: "token=abc" }] }] },
        ],
        subtitleList: [],
      },
    ],
  },
};
const SLB = {
  returnCode: "0",
  data: {
    cdn_list: [
      { cdn_id: "vod_google_media_02", tag: "vod", url_list: [{ tag: "free", url: "sign_type=goog&main_addr=http://goovdme.x/&token=T&user_id=U" }] },
    ],
  },
};

test("exports_wired", async () => {
  resetSession();
  for (const n of ["home", "search", "browse", "episodes", "resolve"]) {
    assert.equal(typeof plugin[n], "function", n);
    assert.equal(plugin[n].constructor.name, "AsyncFunction", n);
  }
  routes = {
    searchResourceOrPerson: {
      returnCode: "0",
      data: { resourceResult: { list: [{ contentId: "C1", name: "A", seriesFlag: 0 }] } },
    },
    "v10/startPlayVOD": PLAY,
    "v15/getSlbInfo": SLB,
  };
  await activate(); // search/home exigen sesión previa (la abre la pantalla)
  const items = await plugin.search({ q: "x" });
  assert.ok(Array.isArray(items));
  assert.equal(items.length, 1);

  const r = await plugin.resolve("v:C1:1");
  assert.equal(r.mime, "video/mp4");
  assert.match(r.url, /^http:\/\/goovdme\.x\/vod\/MC1_media\.mp4\?/);
  resetSession();
});

test("search: el póster de TMDB reemplaza el del portal (Kino no lo pone en la búsqueda)", async () => {
  resetSession();
  routes = {
    searchResourceOrPerson: {
      returnCode: "0",
      data: { resourceResult: { list: [{ contentId: "TM1", name: "Peli", seriesFlag: 0, keyWords: "tt0133093", imgUrl: "https://portal.x/p.jpg" }] } },
    },
  };
  globalThis.kino.tmdb = async (path) => (path === "/find/tt0133093"
    ? { movie_results: [{ id: 603, title: "Peli", poster_path: "/tm.jpg" }] } : {});
  await activate();
  const items = await plugin.search({ q: "peli-tmdb" });
  delete globalThis.kino.tmdb;
  assert.equal(items[0].poster, "https://image.tmdb.org/t/p/w342/tm.jpg");
  resetSession();
});

const tmdbFind = (imdb, poster) => async (path) => (path === "/find/" + imdb ? { movie_results: [{ id: 9, title: "Peli", poster_path: poster }] } : {});
const asset = (id, imdb) => ({ contentId: id, name: "Peli", seriesFlag: 0, keyWords: imdb, imgUrl: "https://portal.x/p.jpg" });

test("browse (Ver más): póster de TMDB en vez del del portal", async () => {
  resetSession();
  routes = { "v3/getShelveData": { returnCode: "0", data: { assetList: [asset("BR1", "tt0000101")] } } };
  globalThis.kino.tmdb = tmdbFind("tt0000101", "/br.jpg");
  await activate();
  const page = await plugin.browse("shelf:7:Fila", null);
  delete globalThis.kino.tmdb;
  assert.equal(page.items[0].poster, "https://image.tmdb.org/t/p/w342/br.jpg");
  resetSession();
});

test("related (panel del reproductor): póster de TMDB", async () => {
  resetSession();
  routes = { "v3/searchByContent": { returnCode: "0", data: { assetList: [asset("RL1", "tt0000102")] } } };
  globalThis.kino.tmdb = tmdbFind("tt0000102", "/rl.jpg");
  await activate();
  const { related } = await import("../src/catalog.js");
  const items = await related("X1", "1");
  delete globalThis.kino.tmdb;
  assert.equal(items[0].poster, "https://image.tmdb.org/t/p/w342/rl.jpg");
  resetSession();
});

test("home de Kino sin home pre-generado: póster de TMDB", async () => {
  resetSession();
  routes = { getNextColumns: { returnCode: "0", data: { recommendList: [{ name: "Fila", columnId: 7, assetList: [asset("HM1", "tt0000103")] }] } } };
  globalThis.kino.tmdb = tmdbFind("tt0000103", "/hm.jpg");
  await activate();
  const rows = await plugin.home();
  delete globalThis.kino.tmdb;
  const it = rows.flatMap((r) => r.items).find((i) => i.id === "HM1");
  assert.equal(it.poster, "https://image.tmdb.org/t/p/w342/hm.jpg");
  resetSession();
});

test("error_mapping", async () => {
  resetSession();
  routes = { "v10/startPlayVOD": { returnCode: "aaa10001", errorMessage: "登录" } };
  await assert.rejects(plugin.resolve("v:C1:1"), (e) => e.code === "auth_required");
  resetSession();
});

const MOVIE_ASSET = {
  contentId: "M1", name: "War of the Worlds: Revival", keyWords: "tt13186306", score: 5, releaseTime: "2025-07-30",
  duration: "02:25:00", description: "Sinopsis", tags: "Adventure,Drama,Horror,Sci-Fi,Thriller,Extra",
  posterList: [{ fileUrl: "http://p/icon.jpg", fileType: "icon" }, { fileUrl: "http://p/poster.jpg", fileType: "poster" }, { fileUrl: "http://p/stage.jpg", fileType: "stage" }],
};

test("details: ficha de película con IMDb (como Xuper) y null ante cualquier falla", async () => {
  resetSession();
  routes = { "v4/getItemData": { returnCode: "0", data: { assetData: MOVIE_ASSET } } };
  const d = await plugin.details("v:M1:1");
  assert.deepEqual(d.ids, { imdb: "tt13186306" });
  assert.equal(d.poster, "https://p/poster.jpg");
  assert.equal(d.backdrop, "https://p/stage.jpg");
  assert.equal(d.year, "2025");
  assert.equal(d.rating, 5);
  assert.equal(d.runtimeMinutes, 145);
  assert.deepEqual(d.genres, ["Adventure", "Drama", "Horror", "Sci-Fi", "Thriller"]); // Kino: máx 5
  assert.equal(await plugin.details("v:S1:0"), null); // una serie va por episodes()
  routes = {};
  assert.equal(await plugin.details("v:M1:1"), null); // portal falla -> null, nunca lanza
  resetSession();
});

test("episodes: la serie lleva su ficha con IMDb y TMDB completa capítulos (kino.tmdb)", async () => {
  resetSession();
  routes = {
    "v4/getItemData": { returnCode: "0", data: { assetData: {
      contentId: "S1", name: "Tropa Acción T1", keyWords: "tt15527308", volumnCount: 2, description: "Serie",
      posterList: [{ fileUrl: "http://p/sp.jpg", fileType: "poster" }],
      simpleProgramList: [{ contentId: "E1", name: "Tropa Acción T1_Tropa Acción T1-1", seriesNumber: 1 }, { contentId: "E2", name: "Tropa Acción T1_Tropa Acción T1-2", seriesNumber: 2 }],
      sameSeasonSeriesList: [{ contentId: "S1", seasonNumber: 1 }, { contentId: "S2", seasonNumber: 2 }],
    } } },
  };
  globalThis.kino.tmdb = async (path) => {
    if (path === "/find/tt15527308") return { tv_results: [{ id: 42, name: "Action Pack" }] };
    if (path === "/tv/42/season/1") return { episodes: [
      { episode_number: 1, name: "El inicio", overview: "Uno", still_path: "/a.jpg", air_date: "2022-01-04", runtime: 23 },
      { episode_number: 2, name: "Episodio 2", overview: "Dos", still_path: "/b.jpg" },
    ] };
    return null;
  };
  const r = await plugin.episodes("v:S1:0");
  delete globalThis.kino.tmdb;
  assert.equal(r.series.title, "Tropa Acción");
  assert.equal(r.series.ids.imdb, "tt15527308");
  assert.equal(r.series.ids.tmdb, 42);
  assert.equal(r.series.poster, "https://p/sp.jpg");
  assert.equal(r.episodes[0].title, "El inicio"); // nombre real de TMDB
  assert.equal(r.episodes[1].title, "Capítulo 2"); // TMDB solo numera: queda el nuestro
  assert.equal(r.episodes[0].still, "https://image.tmdb.org/t/p/w300/a.jpg");
  assert.equal(r.episodes[0].airDate, "2022-01-04");
  assert.equal(r.episodes[1].overview, "Dos");
  assert.equal(r.seasons.length, 2);
  resetSession();
});
