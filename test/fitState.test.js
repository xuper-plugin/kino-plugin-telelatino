import { test } from "node:test";
import assert from "node:assert/strict";
import { fitList, STATE_BUDGET } from "../src/fitState.js";

const item = (n) => ({ id: "t" + n, ref: "r" + n, title: "Título " + n, kind: "movie", year: "2026",
  poster: "https://image.tmdb.org/t/p/w342/poster" + n + ".jpg", backdrop: "https://image.tmdb.org/t/p/w780/bd" + n + ".jpg", backdropLarge: "https://image.tmdb.org/t/p/original/bd" + n + ".jpg" });
const bytes = (o) => Buffer.byteLength(JSON.stringify(o));

test("fitList: keeps only what the grid draws", () => {
  const [a] = fitList({}, "catItems", [item(1)]);
  assert.deepEqual(a, { id: "t1", ref: "r1", title: "Título 1", kind: "movie", poster: "https://image.tmdb.org/t/p/w342/poster1.jpg", year: "2026" });
});

test("fitList: a state near Kino's 64 KB cap drops the first titles by whole rows and fits", () => {
  const state = { home: "x".repeat(50000) };
  const all = Array.from({ length: 200 }, (_, n) => item(n));
  const list = fitList(state, "catItems", all);
  assert.ok(list.length < 200 && list.length % 6 === 200 % 6, String(list.length));
  assert.equal(list[list.length - 1].id, "t199", "the newest page stays");
  assert.ok(bytes({ ...state, catItems: list }) <= STATE_BUDGET);
});

test("fitList: a small state keeps every title", () => {
  assert.equal(fitList({}, "catItems", Array.from({ length: 50 }, (_, n) => item(n))).length, 50);
});
