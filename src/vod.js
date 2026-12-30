// Resolve de VOD (película/episodio -> URL MP4 reproducible) y listado de episodios.
import { needConsts } from "./consts.js";
import { call, PortalError } from "./portal.js";
import { withAuth, inRelay } from "./auth.js";
import { relayEpisodes, relayResolveRef } from "./relay/catalog.js";
import { decodeRef, episodeRef, itemRef } from "./refs.js";
import { displaySeriesTitle, isGenericEpisodeName } from "./titleClean.js";
import { detailInfo, https, posterFrom } from "./catalog.js";
import { enrich, rawDetail, isGenericTitle } from "./episodeEnrich.js";
import { makeTmdb } from "./tmdb.js";

export const getSlbBean = () => ({
  hasPay: "0",
  userIdentity: "1",
  type: "merge",
  appVer: needConsts().apkVer,
  lang: "en",
  encMediaSupported: 1,
  appParams: "",
  pipFlag: "0",
  deviceTag: "",
});

function safeDecode(s) {
  try {
    return decodeURIComponent(String(s).replace(/\+/g, " "));
  } catch (_) {
    return String(s);
  }
}

export function parseQuery(str) {
  let s = String(str == null ? "" : str);
  const q = s.indexOf("?");
  if (q >= 0) s = s.slice(q + 1);
  const out = {};
  for (const part of s.split("&")) {
    if (!part) continue;
    const i = part.indexOf("=");
    const k = i < 0 ? part : part.slice(0, i);
    const v = i < 0 ? "" : part.slice(i + 1);
    out[safeDecode(k)] = safeDecode(v);
  }
  return out;
}

function urlencode(obj) {
  return Object.keys(obj)
    .map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(String(obj[k])).replace(/%20/g, "+"))
    .join("&");
}

export function parsePlaySources(data) {
  const d = data || {};
  const ep = (Array.isArray(d.episodeList) && d.episodeList[0]) || {};
  const variants = [];
  for (const q of ep.totalMovieList || []) {
    for (const m of q.movieList || []) {
      const license = (m.licenseList && m.licenseList[0] && m.licenseList[0].license) || "";
      variants.push({
        mediaCode: m.contentId,
        quality: m.quality || q.quality,
        encodeFormat: m.encodeFormat || "",
        videoFormat: m.videoFormat || "",
        license,
        token: parseQuery(license).token || "",
        // the file's audio tracks, in their order ("spa,eng", "por,spa,eng"): the portal's movieList[].audioInfo
        audio: String(m.audioInfo || "").toLowerCase().split(/[,;|\s]+/).filter((x) => /^[a-z]{2,3}$/.test(x)),
      });
    }
  }
  const subtitles = [];
  for (const sl of ep.subtitleList || []) {
    for (const f of sl.file || []) {
      subtitles.push({ lang: sl.language, url: f.url, format: f.fileType });
    }
  }
  return {
    name: d.name,
    vodFreeFlag: d.vodFreeFlag,
    seriesFlag: d.seriesFlag,
    variants,
    subtitles,
  };
}

