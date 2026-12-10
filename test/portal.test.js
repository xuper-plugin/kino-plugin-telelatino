import { test } from "node:test";
import assert from "node:assert/strict";
import { withConsts, C } from "./helpers/consts.js";
import { sessionFromScalar } from "../src/session.js";
import { contentEncrypt, contentDecrypt, hexToBytes } from "../src/crypto.js";
import { buildRequestBody, decodeResponse, call, PortalError } from "../src/portal.js";

globalThis.kino = withConsts({});

const sess = sessionFromScalar(hexToBytes("4a5f3c2b1908d7e6f5c4b3a2918077665544332211000f1e2d3c4b5a69788796"));
sess.userToken = "tok123";
const enc = (o) => contentEncrypt(new TextEncoder().encode(JSON.stringify(o)), sess.keyD);
const fakeFetch = (o) => async () => ({ status: 200, headers: {}, text: async () => enc(o) });

test("buildRequestBody cifra device + bean y arma headers", () => {
  const r = buildRequestBody(sess, "v8/login", { foo: "bar" }, { authed: true });
  const body = JSON.parse(new TextDecoder().decode(contentDecrypt(r.body, sess.keyD)));
  assert.equal(body.appId, C.apk);
  assert.equal(body.apkVersion, C.device.apkVersion);
  assert.equal(body.portalCode, C.device.portalCode);
  assert.equal(body.loginType, "3");
  assert.equal(body.userToken, "tok123");
  assert.equal(body.foo, "bar");
  assert.equal(r.headers.apkVer, C.apkVer);
  assert.equal(r.headers.apk, C.apk);
  assert.match(r.headers.Cookie, /d=/);
  assert.match(r.headers.Cookie, /s=/);
  assert.match(r.url, /\/api\/portalCore\/v8\/login$/);
});

test("buildRequestBody authed:false omite userToken", () => {
  const r = buildRequestBody(sess, "v8/login", {}, { authed: false });
  const body = JSON.parse(new TextDecoder().decode(contentDecrypt(r.body, sess.keyD)));
  assert.equal("userToken" in body, false);
});

test("decodeResponse roundtrip", () => {
  const o = { returnCode: "0", data: { x: 1 } };
  assert.deepEqual(decodeResponse(enc(o), sess.keyD), o);
});

test("decodeResponse HTML -> PortalError", () => {
  assert.throws(() => decodeResponse("<html>", sess.keyD, 502), PortalError);
});

test("call lanza PortalError con returnCode", async () => {
  await assert.rejects(
    call(sess, "x", {}, { fetchImpl: fakeFetch({ returnCode: "aaa60001", errorMessage: "x" }) }),
    (e) => e instanceof PortalError && e.returnCode === "aaa60001",
  );
});

test("call devuelve la respuesta ok", async () => {
  const o = { returnCode: "0", data: { ok: true } };
  assert.deepEqual(await call(sess, "x", {}, { fetchImpl: fakeFetch(o) }), o);
});

test("call pasa cookies:false y header d;s manual", async () => {
  let seen;
  const f = async (url, opts) => {
    seen = opts;
    return { status: 200, headers: {}, text: async () => enc({ returnCode: "0" }) };
  };
  await call(sess, "x", {}, { fetchImpl: f });
  assert.equal(seen.cookies, false);
  assert.equal(seen.headers.Cookie, `d=${sess.cookieD};s=${sess.cookieS}`);
  assert.equal("cookieT" in sess, false);
});

test("call cae al host de respaldo si el principal falla por red y lo recuerda", async () => {
  const { _resetHosts } = await import("../src/portal.js");
  _resetHosts();
  const seen = [];
  const f = async (url) => {
    seen.push(new URL(url).host);
    if (url.includes("dcs.xifhzu.com")) throw new Error("network");
    return { status: 200, headers: {}, text: async () => enc({ returnCode: "0", data: { ok: 1 } }) };
  };
  const a = await call(sess, "x", {}, { fetchImpl: f });
  assert.equal(a.data.ok, 1);
  await call(sess, "x", {}, { fetchImpl: f });
  assert.deepEqual(seen, ["dcs.xifhzu.com", "dcs.dfhlnb.com", "dcs.dfhlnb.com"]); // el segundo ya va directo al que funcionó
  _resetHosts();
});

test("call cae al respaldo ante HTML/5xx, pero NO ante un error del portal", async () => {
  const { _resetHosts } = await import("../src/portal.js");
  _resetHosts();
  let n = 0;
  const html = async () => { n++; return { status: 502, headers: {}, text: async () => "<html>bad gateway</html>" }; };
  await assert.rejects(call(sess, "x", {}, { fetchImpl: html }), PortalError);
  assert.equal(n, 2); // probó los dos hosts
  _resetHosts();
  n = 0;
  const portalErr = async () => { n++; return { status: 200, headers: {}, text: async () => enc({ returnCode: "aaa100", errorMessage: "x" }) }; };
  await assert.rejects(call(sess, "x", {}, { fetchImpl: portalErr }), PortalError);
  assert.equal(n, 1);
  _resetHosts();
});
