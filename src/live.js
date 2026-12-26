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
    let page;
    try {
      page = await livePage(sess, columnId, pageNum, { fetchImpl });
    } catch (e) {
      // portal100023 = "当前栏目不存在" (la columna no existe): categoría muerta en el portal (Colombia 78906,
      // México 78904, España 78915, EEUU 79094). El app tampoco la carga -> vacía, no error.
      if (e instanceof PortalError && String(e.returnCode) === "portal100023") return { items: [] };
      throw e;
    }
    // Hay más si el portal devolvió una página llena.
    const next = page.full ? String(pageNum + 1) : undefined;
    return next ? { items: page.items, next } : { items: page.items };
  }, { fetchImpl });
}

// Una página de getLiveData convertida en items (la usan liveChannels y liveSearch). full = el portal la devolvió llena.
async function livePage(sess, columnId, pageNum, { fetchImpl } = {}) {
  const data = (await call(sess, "v4/getLiveData", { columnId, pageNum, pageSize: PAGE_SIZE }, { fetchImpl })).data || {};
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
  return { items, full: list.length >= PAGE_SIZE };
}

// shortcut: el índice vive solo en la memoria del runtime (se pierde al reiniciarlo); persistirlo si la 1.ª búsqueda en frío resulta lenta.
let idx = null;
export function _resetLiveIndex() { idx = null; }
const INDEX_TTL = 3600000, MAX_PAGES = 60, PARALLEL = 3, START_MS = 10000, END_MS = 13000, MAX_HITS = 100;
const fold = (s) => String(s).normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase(); // misma regla que Kino

// Búsqueda en toda la lista (export opcional liveSearch). Cada llamada sigue donde quedó la anterior dentro del presupuesto de tiempo.
export async function liveSearch({ query } = {}, { fetchImpl } = {}) {
  if (!hasSession()) return { items: [] };
  const q = fold(String(query || "").trim());
  if (q.length < 2) return { items: [] };
  const t0 = Date.now();
  const f = fetchImpl || globalThis.kino?.fetch;
  // Cada petición cabe en lo que queda del presupuesto (también las de withAuth si abre sesión nueva).
  const timed = (url, o) => {
    const left = t0 + END_MS - Date.now();
    if (left <= 0) throw new Error("liveSearch: presupuesto de tiempo agotado");
    return f(url, { ...o, timeoutMs: Math.max(1000, Math.min(4000, left)) });
  };
  if (!idx || t0 - idx.at > INDEX_TTL) idx = { at: t0, cols: null, st: new Map() };
  const ix = idx;
  return withAuth(async (sess) => {
    const opts = { fetchImpl: timed };
    // Falla cerrado: sin saber qué columnas son +18 no se devuelve nada.
    if (!ix.cols) {
      const data = (await call(sess, "v3/getColumnContents",
        { columnId: 78000, isAv1: "0", pageNum: 1, pageSize: 1000, specialFlag: "0" }, opts)).data || {};
      const list = data.childColumnList;
      if (!Array.isArray(list) || !list.length) throw new Error("liveSearch: sin lista de columnas, no se puede verificar +18");
      const ids = list.filter((c) => c && String(c.restricted) === "1").map((c) => String(c.id));
      if (!ids.every((id) => /^\d+$/.test(id))) throw new Error("liveSearch: columna +18 con id no válido");
      ix.cols = ids.map(Number);
    }
    const cols = [...ix.cols, DEFAULT_COLUMN];
    const st = (c) => ix.st.get(c) || ix.st.set(c, { pages: new Map(), last: MAX_PAGES }).get(c);
    const tried = new Set(); // una página que falla se reintenta en la siguiente búsqueda, no en esta
    const missing = (c) => { const s = st(c), r = []; for (let n = 1; n <= s.last; n++) if (!s.pages.has(n)) r.push(n); return r; };
    const todo = () => cols.flatMap((c) => missing(c).filter((n) => !tried.has(c + ":" + n)).map((n) => [c, n]));
    let err;
    for (let t; (t = todo().slice(0, PARALLEL)).length && Date.now() - t0 < START_MS;) {
      await Promise.all(t.map(async ([c, n]) => {
        tried.add(c + ":" + n);
        const s = st(c);
        try {
          const p = await livePage(sess, c, n, opts);
          s.pages.set(n, p.items);
          if (!p.full) s.last = Math.min(s.last, n);
        } catch (e) {
          if (e instanceof PortalError && String(e.returnCode) === "portal100023") s.last = 0; // columna inexistente = vacía
          else err = err || e;
        }
      }));
    }
    if (ix.cols.some((c) => missing(c).length)) throw err || new Error("liveSearch: no se pudieron verificar los canales +18");
    const main = st(DEFAULT_COLUMN);
    if (err && !main.pages.size) throw err;
    const banned = new Set(ix.cols.flatMap((c) => [...st(c).pages.values()].flat().map((i) => i.id)));
    const rank = (title) => {
      const t = fold(title);
      return t === q ? 0 : t.startsWith(q) ? 1 : t.split(/[^\p{L}\p{N}]+/u).some((w) => w.startsWith(q)) ? 2 : t.includes(q) ? 3 : -1;
    };
    const hits = [...main.pages.keys()].sort((a, b) => a - b).flatMap((n) => main.pages.get(n))
      .filter((i) => !banned.has(i.id)).map((i) => [rank(i.title), i]).filter(([r]) => r >= 0);
    return { items: hits.sort((a, b) => a[0] - b[0]).slice(0, MAX_HITS).map(([, i]) => i) };
  }, { fetchImpl: timed });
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
// "2026-12-26 15:00" (UTC) -> ISO, o undefined si no es una fecha real.
function startOf(gameTime) {
  const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})(:\d{2})?$/.exec(String(gameTime || ""));
  const d = m && new Date(`${m[1]}T${m[2]}${m[3] || ":00"}Z`);
  return d && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(`${m[1]}T${m[2]}`) ? d.toISOString() : undefined;
}

