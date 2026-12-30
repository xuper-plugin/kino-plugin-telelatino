import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePlaySources, vodCdns, buildCdnUrl, resolve, episodes } from "../src/vod.js";
import { resetSession } from "../src/auth.js";
import { trialRoute, epOf } from "./trial-route.js";
import { randomBytes as nodeRandomBytes } from "node:crypto";
import { withConsts, C } from "./helpers/consts.js";

// Shim de Kino autocontenido (crypto para la sesión + config = formulario de Ajustes).
globalThis.kino = withConsts({
  crypto: { randomBytes: (n) => nodeRandomBytes(n).toString("hex") },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
});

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

// forma real de v15/getSlbInfo de TeleLatino (tokens recortados)
const SLB = {
  cdn_list: [
    { cdn_id: "vod_Lt_mob_X", tag: "vod", main_addr: "pqgd.x.com", spared_addr: "cnbf.x.com",
      url_list: [{ tag: "free", url: "sign_type=cs&main_addr=pqgd.x.com&spared_addr=cnbf.x.com&token=C" }] },
    { cdn_id: "vod_aws_slb_ltmob01", tag: "vod", main_addr: "http://aws.x", spared_addr: "http://aws.x",
      url_list: [{ tag: "short", url: "sign_type=aws&token=S" }, { tag: "free", url: "sign_type=aws&main_addr=http://aws.x&spared_addr=http://aws.x&token=A&user_id=U" }] },
    { cdn_id: "vod_google_media_02", tag: "vod", main_addr: "http://goog.x", spared_addr: "http://goog2.x",
      url_list: [{ tag: "free", url: "sign_type=goog&main_addr=http://goog.x&spared_addr=http://goog2.x&token=G&user_id=U" }] },
    { cdn_id: "live_cf", tag: "live", main_addr: "http://live.x", url_list: [{ tag: "free", url: "sign_type=cfl&token=L" }] },
  ],
};

test("vodCdns: solo vod con token en URL (sin 'cs' ni vivo), google primero, principal + respaldo sin repetir", () => {
  const c = vodCdns(SLB);
  assert.deepEqual(c.map((x) => x.host), ["goog.x", "goog2.x", "aws.x"]);
  assert.equal(c[0].auth.token, "G"); // la entrada 'free'
  assert.equal(c[2].auth.token, "A");
});

test("buildCdnUrl arma la URL del CDN", () => {
  const u = buildCdnUrl("MC1", { main_addr: "goovdme.x", token: "T", user_id: "U" }, "goovdme.x");
  assert.ok(u.startsWith("http://goovdme.x/vod/MC1_media.ts?"));
  assert.ok(u.includes("media_code=MC1"));
  assert.ok(u.includes("token=T"));
  assert.ok(u.includes("app_id=" + C.apk));
});

