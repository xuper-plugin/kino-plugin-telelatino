// Canales en vivo: pestaña "En Vivo" de Kino (capacidad channels). Listado igual que telelatino/portal.py
// (v3/getColumnContents 78000 -> categorías hijas; v4/getLiveData -> canales de cada categoría). Cada canal se
// reproduce por resolve() con firma por petición: v4/startPlayLive (playCode+license) -> v15/getSlbInfo (cdn tag
// "live", sign_type "cfl") -> manifiesto HLS firmado. El Content-Auth lo refresca sign() en cada segmento (sign-o3.js).
import { hasSession, withAuth } from "./auth.js";
import { posterFrom, https } from "./catalog.js";
import { call, callGet, PortalError } from "./portal.js";
import { needConsts } from "./consts.js";
import { decodeRef, liveRef } from "./refs.js";
import { badgesFor } from "./teamLogos.js";
import { getSlbBean, parseQuery } from "./vod.js";

const DEFAULT_COLUMN = 78830; // "ChannelList" (telelatino/tele.py)
const ID_RE = /^[A-Za-z0-9._~-]{1,128}$/; // itemIdPattern de Kino
const EPG_NOW = { id: "epg-now", title: "⚽ En vivo ahora", titleEn: "⚽ Live now" };

export async function liveCategories({ fetchImpl } = {}) {
  if (!hasSession()) return [];
  return withAuth(async (sess) => {
    const data = (await call(sess, "v3/getColumnContents",
      { columnId: 78000, isAv1: "0", pageNum: 1, pageSize: 1000, specialFlag: "0" }, { fetchImpl })).data || {};
    const cats = (data.childColumnList || [])
      .filter((c) => c && String(c.restricted) !== "1") // sin 18+ (restricted:"1", p.ej. 79049)
      .map((c) => ({ id: String(c && c.id != null ? c.id : ""), title: String((c && c.name) || "") }))
      .filter((c) => /^\d+$/.test(c.id) && c.title);
    // "En vivo ahora" solo si de verdad hay partidos en curso; si no, no aparece la categoría.
    const epg = await epgItems(sess, { fetchImpl }).catch(() => []);
    return [...(epg.length ? [EPG_NOW] : []), ...cats];
  }, { fetchImpl });
}

const PAGE_SIZE = 50; // páginas chicas: cada getLiveData descifra poco. "ChannelList" (78830) tiene >1000 canales;
                      // pedida entera tardaba 11-20 s en QuickJS y pegaba el timeout de 20 s de Kino (log del Samsung).

export async function liveChannels({ categoryId, cursor } = {}, { fetchImpl } = {}) {
  if (!hasSession()) return { items: [] };
  if (categoryId === EPG_NOW.id) return epgNow({ fetchImpl });
  const columnId = Number(categoryId != null ? categoryId : DEFAULT_COLUMN);
  if (!Number.isSafeInteger(columnId) || columnId < 1) return { items: [] };
  const pageNum = Math.max(1, parseInt(cursor, 10) || 1); // Kino reenvía el `next` como cursor al hacer scroll
  return withAuth(async (sess) => {
    // Paginado como el app: una página por llamada; Kino pide la siguiente con `next`.
    let data;
    try {
      data = (await call(sess, "v4/getLiveData",
        { columnId, pageNum, pageSize: PAGE_SIZE }, { fetchImpl })).data || {};
    } catch (e) {
      // portal100023 = "当前栏目不存在" (la columna no existe): categoría muerta en el portal (Colombia 78906,
      // México 78904, España 78915, EEUU 79094). El app tampoco la carga -> vacía, no error.
      if (e instanceof PortalError && String(e.returnCode) === "portal100023") return { items: [] };
      throw e;
    }
    const list = Array.isArray(data.channelList) ? data.channelList : [];
    const items = [];
    for (const ch of list) {
      const id = String((ch && ch.channelCode) || "");
      const title = String((ch && ch.name) || "");
      if (!ID_RE.test(id) || !title) continue;
      const item = { id, title, ref: liveRef(id) };
      const logo = posterFrom(ch && ch.posterList);
      if (logo) item.logo = logo;
      items.push(item);
    }
    // Hay más si el portal devolvió una página llena.
    const next = list.length >= PAGE_SIZE ? String(pageNum + 1) : undefined;
    return next ? { items, next } : { items };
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
      { ...getSlbBean(), liveCodeList: [channelCode], mediaCodeList: [] }, { fetchImpl })).data || {};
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
          signContext: JSON.stringify({ token: auth.token, authBase, o3: needConsts().o3 }),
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

// Partidos en juego (EPG): GET epg/v4/getNearestMatch; un canal por partido ("in", o "pre" si no hay ninguno en juego).
async function epgItems(sess, { fetchImpl } = {}) {
  const q = "epg/v4/getNearestMatch?appId=" + needConsts().apk + "&pageSize=30&appLanguage=en";
  const list = (await callGet(sess, q, { fetchImpl })).data?.teamList;
  const games = Array.isArray(list) ? list : [];
  const live = games.filter((g) => g && g.gameState === "in");
  const seen = new Set();
  const items = [];
  const shown = live.length ? live : games.filter((g) => g && g.gameState === "pre");
  const names = shown.flatMap((g) => [g.team_a?.teamName, g.team_b?.teamName]).filter(Boolean);
  let bg = {};
  try { bg = badgesFor(names); } catch (_) {} // mapa+caché, sin red
  for (const g of shown) {
    const ch = Array.isArray(g.channelInfoList) ? g.channelInfoList[0] : null;
    const code = String((ch && ch.channelCode) || "");
    const title = String(g.gameName || (ch && ch.channelName) || "");
    if (!ID_RE.test(code) || !title || seen.has(code)) continue;
    seen.add(code);
    // El Home usa "poster" y la pestaña En Vivo usa "logo". http→https.
    // shortcut: el CDN de matchLogo suele estar caído (NXDOMAIN ~13/14 partidos) y no podemos testear el host desde el sandbox;
    // preferimos el escudo de equipo (más fresco, team_b el que más resuelve) y dejamos matchLogo de último. Revisar si el portal estabiliza su CDN.
    const nameA = String((g.team_a && g.team_a.teamName) || ""), nameB = String((g.team_b && g.team_b.teamName) || "");
    const crestA = https(bg[nameA] || (g.team_a && g.team_a.teamLogo) || "");
    const crestB = https(bg[nameB] || (g.team_b && g.team_b.teamLogo) || "");
    const img = crestB || crestA || https(g.matchLogo || ""); // una sola imagen para la tarjeta nativa; matchLogo de último (CDN caído)
    const art = img.startsWith("https://") ? { poster: img, logo: img } : {};
    const teams = {}; // solo campos con valor: el tab En Vivo no los usa; el home (escudo-vs-escudo) sí cuando están
    if (nameA) teams.teamA = nameA;
    if (nameB) teams.teamB = nameB;
    if (crestA) teams.crestA = crestA;
    if (crestB) teams.crestB = crestB;
    if (g.matchName) teams.league = String(g.matchName);
    items.push({ id: code, title, ref: liveRef(code), ...art, ...teams });
  }
  return items;
}

async function epgNow({ fetchImpl } = {}) {
  return withAuth(async (sess) => ({ items: await epgItems(sess, { fetchImpl }) }), { fetchImpl });
}

// Partidos en vivo ahora, para la fila "En vivo ahora" del home() (catalog.js los marca kind:"live").
export function liveNow({ fetchImpl } = {}) {
  return withAuth((sess) => epgItems(sess, { fetchImpl }), { fetchImpl });
}
