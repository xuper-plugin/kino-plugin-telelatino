import { test } from "node:test";
import assert from "node:assert/strict";
import { pickMovieByTitle, makeTmdb } from "../src/tmdb.js";

const m = (id, title, popularity = 1, extra) => ({ id, title, original_title: title, poster_path: "/p" + id + ".jpg", backdrop_path: "/b" + id + ".jpg", popularity, ...extra });

test("pickMovieByTitle: exacto, ambiguo y más popular", () => {
  const r = pickMovieByTitle({ results: [m(1, "Ágora"), m(2, "Otra")] }, "agora");
  assert.equal(r.tmdbId, 1);
  assert.equal(r.poster, "https://image.tmdb.org/t/p/w342/p1.jpg");
  assert.equal(r.backdrop, "https://image.tmdb.org/t/p/w780/b1.jpg");
  assert.equal(pickMovieByTitle({ results: [m(1, "Casa"), m(2, "Casa")] }, "Casa"), null);
  assert.equal(pickMovieByTitle({ results: [m(1, "Casa roja", 50), m(2, "La casa roja", 5)] }, "casa").tmdbId, 1);
  assert.equal(pickMovieByTitle({ results: [m(1, "Casa roja", 5), m(2, "La casa roja", 4)] }, "casa"), null);
  assert.equal(pickMovieByTitle({ results: [] }, "x"), null);
});

test("art(): tv y movie con tamaños; null sin match", async () => {
  const calls = [];
  globalThis.kino = { tmdb: async (path, params) => {
    calls.push([path, params]);
    if (params.query === "Nada") return { results: [] };
    return { results: [path === "/search/tv" ? { id: 3, name: params.query, original_name: "", poster_path: "/p.jpg", backdrop_path: "/b.jpg" } : m(4, params.query)] };
  } };
  const t = makeTmdb();
  const tv = await t.art({ title: "Serie", year: "2020", kind: "series" });
  assert.deepEqual(tv, { poster: "https://image.tmdb.org/t/p/w342/p.jpg", backdrop: "https://image.tmdb.org/t/p/w780/b.jpg", backdropLarge: "https://image.tmdb.org/t/p/w1280/b.jpg" });
  assert.equal(calls[0][0], "/search/tv");
  assert.equal(calls[0][1].first_air_date_year, "2020");
  const mv = await t.art({ title: "Peli", year: "2019", kind: "movie" });
  assert.match(mv.poster, /\/w342\/p4\.jpg$/);
  assert.equal(calls[1][1].year, "2019");
  assert.equal(await t.art({ title: "Nada", kind: "movie" }), null);
  delete globalThis.kino.tmdb;
  assert.equal(await t.art({ title: "Peli", kind: "movie" }), undefined); // sin TMDB no es "no lo conoce": otra ronda
});
