import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { mapResource, search, categories, browse, home } from "../src/catalog.js";
import { resetSession } from "../src/auth.js";
import { randomBytes as nodeRandomBytes } from "node:crypto";

// Shim de Kino autocontenido (crypto para la sesión + config = formulario de Ajustes).
globalThis.kino = {
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  config: { get: (k) => ({ email: "user@example.com", password: "secret" })[k] },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
};

beforeEach(() => resetSession());

// fetch falso: login OK + respuestas por endpoint (JSON en claro).
function fakeFetch(routes) {
  return async (url) => {
    const u = String(url);
    let payload;
    if (u.endsWith("/v8/login")) {
      payload = { returnCode: "0", data: { userToken: "TOK", userId: "U1" } };
    } else {
      const key = Object.keys(routes).find((k) => u.endsWith("/" + k));
      payload = key ? routes[key] : { returnCode: "1", errorMessage: "no route" };
      if (typeof payload === "function") payload = payload();
    }
    return { status: 200, headers: {}, text: async () => JSON.stringify(payload) };
  };
}

const searchAns = (list) => ({ returnCode: "0", data: { resourceResult: { list } } });

test("sin cuenta configurada, home/search/browse devuelven vacío sin tocar la red", async () => {
  // Kino llama estas capacidades al calentar su Inicio apenas se instala, antes de que la persona entre.
  const real = globalThis.kino.config.get;
  globalThis.kino.config.get = () => undefined;
  const boom = async () => { throw new Error("no debería llamar red sin cuenta"); };
  try {
    assert.deepEqual(await home({ fetchImpl: boom }), []);
    assert.deepEqual(await search("x", { fetchImpl: boom }), []);
    assert.deepEqual(await browse("cat:Action", null, { fetchImpl: boom }), { items: [] });
  } finally {
    globalThis.kino.config.get = real;
  }
});

test("mapResource película", () => {
  const it = mapResource({ contentId: "C1", name: "Peli", seriesFlag: 0, imgUrl: "http://p/1.jpg" });
  assert.equal(it.id, "C1");
  assert.equal(it.title, "Peli");
  assert.equal(it.kind, "movie");
  assert.equal(it.poster, "http://p/1.jpg");
  assert.equal(it.ref, "v:C1:1"); // ref string opaco (type 1 = película)
});

test("mapResource toma póster de posterList y año de releaseTime (forma real del portal)", () => {
  const it = mapResource({
    contentId: "S1", name: "Serie", type: "0", releaseTime: "2022-01-04",
    posterList: [
      { fileUrl: "http://p/icon.jpg", fileType: "icon" },
      { fileUrl: "http://p/stage.jpg", fileType: "stage" },
      { fileUrl: "http://p/poster.jpg", fileType: "poster" },
    ],
  });
  assert.equal(it.poster, "http://p/poster.jpg");
  assert.equal(it.year, "2022");
  assert.equal(it.backdrop, "http://p/stage.jpg");
  assert.equal(it.score, undefined);
  assert.equal(mapResource({ contentId: "X", score: "8.4" }).score, 8.4);
  assert.equal(mapResource({ contentId: "X", score: "0" }).score, undefined);
  assert.equal(mapResource({ contentId: "X", score: 11 }).score, undefined);
  assert.equal(mapResource({ contentId: "X" }).backdrop, "");
  assert.equal(mapResource({ contentId: "X", posterList: [{ fileUrl: "http://p/i.jpg", fileType: "icon" }] }).poster, "http://p/i.jpg");
});

test("search muestra una entrada por serie (temporada más baja) con el nombre sin 'T1'", async () => {
  resetSession();
  const f = fakeFetch({
    searchResourceOrPerson: searchAns([
      { contentId: "S2", name: "Lupin T2", type: "0" },
      { contentId: "S1", name: "Lupin T1", type: "0" },
      { contentId: "M1", name: "Lupin", seriesFlag: 0, type: "1" },
    ]),
  });
  const items = await search("lupin", { fetchImpl: f });
  assert.deepEqual(items.map((i) => [i.id, i.title]), [["S1", "Lupin"], ["M1", "Lupin"]]);
  resetSession();
});

test("browse sigue paginando aunque agrupar temporadas deje menos de 25", async () => {
  resetSession();
  const raw = Array.from({ length: 25 }, (_, i) => ({ contentId: "S" + i, name: "Serie T" + ((i % 2) + 1), type: "0" }));
  const r = await browse("cat:Drama", null, { fetchImpl: fakeFetch({ searchResourceOrPerson: searchAns(raw) }) });
  assert.equal(r.items.length, 1);
  assert.equal(r.next, "2");
  resetSession();
});

