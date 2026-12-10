import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { resetSession, activate } from "../src/auth.js";
import { trialRoute, epOf, fakeFetch as trialFetch } from "./trial-route.js";
import { withConsts } from "./helpers/consts.js";

let routes = {};
globalThis.kino = withConsts({
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
  fetch: async (url) => {
    const ep = epOf(url);
    const body = trialRoute(ep, 1) || routes[ep] || routes[ep.split("?")[0]] || { returnCode: "1", errorMessage: "no route " + ep };
    return { status: 200, headers: {}, text: async () => JSON.stringify(body) };
  },
});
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

const okEpg = (data) => ({ returnCode: "0", data });
function footballRoutes(state = "in") {
  routes["epg/v4/getNearestMatch"] = okEpg({ teamList: [{ gameId: 7, matchName: "Liga", gameState: state, score: "1-0",
    team_a: { teamName: "Alfa", teamAlias: "ALF", teamLogo: "http://x/a.png" }, team_b: { teamName: "Beta" },
    channelInfoList: [{ channelCode: "cyx_match_7_720p" }] }] });
  routes["epg/v2/getTeamEvent"] = okEpg({
    team_a: { teamEvent: [{ eventName: "Pepe Goal", eventTime: "50'", eventType: "1" }] },
    team_b: { teamEvent: [{ eventName: "Juan Yellow Card", eventTime: "10'", eventType: "2" }] } });
  routes["epg/v2/getLineUps"] = okEpg({ team_a: { squad: "4-4-2", goalkeeper: { name: "Arq", number: "1" }, playerList: [[{ name: "Dos", number: "2" }]] }, team_b: {} });
}

test("live: panel en modo pantalla con marcador, pestañas y cronología; refresh solo en juego", async () => {
  footballRoutes("in");
  const p = await panel({ kind: "live", ref: "live:cyx_match_7_720p", title: "Match 7", features: ["screen"] });
  assert.equal(p.format, "screen");
  assert.deepEqual(p.tabs.map((t) => t.id), ["crono", "form"]);
  assert.equal(p.tab, "crono");
  assert.equal(p.refreshMs, 15000);
  const s = JSON.stringify(p.root);
  assert.ok(s.includes("Alfa") && s.includes("Beta") && s.includes("1  -  0")); // marcador
  assert.ok(s.includes("⚽") && s.includes("50'")); // gol en cronología
  assert.ok(s.includes("🟨") && s.includes("10'")); // crono = todos los eventos, no solo goles
  footballRoutes("post");
  assert.equal((await panel({ kind: "live", ref: "live:cyx_match_7_720p", features: ["screen"] })).refreshMs, undefined);
});

test("live: crono ordena por minuto y form lista arquero primero", async () => {
  footballRoutes("in");
  const c = await panel({ kind: "live", ref: "live:cyx_match_7_720p", tab: "crono", features: ["screen"] });
  const cs = JSON.stringify(c.root);
  assert.ok(cs.indexOf("10'") < cs.indexOf("50'")); // ordenado por minuto
  const f = await panel({ kind: "live", ref: "live:cyx_match_7_720p", tab: "form", features: ["screen"] });
  const fs = JSON.stringify(f.root);
  assert.ok(fs.indexOf("Arq") < fs.indexOf("Dos")); // arquero primero
  assert.ok(fs.includes("Alfa  4-4-2")); // encabezado de equipo con formación
});

test("live: canal sin partido -> panel mínimo sin error", async () => {
  footballRoutes("in");
  const p = await panel({ kind: "live", ref: "live:otro", title: "Canal" });
  assert.deepEqual(p.elements, []);
  assert.equal(p.title, "Canal");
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
