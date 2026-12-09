// E2E de red REAL (no corre en `npm test`; ejecutá: `node test/e2e.mjs`).
// Verifica el flujo completo del plugin contra el portal TeleLatino vivo:
//   search -> resolve -> baja el primer MB del media (espera HTTP 206 + contenedor MP4 'ftyp').
// Usa un shim de kino.fetch sobre el fetch global de node (en Kino real lo provee el runtime).
// Credenciales desde el entorno (no se embeben cuentas): TL_EMAIL / TL_PASSWORD.
import { randomBytes } from "node:crypto";
const EMAIL = process.env.TL_EMAIL || "";
const PASSWORD = process.env.TL_PASSWORD || "";
if (!EMAIL || !PASSWORD) {
  console.log("E2E omitido: exportá TL_EMAIL y TL_PASSWORD para correr el chequeo de red real.");
  process.exit(0); // omitido, no es un fallo (chequeo manual contra el portal vivo)
}
const _store = new Map();
globalThis.kino = {
  // Contrato real de Kino: randomBytes devuelve hex; storage síncrono; config = formulario de Ajustes.
  crypto: { randomBytes: (n) => randomBytes(n).toString("hex") },
  config: { get: (k) => ({ email: EMAIL, password: PASSWORD })[k] },
  storage: {
    get: (k) => (_store.has(k) ? _store.get(k) : null),
    set: (k, v) => void _store.set(k, v),
    remove: (k) => void _store.delete(k),
    keys: () => [..._store.keys()],
  },
  fetch: async (url, opts = {}) => {
    const r = await fetch(url, {
      method: opts.method || "GET",
      headers: opts.headers || {},
      body: opts.body,
      redirect: opts.redirect === "manual" ? "manual" : "follow",
    });
    const headers = {};
    for (const [k, v] of r.headers) headers[k.toLowerCase()] = v;
    delete headers["set-cookie"]; // Kino nunca expone Set-Cookie al plugin
    const text = await r.text();
    return { ok: r.ok, status: r.status, url: r.url, headers, text: async () => text, json: async () => JSON.parse(text) };
  },
  error: (c, d) => Object.assign(new Error(c + ": " + d), { code: c }),
};

const { search, resolve } = await import("../src/plugin.js");

const items = await search({ q: "accion" });
console.log("search ->", items.length, "items;", items.slice(0, 3).map((i) => `${i.title}[${i.kind}]`).join(" | "));
if (!items.length) { console.log("SIN resultados"); process.exit(1); }

for (const it of items.slice(0, 6)) {
  try {
    const st = await resolve(it.ref);
    const r = await fetch(st.url, { headers: { Range: "bytes=0-255" } });
    const buf = new Uint8Array(await r.arrayBuffer());
    const isMp4 = buf.length > 8 && buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70; // 'ftyp'
    const isTs = buf[0] === 0x47;
    console.log(`resolve '${it.title}' -> HTTP ${r.status} ${buf.length}B mime=${st.mime} mp4=${isMp4} ts=${isTs}`);
    if ((r.status === 200 || r.status === 206) && (isMp4 || isTs)) {
      console.log(`\n>>> E2E OK: '${it.title}' reproducible desde el plugin (deviceless)`);
      process.exit(0);
    }
  } catch (e) {
    console.log(`resolve '${it.title}' ERR ${e.code || ""} ${String(e.message || e).slice(0, 100)}`);
  }
}
console.log("\n>>> E2E NO confirmado");
process.exit(2);
