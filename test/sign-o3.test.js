import { test } from "node:test";
import assert from "node:assert/strict";
import { C, REAL, SKIP_VECTORS } from "./helpers/consts.js";
import { sign, sign_o3 } from "../src/sign-o3.js";

const TOKEN = "40a687a2de68f1511d38345e3c7d9272";

test("sign_o3 contra vectores reales", { skip: SKIP_VECTORS }, () => {
  assert.equal(sign_o3(TOKEN, 1796768147952, C.o3), "68c95c74cd2e04b29ddd9e605e0bb404");
  assert.equal(sign_o3(TOKEN, 1796768272144, C.o3), "8515f5fb4773c00653deea9d21e6812a");
});

test("sign() usa o3 del context", () => {
  const authBase = "http://x/y?token=" + TOKEN;
  const r = sign({ context: JSON.stringify({ token: TOKEN, authBase, o3: C.o3 }) });
  assert.match(r.headers["Content-Auth"], /&sign2=[0-9a-f]{32}$/);
});

test("sign() sin o3 falla limpio", () => {
  assert.throws(() => sign({ context: JSON.stringify({ token: TOKEN, authBase: "x" }) }), /o3/);
});

test("signContext con las tablas reales cabe en 4096", { skip: SKIP_VECTORS }, () => {
  const ctx = JSON.stringify({ token: TOKEN, authBase: "http://" + "h".repeat(40) + "/live/?" + "q".repeat(800), o3: C.o3 });
  assert.ok(ctx.length < 4096, String(ctx.length));
  console.log("signContext (peor caso aprox):", ctx.length);
});
