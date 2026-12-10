// Canales en vivo: pestaña "En Vivo" de Kino (capacidad channels). Listado igual que telelatino/portal.py
// (v3/getColumnContents 78000 -> categorías hijas; v4/getLiveData -> canales de cada categoría). Cada canal se
// reproduce por resolve() con firma por petición: v4/startPlayLive (playCode+license) -> v15/getSlbInfo (cdn tag
// "live", sign_type "cfl") -> manifiesto HLS firmado. El Content-Auth lo refresca sign() en cada segmento (sign-o3.js).
import { hasSession, withAuth } from "./auth.js";
import { posterFrom } from "./catalog.js";
import { call } from "./portal.js";
import { decodeRef, liveRef } from "./refs.js";
import { GETSLBINFO_BEAN, parseQuery } from "./vod.js";

const DEFAULT_COLUMN = 78830; // "ChannelList" (telelatino/tele.py)
const ID_RE = /^[A-Za-z0-9._~-]{1,128}$/; // itemIdPattern de Kino

export async function liveCategories({ fetchImpl } = {}) {
  if (!hasSession()) return [];
  return withAuth(async (sess) => {
    const data = (await call(sess, "v3/getColumnContents",
      { columnId: 78000, isAv1: "0", pageNum: 1, pageSize: 1000, specialFlag: "0" }, { fetchImpl })).data || {};
    return (data.childColumnList || [])
      .map((c) => ({ id: String(c && c.id != null ? c.id : ""), title: String((c && c.name) || "") }))
      .filter((c) => /^\d+$/.test(c.id) && c.title);
  }, { fetchImpl });
}

export async function liveChannels({ categoryId } = {}, { fetchImpl } = {}) {
  if (!hasSession()) return { items: [] };
  const columnId = Number(categoryId != null ? categoryId : DEFAULT_COLUMN);
  if (!Number.isSafeInteger(columnId) || columnId < 1) return { items: [] };
  return withAuth(async (sess) => {
    // shortcut: sin paginar. Las categorías reales (hijas de 78000) son subdivisiones (< 500 canales) y Kino muestra
    // hasta 500 por categoría; si alguna llegara a superar 500 habría que paginar (cursor -> pageNum + devolver `next`).
    const data = (await call(sess, "v4/getLiveData",
      { columnId, pageNum: 1, pageSize: 1000 }, { fetchImpl })).data || {};
    const items = [];
    for (const ch of Array.isArray(data.channelList) ? data.channelList : []) {
      const id = String((ch && ch.channelCode) || "");
      const title = String((ch && ch.name) || "");
      if (!ID_RE.test(id) || !title) continue;
      const item = { id, title, ref: liveRef(id) };
      const logo = posterFrom(ch && ch.posterList);
      if (logo) item.logo = logo;
      items.push(item);
    }
    return { items };
  }, { fetchImpl });
}

export async function resolve(ref, { fetchImpl } = {}) {
  const { channelCode } = decodeRef(ref);
  if (!channelCode) throw new Error("ref de canal en vivo inválida");
  return withAuth(async (sess) => {
    const play = (await call(sess, "v4/startPlayLive",
      { channelCode, columnId: 0, type: "1" }, { fetchImpl })).data || {};
    const addrs = Array.isArray(play.liveAddressList) ? play.liveAddressList : [];
    const src = addrs.find((e) => e && e.playCode && e.license);
    if (!src) throw new Error("startPlayLive sin señal (playCode + license)");
    const slb = (await call(sess, "v15/getSlbInfo",
      { ...GETSLBINFO_BEAN, liveCodeList: [channelCode], mediaCodeList: [] }, { fetchImpl })).data || {};
    for (const cdn of Array.isArray(slb.cdn_list) ? slb.cdn_list : []) {
      if (!cdn || cdn.tag !== "live" || !Array.isArray(cdn.url_list)) continue;
      const host = String(cdn.main_addr || "").replace(/^https?:\/\//i, "").replace(/\/+$/, "").split("/")[0];
      if (!host) continue;
      for (const entry of cdn.url_list) {
        const authBase = (entry && entry.url) || "";
        const auth = parseQuery(authBase);
        if (!auth.token || (auth.sign_type !== "cfl" && !(auth.link || "").includes("/cf"))) continue;
        // shortcut: fuerza http (el CDN live observado sirve http); si apareciera un CDN https-only, preservar el esquema de main_addr.
        return {
          url: "http://" + host + "/live/" + src.playCode + ".m3u8",
          mime: "application/vnd.apple.mpegurl",
          signing: "request",
          signContext: JSON.stringify({ token: auth.token, authBase }),
          headers: {
            "Content-License": src.license,
            App: "com.global.latinomob",
            "App-Version": auth.app_ver || "41107",
            "User-Agent": "Ranger/4.13.4-acc5ab1c",
            "X-Buffer": "0",
          },
        };
      }
    }
    throw new Error("getSlbInfo sin CDN live firmable (cfl)");
  }, { fetchImpl });
}
