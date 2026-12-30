// TeleLatino's Home is always "La tele en vivo": loading, without the file, without network, after an error, and on a broken view.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { checkScreenTree, checkScreenTimers, countNodes } from "../sdk/screen.mjs";
import { trialRoute, epOf } from "./trial-route.js";
import { withConsts, BLOB } from "./helpers/consts.js";

const enc = (o) => ({ status: 200, headers: {}, text: async () => JSON.stringify(o) });
const hex = (n) => n.toString(16).padStart(32, "0").toUpperCase();
const item = (n, extra) => ({ id: hex(n), ref: `v:${hex(n)}:1`, title: "Título bastante largo de ejemplo " + n, kind: "movie", year: "2026", score: "7.1", ids: { tmdb: n },
  poster: `https://image.tmdb.org/t/p/w342/p${n}.jpg`, backdrop: `https://image.tmdb.org/t/p/w780/b${n}.jpg`, ...extra });
const many = (from, n) => Array.from({ length: n }, (_, i) => item(from + i));
const homeJson = (rows = 12) => ({ v: 1, generatedAt: new Date().toISOString(), featured: many(900, 5),
  rows: Array.from({ length: rows }, (_, r) => ({ id: "Fila_" + r, title: "Fila " + r, titleEn: "Row " + r, ref: "shelf:1:Fila " + r, items: many(1000 + 20 * r, 15) })) });
const teleFile = (hours = 0, extra) => ({ v: 1, generatedAt: new Date(Date.now() - hours * 3600e3).toISOString(),
  hero: many(10, 5), novela: item(20),
  paises: ["mexico", "espana", "brasil"].map((id, k) => ({ id, title: id, titleEn: id, items: many(100 + 20 * k, 15) })),
  rows: ["cine", "anime"].map((id, k) => ({ id, title: id, titleEn: id, items: many(300 + 20 * k, 15) })), ...extra });

const store = new Map();
let net, calls;
const base = withConsts({ crypto: { randomBytes: (n) => randomBytes(n).toString("hex") } });
globalThis.kino = {
  ...base,
  log() {},
  storage: { get: (k) => store.get(k) ?? null, set: (k, v) => void store.set(k, v), remove: (k) => void store.delete(k) },
  vault: { get: async () => { if (net.vault) throw Object.assign(new Error(net.vault), { code: net.vault }); return JSON.parse(BLOB); } },
  fetch: async (url) => {
    calls.push(String(url));
    if (net.down) throw new Error("network");
    const file = /tele\.json$/.test(url) ? net.tele : /home\.json$/.test(url) ? net.home : undefined;
    if (file !== undefined) return file ? enc(file) : { status: 404, text: async () => "" };
    const ep = epOf(url);
    return enc(trialRoute(ep, 1) || { returnCode: "0", data: { recommendList: [] } });
  },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
};

const { screen, screenEvent } = await import("../src/screen.js");
const { parseTele, refreshTele, readTele, resetTele } = await import("../src/tele.js");
const { resetSession } = await import("../src/auth.js");
const { _resetConsts } = await import("../src/consts.js");
const { resetArtCache } = await import("../src/artCache.js");
(await import("../src/adultGate.js")).noteAdults({ adultsUnlocked: false });

beforeEach(() => {
  store.clear(); store.set("welcomed", "{}"); store.set("tltv:consts", BLOB); store.set("pin1", "1");
  net = { down: false, tele: null, home: homeJson() }; calls = [];
  resetTele(); resetSession(); _resetConsts(); resetArtCache();
});

