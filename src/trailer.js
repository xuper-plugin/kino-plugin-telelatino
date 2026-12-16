// Tráiler del título desde API KIMDb (puerta "imdb"). Todo fallo es null: Kino entonces no muestra el botón.
import { decodeRef } from "./refs.js";
import { cachedArt } from "./artCache.js";
import { itemAsset } from "./catalog.js";
import { localIds } from "./homeCache.js";

const IMDB_ID = /^tt\d{5,10}$/;
const asNum = (v) => (Number.isFinite(Number(v)) ? Number(v) : undefined);

async function lookup(ref) {
  const d = decodeRef(ref);
  if (d.kind !== "item" || !d.contentId || (d.type !== "0" && d.type !== "1")) return null;
  const kind = d.type === "1" ? "movie" : "series";
  let id = null;
  let name = "";
  // 1) IMDb ya local (home.json), sin red; 2) TMDB (home.json o cachedArt) -> fromTmdb; 3) keyWords del portal/relay.
  const local = localIds(d.contentId);
  if (IMDB_ID.test(local?.imdb || "")) id = local.imdb;
  if (!id) {
    const tmdb = asNum(local?.tmdb) > 0 ? local.tmdb : asNum(cachedArt(d.contentId)?.tmdbId);
    if (tmdb > 0) id = (await kino.plugins.call("imdb", "fromTmdb", { tmdb, kind }))?.id || null;
  }
  if (!id) {
    const asset = await itemAsset(d.contentId, d.type);
    const kw = String(asset?.keyWords || "").trim();
    if (!IMDB_ID.test(kw)) return null;
    id = kw;
    name = asset.name ? String(asset.name) : "";
  }
  const a = await kino.plugins.call("imdb", "trailer", { id });
  if (!a) return null;
  const sources = Array.isArray(a.sources) && a.sources.length ? a.sources : a.url ? [{ url: a.url, ...(a.mime ? { mime: a.mime } : {}) }] : [];
  if (!sources.length) return null;
  const title = a.name || name;
  return {
    sources,
    ...(asNum(a.expiresInSeconds) > 0 ? { expiresInSeconds: Number(a.expiresInSeconds) } : {}),
    ...(a.thumbnail ? { thumbnail: a.thumbnail } : {}),
    ...(title ? { title } : {}),
  };
}

// Sin tope propio: el sandbox de Kino no tiene setTimeout y Kino corta la llamada a los 10 s (timeout = sin tráiler).
export async function trailer(ref) {
  try { return await lookup(ref); } catch { return null; }
}
