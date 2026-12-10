import { test } from "node:test";
import assert from "node:assert/strict";
import { createDecipheriv } from "node:crypto";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { makeVaultBlob } from "../scripts/vault-blob.mjs";

const input = { salt: "s", edc005: "e", b64: "b", cookieHeaders: "A: b\r\nC: d", portalCode: "p", o3: { k: Array(64).fill(1), round1: Array(16).fill(2), salt: "0a0b" }, apk: "x.apk", apkVer: "1", spkgVer: "2", device: { id: "d" } };
const decrypt = ({ blob, keyHex }) => {
  const d = createDecipheriv("aes-128-cbc", Buffer.from(keyHex, "hex"), Buffer.from(blob.iv, "hex"));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(blob.data, "base64")), d.final()]).toString("utf8"));
};

test("blob cifra la entrada y sella la clave", () => {
  const r = makeVaultBlob({ input });
  assert.equal(r.blob.v, 1);
  assert.match(r.blob.iv, /^[0-9a-f]{32}$/);
  assert.deepEqual(decrypt(r), input);
  assert.match(r.sealedEntry.seal, /^kino-sealed:v1:/);
  assert.equal(r.sealedEntry.use, "cipher-key");
  assert.equal(r.sealedEntry.encoding, "hex");
});

test("entrada inválida lanza", () => {
  assert.throws(() => makeVaultBlob({ input: { ...input, cookieHeaders: {} } }), /cookieHeaders/);
  assert.throws(() => makeVaultBlob({ input: { ...input, device: [] } }), /device/);
  assert.throws(() => makeVaultBlob({ input: { ...input, salt: undefined } }), /salt/);
  assert.throws(() => makeVaultBlob({ input: { ...input, portalCode: 1 } }), /portalCode/);
  assert.throws(() => makeVaultBlob({ input: { ...input, o3: { ...input.o3, k: [1] } } }), /o3/);
  assert.throws(() => makeVaultBlob({ input: { ...input, o3: { ...input.o3, salt: "zz" } } }), /o3/);
  assert.throws(() => makeVaultBlob({ input: { ...input, device: "x" } }), /device/);
});

test("main escribe blob y manifiesto en tmp", () => {
  const d = mkdtempSync(join(tmpdir(), "vb-"));
  writeFileSync(join(d, "in.json"), JSON.stringify(input));
  writeFileSync(join(d, "m.json"), JSON.stringify({ id: "x", secrets: { other: 1 } }));
  execFileSync(process.execPath, ["scripts/vault-blob.mjs", "--in", join(d, "in.json"), "--manifest", join(d, "m.json"), "--out", join(d, "o.json")]);
  const m = JSON.parse(readFileSync(join(d, "m.json"), "utf8"));
  assert.equal(m.secrets.other, 1);
  assert.match(m.secrets.constKey.seal, /^kino-sealed:v1:/);
  assert.equal(JSON.parse(readFileSync(join(d, "o.json"), "utf8")).v, 1);
});
