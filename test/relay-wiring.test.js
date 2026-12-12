// Cableado del relay en TeleLatino: prefijo de storage propio, ajuste de aporte de semillas y caída al relay.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { withConsts } from "./helpers/consts.js";
import { trialRoute } from "./trial-route.js";
import { connect, resetSession } from "../src/auth.js";
import { relayMode } from "../src/relay/mode.js";
import { maybeContributeTrial } from "../src/relay/contrib.js";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const files = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? files(p) : [p];
});

let map;
function install(fetch, config = () => undefined) {
  map = new Map();
  globalThis.kino = withConsts({
    error: (c, d, ex) => Object.assign(new Error(c + ": " + d), { code: c, ...(ex || {}) }),
    storage: { get: (k) => (map.has(k) ? map.get(k) : null), set: (k, v) => void map.set(k, String(v)), remove: (k) => void map.delete(k) },
    fetch, log: () => {}, appVersion: "1.0.0", lang: "es", config: { get: config },
  });
}

test("no oltv: keys in src", () => {
  for (const f of files(SRC)) {
    const s = readFileSync(f, "utf8");
    assert.ok(!s.includes("oltv:"), f + " usa el prefijo oltv:");
    assert.ok(!s.includes("Oleada"), f + " menciona Oleada");
  }
});

test("contributeSeeds off → no contrib call", async () => {
  let hits = 0;
  install(async () => { hits++; throw new Error("no debe llamarse"); }, (k) => (k === "contributeSeeds" ? false : undefined));
  assert.equal(await maybeContributeTrial(), false);
  assert.equal(hits, 0);
  const m = JSON.parse(readFileSync(new URL("../kino-plugin.json", import.meta.url), "utf8"));
  const s = (m.settings || []).find((x) => x.key === "contributeSeeds");
  assert.ok(s, "el manifest declara contributeSeeds");
  assert.equal(s.type, "toggle");
  assert.equal(s.default, true);
  assert.ok(m.hosts.includes("x.xkplugins.site"));
});

const portal = (fail) => async (url) => {
  const ep = String(url).split("/api/portalCore/")[1];
  const body = ep === "v8/active" && fail ? { returnCode: fail, errorMessage: "x" } : trialRoute(ep, 1) || { returnCode: "0", data: {} };
  return { status: 200, headers: {}, text: async () => JSON.stringify(body) };
};

test("connect() falls to relay on portal failure", async () => {
  install(async () => { throw new Error("red inesperada"); });
  resetSession();
  const c = await connect({ fetchImpl: portal("portal200001") });
  assert.equal(c.relay, true);
  assert.ok(relayMode(), "modo relay guardado");

  install(async () => { throw new Error("red inesperada"); });
  resetSession();
  const down = async () => ({ status: 503, headers: {}, text: async () => "<html>503</html>" });
  await assert.rejects(connect({ fetchImpl: down }), (e) => /^http/.test(String(e.returnCode)));
  assert.equal(relayMode(), null, "un error de transporte no activa el relay");
  resetSession();
});
