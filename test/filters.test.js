import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSections, parseFacets, slimItems } from "../src/filters.js";

test("parseSections: solo las 4 filtrables, en orden; excluye Live/Match", () => {
  const data = { childColumnList: [3721, 77019, 71841, 3725, 3724, 3723, 999].map((id) => ({ id, name: "x" + id })) };
  assert.deepEqual(parseSections(data).map((s) => s.id), [3723, 3724, 3725, 71841]);
  assert.deepEqual(parseSections({}), []);
});

test("parseFacets: géneros, países, años y audio {key,value}", () => {
  const f = parseFacets({ tags: ["Action", "Drama", ""], originalCountry: ["US"], year: ["2026", 2025], audio: [{ key: "spa", value: "Spanish" }, { value: "x" }] });
  assert.deepEqual(f, { genres: ["Action", "Drama"], countries: ["US"], years: ["2026", "2025"], audios: [{ key: "spa", value: "Spanish" }] });
  assert.deepEqual(parseFacets(null), { genres: [], countries: [], years: [], audios: [] });
});

test("slimItems: póster vertical (icon), https y serie por programType", () => {
  const [m, s] = slimItems([
    { contentId: 11, name: "Peli", programType: "movie", releaseTime: "2026-10-21", posterList: [{ fileUrl: "http://p/s.jpg", fileType: "stage" }, { fileUrl: "http://p/i.jpg", fileType: "icon" }] },
    { contentId: 12, name: "Serie", programType: "series", posterList: [] }, { name: "sin id" }]);
  assert.equal(m.poster, "https://p/i.jpg");
  assert.equal(m.year, "2026");
  assert.equal(m.kind, "movie");
  assert.equal(s.kind, "series");
  assert.notEqual(m.ref, s.ref);
});
