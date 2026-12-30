import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { mapResource, search, categories, browse, home, featured, posterFrom } from "../src/catalog.js";
import { resetSession, activate } from "../src/auth.js";
import { trialRoute, epOf, fakeFetch as trialFetch } from "./trial-route.js";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { withConsts } from "./helpers/consts.js";

// Shim de Kino autocontenido (crypto para la sesión). Auth = trial anónimo.
globalThis.kino = withConsts({
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
});

// Cada test parte con sesión de trial activa (si no, el gate hasSession devuelve vacío).
beforeEach(async () => { resetSession(); await activate({ fetchImpl: trialFetch() }); });

// fetch falso: trial + respuestas por endpoint (JSON en claro).
function fakeFetch(routes) {
  return async (url) => {
    const ep = epOf(url);
    let payload = trialRoute(ep, 1);
    if (!payload) {
      const key = Object.keys(routes).find((k) => ep === k);
      payload = key ? routes[key] : { returnCode: "1", errorMessage: "no route" };
      if (typeof payload === "function") payload = payload();
    }
    return { status: 200, headers: {}, text: async () => JSON.stringify(payload) };
  };
}

const searchAns = (list) => ({ returnCode: "0", data: { resourceResult: { list } } });

test("sin sesión, home/search/browse/featured devuelven vacío sin tocar la red", async () => {
  // Kino llama estas capacidades al calentar su Inicio apenas se instala, antes de que la persona entre.
  resetSession();
  const boom = async () => { throw new Error("no debería llamar red sin cuenta"); };
  assert.deepEqual(await home({ fetchImpl: boom }), []);
  assert.deepEqual(await featured({ fetchImpl: boom }), []);
  assert.deepEqual(await search("x", { fetchImpl: boom }), []);
  assert.deepEqual(await browse("cat:Action", null, { fetchImpl: boom }), { items: [] });
});

test("mapResource película", () => {
  const it = mapResource({ contentId: "C1", name: "Peli", seriesFlag: 0, imgUrl: "http://p/1.jpg" });
  assert.equal(it.id, "C1");
  assert.equal(it.title, "Peli");
  assert.equal(it.kind, "movie");
  assert.equal(it.poster, "https://p/1.jpg");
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
  assert.equal(it.poster, "https://p/poster.jpg");
  assert.equal(it.year, "2022");
  assert.equal(it.backdrop, "https://p/stage.jpg");
  assert.equal(it.score, undefined);
  assert.equal(mapResource({ contentId: "X", score: "8.4" }).score, 8.4);
  assert.equal(mapResource({ contentId: "X", score: "0" }).score, undefined);
  assert.equal(mapResource({ contentId: "X", score: 11 }).score, undefined);
  assert.equal(mapResource({ contentId: "X" }).backdrop, "");
  assert.equal(mapResource({ contentId: "X", posterList: [{ fileUrl: "http://p/i.jpg", fileType: "icon" }] }).poster, "https://p/i.jpg"); // http del portal → https
});

test("search muestra una entrada por serie (temporada más baja) con el nombre sin 'T1'", async () => {
  const f = fakeFetch({
    searchResourceOrPerson: searchAns([
      { contentId: "S2", name: "Lupin T2", type: "0" },
      { contentId: "S1", name: "Lupin T1", type: "0" },
      { contentId: "M1", name: "Lupin", seriesFlag: 0, type: "1" },
    ]),
  });
  const items = await search("lupin", { fetchImpl: f });
  assert.deepEqual(items.map((i) => [i.id, i.title]), [["S1", "Lupin"], ["M1", "Lupin"]]);
});

