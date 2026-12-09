import { test } from "node:test";
import assert from "node:assert/strict";
import { loginBean, withAuth, resetSession, getSession, credentials } from "../src/auth.js";
import { md5Hex } from "../src/crypto.js";
import { PortalError } from "../src/portal.js";
import { randomBytes as nodeRandomBytes } from "node:crypto";

// Credenciales que normalmente pone la persona en el formulario de Ajustes.
const TEST_CREDS = { email: "user@example.com", password: "secret" };
const kinoWith = (extra) => ({
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  config: { get: (k) => TEST_CREDS[k], all: () => ({ ...TEST_CREDS }) },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
  ...extra,
});
globalThis.kino = kinoWith();

function fakeFetch() {
  const f = async () => {
    f.calls++;
    return {
      status: 200,
      headers: {},
      text: async () =>
        JSON.stringify({ returnCode: "0", data: { userToken: "tok" + f.calls, userId: "u1" } }),
    };
  };
  f.calls = 0;
  return f;
}

test("loginBean usa las credenciales del formulario", () => {
  const b = loginBean();
  assert.equal(b.password, md5Hex("secret" + "cloudstream"));
  assert.equal(b.accountType, "2");
  assert.equal(b.userName, "user@example.com");
});

test("credentials lanza auth_required si falta configurar", () => {
  const prev = globalThis.kino;
  globalThis.kino = kinoWith({ config: { get: () => undefined, all: () => ({}) } });
  try {
    assert.throws(() => credentials(), (e) => e.code === "auth_required");
  } finally {
    globalThis.kino = prev;
  }
});

test("getSession persiste en kino.storage y reconstruye sin re-login", async () => {
  const prev = globalThis.kino;
  const map = new Map();
  globalThis.kino = kinoWith({
    storage: {
      get: (k) => (map.has(k) ? map.get(k) : null),
      set: (k, v) => void map.set(k, v),
      remove: (k) => void map.delete(k),
      keys: () => [...map.keys()],
    },
  });
  try {
    resetSession();
    const f = fakeFetch();
    const s1 = await getSession({ fetchImpl: f });
    assert.equal(f.calls, 1);
    assert.equal(map.size, 1);
    // simula sandbox recreado: se pierde _cached pero queda storage
    const fresh = await import("../src/auth.js?recreated");
    const s2 = await fresh.getSession({ fetchImpl: f });
    assert.equal(f.calls, 1, "no debe volver a loguear");
    assert.equal(s2.userToken, s1.userToken);
    assert.equal(s2.userId, "u1");
    assert.equal(s2.cookieD, s1.cookieD);
    assert.equal(s2.cookieS, s1.cookieS);
    assert.deepEqual(Array.from(s2.keyD), Array.from(s1.keyD));
    fresh.resetSession();
    resetSession();
    assert.equal(map.size, 0);
    await getSession({ fetchImpl: f });
    assert.equal(f.calls, 2);
  } finally {
    resetSession();
    globalThis.kino = prev;
  }
});

test("withAuth re-loguea y reintenta UNA vez ante sesión vencida", async () => {
  resetSession();
  const f = fakeFetch();
  let n = 0;
  const out = await withAuth(
    async (sess) => {
      n++;
      if (n === 1) throw new PortalError("aaa10001", "token expired", "x");
      assert.equal(sess.userToken, "tok2");
      return "OK";
    },
    { fetchImpl: f },
  );
  assert.equal(out, "OK");
  assert.equal(n, 2);
  assert.equal(f.calls, 2);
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
