// Portado de kino-plugin-xuper/test/episode-enrich.test.mjs (sin los casos de su toEpisodes).
// The restored season grouping + TMDB enrichment on the NEW masnew path (src/catalog.js toEpisodes, src/episodeEnrich.js,
// src/tmdb.js, src/seasonRuns.js), ported from Xuper 2.x. The portal detail already carries the chapter list, the season
// number, the sibling seasons (sameSeasonSeriesList) and the IMDb id (keyWords); TMDB (through a fake kino.tmdb) adds the
// stills, real names and synopses. The season chips need no TMDB.
import { test } from "node:test";
import assert from "node:assert/strict";

globalThis.kino = { lang: "es" };
const { enrich, rawDetail, isGenericTitle } = await import("../src/episodeEnrich.js");
const { makeTmdb, parseSeriesByImdb, parseSeasonEpisodes, pickSeriesByTitle } = await import("../src/tmdb.js");
const { parseSeasonCounts, pickSeasonRun } = await import("../src/seasonRuns.js");

/** A fake kino.tmdb routed by path; `season1` is /tv/42/season/1 (es-MX), `season1En` its en-US. */
function fakeTmdb({ find = null, tv = null, season = {} } = {}) {
  globalThis.kino.tmdb = async (path, params) => {
    if (path.startsWith("/find/")) return find;
    if (/^\/tv\/\d+$/.test(path)) return tv;
    const m = /^\/tv\/\d+\/season\/(\d+)$/.exec(path);
    if (m) { const key = params && params.language === "en-US" ? `${m[1]}en` : m[1]; return season[key] ?? null; }
    return null;
  };
}

// ── src/seasonRuns.js ──
test("parseSeasonCounts: only real seasons (>=1) with chapters, in order", () => {
  assert.deepEqual(parseSeasonCounts({ seasons: [{ season_number: 2, episode_count: 12 }, { season_number: 0, episode_count: 5 }, { season_number: 1, episode_count: 26 }] }),
    [{ season: 1, count: 26 }, { season: 2, count: 12 }]);
  assert.equal(parseSeasonCounts(null), null);
});

test("pickSeasonRun: consecutive TMDB seasons that sum to the portal total, in one way only", () => {
  const counts = [{ season: 1, count: 26 }, { season: 2, count: 26 }, { season: 3, count: 20 }];
  assert.deepEqual(pickSeasonRun(counts, 52, 1), [{ season: 1, count: 26 }, { season: 2, count: 26 }]);
  assert.equal(pickSeasonRun(counts, 30, 1), null);        // no exact sum
  assert.deepEqual(pickSeasonRun(counts, 26, 1), [{ season: 1, count: 26 }]);
});

// ── src/tmdb.js parsers ──
test("parseSeriesByImdb / parseSeasonEpisodes / pickSeriesByTitle", () => {
  assert.deepEqual(parseSeriesByImdb({ tv_results: [{ id: 42, name: "S", poster_path: "/p.jpg", backdrop_path: "/b.jpg" }] }),
    { tmdbId: 42, title: "S", poster: "https://image.tmdb.org/t/p/w500/p.jpg", backdrop: "https://image.tmdb.org/t/p/w1280/b.jpg" });
  assert.equal(parseSeriesByImdb({ tv_results: [] }), null);
  const eps = parseSeasonEpisodes({ episodes: [{ episode_number: 1, name: "Pilot", overview: "o", still_path: "/s.jpg", air_date: "2020-01-02", runtime: 22 }, { episode_number: 2, name: "", overview: "", still_path: null }] });
  assert.equal(eps[0].still, "https://image.tmdb.org/t/p/w300/s.jpg");
  assert.equal(eps[0].airDate, "2020-01-02");
  assert.equal(eps[0].runtimeMinutes, 22);
  assert.equal(eps[1].name, "Episodio 2");   // blank name
  assert.equal(eps[1].still, "");
  // one clear exact-title match
  assert.equal(pickSeriesByTitle({ results: [{ id: 7, name: "Dragon Ball Kai" }, { id: 8, name: "Otra" }] }, "Dragón Ball Kai").tmdbId, 7);
  assert.equal(pickSeriesByTitle({ results: [{ id: 7, name: "A" }, { id: 8, name: "B" }] }, "Nada"), null);
});

