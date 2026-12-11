import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { parseTeams, badgeFor, badgesFor } from "../src/teamLogos.js";

let prev, mem;
beforeEach(() => {
  prev = globalThis.kino; mem = {};
  globalThis.kino = { storage: { get: (k) => (k in mem ? mem[k] : null), set: (k, v) => { mem[k] = v; } } };
});
afterEach(() => { globalThis.kino = prev; });

const mk = (body, calls = []) => async (url) => { calls.push(url); return { ok: true, status: 200, json: async () => body }; };

test("parseTeams elige el badge Soccer", () => {
  assert.equal(parseTeams({ teams: [{ strSport: "Basketball", strBadge: "b" }, { strSport: "Soccer", strBadge: "s" }] }), "s");
  assert.equal(parseTeams({ teams: null }), "");
});

test("badgeFor devuelve y cachea", async () => {
  const calls = [];
  const f = mk({ teams: [{ strSport: "Soccer", strBadge: "https://r2.thesportsdb.com/x.png" }] }, calls);
  assert.equal(await badgeFor("Boca Juniors", { fetchImpl: f }), "https://r2.thesportsdb.com/x.png");
  assert.equal(await badgeFor(" boca juniors ", { fetchImpl: f }), "https://r2.thesportsdb.com/x.png");
  assert.equal(calls.length, 1);
});

test("no-match se cachea como vacío", async () => {
  const calls = [];
  const f = mk({ teams: [] }, calls);
  assert.equal(await badgeFor("Nadie FC", { fetchImpl: f }), "");
  await badgeFor("Nadie FC", { fetchImpl: f });
  assert.equal(calls.length, 1);
});

test("error de fetch no se cachea", async () => {
  let n = 0;
  const bad = async () => { n++; throw new Error("net"); };
  const notOk = async () => { n++; return { ok: false, status: 500, json: async () => ({}) }; };
  assert.equal(await badgeFor("X", { fetchImpl: bad }), "");
  assert.equal(await badgeFor("X", { fetchImpl: notOk }), "");
  assert.equal(n, 2);
  assert.equal(mem["tltv:badges"], undefined);
});

test("badgesFor: solo mapa+caché, NUNCA red (así no cuelga el home)", async () => {
  // La API de TheSportsDB colgaba el home (sin timers en Kino); badgesFor ya no toca la red.
  mem["tltv:badges"] = JSON.stringify({ "club x": "https://r2.thesportsdb.com/cx.png" });
  const r = badgesFor(["Club X", "Equipo Sin Mapa"]);
  assert.equal(r["Club X"], "https://r2.thesportsdb.com/cx.png"); // viene de la caché
  assert.equal(r["Equipo Sin Mapa"], ""); // sin mapa ni caché -> vacío (cae al ⚽); nunca toca la red
});
