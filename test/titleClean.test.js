import { test } from "node:test";
import assert from "node:assert/strict";
import { displaySeriesTitle, seasonFromName, collapseSeasons, isGenericEpisodeName } from "../src/titleClean.js";

test("displaySeriesTitle quita la etiqueta de temporada final", () => {
  assert.equal(displaySeriesTitle("Tropa Acción T1"), "Tropa Acción");
  assert.equal(displaySeriesTitle("Lupin Temporada 2"), "Lupin");
  assert.equal(displaySeriesTitle("Amor Latino"), "Amor Latino");
});

test("seasonFromName", () => {
  assert.equal(seasonFromName("Crimen, de Irvine Welsh T2"), 2);
  assert.equal(seasonFromName("Semper Fi"), 1);
});

test("collapseSeasons deja la temporada más baja y no toca películas", () => {
  const its = [
    { title: "Lupin T2", series: true },
    { title: "Peli T2", series: false },
    { title: "Lupin T1", series: true },
    { title: "Otra", series: true },
  ];
  assert.deepEqual(collapseSeasons(its, (x) => x).map((x) => x.title), ["Peli T2", "Lupin T1", "Otra"]);
});

test("isGenericEpisodeName reconoce el nombre de archivo del portal", () => {
  assert.equal(isGenericEpisodeName("Tropa Acción T1_Tropa Acción T1-1"), true);
  assert.equal(isGenericEpisodeName("One Piece T1_8"), true);
  assert.equal(isGenericEpisodeName("El regreso"), false);
});