const DEVICES = ["phone", "tv"];
const CAPS = ["immersive", "searchHere", "focusDetails", "focusLogo"];
const ROOT = { phone: "teleScroll", tv: "tvHome" };
const draw = (state, device) => screen({ state, route: { name: "main" }, caps: CAPS, insets: { top: 0, bottom: 0 }, device });
const open = async (device, name = "open", state = {}) => ({ ...state, ...(await screenEvent({ name, state, device })).state });
const nodes = (t, out = []) => { if (t && typeof t === "object") { if (typeof t.type === "string") out.push(t); for (const [k, v] of Object.entries(t)) if (k !== "go" && v && typeof v === "object") nodes(v, out); } return out; };
const byKey = (t, k) => nodes(t).find((n) => n.key === k);
const texts = (t) => nodes(t).filter((n) => n.type === "Text");
/** The design is on screen, valid in both languages, with nothing of the plain Home. */
function design(tree, device, what) {
  assert.ok(byKey(tree, ROOT[device]), `${what} ${device}: no design`);
  for (const k of ["genres", "featured", "top10", "picks", "tvRows", "tvBackdrop", "moods"]) assert.equal(byKey(tree, k), undefined, `${what} ${device}: ${k}`);
  for (const lang of ["es", "en"]) assert.deepEqual(checkScreenTree(tree, lang, undefined, { apiVersion: 35 }).dropped, [], `${what} ${device} ${lang}`);
  for (const n of texts(tree)) assert.ok(n.text && n.textEn, `${what} ${device}: ${n.key} ${n.text}`);
  if (tree.every) assert.deepEqual(checkScreenTimers(tree.every).dropped, [], what);
}
const loading = (t) => nodes(t).filter((n) => n.type === "Skeleton");
/** Stores a copy as of `hours` ago (published then, fetched then). */
async function keep(hours = 0, extra) {
  const tele = net.tele;
  net.tele = teleFile(hours, extra);
  assert.equal(await refreshTele(true), true);
  const k = JSON.parse(store.get("tltv:tele"));
  store.set("tltv:tele", JSON.stringify({ ...k, at: Date.now() - hours * 3600e3 }));
  net.tele = tele; calls = []; resetTele();
}

for (const device of DEVICES) {
  test(`${device}: first run before any answer is the loading design, grey blocks with a height`, async () => {
    for (const state of [{}, { welcomed: true }, { ready: true, welcomed: true }]) {
      const tree = await draw(state, device);
      design(tree, device, "loading");
      assert.ok(loading(tree).length >= 4 && loading(tree).every((n) => n.h));
      assert.ok(byKey(tree, device === "tv" ? "tvNav" : "header"));
    }
    assert.deepEqual(calls, []);
  });

  test(`${device}: file 404: the design built from the rows; its first title opens; every row has "see more"`, async () => {
    const st = await open(device);
    const tree = await draw(st, device);
    design(tree, device, "404");
    const row = byKey(tree, device === "tv" ? "tvr-Fila_0-row" : "rrow-Fila_0");
    const cards = nodes(row).filter((n) => n.onTap);
    assert.equal(cards[0].onTap.go.title.id, hex(1000));
    assert.deepEqual(cards.at(-1).onTap.go.browse, { ref: "shelf:1:Fila 0", title: "Fila 0", titleEn: "Row 0" });
    const big = byKey(tree, device === "tv" ? "tvWatch" : "telePages5");
    assert.equal((device === "tv" ? big.onTap : big.children[0].onTap).go.title.id, hex(900));
    assert.equal(st.telePending, false); // already asked, together with home.json
    assert.equal(calls.filter((u) => u.endsWith("tele.json")).length, 2);
    assert.deepEqual(tree.every.event, "liveLoad");
  });

  test(`${device}: no network and no copy: one sentence and Retry, which asks again`, async () => {
    let st = await open(device);
    store.delete("homeSnap");
    net.down = true;
    st = await open(device, "retry", { welcomed: true });
    assert.ok(st.homeError);
    const tree = await draw(st, device);
    design(tree, device, "offline");
    assert.equal(byKey(tree, "retry").onTap.event || byKey(tree, "retry").onTap, "retry");
    assert.equal(texts(byKey(tree, ROOT[device])).filter((n) => n.key === "teleSorry").length, 1);
    assert.deepEqual(tree.every, { ms: 180000, event: "homeRetry" });
    net.down = false; net.tele = teleFile(); calls = [];
    // the slow tick brings it back without a press
    const back = { ...st, ...(await screenEvent({ name: "homeRetry", state: st, device })).state };
    assert.ok(back.home.length && !back.homeError && readTele());
    design(await draw(back, device), device, "back");
  });

  test(`${device}: a refused file: the design from the rows`, async () => {
    net.tele = { v: 2 };
    const tree = await draw(await open(device), device);
    design(tree, device, "refused");
    assert.ok(byKey(tree, device === "tv" ? "tvr-Fila_0-row" : "rrow-Fila_0"));
  });

  test(`${device}: a copy a year old stays, and is drawn even without the catalog`, async () => {
    await keep(24 * 365);
    net.home = null;
    const tree = await draw(await open(device), device);
    design(tree, device, "old copy");
    assert.ok(byKey(tree, device === "tv" ? "tvr-cine-row" : "rrow-cine"));
    store.delete("homeSnap"); net.down = true;
    const offline = await draw(await open(device, "retry", { welcomed: true }), device);
    design(offline, device, "old copy offline");
    assert.ok(byKey(offline, device === "tv" ? "tvr-cine-row" : "rrow-cine"));
  });

  test(`${device}: a file without hero or rows is completed from the rows`, async () => {
    net.tele = teleFile(0, { hero: [], rows: [] });
    const tree = await draw(await open(device), device);
    design(tree, device, "partial");
    assert.ok(byKey(tree, device === "tv" ? "tvr-Fila_0-row" : "rrow-Fila_0"));
    assert.ok(byKey(tree, device === "tv" ? "tvc-mexico-row" : "crow-mexico"));
    const big = byKey(tree, device === "tv" ? "tvShot" : "tv-" + hex(900));
    assert.ok(big && JSON.stringify(big).includes(item(900).title));
  });

  test(`${device}: the view throwing: the design's failure page with Retry`, async () => {
    const st = await open(device);
    const tree = await draw({ ...st, home: [null] }, device);
    design(tree, device, "throws");
    assert.ok(byKey(tree, "retry"));
    assert.deepEqual(tree.every, { ms: 180000, event: "homeRetry" });
  });

  test(`${device}: the fullest page stays at 590 nodes or fewer`, async (t) => {
    store.delete("pin1");
    const live = Array.from({ length: 15 }, (_, i) => ({ id: "ch" + i, ref: "live:ch" + i, title: "Alfa vs Beta", kind: "live", teamA: "Alfa", teamB: "Beta",
      crestA: "https://c/a.png", crestB: "https://c/b.png", league: "Liga X", state: "in", score: "2-1" }));
    for (const file of [null, teleFile(0, { rows: ["a", "b", "c", "d", "e", "f", "g"].map((id, k) => ({ id, title: id, titleEn: id, items: many(500 + 20 * k, 15) })) })]) {
      store.clear(); store.set("welcomed", "{}"); store.set("tltv:consts", BLOB); resetTele();
      net.tele = file;
      const st = await open(device);
      st.home = [{ id: "en-vivo-ahora", title: "En vivo", items: live }, ...st.home];
      const tree = await draw(st, device);
      design(tree, device, "full");
      const n = countNodes(checkScreenTree(tree, "es", undefined, { apiVersion: 35 }).tree);
      t.diagnostic(`${file ? "file" : "rows"}: ${n} nodes`);
      assert.ok(n <= 590, "nodes " + n);
    }
  });
}

