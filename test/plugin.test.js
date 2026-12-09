import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { resetSession } from "../src/auth.js";

const enc = (o) => ({ status: 200, headers: {}, text: async () => JSON.stringify(o) });

// Shim del contrato real de Kino: randomBytes -> hex, storage síncrono, sin set-cookie.
const _store = new Map();
let routes = {};
globalThis.kino = {
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  config: { get: (k) => ({ email: "user@example.com", password: "secret" })[k] },
  storage: {
    get: (k) => (_store.has(k) ? _store.get(k) : null),
    set: (k, v) => void _store.set(k, v),
    remove: (k) => void _store.delete(k),
    keys: () => [..._store.keys()],
  },
  fetch: async (url) => {
    const u = String(url);
    if (u.endsWith("/v8/login")) return enc({ returnCode: "0", data: { userToken: "tok", userId: "u1" } });
    const key = Object.keys(routes).find((k) => u.endsWith("/" + k));
    return enc(key ? routes[key] : { returnCode: "1", errorMessage: "no route " + u });
  },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
};

const plugin = await import("../src/plugin.js");

const PLAY = {
  returnCode: "0",
  data: {
    name: "Peli",
    episodeList: [
      {
        totalMovieList: [
          { quality: "1080p", movieList: [{ contentId: "MC1", quality: "1080p", licenseList: [{ license: "token=abc" }] }] },
        ],
        subtitleList: [],
      },
    ],
  },
};
const SLB = {
  returnCode: "0",
  data: {
    cdn_list: [
      { cdn_id: "vod_google_media_02", url_list: [{ url: "main_addr=http://goovdme.x/&token=T&user_id=U" }] },
    ],
  },
};

test("exports_wired", async () => {
  resetSession();
  for (const n of ["home", "search", "browse", "episodes", "resolve"]) {
    assert.equal(typeof plugin[n], "function", n);
    assert.equal(plugin[n].constructor.name, "AsyncFunction", n);
  }
  routes = {
    searchResourceOrPerson: {
      returnCode: "0",
      data: { resourceResult: { list: [{ contentId: "C1", name: "A", seriesFlag: 0 }] } },
    },
    "v10/startPlayVOD": PLAY,
    "v15/getSlbInfo": SLB,
  };
  const items = await plugin.search({ q: "x" });
  assert.ok(Array.isArray(items));
  assert.equal(items.length, 1);

  const r = await plugin.resolve("v:C1:1");
  assert.equal(r.mime, "video/mp4");
  assert.match(r.url, /^http:\/\/goovdme\.x\/vod\/MC1_media\.ts\?/);
  resetSession();
});

test("error_mapping", async () => {
  resetSession();
  routes = { "v10/startPlayVOD": { returnCode: "aaa10001", errorMessage: "登录" } };
  await assert.rejects(plugin.resolve("v:C1:1"), (e) => e.code === "auth_required");
  resetSession();
});