test("browse sigue paginando aunque agrupar temporadas deje menos de 25", async () => {
  const raw = Array.from({ length: 25 }, (_, i) => ({ contentId: "S" + i, name: "Serie T" + ((i % 2) + 1), type: "0" }));
  const r = await browse("cat:Drama", null, { fetchImpl: fakeFetch({ searchResourceOrPerson: searchAns(raw) }) });
  assert.equal(r.items.length, 1);
  assert.equal(r.next, "2");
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

test("home (fallback a géneros) tolera fila que falla", async () => {
  let n = 0;
  const f = fakeFetch({
    getNextColumns: { returnCode: "0", data: {} },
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

test("search incluye los programas y series que el portal manda fuera de resourceResult, sin repetir", async () => {
  const f = fakeFetch({
    searchResourceOrPerson: {
      returnCode: "0",
      data: {
        resourceResult: { list: [{ contentId: "C1", name: "A", seriesFlag: 0 }] },
        programResult: { list: [{ contentId: "P9", name: "Dr. Pol", seriesFlag: 1 }, { contentId: "C1", name: "A", seriesFlag: 0 }] },
        seriesResult: { list: [{ contentId: "S3", name: "B", seriesFlag: 1 }] },
        personResult: { list: [{ contentId: "X", name: "Persona" }] },
      },
    },
  });
  const items = await search("pol", { fetchImpl: f });
  assert.deepEqual(items.map((i) => i.id), ["C1", "P9", "S3"]);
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

  const part = fakeFetch({ searchResourceOrPerson: searchAns(mk(3)) });
  const r2 = await browse("cat:Action", "2", { fetchImpl: part });
  assert.equal(r2.items.length, 3);
  assert.equal(r2.next, undefined);
});

test("browse: un shelf ref pagina por getShelveData (listado real del género, no búsqueda)", async () => {
  const mk = (n) => Array.from({ length: n }, (_, i) => ({ contentId: "C" + i, name: "N" + i, seriesFlag: 0 }));
  const r1 = await browse("shelf:85208:2026", null, { fetchImpl: fakeFetch({ "v3/getShelveData": { returnCode: "0", data: { assetList: mk(25) } } }) });
  assert.equal(r1.items.length, 25);
  assert.equal(r1.next, "2"); // página llena -> hay más
  const r2 = await browse("shelf:85208:2026", "2", { fetchImpl: fakeFetch({ "v3/getShelveData": { returnCode: "0", data: { assetList: mk(3) } } }) });
  assert.equal(r2.next, undefined);
});

test("home cae a géneros si getNextColumns viene vacío", async () => {
  const f = fakeFetch({
    getNextColumns: { returnCode: "0", data: { recommendList: [] } },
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
  const r = await browse(rows[0].ref, null, { fetchImpl: f });
  assert.equal(r.items.length, 1);
});

const asset = (id, extra = {}) => ({ contentId: id, name: "Peli " + id, type: "1", posterList: [{ fileType: "poster", fileUrl: "http://p/" + id + ".jpg" }], ...extra });

test("home arma filas con el catálogo real (getNextColumns), dedupe por nombre y series sin T1", async () => {
  const f = fakeFetch({
    getNextColumns: { returnCode: "0", data: { recommendList: [
      { name: "2026 Películas", code: "c1", columnId: 85208, assetList: [asset("A"), asset("B"), { name: "sin id" }] },
      { name: "Series & más", code: "c2", columnId: 85209, assetList: [asset("S1", { name: "Lupin T1", type: "0" })] },
      { name: "Vacía", code: "c3", assetList: [] },
    ] } },
  });
  const rows = await home({ fetchImpl: f });
  // las 3 secciones devuelven lo mismo: sin filas duplicadas
  assert.deepEqual(rows.map((r) => r.id), ["2026_Pel_culas", "Series___m_s"]);
  assert.deepEqual(rows.map((r) => r.title), ["2026 Películas", "Series & más"]);
  assert.deepEqual(rows[0].items.map((i) => i.id), ["A", "B"]);
  assert.equal(rows[0].ref, "shelf:85208:2026 Películas"); // ref paginable por columnId
  assert.equal(rows[1].items[0].kind, "series");
  assert.equal(rows[1].items[0].title, "Lupin");
});

test("featured: banner preferido en backdrop, máx 5, [] si falla", async () => {
  const pl = (id) => [{ fileType: "poster", fileUrl: "p" + id }, { fileType: "stage", fileUrl: "s" + id }, { fileType: "banner", fileUrl: "b" + id }];
  const f = fakeFetch({
    "v3/getRecommends": { returnCode: "0", data: { recommendList: [1, 2, 3, 4, 5, 6].map((n) => ({ recommendCode: "x" + n, contentList: [asset("F" + n, { posterList: n === 2 ? [{ fileType: "stage", fileUrl: "s2" }] : pl(n) })] })) } },
  });
  const out = await featured({ fetchImpl: f });
  assert.equal(out.length, 5);
  assert.equal(out[0].id, "F1");
  assert.equal(out[0].backdrop, "b1");
  assert.equal(out[1].backdrop, "s2"); // sin banner cae a stage
  assert.ok(out[0].ref && out[0].title);
  assert.deepEqual(await featured({ fetchImpl: fakeFetch({}) }), []);
});

test("home antepone fila 'En vivo ahora' (kind:live, sin ref) cuando hay partidos, y la omite si no", async () => {
  const games = [{ gameName: "A vs B", gameState: "in", matchLogo: "http://img/m.png", channelInfoList: [{ channelCode: "CH1" }] }]; // http del portal → poster https
  const f = async (url) => {
    const ep = epOf(url);
    let payload = trialRoute(ep, 1);
    if (!payload) payload = ep.startsWith("epg/v4/getNearestMatch")
      ? { returnCode: "0", data: { teamList: games } }
      : ep === "getNextColumns" ? { returnCode: "0", data: { recommendList: [{ name: "Pelis", code: "c1", assetList: [asset("A")] }] } }
      : { returnCode: "1", errorMessage: "no route" };
    return { status: 200, headers: {}, text: async () => JSON.stringify(payload) };
  };
  const rows = await home({ fetchImpl: f });
  assert.equal(rows[0].id, "en-vivo-ahora");
  assert.equal(rows[0].ref, undefined); // sin "ver más"
  assert.deepEqual(rows[0].items.map((i) => [i.ref, i.kind, i.poster]), [["live:CH1", "live", "https://img/m.png"]]);
  assert.ok(rows.slice(1).some((r) => r.id === "Pelis")); // las filas VOD siguen debajo

  games.length = 0; // sin partidos -> sin fila live
  const rows2 = await home({ fetchImpl: f });
  assert.ok(!rows2.some((r) => r.id === "en-vivo-ahora"));
});

test("browse: una fila por año (filter:sección:año:género) pagina por el filtro del portal", async () => {
  const mk = (n) => Array.from({ length: n }, (_, i) => ({ contentId: "F" + i, name: "N" + i, seriesFlag: 0 }));
  const r1 = await browse("filter:3723:2026:Horror", null, { fetchImpl: fakeFetch({ "v3/filterByContent": { returnCode: "0", data: { assetList: mk(48), totalSize: 60 } } }) });
  assert.equal(r1.items.length, 48);
  assert.equal(r1.next, "2");
  const r2 = await browse("filter:3723:2026:Horror", "2", { fetchImpl: fakeFetch({ "v3/filterByContent": { returnCode: "0", data: { assetList: mk(12), totalSize: 60 } } }) });
  assert.equal(r2.items.length, 12);
  assert.equal(r2.next, undefined);
});

test("portadas: un servidor de imágenes que ya no existe se cambia por uno vivo del mismo portal", async () => {
  const x = (id, host) => ({ contentId: id, name: id, seriesFlag: 0, posterList: [{ fileType: "icon", fileUrl: `http://${host}/public/images/${id}.png` }] });
  // "caido-plumlg" es un nombre inventado con la huella de uno de los caídos; llega primero, antes de ver ningún vivo
  const r = await browse("filter:3723:2026:Horror", null, { fetchImpl: fakeFetch({ "v3/filterByContent": { returnCode: "0", data: { assetList: [x("F1", "caido-plumlg"), x("F2", "vivo.test")], totalSize: 2 } } }) });
  assert.deepEqual(r.items.map((i) => i.poster), ["https://vivo.test/public/images/F1.png", "https://vivo.test/public/images/F2.png"]);
  const otra = [{ fileType: "icon", fileUrl: "http://caido-plumlg/otra/ruta.png" }];
  assert.equal(posterFrom(otra), "https://caido-plumlg/otra/ruta.png"); // solo las rutas que comparten todos los servidores
});