function makeFetch(startPlay) {
  return async (url) => {
    let o;
    if (trialRoute(epOf(url), 1)) o = trialRoute(epOf(url), 1);
    else if (url.endsWith("/v10/startPlayVOD")) o = { returnCode: "0", data: startPlay };
    else if (url.endsWith("/v15/getSlbInfo"))
      o = {
        returnCode: "0",
        data: {
          cdn_list: [
            {
              cdn_id: "vod_google_media_02",
              tag: "vod",
              url_list: [{ tag: "free", url: "sign_type=goog&main_addr=http://goovdme.x/&token=T&user_id=U" }],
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
  assert.match(r.url, /^http:\/\/goovdme\.x\/vod\/MC1_media\.mp4\?/);
  assert.equal(r.subtitles[0].lang, "es");
  assert.equal(r.expiresInSeconds, undefined); // sin expired en la URL
  resetSession();
});

// Lo que Kino lista para un título con estas versiones: [nombre, servidor/archivo] por fila, la que arranca primero.
async function rowsOf(tracks) {
  resetSession();
  const play = { episodeList: [{ totalMovieList: [{ movieList: tracks }] }] };
  const f = async (url) => {
    const u = String(url);
    const o = trialRoute(epOf(u), 1) ? trialRoute(epOf(u), 1)
      : u.endsWith("/v10/startPlayVOD") ? { returnCode: "0", data: play }
      : { returnCode: "0", data: SLB };
    return { status: 200, headers: {}, text: async () => JSON.stringify(o) };
  };
  const r = await resolve("v:C1:1", { fetchImpl: f });
  resetSession();
  const all = [r, ...(r.alternatives || [])];
  assert.ok(all.length <= 9);
  assert.ok(all.every((x) => x.url.includes("token=")));
  // Kino borra un nombre vacío o de más de 48 caracteres y muestra "Opción N"; dos iguales no se distinguen.
  assert.ok(all.every((x) => x.label && x.label.length <= 48), JSON.stringify(all.map((x) => x.label)));
  assert.equal(new Set(all.map((x) => x.label)).size, all.length, "ningún nombre repetido");
  return all.map((x) => [x.label, new URL(x.url).host + "/" + x.url.split("/vod/")[1].split("_")[0]]);
}
const track = (contentId, quality, codec, audioInfo) => ({ contentId, quality, encodeFormat: codec, videoFormat: codec === "h265" ? "ts" : "mp4", audioInfo });

test("resolve: una fila por calidad y su respaldo en el otro servidor, con nombre desde la primera", async () => {
  const audio = "por,spa,eng,hin";
  assert.deepEqual(await rowsOf([
    track("M480", "480p", "h264", audio), track("H1080", "1080p", "h265", audio), track("M1080", "1080p", "h264", audio),
    track("H720", "720p", "h265", audio), track("M720", "720p", "h264", audio),
  ]), [
    ["1080p", "goog.x/M1080"], ["1080p · Respaldo", "aws.x/M1080"],
    ["720p", "goog.x/M720"], ["720p · Respaldo", "aws.x/M720"],
    ["480p", "goog.x/M480"], ["480p · Respaldo", "aws.x/M480"],
  ]);
});

test("resolve: de dos versiones de la misma calidad queda la que trae más idiomas", async () => {
  assert.deepEqual(await rowsOf([
    track("SOLO-ES", "1080p", "h264", "spa"), track("ES-EN", "1080p", "h264", "spa,eng"), track("SOLO-EN", "1080p", "h264", "eng"),
  ]), [["1080p", "goog.x/ES-EN"], ["1080p · Respaldo", "aws.x/ES-EN"]]);
});

test("resolve: si las versiones traen idiomas distintos, el nombre dice cuáles", async () => {
  assert.deepEqual(await rowsOf([track("EN", "1080p", "h264", "eng"), track("ES", "720p", "h264", "spa"), track("LARGO", "480p", "h264", "por,spa,fre,ger,ita")]), [
    ["1080p · Inglés", "goog.x/EN"], ["1080p · Respaldo · Inglés", "aws.x/EN"],
    ["720p · Español", "goog.x/ES"], ["720p · Respaldo · Español", "aws.x/ES"],
    ["480p · Portugués, Español, Francés, Alemán, Ital", "goog.x/LARGO"], ["480p · Respaldo · Portugués, Español, Francés, A", "aws.x/LARGO"],
  ]);
});

test("resolve devuelve expiresInSeconds cuando hay expired", async () => {
  resetSession();
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const f = async (url) => {
    const u = String(url);
    let o;
    if (trialRoute(epOf(u), 1)) o = trialRoute(epOf(u), 1);
    else if (u.endsWith("/v10/startPlayVOD")) o = { returnCode: "0", data: fixture(MOVIE) };
    else
      o = {
        returnCode: "0",
        data: {
          cdn_list: [
            {
              cdn_id: "vod_google_media_02",
              tag: "vod",
              url_list: [{ tag: "free", url: "sign_type=goog&main_addr=http://goovdme.x/&token=T&user_id=U&expired=" + exp }],
            },
          ],
        },
      };
    return { status: 200, headers: {}, text: async () => JSON.stringify(o) };
  };
  const r = await resolve("v:C1:1", { fetchImpl: f });
  assert.ok(r.expiresInSeconds >= 30 && r.expiresInSeconds <= 86400);
  assert.ok(Math.abs(r.expiresInSeconds - 3300) <= 5); // 5 min de margen (Xuper): Kino re-resuelve antes de que venza el token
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
    const payload = trialRoute(epOf(u), 1)
      ? trialRoute(epOf(u), 1)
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

// ── season-art fallback ──
test("enrichEpisodes: an episode with no still gets the item's stage art, never the icon", async () => {
  globalThis.kino = globalThis.kino || { lang: "es" };
  const { enrichEpisodes } = await import("../src/vod.js");
  const answer = { episodes: [{ number: 1, title: "x" }, { number: 2, title: "y", still: "https://a/b.jpg" }] };
  const asset = { posterList: [{ fileType: "icon", fileUrl: "http://i/icon.jpg" }, { fileType: "stage", fileUrl: "http://i/stage.jpg" }] };
  await enrichEpisodes(answer, asset, "s1", undefined);
  assert.equal(answer.episodes[0].still, "https://i/stage.jpg");
  assert.equal(answer.episodes[1].still, "https://a/b.jpg");
  const only = { episodes: [{ number: 1, title: "x" }] };
  await enrichEpisodes(only, { posterList: [{ fileType: "icon", fileUrl: "http://i/icon.jpg" }] }, "s1", undefined);
  assert.equal(only.episodes[0].still, undefined);
});
