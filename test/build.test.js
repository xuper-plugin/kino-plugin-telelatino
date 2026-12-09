import { test } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("npm run build produce plugin.js con exports", () => {
  execSync("npm run build", { cwd: root, stdio: "pipe" });
  const out = join(root, "plugin.js");
  assert.ok(existsSync(out));
  assert.match(readFileSync(out, "utf8"), /export/);
});
