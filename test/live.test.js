import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { resetSession, activate } from "../src/auth.js";
import { trialRoute, epOf, fakeFetch as trialFetch } from "./trial-route.js";

let seen = [];
let games = [];
globalThis.kino = {
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
  fetch: async (url, opts) => {
    const ep = epOf(url);
    seen.push((opts?.method || "?") + " " + ep);
    const body = trialRoute(ep, 1)
      || (ep.startsWith("epg/v4/getNearestMatch") ? { returnCode: "0", data: { teamList: games } }
        : ep === "v3/getColumnContents" ? { returnCode: "0", data: { childColumnList: [{ id: 78830, name: "Todos" }, { id: 79049, name: "18+", restricted: "1" }] } }
        : { returnCode: "1", errorMessage: "no route " + ep });
    return { status: 200, headers: {}, text: async () => JSON.stringify(body) };
  },
};
const { liveCategories, liveChannels } = await import("../src/plugin.js");

beforeEach(async () => { resetSession(); seen = []; games = []; await activate({ fetchImpl: trialFetch() }); seen = []; });

test("liveCategories antepone ⚽ En vivo ahora solo si hay partidos", async () => {
  games = [{ gameName: "A vs B", gameState: "in", channelInfoList: [{ channelCode: "CH1" }] }];
  const cats = await liveCategories();
  assert.deepEqual(cats.map((c) => c.id), ["epg-now", "78830"]);
  assert.match(cats[0].title, /En vivo ahora/);
});

test("liveCategories NO muestra epg-now cuando no hay partidos", async () => {
  games = [];
  assert.deepEqual((await liveCategories()).map((c) => c.id), ["78830"]);
});

test("liveCategories excluye la columna 18+ (restricted:1)", async () => {
  games = [];
  assert.ok(!(await liveCategories()).some((c) => c.id === "79049"));
});

test("liveChannels epg-now: partidos en juego, un canal por partido, sin duplicados, por GET", async () => {
  games = [
    { gameName: "A vs B", gameState: "in", channelInfoList: [{ channelCode: "CH1", channelName: "ESPN" }, { channelCode: "CH9" }] },
    { gameName: "C vs D", gameState: "in", channelInfoList: [{ channelCode: "CH1", channelName: "ESPN" }] },
    { gameName: "E vs F", gameState: "pre", channelInfoList: [{ channelCode: "CH2" }] },
    { gameName: "G vs H", gameState: "in", channelInfoList: [{ channelCode: "CH3" }] },
  ];
  const r = await liveChannels({ categoryId: "epg-now" });
  assert.deepEqual(r.items, [{ id: "CH1", title: "A vs B", ref: "live:CH1" }, { id: "CH3", title: "G vs H", ref: "live:CH3" }]);
  assert.ok(seen.some((s) => s.startsWith("GET epg/v4/getNearestMatch?appId=")));
  assert.ok(!seen.some((s) => s.includes("getLiveData")));
  games = [{ gameName: "E vs F", gameState: "pre", channelInfoList: [{ channelCode: "CH2" }] }];
  assert.deepEqual((await liveChannels({ categoryId: "epg-now" })).items.map((i) => i.ref), ["live:CH2"]); // sin "in": los "pre"
});

test("sin sesión epg-now devuelve vacío sin red", async () => {
  resetSession();
  seen = [];
  assert.deepEqual(await liveChannels({ categoryId: "epg-now" }), { items: [] });
  assert.deepEqual(seen, []);
});