test("a published file over 12 h old is accepted without a better copy; an older one never replaces a newer copy", async () => {
  assert.ok(parseTele(teleFile(24 * 30)));
  net.tele = teleFile(13);
  assert.equal(await refreshTele(), true);
  assert.equal(readTele().hero.length, 5);
  assert.equal(calls.filter((u) => u.endsWith("tele.json")).length, 2); // raw is old: the Release is asked too
  net.tele = teleFile(48, { hero: many(50, 5) });
  assert.equal(await refreshTele(true), false);
  assert.equal(readTele().hero[0].id, hex(10));
  net.tele = teleFile(0, { hero: [], rows: [] });
  assert.equal(await refreshTele(true), false); // a partial one does not replace a complete copy
  assert.equal(readTele().rows.length, 2);
});

test("a snapshot open without a copy asks for the file first, before the live row", async () => {
  await open("phone");
  store.delete("tltv:tele"); resetTele(); calls = [];
  const st = await open("phone");
  assert.equal(st.telePending, true);
  assert.equal(calls.filter((u) => u.endsWith("tele.json")).length, 0);
  assert.deepEqual((await draw(st, "phone")).every, { ms: 1500, event: "teleLoad" });
});

test("Retry asks for the file again even with a fresh copy", async () => {
  await keep();
  await open("phone", "retry");
  assert.ok(calls.some((u) => u.endsWith("tele.json")));
});

test("a failed file is asked again after a few minutes with the page open", async () => {
  const st = await open("phone");
  const tree = await draw({ ...st, livePending: false }, "phone");
  assert.deepEqual(tree.every, { ms: 180000, event: "teleLoad" });
  net.tele = teleFile();
  const ans = await screenEvent({ name: "teleLoad", state: st, device: "phone" });
  assert.ok(ans.state.teleAt, "a new state, so Kino redraws");
  assert.equal((await draw({ ...st, livePending: false, ...ans.state }, "phone")).every, undefined);
});