// ── toEpisodes: season chips + each episode's season (no TMDB) ──
test("enrich: matched by keyWords, maps stills/names and keeps TMDB's name only where the portal just numbers it", async () => {
  fakeTmdb({
    find: { tv_results: [{ id: 42, name: "Serie TMDB", poster_path: "/p.jpg", backdrop_path: "/b.jpg" }] },
    season: { "1": { episodes: [
      { episode_number: 1, name: "El comienzo", overview: "sinopsis 1", still_path: "/s1.jpg", air_date: "2020-01-01", runtime: 24 },
      { episode_number: 2, name: "Episodio 2", overview: "", still_path: "/s2.jpg" },
    ] }, "1en": { episodes: [{ episode_number: 2, name: "Episode 2", overview: "english synopsis", still_path: "/s2.jpg" }] } },
  });
  const raw = rawDetail({ name: "Serie", keyWords: "tt1234567", volumnCount: "2",
    simpleProgramList: [{ contentId: "E1", seriesNumber: "1", name: "1" }, { contentId: "E2", seriesNumber: "2", name: "2" }] }, "S1");
  const { extra, series } = await enrich(raw, makeTmdb());
  assert.equal(series.tmdbId, 42);
  assert.equal(extra.get(1).title, "El comienzo");
  assert.equal(extra.get(1).still, "https://image.tmdb.org/t/p/w300/s1.jpg");
  assert.equal(extra.get(1).runtimeMinutes, 24);
  assert.equal(extra.get(2).title, null);               // "Episodio 2" is generic → no better than the portal's number
  assert.equal(extra.get(2).still, "https://image.tmdb.org/t/p/w300/s2.jpg");
  assert.equal(extra.get(2).overview, "english synopsis");  // English fallback filled the empty synopsis
});

test("enrich: the numbering guard — a portal total TMDB cannot match attaches no stills (series still travels)", async () => {
  fakeTmdb({
    find: { tv_results: [{ id: 42, name: "S" }] },
    tv: { seasons: [{ season_number: 1, episode_count: 10 }] },     // TMDB season 1 has 10
    season: { "1": { episodes: [{ episode_number: 1, name: "a", overview: "", still_path: "/x.jpg" }] } },  // but only 1 came back
  });
  const raw = rawDetail({ keyWords: "tt1234567", volumnCount: "98", simpleProgramList: [{ contentId: "E1", seriesNumber: "1", name: "1" }] }, "S1");
  const { extra, series } = await enrich(raw, makeTmdb());
  assert.equal(series.tmdbId, 42);
  assert.equal(extra.size, 0);   // 98 declared ≠ 10 from TMDB, no single run adds up → nothing attached
});

test("enrich: no kino.tmdb (or no id) returns nothing, never throws", async () => {
  delete globalThis.kino.tmdb;
  const raw = rawDetail({ keyWords: "tt1234567", simpleProgramList: [{ contentId: "E1", seriesNumber: "1", name: "1" }] }, "S1");
  const got = await enrich(raw, makeTmdb());
  assert.deepEqual([...got.extra], []);
  assert.equal(got.series, null);
});

test("isGenericTitle: numbers and file names are generic; real names are not", () => {
  for (const s of ["Capítulo 3", "Episode 7", "3", "", "One Piece T1_8"]) assert.equal(isGenericTitle(s), true, s);
  for (const s of ["El comienzo", "La batalla final"]) assert.equal(isGenericTitle(s), false, s);
});

// ── absolute mapping (TMDB keeps one long season, the portal splits it) ──
const { absoluteRange } = await import("../src/seasonRuns.js");
const TR = [{ number: 1, count: 24 }, { number: 2, count: 13 }, { number: 3, count: 13 }, { number: 4, count: 12 }];