test("mapResource serie", () => {
  const it = mapResource({ contentId: "S1", name: "Serie", seriesFlag: 1 });
  assert.equal(it.kind, "series");
  assert.equal(it.ref, "v:S1:0"); // type 0 = serie
});

test("mapResource seriesFlag string", () => {
  assert.equal(mapResource({ contentId: "C1", name: "Peli", seriesFlag: "0" }).kind, "movie");
  assert.equal(mapResource({ contentId: "C1", name: "Peli", seriesFlag: "false" }).kind, "movie");
  assert.equal(mapResource({ contentId: "S1", seriesFlag: "1" }).kind, "series");
});

test("search descarta items sin id", async () => {
  const f = fakeFetch({
    searchResourceOrPerson: searchAns([{ name: "sin id" }, { contentId: "C1", name: "A" }]),
  });
  const items = await search("x", { fetchImpl: f });
  assert.equal(items.length, 1);
  assert.equal(items[0].id, "C1");
});

test("home tolera fila que falla", async () => {
  let n = 0;
  const f = fakeFetch({
    "v3/filterGenre": { returnCode: "0", data: { tags: ["Action", "Drama"] } },
    searchResourceOrPerson: () =>
      ++n === 1
        ? searchAns([{ contentId: "C1", name: "A", seriesFlag: 0 }])
        : { returnCode: "1", errorMessage: "boom" },
  });
  const rows = await home({ fetchImpl: f });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, "Acción"); // nombre mostrado en español
  assert.equal(rows[0].titleEn, "Action");
});

test("search devuelve Items", async () => {
  const f = fakeFetch({
    searchResourceOrPerson: searchAns([
      { contentId: "C1", name: "A", seriesFlag: 0 },
      { contentId: "S2", name: "B", seriesFlag: 1 },
    ]),
  });
  const items = await search("x", { fetchImpl: f });
  assert.equal(items.length, 2);
  assert.equal(items[0].kind, "movie");
  assert.equal(items[1].kind, "series");
});

test("search sin resultados -> []", async () => {
  const f = fakeFetch({ searchResourceOrPerson: { returnCode: "0", data: {} } });
  assert.deepEqual(await search("x", { fetchImpl: f }), []);
});

test("categories", async () => {
  const f = fakeFetch({
    "v3/filterGenre": { returnCode: "0", data: { tags: ["Action", "Drama"] } },
  });
  assert.deepEqual(await categories({ fetchImpl: f }), [
    { id: "Action", title: "Action" },
    { id: "Drama", title: "Drama" },
  ]);
});

test("browse: next (string) según tamaño de página", async () => {
  const mk = (n) =>
    Array.from({ length: n }, (_, i) => ({ contentId: "C" + i, name: "N" + i, seriesFlag: 0 }));
  const full = fakeFetch({ searchResourceOrPerson: searchAns(mk(25)) });
  const r1 = await browse("cat:Action", null, { fetchImpl: full });
  assert.equal(r1.items.length, 25);
  assert.equal(r1.next, "2");

  resetSession();
  const part = fakeFetch({ searchResourceOrPerson: searchAns(mk(3)) });
  const r2 = await browse("cat:Action", "2", { fetchImpl: part });
  assert.equal(r2.items.length, 3);
  assert.equal(r2.next, undefined);
});

test("home arma rows no vacías", async () => {
  const f = fakeFetch({
    "v3/filterGenre": { returnCode: "0", data: { tags: ["Action", "Science Fiction"] } },
    searchResourceOrPerson: searchAns([{ contentId: "C1", name: "A", seriesFlag: 0 }]),
  });
  const rows = await home({ fetchImpl: f });
  assert.equal(rows.length, 2);
  // Kino descarta filas sin id que cumpla ^[A-Za-z0-9._~-]{1,128}$
  assert.deepEqual(rows.map((r) => r.id), ["Action", "Science_Fiction"]);
  assert.equal(rows[0].title, "Acción"); // español; titleEn conserva el inglés
  assert.equal(rows[0].titleEn, "Action");
  assert.equal(rows[0].items.length, 1);
  assert.equal(rows[0].ref, "cat:Action"); // ref string para "Ver más"
  resetSession();
  const r = await browse(rows[0].ref, null, { fetchImpl: f });
  assert.equal(r.items.length, 1);
});
