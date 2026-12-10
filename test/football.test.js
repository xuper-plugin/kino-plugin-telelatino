import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMatch, parseTimeline, parseLineUps, parseStandings } from "../src/football.js";

const games = [
  { gameId: 7, matchName: "UEFA Europa League", gameState: "in", score: "1-4", matchLogo: "http://x/l.png",
    team_a: { teamName: "Hoffenheim", teamAlias: "TSG", teamLogo: "http://x/a.png" }, team_b: { teamName: "Sparta" },
    channelInfoList: [{ channelCode: "cyx_match_7_720p" }] },
];

test("parseMatch encuentra por channelCode, sube a https y devuelve null si no hay", () => {
  const m = parseMatch(games, "cyx_match_7_720p");
  assert.equal(m.gameId, "7");
  assert.equal(m.league, "UEFA Europa League");
  assert.equal(m.score, "1-4");
  assert.equal(m.state, "in");
  assert.equal(m.teamA.logo, "https://x/a.png");
  assert.equal(m.teamB.logo, "");
  assert.equal(parseMatch(games, "otro"), null);
  assert.equal(parseMatch(undefined, "x"), null);
});

test("parseTimeline ordena por minuto y clasifica", () => {
  const t = parseTimeline({
    team_a: { teamEvent: [
      { eventName: "Adam Hlozek Goal", eventTime: "22'", eventType: "1" },
      { eventName: "Z Substitution", eventTime: "70'", eventType: "4" },
    ] },
    team_b: { teamEvent: [
      { eventName: "Koki Machida Yellow Card", eventTime: "9'", eventType: "2" },
      { eventName: "Foo Red Card", eventTime: "45+2'", eventType: "3" },
      { eventName: "Bar Booking", eventTime: "30'" },
    ] },
  });
  assert.deepEqual(t.map((e) => e.kind), ["yellow", "goal", "other", "red", "sub"]);
  assert.deepEqual(t.map((e) => e.team), ["b", "a", "b", "b", "a"]);
  assert.equal(t[1].text, "Adam Hlozek");
  assert.deepEqual(parseTimeline(null), []);
});

test("parseLineUps saca formación, arquero y jugadores", () => {
  const lu = parseLineUps({
    team_a: { squad: "4-3-3", goalkeeper: { name: "Keeper", number: "1" }, playerList: [[{ name: "A", number: 2 }], [{ name: "B", number: "3" }]] },
    team_b: {},
  });
  assert.equal(lu.a.squad, "4-3-3");
  assert.equal(lu.a.goalkeeper.name, "Keeper");
  assert.deepEqual(lu.a.players, [{ name: "A", number: "2" }, { name: "B", number: "3" }]);
  assert.deepEqual(lu.b, { squad: "", goalkeeper: null, players: [] });
});

test("parseStandings devuelve null ante forma desconocida sin lanzar", () => {
  assert.equal(parseStandings(null), null);
  assert.equal(parseStandings({ teamList: "x" }), null);
  assert.equal(parseStandings({ teamList: [{ foo: 1 }] }), null);
  assert.deepEqual(parseStandings({ teamList: [{ teamName: "A" }] }), [{ name: "A" }]);
});