const bare = (addr) => String(addr || "").replace(/^https?:\/\//, "").replace(/\/+$/, "");

// CDNs de VOD de getSlbInfo con token en la URL (google, aws; "cs" pide otra firma y no sirve así), google primero,
// cada uno en su servidor principal y su respaldo (spared_addr), como vodCdns de Xuper. -> [{ host, auth }]
export function vodCdns(slbData) {
  const d = slbData || {};
  const list = Array.isArray(d.cdn_list) ? d.cdn_list : [];
  const out = [];
  for (const cdn of list) {
    if (!cdn || cdn.tag !== "vod" || !Array.isArray(cdn.url_list)) continue;
    const entry = cdn.url_list.find((u) => u && u.tag === "free") || cdn.url_list[0];
    const auth = parseQuery(entry && entry.url);
    if (auth.sign_type === "cs" || !auth.token) continue;
    for (const h of [bare(auth.main_addr || cdn.main_addr), bare(auth.spared_addr || cdn.spared_addr)]) {
      if (h && !out.some((x) => x.host === h)) out.push({ host: h, auth, google: auth.sign_type === "goog" });
    }
  }
  return out.filter((x) => x.google).concat(out.filter((x) => !x.google));
}

export function buildCdnUrl(mediaCode, auth, mainAddr, kind = "vod", ext = "ts") {
  const { apk: APK, apkVer: APK_VER } = needConsts();
  const a = auth || {};
  const qs = {
    dev_id: a.dev_id || "",
    user_id: a.user_id || "",
    trans_id: a.session_id || "",
    expired: a.expired || "",
    app_id: APK,
    app_ver: APK_VER,
    host: mainAddr,
    media_code: mediaCode,
    auth_id: a.auth_id || (a.user_id || "") + "_" + APK + "__0",
    client_ip: a.client_ip || "",
    token: a.token || "",
  };
  return "http://" + mainAddr + "/" + kind + "/" + mediaCode + "_media." + ext + "?" + urlencode(qs);
}

async function getSlbInfo(sess, { fetchImpl } = {}) {
  try {
    return await call(sess, "v15/getSlbInfo", getSlbBean(), { fetchImpl });
  } catch (e) {
    if (e instanceof PortalError && (String(e.returnCode) === "1" || String(e.message).includes("参数"))) {
      return await call(
        sess,
        "v15/getSlbInfo",
        { ...getSlbBean(), mediaCodeList: [], liveCodeList: [] },
        { fetchImpl },
      );
    }
    throw e;
  }
}

const AUDIO_NAME = { spa: "Español", es: "Español", esp: "Español", lat: "Latino", cas: "Castellano", eng: "Inglés", en: "Inglés", por: "Portugués", pt: "Portugués",
  jpn: "Japonés", ja: "Japonés", kor: "Coreano", ko: "Coreano", fre: "Francés", fra: "Francés", fr: "Francés", ger: "Alemán", deu: "Alemán", de: "Alemán", ita: "Italiano", it: "Italiano" };
/** "Español, Inglés" of a variant's audio tracks (unknown codes in capitals), "" when the portal named none. */
export const audioLabel = (v) => (v.audio || []).map((a) => AUDIO_NAME[a] || a.toUpperCase()).join(", ");
// Pistas, la preferida primero: más calidad, a igual calidad h264/mp4 (mediaScore de Xuper: reproduce en más aparatos), y luego la que trae más idiomas.
const QUALITY = { "1080p": 0, "720p": 1, "480p": 2 };
function rankVariants(variants) {
  const score = (v) =>
    (QUALITY[String(v.quality || "").toLowerCase()] ?? 3) * 10 +
    (String(v.encodeFormat).toLowerCase() === "h265" ? 2 : 0) +
    (v.videoFormat && String(v.videoFormat).toLowerCase() !== "mp4" ? 1 : 0);
  return variants.map((v, i) => ({ v, i, s: score(v) })).sort((a, b) => a.s - b.s || (b.v.audio || []).length - (a.v.audio || []).length || a.i - b.i).map((x) => x.v);
}

const MAX_ALTERNATIVES = 8; // contrato de Kino
const AUTH_MARGIN_S = 300; // Kino re-resuelve 5 min antes de que venza el token (Xuper)

export async function resolve(ref, { fetchImpl } = {}) {
  if (inRelay()) return relayResolveRef(ref);
  const d = decodeRef(ref);
  return withAuth(
    async (sess) => {
      const bean = {
        authType: "",
        columnId: 0,
        contentId: d.kind === "episode" ? d.seriesContentId : d.contentId,
        seriesContentId: "",
        startTime: 0,
        type: "1",
      };
      if (d.kind === "episode") {
        // el portal reproduce el episodio por SU contentId + el de la serie (type "1")
        bean.contentId = d.episodeContentId;
        bean.seriesContentId = d.seriesContentId;
        if (!d.episodeContentId) throw new Error("ref de episodio sin contentId; vuelve a abrir la serie");
      }
      const data = (await call(sess, "v10/startPlayVOD", bean, { fetchImpl })).data || {};
      const ps = parsePlaySources(data);
      // Kino lists every copy as a row of its quality menu: one file per quality, its best one. Another file of that quality
      // (the H.265 twin, a Spanish-only one) is listed only when it brings a language the first one lacks.
      const files = [];
      for (const v of rankVariants(ps.variants)) {
        if (v.mediaCode && !files.some((x) => x.quality === v.quality && v.audio.every((a) => x.audio.includes(a)))) files.push(v);
      }
      if (files.length === 0) throw new Error("VOD sin fuentes (premium/no elegible)");
      const slb = (await getSlbInfo(sess, { fetchImpl })).data || {};
      const cdns = vodCdns(slb);
      if (cdns.length === 0) throw new Error("getSlbInfo sin CDN de VOD utilizable");
      // Each file on two servers, of different providers when there are: when one fails, Kino goes to the next copy by itself.
      const servers = [cdns[0], cdns.find((c) => c.google !== cdns[0].google) || cdns[1]].filter(Boolean);
      const mixed = new Set(files.map(audioLabel)).size > 1;
      const [first, ...rest] = files.flatMap((v) => servers.map((c, i) => {
        const ext = String(v.videoFormat).toLowerCase() === "ts" ? "ts" : "mp4";
        return {
          url: buildCdnUrl(v.mediaCode, c.auth, c.host, "vod", ext),
          mime: ext === "ts" ? "video/mp2t" : "video/mp4",
          // Kino drops a label over 48 characters, or a missing one, and shows "Opción N".
          label: [v.quality, i && "Respaldo", mixed && audioLabel(v)].filter(Boolean).join(" · ").slice(0, 48),
        };
      }));
      const out = { ...first, subtitles: ps.subtitles };
      if (rest.length) out.alternatives = rest.slice(0, MAX_ALTERNATIVES);
      const exp = Number(cdns[0].auth.expired);
      if (Number.isFinite(exp) && exp > 0) {
        const left = Math.round(exp - Date.now() / 1000) - AUTH_MARGIN_S;
        out.expiresInSeconds = Math.min(86400, Math.max(30, left));
      }
      return out;
    },
    { fetchImpl },
  );
}

// Respuesta `episodes` de Kino desde v4/getItemData, como el plugin de Xuper: capítulos de esta temporada,
// los chips de temporada (sameSeasonSeriesList: cada temporada es un título de serie del portal) y el título sin "T1".
export function mapEpisodes(data, seriesId) {
  const d = data || {};
  const a = d.assetData || {};
  const arr = a.simpleProgramList || d.episodeList || d.seriesList || d.episodes || [];
  const sibs = (Array.isArray(a.sameSeasonSeriesList) ? a.sameSeasonSeriesList : [])
    .map((s) => ({ id: String((s && s.contentId) || ""), number: Number(s && s.seasonNumber) }))
    .filter((s) => /^[A-Za-z0-9._~-]{1,128}$/.test(s.id) && Number.isInteger(s.number) && s.number >= 1)
    .sort((x, y) => x.number - y.number);
  const own = sibs.find((s) => s.id === String(seriesId));
  const season = own ? own.number : 1;
  const episodes = [];
  (Array.isArray(arr) ? arr : []).forEach((e, i) => {
    if (!e || typeof e !== "object") return;
    const raw = e.seriesNumber ?? e.episodeNumber ?? e.episode ?? e.number ?? i + 1;
    const n = Number(raw) || i + 1; // Kino exige number entero >= 1
    const name = String(e.name || e.title || "");
    const ep = {
      season,
      number: n,
      ref: episodeRef(seriesId, n, e.contentId),
      title: name && !isGenericEpisodeName(name) ? name : "Capítulo " + n,
    };
    const still = posterFrom(e.posterList);
    if (still) ep.still = still;
    if (e.description) ep.overview = String(e.description);
    episodes.push(ep);
  });
  const out = { episodes };
  const { runtimeMinutes, ...series } = detailInfo(a); // la duración de una serie va por episodio
  if (series.title) series.title = displaySeriesTitle(series.title); // "Lupin T1" -> "Lupin" (la temporada está en los chips)
  if (Object.keys(series).length) out.series = series;
  if (sibs.length) {
    out.seasons = sibs.map((s) => ({
      id: s.id,
      ref: itemRef(s.id, "0"),
      title: "Temporada " + s.number,
      number: s.number,
      current: s.id === String(seriesId),
    }));
  }
  return out;
}

// The season item's own landscape art (stage, else poster), never the vertical icon: the still of an episode TMDB gave none for.
function landscapeArt(asset) {
  const list = asset && Array.isArray(asset.posterList) ? asset.posterList : [];
  const by = (t) => list.find((p) => p && p.fileType === t && p.fileUrl);
  return https((by("stage") || by("poster") || {}).fileUrl);
}

const ENRICH_DEADLINE_MS = 15000; // TMDB termina a los 15 s, antes de los 20 s de Kino para episodes

/**
 * Imagen, nombre real, sinopsis, fecha y duración de cada capítulo desde TMDB (`kino.tmdb`, la llave de Kino), y los ids
 * de la serie. Portado de enrichEpisodes de Xuper. Best-effort: si falla, la lista queda como la dio el portal.
 */
export async function enrichEpisodes(answer, asset, seriesId, deadline, fetchDetail) {
  try {
    const raw = rawDetail(asset, String(seriesId));
    const { extra, series } = await enrich(raw, makeTmdb(), deadline, fetchDetail);
    const fallback = landscapeArt(asset);
    for (const ep of answer.episodes) {
      const t = extra.get(ep.number);
      if (!t) { if (fallback && !ep.still) ep.still = fallback; continue; }
      if (t.title && isGenericTitle(ep.title)) ep.title = t.title; // el nombre de TMDB solo donde el portal numera
      if (t.still && !ep.still) ep.still = t.still;
      if (t.overview && !ep.overview) ep.overview = t.overview;
      if (t.airDate) ep.airDate = t.airDate;
      if (t.runtimeMinutes) ep.runtimeMinutes = t.runtimeMinutes;
      if (fallback && !ep.still) ep.still = fallback;
    }
    if (series && series.tmdbId > 0) {
      answer.series = answer.series || {};
      answer.series.ids = { ...(answer.series.ids || {}), tmdb: series.tmdbId };
      if (!answer.series.poster && series.poster) answer.series.poster = series.poster;
      if (!answer.series.backdrop && series.backdrop) answer.series.backdrop = series.backdrop;
    }
  } catch (_) {
    // el enriquecimiento nunca tumba la lista de capítulos
  }
}

export async function episodes(ref, { fetchImpl } = {}) {
  if (inRelay()) return relayEpisodes(ref);
  const deadline = Date.now() + ENRICH_DEADLINE_MS;
  const d = decodeRef(ref);
  const seriesId = d.kind === "episode" ? d.seriesContentId : d.contentId;
  return withAuth(
    async (sess) => {
      const first = d.type === "0" ? "0" : "1";
      const second = first === "0" ? "1" : "0";
      for (const type of [first, second]) {
        const ans = await call(
          sess,
          "v4/getItemData",
          { contentId: seriesId, language: "en", sortType: "", type },
          { fetchImpl },
        );
        const out = mapEpisodes(ans.data, seriesId);
        if (out.episodes.length) {
          const sibling = async (id) => (await call(sess, "v4/getItemData", { contentId: id, language: "en", sortType: "", type }, { fetchImpl })).data?.assetData;
          await enrichEpisodes(out, ans.data && ans.data.assetData, seriesId, deadline, sibling);
          return out;
        }
      }
      return { episodes: [] };
    },
    { fetchImpl },
  );
}