test("TV with nothing but the live agenda: the match is the big picture and takes the focus", async () => {
  const st = { ready: true, welcomed: true, account: {}, home: [{ id: "en-vivo-ahora", title: "En vivo", items: [{ id: "ch1", ref: "live:ch1", title: "A vs B", kind: "live", state: "in" }] }] };
  const tree = await draw(st, "tv");
  design(tree, "tv", "live only");
  assert.equal(byKey(tree, "tvMatch").autofocus, true);
  assert.equal(byKey(tree, "tvShot"), undefined);
});

// ── loadError: the session cannot be had (no network and an expired or missing one) ──
async function offline(device, kept) {
  if (kept) { net.tele = teleFile(); await open(device); }
  resetSession(); net.down = true; calls = [];
  const st = await open(device, "open", { welcomed: true });
  assert.ok(st.loadError && !st.account);
  return st;
}
const sorry = (t) => nodes(t).filter((n) => n.key === "teleSorry").length;

for (const device of DEVICES) {
  test(`${device}: load error with nothing kept: the design with one sentence and Retry`, async () => {
    const tree = await draw(await offline(device, false), device);
    design(tree, device, "load error");
    assert.equal(sorry(tree), 1);
    assert.equal(byKey(tree, "retry").onTap.event || byKey(tree, "retry").onTap, "retry");
    assert.equal(nodes(tree).filter((n) => n.type === "MaterialBanner").length, 0);
    assert.deepEqual(tree.every, { ms: 180000, event: "homeRetry" });
  });

  for (const [what, drop] of [["file and rows", null], ["only the file", "homeSnap"], ["only the rows", "tltv:tele"]]) {
    test(`${device}: load error with ${what} kept: the copy, the notice and Retry`, async () => {
      net.tele = teleFile(); await open(device);
      if (drop) { store.delete(drop); resetTele(); }
      const tree = await draw(await offline(device, false), device);
      design(tree, device, what);
      const row = (k) => byKey(tree, device === "tv" ? `tvr-${k}-row` : `rrow-${k}`);
      assert.ok(row(drop === "tltv:tele" ? "Fila_0" : "cine"), what);
      assert.equal(sorry(tree), 1);
      assert.ok(byKey(tree, "retry"));
      assert.ok(countNodes(checkScreenTree(tree, "es", undefined, { apiVersion: 35 }).tree) <= 590);
    });
  }

  test(`${device}: Retry after a load error asks for the session again and the error is gone`, async () => {
    const st = await offline(device, true);
    net.down = false; calls = [];
    const back = await open(device, "retry", st);
    assert.ok(back.account && !back.loadError);
    assert.ok(calls.some((u) => epOf(u) === "v8/active"), calls.join());
    const tree = await draw(back, device);
    design(tree, device, "back");
    assert.equal(sorry(tree), 0);
  });

  test(`${device}: a load error is tried again by itself with the page open`, async () => {
    const st = await offline(device, false);
    assert.equal(await screenEvent({ name: "homeRetry", state: st, device }), null);
    net.down = false;
    const back = { ...st, ...(await screenEvent({ name: "homeRetry", state: st, device })).state };
    assert.ok(back.account && back.home.length && !back.loadError);
    assert.equal(sorry(await draw(back, device)), 0);
  });
}

// ── constsError a failed network can cause: not_available (no constants), unavailable (relay without bearer), session_expired ──
const { setRelayMode } = await import("../src/relay/mode.js");
const said = (t) => nodes(t).find((n) => n.key === "teleSorry");
const row = (t, device, k) => byKey(t, device === "tv" ? `tvr-${k}-row` : `rrow-${k}`);

