import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePlaySources, pickCdn, buildCdnUrl, resolve, episodes } from "../src/vod.js";
import { resetSession } from "../src/auth.js";
import { randomBytes as nodeRandomBytes } from "node:crypto";

// Shim de Kino autocontenido (crypto para la sesión + config = formulario de Ajustes).
globalThis.kino = {
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  config: { get: (k) => ({ email: "user@example.com", password: "secret" })[k] },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
};

const fixture = (movieList) => ({
  name: "Peli",
  vodFreeFlag: 1,
  seriesFlag: 0,
  episodeList: [
    {
      totalMovieList: [{ quality: "1080p", movieList }],
      subtitleList: [{ language: "es", file: [{ url: "http://s/es.vtt", fileType: "vtt" }] }],
    },
  ],
});

const MOVIE = [{ contentId: "MC1", quality: "1080p", licenseList: [{ license: "token=abc&x=1" }] }];

test("parsePlaySources extrae variants y subtitles", () => {
  const ps = parsePlaySources(fixture(MOVIE));
  assert.equal(ps.variants[0].mediaCode, "MC1");
  assert.equal(ps.variants[0].token, "abc");
  assert.equal(ps.subtitles[0].url, "http://s/es.vtt");
});

test("parsePlaySources movieList vacío -> variants []", () => {
  assert.deepEqual(parsePlaySources(fixture([])).variants, []);
});

test("pickCdn prefiere google", () => {
  const slb = {
    cdn_list: [
      { cdn_id: "vod_aws_slb", url_list: [{ url: "x" }] },
      {
        cdn_id: "vod_google_media_02",
        tag: "",
        url_list: [{ url: "main_addr=http://goovdme.x/&token=T&user_id=U" }],
      },
    ],
  };
  assert.equal(pickCdn(slb).cdn_id, "vod_google_media_02");
});

test("buildCdnUrl arma la URL del CDN", () => {
  const u = buildCdnUrl("MC1", { main_addr: "goovdme.x", token: "T", user_id: "U" }, "goovdme.x");
  assert.ok(u.startsWith("http://goovdme.x/vod/MC1_media.ts?"));
  assert.ok(u.includes("media_code=MC1"));
  assert.ok(u.includes("token=T"));
  assert.ok(u.includes("app_id=com.global.latinomob"));
});

function makeFetch(startPlay) {
  return async (url) => {
    let o;
    if (url.endsWith("/v8/login")) o = { returnCode: "0", data: { userToken: "tok", userId: "u1" } };
    else if (url.endsWith("/v10/startPlayVOD")) o = { returnCode: "0", data: startPlay };
    else if (url.endsWith("/v15/getSlbInfo"))
      o = {
        returnCode: "0",
        data: {
          cdn_list: [
            {
              cdn_id: "vod_google_media_02",
              url_list: [{ url: "main_addr=http://goovdme.x/&token=T&user_id=U" }],
            },
          ],
        },
      };
    else o = { returnCode: "1", errorMessage: "unexpected " + url };
    return { status: 200, headers: {}, text: async () => JSON.stringify(o) };
  };
}

test("resolve sin variants lanza error claro", async () => {
  resetSession();
  await assert.rejects(resolve("v:C1:1", { fetchImpl: makeFetch(fixture([])) }), /VOD sin fuentes/);
  resetSession();
});

test("resolve camino feliz", async () => {
  resetSession();
  const r = await resolve("v:C1:1", { fetchImpl: makeFetch(fixture(MOVIE)) });
  assert.equal(r.mime, "video/mp4");
  assert.match(r.url, /^http:\/\/goovdme\.x\/vod\/MC1_media\.ts\?/);
  assert.equal(r.subtitles[0].lang, "es");
  assert.equal(r.expiresInSeconds, undefined); // sin expired en la URL
  resetSession();
});

test("resolve devuelve expiresInSeconds cuando hay expired", async () => {
  resetSession();
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const f = async (url) => {
    const u = String(url);
    let o;
    if (u.endsWith("/v8/login")) o = { returnCode: "0", data: { userToken: "tok", userId: "u1" } };
    else if (u.endsWith("/v10/startPlayVOD")) o = { returnCode: "0", data: fixture(MOVIE) };
    else
      o = {
        returnCode: "0",
        data: {
          cdn_list: [
            {
              cdn_id: "vod_google_media_02",
              url_list: [{ url: "main_addr=http://goovdme.x/&token=T&user_id=U&expired=" + exp }],
            },
          ],
        },
      };
    return { status: 200, headers: {}, text: async () => JSON.stringify(o) };
  };
  const r = await resolve("v:C1:1", { fetchImpl: f });
  assert.ok(r.expiresInSeconds >= 30 && r.expiresInSeconds <= 86400);
  assert.ok(Math.abs(r.expiresInSeconds - 3600) <= 5);
  resetSession();
});

test("episodes lee assetData.simpleProgramList (forma real del portal) con number y season", async () => {
  resetSession();
  const asset = {
    contentId: "S2",
    name: "Serie T2",
    simpleProgramList: [
      { contentId: "E1", name: "Serie T2_Serie T2-1", seriesNumber: 1 },
      { contentId: "E2", name: "Serie T2_Serie T2-2", seriesNumber: 2 },
    ],
    sameSeasonSeriesList: [{ contentId: "S1", seasonNumber: 1 }, { contentId: "S2", seasonNumber: 2 }],
  };
  const f = async (url) => {
    const u = String(url);
    const payload = u.endsWith("/v8/login")
      ? { returnCode: "0", data: { userToken: "TOK", userId: "U1" } }
      : u.endsWith("/v4/getItemData")
        ? { returnCode: "0", data: { assetData: asset } }
        : { returnCode: "1", errorMessage: "no route" };
    return { status: 200, headers: {}, text: async () => JSON.stringify(payload) };
  };
  const r = await episodes("v:S2:0", { fetchImpl: f });
  assert.deepEqual(r.episodes.map((e) => [e.season, e.number, e.ref, e.title]), [[2, 1, "e:S2:1:E1", "Capítulo 1"], [2, 2, "e:S2:2:E2", "Capítulo 2"]]);
  assert.equal(r.series.title, "Serie");
  // chips de temporada (como Xuper): cada temporada es un título de serie del portal
  assert.deepEqual(r.seasons, [
    { id: "S1", ref: "v:S1:0", title: "Temporada 1", number: 1, current: false },
    { id: "S2", ref: "v:S2:0", title: "Temporada 2", number: 2, current: true },
  ]);
  resetSession();
});
