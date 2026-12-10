import { test } from "node:test";
import assert from "node:assert/strict";
import { itemRef, episodeRef, catRef, decodeRef } from "../src/refs.js";

test("itemRef round-trip", () => {
  assert.equal(itemRef("C1", "1"), "v:C1:1");
  assert.deepEqual(decodeRef("v:C1:1"), { kind: "item", contentId: "C1", type: "1" });
  assert.deepEqual(decodeRef("v:S9:0"), { kind: "item", contentId: "S9", type: "0" });
});

test("episodeRef round-trip", () => {
  assert.equal(episodeRef("S1", 8, "E8"), "e:S1:8:E8");
  assert.deepEqual(decodeRef("e:S1:8:E8"), { kind: "episode", seriesContentId: "S1", episodeNumber: "8", episodeContentId: "E8" });
  assert.deepEqual(decodeRef("e:S1:8"), { kind: "episode", seriesContentId: "S1", episodeNumber: "8", episodeContentId: "" });
});

test("catRef round-trip (nombre con espacios)", () => {
  assert.equal(catRef("Sci-Fi"), "cat:Sci-Fi");
  assert.deepEqual(decodeRef("cat:Sci-Fi"), { kind: "category", name: "Sci-Fi" });
});

test("decodeRef desconocido no lanza", () => {
  assert.equal(decodeRef("").kind, "unknown");
  assert.equal(decodeRef("basura").kind, "unknown");
});

test("decodeRef desenvuelve el ref del panel (plg1:<id>:<base64 {r}>)", () => {
  // {"id":"cyx_match_7_720p","k":"live","r":"live:cyx_match_7_720p"}
  const wrapped = "plg1:telelatino-tv:eyJpZCI6ImN5eF9tYXRjaF83XzcyMHAiLCJrIjoibGl2ZSIsInIiOiJsaXZlOmN5eF9tYXRjaF83XzcyMHAifQ";
  assert.deepEqual(decodeRef(wrapped), { kind: "live", channelCode: "cyx_match_7_720p" });
});