for (const device of DEVICES) {
  test(`${device}: first run offline (not_available): the design; the sentence names the internet and Telegram`, async () => {
    store.delete("tltv:consts"); net.down = true; net.vault = "not_available";
    const st = await open(device, "open", { welcomed: true });
    assert.equal(st.constsError, "not_available");
    const tree = await draw(st, device);
    design(tree, device, "not_available");
    assert.match(said(tree).text, /internet.*Telegram/);
    assert.match(said(tree).textEn, /internet.*Telegram/);
    assert.ok(byKey(tree, "retry"));
    assert.equal(tree.every, undefined); // a tick cannot open the vault
    net.down = false; net.vault = null;
    const back = await open(device, "retry", st);
    assert.ok(back.account && !back.constsError);
    assert.equal(said(await draw(back, device)), undefined);
  });

  test(`${device}: relay mode offline (unavailable): the kept copy with the notice; the slow tick clears the error`, async () => {
    net.tele = teleFile(); await open(device);
    resetSession(); setRelayMode(); net.down = true;
    const st = await open(device, "open", { welcomed: true });
    assert.equal(st.constsError, "unavailable");
    const tree = await draw(st, device);
    design(tree, device, "unavailable");
    assert.ok(row(tree, device, "cine") && said(tree) && byKey(tree, "retry"));
    assert.deepEqual(tree.every, { ms: 180000, event: "homeRetry" });
    net.down = false;
    const back = { ...st, ...(await screenEvent({ name: "homeRetry", state: st, device })).state };
    assert.ok(back.account && !back.constsError);
  });

  test(`${device}: catalogue failed with a kept file: the copy with the notice and Retry`, async () => {
    net.tele = teleFile(); await open(device);
    store.delete("homeSnap"); net.home = null; net.down = false;
    const st = { ...(await open(device)), home: null, homeError: "x" };
    const tree = await draw(st, device);
    design(tree, device, "homeError with copy");
    assert.ok(row(tree, device, "cine") && said(tree) && byKey(tree, "retry"));
  });
}

test("menu entries that have nothing to show do not push a second copy of the Home", async () => {
  assert.equal(await screenEvent({ name: "toGenres", state: { account: {}, home: null, homeError: "x" } }), null);
  for (const name of ["toFilter", "toSettings"]) {
    assert.equal(await screenEvent({ name, state: { ready: true, account: null, loadError: "x" } }), null, name);
  }
});

test("a file dated in the future is not kept for good", async () => {
  net.tele = teleFile(-24 * 365);
  assert.equal(await refreshTele(true), true);
  await new Promise((r) => setTimeout(r, 5));
  net.tele = teleFile(0, { hero: many(50, 5) });
  assert.equal(await refreshTele(true), true);
  assert.equal(readTele().hero[0].id, hex(50));
});

// ── every constsError on the first page: the design, with that code's title, sentence and button ──
const { updateKinoView } = await import("../src/relay/kinoGate.js");
const NOT_ACTIVE = ["TeleLatino TV no está activo", "TeleLatino TV is not active"];
const GENERIC = ["No se pudo activar TeleLatino TV. Reintenta.", "Could not activate TeleLatino TV. Retry."];
const CODES = {
  not_member: ["TeleLatino TV solo funciona para miembros del grupo de Kino en Telegram.", "TeleLatino TV only works for members of Kino's Telegram group."],
  not_available: ["No se pudo activar TeleLatino TV. Revisa tu internet y valida tu Telegram en Kino.", "Could not activate TeleLatino TV. Check your internet and validate your Telegram in Kino."],
  region: ["TeleLatino TV no está disponible en tu región.", "TeleLatino TV is not available in your region."],
  session_expired: ["La sesión venció. Pulsa Reintentar para reconectarte.", "The session expired. Tap Retry to reconnect."],
  unavailable: GENERIC,
  something_new: GENERIC,
  update_kino: null,
};
const PERSON_ONLY = ["not_member", "region", "update_kino"];

for (const device of DEVICES) {
  for (const [code, words] of Object.entries(CODES)) {
    for (const kept of [false, true]) {
      test(`${device}: ${code} ${kept ? "with a kept copy" : "with nothing kept"}: the design with its words and button`, async () => {
        if (kept) await keep();
        const st = { ready: true, welcomed: true, account: null, constsError: code };
        const tree = await draw(st, device);
        design(tree, device, code);
        const old = updateKinoView().body.children;
        const [title, sentence] = words ? [NOT_ACTIVE, words] : [1, 2].map((i) => [old[i].text, old[i].textEn]);
        for (const [key, want] of [["teleTitle", title], ["teleSorry", sentence]]) assert.deepEqual([byKey(tree, key).text, byKey(tree, key).textEn], want);
        const button = byKey(tree, "retry");
        if (code === "update_kino") assert.equal(button, undefined);
        else {
          assert.equal(button.onTap.event || button.onTap, "retry");
          if (device === "tv") assert.deepEqual(nodes(tree).filter((n) => n.autofocus).map((n) => n.key), ["retry"]);
        }
        if (kept) assert.ok(row(tree, device, "cine"));
        // the slow retry only where a tick can succeed: not what only the person can solve, and not without constants (the vault needs a press)
        assert.deepEqual(tree.every, PERSON_ONLY.includes(code) ? undefined : { ms: 180000, event: "homeRetry" });
        store.delete("tltv:consts"); _resetConsts();
        assert.equal((await draw(st, device)).every, undefined);
        assert.ok(countNodes(tree) <= 590);
      });
    }
  }
}

