import { test } from "node:test";
import assert from "node:assert/strict";
import { loginBean, withAuth, resetSession, getSession, credentials, sendEmailCode, validateCode, registerByEmail, membershipExpired, daysLeft } from "../src/auth.js";
import { md5Hex } from "../src/crypto.js";
import { PWD_SALT } from "../src/constants.js";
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
  assert.equal(b.password, md5Hex("secret" + PWD_SALT));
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

test("registro: sesión anónima → código → validar → bind → login, en orden", async () => {
  const prev = globalThis.kino;
  const map = new Map();
  const seen = [];
  const route = (url) => {
    const ep = String(url).split("/api/portalCore/")[1] || url;
    seen.push(ep);
    if (ep === "v3/snToken") return { returnCode: "0", data: { snToken: "anontok", isNew: "1" } };
    if (ep === "v8/active") return { returnCode: "0", data: { userToken: "anonsess", userId: "anon9" } };
    if (ep === "v8/login") return { returnCode: "0", data: { userToken: "sess1", userId: "anon9", remainingDays: 7 } };
    return { returnCode: "0", data: {} };
  };
  const fetchImpl = async (url) => ({ status: 200, headers: {}, text: async () => JSON.stringify(route(url)) });
  globalThis.kino = kinoWith({
    storage: { get: (k) => (map.has(k) ? map.get(k) : null), set: (k, v) => void map.set(k, v), remove: (k) => void map.delete(k) },
  });
  try {
    resetSession();
    await sendEmailCode("nuevo@gmail.com", { fetchImpl });
    assert.deepEqual(seen, ["v3/snToken", "v8/active", "v2/sendEmailVerifyCode"]);
    assert.ok(map.has("tl:reg"), "la sesión anónima queda guardada entre pasos");
    await validateCode("123456", { fetchImpl });
    assert.deepEqual(seen.slice(3), ["v2/validateVerifyCode"]);
    const acc = await registerByEmail("miClave", { fetchImpl });
    assert.deepEqual(seen.slice(4), ["v2/bindEmail", "v8/login"]);
    assert.equal(acc.email, "nuevo@gmail.com");
    assert.equal(acc.remainingDays, 7);
    assert.ok(!map.has("tl:reg"), "el estado de registro se limpia tras crear la cuenta");
  } finally {
    resetSession();
    globalThis.kino = prev;
  }
});

test("sendEmailCode rechaza dominios no aceptados por el portal", async () => {
  const prev = globalThis.kino;
  globalThis.kino = kinoWith({ storage: { get: () => null, set: () => {}, remove: () => {} } });
  try {
    await assert.rejects(
      sendEmailCode("user@correo.com", { fetchImpl: fakeFetch() }),
      (e) => e.code === "auth_required" && /aceptado/i.test(e.message),
    );
    await assert.rejects(sendEmailCode("invalido", { fetchImpl: fakeFetch() }), (e) => e.code === "auth_required");
  } finally { globalThis.kino = prev; }
});

test("getSession usa heartbeat cuando la sesión guardada está vencida", async () => {
  const prev = globalThis.kino;
  const map = new Map();
  // remove: no-op para que resetSession solo limpie _cached sin borrar del mapa
  globalThis.kino = kinoWith({
    storage: { get: (k) => (map.has(k) ? map.get(k) : null), set: (k, v) => void map.set(k, v), remove: () => {} },
  });
  try {
    resetSession();
    // Primera getSession: hace login y guarda en el mapa
    await getSession({ fetchImpl: fakeFetch() });
    // Hacer stale el JSON guardado (tokenExp en el pasado)
    const key = "tl:session:" + md5Hex(TEST_CREDS.email);
    const o = JSON.parse(map.get(key));
    o.meta = { ...o.meta, tokenExp: Date.now() - 1000 };
    map.set(key, JSON.stringify(o));
    resetSession(); // limpia _cached; remove() es no-op → el mapa conserva la sesión vencida
    // Segunda getSession: debe usar heartbeat en vez de re-login completo
    let calls = 0;
    const f2 = async (url) => {
      calls++;
      const ep = String(url).split("/api/portalCore/")[1] || url;
      if (ep === "v5/heartbeat") return { status: 200, headers: {}, text: async () => JSON.stringify({ returnCode: "0", data: { userToken: "heattok", availableTime: 28800 } }) };
      return { status: 200, headers: {}, text: async () => JSON.stringify({ returnCode: "0", data: { userToken: "logintok", userId: "u1" } }) };
    };
    const s2 = await getSession({ fetchImpl: f2 });
    assert.equal(s2.userToken, "heattok", "usa el token del heartbeat");
    assert.equal(calls, 1, "solo una call (heartbeat, no re-login)");
  } finally {
    resetSession();
    globalThis.kino = prev;
  }
});

test("registro sin pedir código antes falla con auth_required", async () => {
  const prev = globalThis.kino;
  globalThis.kino = kinoWith({ storage: { get: () => null, set: () => {}, remove: () => {} } });
  try {
    await assert.rejects(validateCode("000", { fetchImpl: fakeFetch() }), (e) => e.code === "auth_required");
    await assert.rejects(registerByEmail("x", { fetchImpl: fakeFetch() }), (e) => e.code === "auth_required");
  } finally {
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