// `all` (solo el Inicio del teléfono): los "in" y luego los "pre" por hora, cada uno con state, score y start.
async function epgItems(sess, { fetchImpl, all = false } = {}) {
  const q = "epg/v4/getNearestMatch?appId=" + needConsts().apk + "&pageSize=30&appLanguage=en";
  const list = (await callGet(sess, q, { fetchImpl })).data?.teamList;
  const games = Array.isArray(list) ? list : [];
  const live = games.filter((g) => g && g.gameState === "in");
  const seen = new Set();
  const items = [];
  const pre = games.filter((g) => g && g.gameState === "pre");
  const at = (g) => startOf(g.gameTime) || "9"; // sin hora: al final
  const shown = all ? [...live, ...pre.sort((a, b) => (at(a) < at(b) ? -1 : at(a) > at(b) ? 1 : 0))] : live.length ? live : pre;
  const names = shown.flatMap((g) => [g.team_a?.teamName, g.team_b?.teamName]).filter(Boolean);
  let bg = {};
  try { bg = badgesFor(names); } catch (_) {} // mapa+caché, sin red
  for (const g of shown) {
    const ch = Array.isArray(g.channelInfoList) ? g.channelInfoList[0] : null;
    const code = String((ch && ch.channelCode) || "");
    const title = String(g.gameName || (ch && ch.channelName) || "");
    const key = all ? `${code}|${title}` : code; // en la agenda un mismo canal da varios partidos
    if (!ID_RE.test(code) || !title || seen.has(key)) continue;
    seen.add(key);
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
    const start = all ? startOf(g.gameTime) : undefined;
    const when = all ? { state: g.gameState, ...(g.gameState === "in" && /^\d+-\d+$/.test(g.score) ? { score: g.score } : {}), ...(start ? { start } : {}) } : {};
    items.push({ id: code, title, ref: liveRef(code), ...art, ...teams, ...when });
  }
  return items;
}

async function epgNow({ fetchImpl } = {}) {
  return withAuth(async (sess) => ({ items: await epgItems(sess, { fetchImpl }) }), { fetchImpl });
}

// Partidos en vivo ahora, para la fila "En vivo ahora" del home() (catalog.js los marca kind:"live").
export function liveNow({ fetchImpl, all } = {}) {
  return withAuth((sess) => epgItems(sess, { fetchImpl, all }), { fetchImpl });
}