test("without a session the menu entries do not push a page of their own", async () => {
  for (const name of ["toFilter", "toSettings", "toAdult"]) {
    assert.equal(await screenEvent({ name, state: { ready: true, account: null, constsError: "not_member" }, adultsUnlocked: true }), null, name);
  }
});

// ── under an error, only what can work is offered ──
const menuOf = (t) => byKey(t, "teleMenu")?.items.map((i) => i.label);
const tabsOf = (t) => byKey(t, "tvNav").children.map((n) => n.key.replace("tvNav-", ""));
const rows = [{ id: "A", title: "Acción", ref: "g:A", items: [item(1)] }];
const account = { email: "a@b.co" };

test("phone menu: only the entries that can work, and no button when none is left", async () => {
  (await import("../src/adultGate.js")).noteAdults({ adultsUnlocked: false });
  const shown = async (state) => {
    const tree = await draw({ ready: true, welcomed: true, ...state }, "phone");
    design(tree, "phone", JSON.stringify(state));
    return [menuOf(tree), !!byKey(tree, "teleMenuBtn")];
  };
  assert.deepEqual(await shown({ account, home: rows }), [["Géneros", "Filtrar", "+18", "Ajustes"], true]);
  assert.deepEqual(await shown({ account, home: null, homeError: "x" }), [["Filtrar", "+18", "Ajustes"], true]);
  for (const error of [{ loadError: "x" }, { constsError: "not_member" }]) {
    assert.deepEqual(await shown({ account: null, home: rows, ...error }), [["Géneros"], true]);
    assert.deepEqual(await shown({ account: null, ...error }), [undefined, false]);
  }
  const bare = await screen({ state: { ready: true, welcomed: true, account: null, loadError: "x" }, route: { name: "main" }, device: "phone" });
  assert.deepEqual(bare.appBar.actions.map((a) => a.icon), ["search"]);
  // the Géneros page it opens has no +18 tile without a session
  const genres = await screen({ state: { ready: true, welcomed: true, account: null, loadError: "x", home: rows }, route: { name: "generos" }, device: "phone" });
  assert.ok(byKey(genres, "genre-A") && !byKey(genres, "genre-adult"));
});

test("TV under a constsError shows only the first page, its bar without what needs a session", async () => {
  for (const code of Object.keys(CODES)) {
    for (const tvSection of [undefined, "peliculas", "series", "anime", "envivo", "explore", "menu", "infantil"]) {
      const tree = await draw({ ready: true, welcomed: true, account: null, constsError: code, home: rows, tvSection }, "tv");
      design(tree, "tv", `${code} ${tvSection}`);
      assert.deepEqual(tabsOf(tree), ["home"], `${code} ${tvSection}`);
    }
  }
});

test("TV without a session (loadError): the menu keeps only Géneros, and goes away with no rows", async () => {
  const st = { ready: true, welcomed: true, account: null, loadError: "x", home: rows };
  const full = ["search", "home", "envivo", "peliculas", "series", "anime", "menu"];
  assert.deepEqual(tabsOf(await draw(st, "tv")), full);
  const menu = await draw({ ...st, tvSection: "menu" }, "tv");
  assert.deepEqual(byKey(menu, "menu").children.filter((n) => n.type === "ListTile").map((n) => n.onTap), ["toGenres"]);
  assert.deepEqual(tabsOf(await draw({ ...st, home: null }, "tv")), full.slice(0, -1));
  for (const gone of [{ tvSection: "menu", home: null }, { tvSection: "explore" }]) design(await draw({ ...st, ...gone }, "tv"), "tv", JSON.stringify(gone));
});
