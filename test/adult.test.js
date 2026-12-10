import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAdultCategories, slimAdultItems, parseAdultSearch } from "../src/adult.js";

test("parseAdultCategories: id/name/poster https (prefiere icon)", () => {
  const out = parseAdultCategories({ columnList: [
    { id: 11, name: "Cat A", posterList: [{ fileUrl: "http://p/s.jpg", fileType: "stage" }, { fileUrl: "http://p/i.jpg", fileType: "icon" }] },
    { id: 12, name: "Cat B", posterList: [{ fileUrl: "http://p/x.jpg", fileType: "poster" }] },
    { id: 13, name: "Cat C" },
  ] });
  assert.deepEqual(out, [
    { id: "11", name: "Cat A", poster: "https://p/i.jpg" },
    { id: "12", name: "Cat B", poster: "https://p/x.jpg" },
    { id: "13", name: "Cat C", poster: "" },
  ]);
  assert.deepEqual(parseAdultCategories(null), []);
});

test("parseAdultSearch: aplana searchItemList[].itemList[]", () => {
  const it = (id) => ({ contentId: id, name: "T" + id, type: "1", posterList: [{ fileUrl: "http://p/" + id + ".jpg", fileType: "icon" }] });
  const out = parseAdultSearch({ searchItemList: [{ itemList: [it("A"), it("B")] }, {}] });
  assert.deepEqual(out.map((i) => i.id), ["A", "B"]);
  assert.ok(out[0].ref);
  assert.equal(out[0].poster, "https://p/A.jpg");
  assert.deepEqual(parseAdultSearch(null), []);
});

test("slimAdultItems: ref/título/póster https", () => {
  const [i] = slimAdultItems([{ contentId: "A1", name: "Peli", type: "1", releaseTime: "2022-01-04",
    posterList: [{ fileUrl: "http://p/a.jpg", fileType: "poster" }, { fileUrl: "http://p/i.jpg", fileType: "icon" }] }]);
  assert.equal(i.id, "A1");
  assert.equal(i.title, "Peli");
  assert.ok(i.ref);
  assert.equal(i.poster, "https://p/i.jpg");
});
