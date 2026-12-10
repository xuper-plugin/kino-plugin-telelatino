import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { resetSession, activate } from "../src/auth.js";
import { trialRoute, epOf, fakeFetch as trialFetch } from "./trial-route.js";

let routes = {};
globalThis.kino = {
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
  fetch: async (url) => {
    const ep = epOf(url);
    const body = trialRoute(ep, 1) || routes[ep] || { returnCode: "1", errorMessage: "no route " + ep };
    return { status: 200, headers: {}, text: async () => JSON.stringify(body) };
  },
};
const { panel, panelAction } = await import("../src/plugin.js");

beforeEach(async () => { resetSession(); routes = {}; await activate({ fetchImpl: trialFetch() }); });

const asset = (id, extra) => ({ contentId: id, name: "Peli " + id, type: "1",
  posterList: [{ fileType: "poster", fileUrl: "https://p/" + id + ".jpg" }], ...extra });

test("serie: el panel es el elemento nativo episodes con el ref de la serie", async () => {
  const p = await panel({ kind: "episode", ref: "e:SER:3:EP", title: "Serie" });
  assert.deepEqual(p.elements, [{ type: "episodes", ref: "v:SER:0" }]);
});

test("película: tarjetas de relacionados (botón por título)", async () => {
  routes["v3/searchByContent"] = { returnCode: "0", data: { assetList: [asset("R1"), asset("R2", { type: "0", name: "Lupin T1" }), { name: "sin id" }] } };
  const p = await panel({ kind: "movie", ref: "v:C1:1", title: "Peli" });
  assert.equal(p.elements[0].title, "También te puede gustar");
  const cards = p.elements.filter((e) => e.type === "card");
  assert.equal(cards.length, 2);
  assert.deepEqual(cards.map((c) => c.children.find((x) => x.type === "button").key), ["t-R1-1", "t-R2-0"]);
  assert.equal(cards[1].children.find((x) => x.type === "button").label, "Lupin");
  assert.equal(cards[0].children[0].type, "image");
});

test("película sin relacionados: texto de estado", async () => {
  routes["v3/searchByContent"] = { returnCode: "0", data: { assetList: [] } };
  const p = await panel({ kind: "movie", ref: "v:C1:1" });
  assert.ok(p.elements.some((e) => e.type === "status"));
});

test("panelAction de un relacionado abre el título por IMDb (go.titleByIds)", async () => {
  routes["v4/getItemData"] = { returnCode: "0", data: { assetData: { contentId: "R1", name: "Peli R1", keyWords: "tt1234567" } } };
  assert.deepEqual(await panelAction({ key: "t-R1-1", trigger: "press" }), { go: { titleByIds: { kind: "movie", imdb: "tt1234567", title: "Peli R1" } } });
  routes["v4/getItemData"] = { returnCode: "0", data: { assetData: { contentId: "R1", name: "x" } } };
  assert.ok((await panelAction({ key: "t-R1-1" })).message); // sin IMDb no hay a dónde ir
  assert.equal(await panelAction({ key: "otra" }), null);
});

test("sin sesión el panel no rompe", async () => {
  resetSession();
  const boom = globalThis.kino.fetch;
  globalThis.kino.fetch = async () => { throw new Error("sin red"); };
  try {
    const p = await panel({ kind: "movie", ref: "v:C1:1" });
    assert.ok(p.elements.some((e) => e.type === "status"));
    assert.deepEqual((await panel({ kind: "live", ref: "live:X" })).elements, []);
  } finally { globalThis.kino.fetch = boom; }
});
