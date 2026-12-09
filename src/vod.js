// Resolve de VOD (película/episodio -> URL MP4 reproducible) y listado de episodios.
import { APK, APK_VER } from "./constants.js";
import { call, PortalError } from "./portal.js";
import { withAuth } from "./auth.js";
import { decodeRef, episodeRef } from "./refs.js";

const GETSLBINFO_BEAN = {
  hasPay: "0",
  userIdentity: "1",
  type: "merge",
  appVer: APK_VER,
  lang: "en",
  encMediaSupported: 1,
  appParams: "",
  pipFlag: "0",
  deviceTag: "",
};

function safeDecode(s) {
  try {
    return decodeURIComponent(String(s).replace(/\+/g, " "));
  } catch (_) {
    return String(s);
  }
}

function parseQuery(str) {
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
        license,
        token: parseQuery(license).token || "",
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

export function pickCdn(slbData, kind = "vod") {
  const d = slbData || {};
  const list = d.cdn_list || (d.data && d.data.cdn_list) || [];
  const key = (c) => (String(c.cdn_id || "") + " " + String(c.tag || "")).toLowerCase();
  const hasUrls = (c) => Array.isArray(c.url_list) && c.url_list.length > 0;
  const ok = (c) => hasUrls(c) && !key(c).includes("slb") && !key(c).includes("cyx");
  let c = list.find((x) => ok(x) && key(x).includes("google"));
  if (c) return c;
  c = list.find((x) => ok(x) && key(x).includes("media"));
  if (c) return c;
  c = list.find((x) => hasUrls(x) && !key(x).includes("slb"));
  if (c) return c;
  return list.find(hasUrls) || null;
}

export function buildCdnUrl(mediaCode, auth, mainAddr, kind = "vod") {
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
  return "http://" + mainAddr + "/" + kind + "/" + mediaCode + "_media.ts?" + urlencode(qs);
}

export function urlFromSlb(slbData, mediaCode, kind = "vod") {
  const cdn = pickCdn(slbData, kind);
  if (!cdn) throw new Error("getSlbInfo sin cdn_list");
  const auth = parseQuery(cdn.url_list[0].url);
  const mainAddr = String(auth.main_addr || cdn.main_addr || "")
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
  const url = buildCdnUrl(mediaCode, auth, mainAddr, kind);
  const exp = Number(auth.expired);
  return { url, expiresAt: Number.isFinite(exp) && exp > 0 ? exp : null };
}

async function getSlbInfo(sess, { fetchImpl } = {}) {
  try {
    return await call(sess, "v15/getSlbInfo", GETSLBINFO_BEAN, { fetchImpl });
  } catch (e) {
    if (e instanceof PortalError && (String(e.returnCode) === "1" || String(e.message).includes("参数"))) {
      return await call(
        sess,
        "v15/getSlbInfo",
        { ...GETSLBINFO_BEAN, mediaCodeList: [], liveCodeList: [] },
        { fetchImpl },
      );
    }
    throw e;
  }
}

function pickVariant(variants) {
  for (const q of ["1080p", "720p", "480p"]) {
    const v = variants.find((x) => String(x.quality || "").toLowerCase() === q);
    if (v) return v;
  }
  return variants[0];
}

export async function resolve(ref, { fetchImpl } = {}) {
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
      if (ps.variants.length === 0) throw new Error("VOD sin fuentes (premium/no elegible)");
      const variant = pickVariant(ps.variants);
      const slb = (await getSlbInfo(sess, { fetchImpl })).data || {};
      const { url, expiresAt } = urlFromSlb(slb, variant.mediaCode, "vod");
      const out = { url, mime: "video/mp4", subtitles: ps.subtitles };
      if (expiresAt) {
        // expired = epoch en segundos
        const left = Math.round(expiresAt - Date.now() / 1000);
        out.expiresInSeconds = Math.min(86400, Math.max(30, left));
      }
      return out;
    },
    { fetchImpl },
  );
}

function mapEpisodes(data, seriesId) {
  const d = data || {};
  // v4/getItemData real: data.assetData.simpleProgramList[{contentId, name, seriesNumber}]
  const a = d.assetData || {};
  const arr = a.simpleProgramList || d.episodeList || d.seriesList || d.episodes || [];
  const seasonOf = (a.sameSeasonSeriesList || []).find((s) => s && String(s.contentId) === String(seriesId));
  const season = Number(seasonOf && seasonOf.seasonNumber) || 1;
  const items = [];
  (Array.isArray(arr) ? arr : []).forEach((e, i) => {
    if (!e || typeof e !== "object") return;
    const raw = e.seriesNumber ?? e.episodeNumber ?? e.episode ?? e.number ?? i + 1;
    const n = Number(raw) || i + 1; // Kino exige number entero >= 1
    items.push({
      season,
      number: n,
      ref: episodeRef(seriesId, n, e.contentId),
      title: e.name || e.title || "Ep " + n,
    });
  });
  return items;
}

export async function episodes(ref, { fetchImpl } = {}) {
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
        const items = mapEpisodes(ans.data, seriesId);
        if (items.length) return { episodes: items };
      }
      return { episodes: [] };
    },
    { fetchImpl },
  );
}
