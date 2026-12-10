import { test } from "node:test";
import assert from "node:assert/strict";
import { withAuth, resetSession, getSession, activate, hasSession, membershipExpired, daysLeft } from "../src/auth.js";
import { PortalError } from "../src/portal.js";
import { fakeFetch, epOf, trialRoute } from "./trial-route.js";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { withConsts } from "./helpers/consts.js";

const kinoWith = (extra) => ({
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
  ...extra,
});
globalThis.kino = withConsts(kinoWith());

const mapStorage = (map, { keepOnRemove = false } = {}) => ({
  get: (k) => (map.has(k) ? map.get(k) : null),
  set: (k, v) => void map.set(k, v),
  remove: (k) => { if (!keepOnRemove) map.delete(k); },
});

test("activate: trial anónimo en orden snToken → active → getFree → getAuthInfo", async () => {
  resetSession();
  const f = fakeFetch();
  const sess = await activate({ fetchImpl: f });
  assert.deepEqual(f.seen, ["v3/snToken", "v8/active", "v2/getFree", "v9/getAuthInfo"]);
  assert.ok(sess.userToken.startsWith("TOK"));
  assert.equal(sess.meta.remainingDays, 3);
  assert.equal(sess.meta.memberUntil, "2099-01-01 00:00:00");
  assert.equal(hasSession(), true);
  resetSession();
  assert.equal(hasSession(), false);
});

test("getSession persiste en kino.storage y reconstruye sin re-activar", async () => {
  const prev = globalThis.kino;
  const map = new Map();
  globalThis.kino = withConsts(kinoWith({ storage: mapStorage(map) }));
  try {
    resetSession();
    assert.equal(await getSession({ fetchImpl: fakeFetch() }), null); // sin sesión no activa solo
    const f = fakeFetch();
    const s1 = await activate({ fetchImpl: f });
    assert.equal(f.calls, 4);
    assert.equal(map.size, 1);
    // simula sandbox recreado: se pierde _cached pero queda storage
    const fresh = await import("../src/auth.js?recreated");
    const s2 = await fresh.getSession({ fetchImpl: f });
    assert.equal(f.calls, 4, "no debe volver a activar");
    assert.equal(s2.userToken, s1.userToken);
    assert.equal(s2.userId, "U1");
    assert.equal(s2.cookieD, s1.cookieD);
    assert.equal(s2.cookieS, s1.cookieS);
    assert.deepEqual(Array.from(s2.keyD), Array.from(s1.keyD));
    fresh.resetSession();
    resetSession();
    assert.equal(map.size, 0);
  } finally {
    resetSession();
    globalThis.kino = prev;
  }
});

test("withAuth activa el trial si no hay sesión y reintenta UNA vez ante sesión vencida", async () => {
  resetSession();
  const f = fakeFetch();
  let n = 0;
  const tokens = [];
  const out = await withAuth(
    async (sess) => {
      n++;
      tokens.push(sess.userToken);
      if (n === 1) throw new PortalError("aaa10001", "token expired", "x");
      return "OK";
    },
    { fetchImpl: f },
  );
  assert.equal(out, "OK");
  assert.equal(n, 2);
  assert.equal(f.calls, 8); // dos activaciones completas
  assert.notEqual(tokens[0], tokens[1]);
  resetSession();
});

test("withAuth propaga si el reintento también falla", async () => {
  resetSession();
  const f = fakeFetch();
  let n = 0;
  await assert.rejects(
    withAuth(
      async () => {
        n++;
        throw new PortalError("aaa10001", "token expired", "x");
      },
      { fetchImpl: f },
    ),
    PortalError,
  );
  assert.equal(n, 2);
  resetSession();
});

test("getSession usa heartbeat cuando la sesión guardada está vencida", async () => {
  const prev = globalThis.kino;
  const map = new Map();
  // remove: no-op para que resetSession solo limpie _cached sin borrar del mapa
  globalThis.kino = withConsts(kinoWith({ storage: mapStorage(map, { keepOnRemove: true }) }));
  try {
    resetSession();
    await activate({ fetchImpl: fakeFetch() });
    const key = [...map.keys()][0];
    const o = JSON.parse(map.get(key));
    o.meta = { ...o.meta, tokenExp: Date.now() - 1000 }; // token vencido
    map.set(key, JSON.stringify(o));
    resetSession();
    let calls = 0;
    const f2 = async (url) => {
      calls++;
      const body = epOf(url) === "v5/heartbeat" ? trialRoute("v5/heartbeat") : { returnCode: "1", errorMessage: "no debería llamarse" };
      return { status: 200, headers: {}, text: async () => JSON.stringify(body) };
    };
    const s2 = await getSession({ fetchImpl: f2 });
    assert.equal(s2.userToken, "TOK", "usa el token del heartbeat");
    assert.equal(calls, 1, "solo una call (heartbeat, no re-activación)");
  } finally {
    resetSession();
    globalThis.kino = prev;
  }
});

test("withAuth no reintenta errores ajenos a la sesión", async () => {
  resetSession();
  const f = fakeFetch();
  let n = 0;
  await assert.rejects(
    withAuth(
      async () => {
        n++;
        throw new PortalError("500", "boom", "x");
      },
      { fetchImpl: f },
    ),
  );
  assert.equal(n, 1);
});

test("membershipExpired: memberUntil, fallback loginAt+remainingDays y sin datos", () => {
  const now = new Date(2030, 5, 1, 12, 0, 0).getTime();
  assert.equal(membershipExpired({ memberUntil: "2030-05-31 23:59:59" }, now), true);
  assert.equal(membershipExpired({ memberUntil: "2030-06-01 12:00:00" }, now), true);
  assert.equal(membershipExpired({ memberUntil: "2030-06-02 00:00:00", remainingDays: 0, loginAt: 1 }, now), false);
  assert.equal(membershipExpired({ remainingDays: 3, loginAt: now - 4 * 86400000 }, now), true);
  assert.equal(membershipExpired({ remainingDays: 3, loginAt: now - 2 * 86400000 }, now), false);
  assert.equal(membershipExpired({ remainingDays: 0, loginAt: now }, now), true);
  assert.equal(membershipExpired({}, now), false);
  assert.equal(membershipExpired({ remainingDays: null, memberUntil: "" }, now), false);
});

test("daysLeft: memberUntil, fallback loginAt+remainingDays y sin datos", () => {
  const now = new Date(2030, 5, 1, 12, 0, 0).getTime();
  assert.equal(daysLeft({ memberUntil: "2030-06-04 12:00:00" }, now), 3);
  assert.equal(daysLeft({ memberUntil: "2030-06-04 18:00:00" }, now), 4);
  assert.equal(daysLeft({ memberUntil: "2030-05-01 00:00:00" }, now), 0);
  assert.equal(daysLeft({ remainingDays: 3, loginAt: now - 86400000 }, now), 2);
  assert.equal(daysLeft({ remainingDays: 1, loginAt: now - 5 * 86400000 }, now), 0);
  assert.equal(daysLeft({}, now), null);
  assert.equal(daysLeft(null, now), null);
});
