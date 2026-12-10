// Cifra .kino-vault.json como blob para el vault de Kino y sella la clave AES en el manifiesto.
import { createCipheriv, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { normalizeBinding, sealTyped } from "../sdk/seal.mjs";

const FIELDS = { salt: "string", edc005: "string", b64: "string", cookieHeaders: "string", portalCode: "string", apk: "string", apkVer: "string", spkgVer: "string", device: "object", o3: "object" };

export function validateInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("la entrada debe ser un objeto JSON");
  for (const [k, t] of Object.entries(FIELDS)) {
    const v = input[k];
    if (typeof v !== t || v === null || Array.isArray(v)) throw new Error(`campo "${k}" ausente o no es ${t}`);
  }
  const o = input.o3;
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every((x) => Number.isInteger(x));
  if (!nums(o.k, 64) || !nums(o.round1, 16) || !/^([0-9a-f]{2})+$/i.test(o.salt || "")) throw new Error('campo "o3" con forma inválida (k: 64 enteros, round1: 16 enteros, salt: hex)');
}

export function makeVaultBlob({ input, repo = "xuper-plugin/kino-plugin-telelatino" }) {
  validateInput(input);
  const key = randomBytes(16), iv = randomBytes(16);
  const c = createCipheriv("aes-128-cbc", key, iv);
  const data = Buffer.concat([c.update(JSON.stringify(input), "utf8"), c.final()]).toString("base64");
  const keyHex = key.toString("hex");
  const sealedEntry = sealTyped(keyHex, normalizeBinding(repo), "constKey", "hex");
  return { blob: { v: 1, iv: iv.toString("hex"), data }, sealedEntry, keyHex };
}

function main() {
  const a = { in: ".kino-vault.json", manifest: "kino-plugin.json", out: ".kino-vault-blob.json", repo: "xuper-plugin/kino-plugin-telelatino" };
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i += 2) {
    const k = argv[i].replace(/^--/, "");
    if (!(k in a) || argv[i + 1] === undefined) throw new Error(`flag inválido: ${argv[i]}`);
    a[k] = argv[i + 1];
  }
  const { blob, sealedEntry } = makeVaultBlob({ input: JSON.parse(readFileSync(a.in, "utf8")), repo: a.repo });
  const m = JSON.parse(readFileSync(a.manifest, "utf8"));
  m.secrets = { ...m.secrets, constKey: sealedEntry };
  writeFileSync(a.out, JSON.stringify(blob));
  writeFileSync(a.manifest, JSON.stringify(m, null, 2) + "\n");
  console.log(`Blob: ${a.out}\nsecrets.constKey actualizado`);
  console.log(`Recuerda: pega el contenido de ${a.out} en https://secrets.kinoverse.app y vuelve a firmar el manifiesto (node sdk/seal.mjs --sign --repo ${a.repo} --key <clave de autor>). Cada ejecución rota la clave: el blob viejo deja de servir.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
