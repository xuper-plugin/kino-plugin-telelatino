import { test } from "node:test";
import assert from "node:assert/strict";
import { withConsts, SKIP_VECTORS } from "./helpers/consts.js";
import { hexToBytes } from "../src/crypto.js";
import { newSession, sessionFromScalar, cookieHeader } from "../src/session.js";

globalThis.kino = withConsts({});

const SCALAR = hexToBytes(
  "4a5f3c2b1908d7e6f5c4b3a2918077665544332211000f1e2d3c4b5a69788796",
);

test("cookieS determinista desde scalar fijo", { skip: SKIP_VECTORS }, () => {
  assert.equal(
    sessionFromScalar(SCALAR).cookieS,
    "QDtsmxtIQi-Yi777OTGokvly9JFrOg3kzG_Z1HWCKSpiOR",
  );
});

test("cookieD determinista desde scalar fijo", { skip: SKIP_VECTORS }, () => {
  assert.equal(
    sessionFromScalar(SCALAR).cookieD,
    "GxshapUfRBw11S9e661KtVoSeye3ys6X_027msCo9VMCwTHL4cqXoZrn1A2Aj4i-1KNaBuyvykO3-kEO7kZguGWaSZk8pZ0Wrb6rIJwm8Zgf4v2ytQAVxqfAiuDkpgg7MRZID6eBBVMn8nI89UjRs4JQup60lt031USvDOrbjMvJlnJMEdn9-QoLwtEMr-r1qLXsYOVkC9Kgy1JxX76eTc",
  );
});

test("cookieHeader sin y con userToken", () => {
  const sess = sessionFromScalar(SCALAR);
  const h = cookieHeader(sess);
  assert.ok(h.includes("d="));
  assert.ok(h.includes("s="));
  assert.ok(!h.includes(";t="));
  assert.equal(h, `d=${sess.cookieD};s=${sess.cookieS}`);
  sess.userToken = "UT";
  assert.equal(cookieHeader(sess), `d=${sess.cookieD};s=${sess.cookieS}`);
});

test("newSession genera campos coherentes", () => {
  const s = newSession();
  assert.equal(s.scalar.length, 32);
  assert.equal(s.pub.length, 32);
  assert.equal(s.keyD.length, 16);
  assert.equal(s.userToken, "");
  assert.equal(s.userId, "");
  assert.equal(s.sn, "");
});