function absFake(tmdbSeasons, { failSibling = false } = {}) {
  const asked = [];
  const tmdb = {
    seriesByImdb: async () => ({ tmdbId: 7, title: "T", poster: "", backdrop: "" }),
    seriesSeasons: async () => tmdbSeasons,
    seasonEpisodes: async (_id, season) => {
      asked.push(season);
      const s = tmdbSeasons.find((x) => x.season === season);
      if (!s) return null;
      const before = tmdbSeasons.filter((x) => x.season < season).reduce((a, x) => a + x.count, 0);
      return Array.from({ length: s.count }, (_, i) => ({ episode: i + 1, name: "Capítulo " + (before + i + 1), overview: "o", still: `/s${before + i + 1}.jpg`, airDate: "", runtimeMinutes: 0 }));
    },
  };
  const counts = { s1: 24, s2: 13, s3: 13, s4: 12 };
  const fetchDetail = async (id) => { if (failSibling) throw new Error("x"); return { volumnCount: counts[id], simpleProgramList: [] }; };
  return { tmdb, asked, fetchDetail };
}
const rawFor = (n, declared, items, seasons = [1, 2, 3, 4]) => ({
  items: Array.from({ length: items }, (_, i) => ({ seriesNumber: String(i + 1), contentId: "c" + i, name: "" })),
  imdb: "tt1234567", season: n, declared, seasons: seasons.map((k) => ({ id: "s" + k, number: k })), title: "x",
});

test("absoluteRange: offsets, overlapping seasons only, and the guards", () => {
  assert.deepEqual(absoluteRange(TR, 4, [{ season: 1, count: 63 }]), { offset: 50, tmdbSeasons: [1] });
  assert.deepEqual(absoluteRange(TR, 1, [{ season: 1, count: 24 }, { season: 2, count: 39 }]), { offset: 0, tmdbSeasons: [1] });
  assert.deepEqual(absoluteRange(TR, 3, [{ season: 1, count: 24 }, { season: 2, count: 13 }, { season: 3, count: 13 }, { season: 4, count: 13 }]), { offset: 37, tmdbSeasons: [3] });
  assert.equal(absoluteRange([TR[0], TR[1], TR[3]], 4, [{ season: 1, count: 63 }]), null); // gap
  assert.equal(absoluteRange(TR, 4, [{ season: 1, count: 40 }]), null);                   // portal total > tmdb + 1
  assert.equal(absoluteRange([TR[0]], 1, [{ season: 1, count: 24 }]), null);              // single season
});

test("enrich: Tokyo Revengers T4 maps onto TMDB's single season by absolute number", async () => {
  const f = absFake([{ season: 1, count: 63 }]);
  const { extra } = await enrich(rawFor(4, 12, 11), f.tmdb, undefined, f.fetchDetail);
  assert.equal(extra.get(1).still, "/s51.jpg");
  assert.equal(extra.get(11).still, "/s61.jpg");
  const t1 = await enrich(rawFor(1, 24, 24), f.tmdb, undefined, f.fetchDetail);
  assert.equal(t1.extra.get(24).still, "/s24.jpg");
  const t2 = await enrich(rawFor(2, 13, 13), f.tmdb, undefined, f.fetchDetail);
  assert.equal(t2.extra.get(1).still, "/s25.jpg");
});

test("enrich absolute: gap, oversized portal and failed sibling attach nothing", async () => {
  const f = absFake([{ season: 1, count: 63 }]);
  assert.equal((await enrich(rawFor(4, 12, 11, [1, 2, 4]), f.tmdb, undefined, f.fetchDetail)).extra.size, 0);
  assert.equal((await enrich(rawFor(4, 12, 11), absFake([{ season: 1, count: 40 }]).tmdb, undefined, f.fetchDetail)).extra.size, 0);
  const bad = absFake([{ season: 1, count: 63 }], { failSibling: true });
  assert.equal((await enrich(rawFor(4, 12, 11), bad.tmdb, undefined, bad.fetchDetail)).extra.size, 0);
});

test("enrich: the direct path still wins when it matches, and the absolute one is not even tried", async () => {
  const f = absFake([{ season: 1, count: 24 }, { season: 2, count: 13 }, { season: 3, count: 13 }, { season: 4, count: 13 }]);
  let siblingCalls = 0;
  const { extra } = await enrich(rawFor(3, 13, 13), f.tmdb, undefined, async () => { siblingCalls++; return {}; });
  assert.equal(f.asked[0], 3);
  assert.equal(extra.get(1).still, "/s38.jpg");
  assert.equal(siblingCalls, 0);
  // absolute path asks only the overlapping season
  const g = absFake([{ season: 1, count: 24 }, { season: 2, count: 13 }, { season: 3, count: 13 }, { season: 4, count: 14 }]);
  await enrich(rawFor(3, 13, 13), g.tmdb, undefined, f.fetchDetail);
  assert.deepEqual([...new Set(g.asked)], [3]);
});
