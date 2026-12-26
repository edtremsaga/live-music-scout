import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { extractJazzAlleyCalendarEntries, parseJazzAlleyDateRange, parseJazzAlley } from "../src/parsers/jazzAlley.js";
import { extractKexpListings, parseKexp } from "../src/parsers/kexp.js";
import { parseMarymoor } from "../src/parsers/marymoor.js";
import { parseChateauSteMichelle } from "../src/parsers/chateauSteMichelle.js";
import { extractClimatePledgeCalendarEvents, parseClimatePledge } from "../src/parsers/climatePledge.js";
import type { ParserContext, SourceConfig } from "../src/types.js";

const fixture = (name: string) => readFileSync(`tests/fixtures/coverage/${name}.html`, "utf8");
const source: SourceConfig = { name: "Fixture", url: "https://climatepledgearena.com/events/", parser: "climatePledge", sourceType: "large_venue", location: "Seattle", areaTags: ["Seattle"], musicOnly: true, parserStatus: "live" };
const context: ParserContext = { source, now: new Date("2026-12-26T12:00:00-08:00"), timezone: "America/Los_Angeles" };

test("Jazz Alley recognizes adjacent real cards and the December to January run", async () => {
  const html = fixture("jazz");
  const entries = extractJazzAlleyCalendarEntries(html);
  assert.equal(entries.length, 3);
  assert.equal(entries[0].title, "Kenny G");
  const dates = parseJazzAlleyDateRange(entries[0].dateText, context.now, context.timezone);
  assert.equal(dates[0], "2026-12-26");
  assert.equal(dates.at(-1), "2027-01-03");
  const original = globalThis.fetch;
  const requests: string[] = [];
  globalThis.fetch = async (url) => {
    requests.push(String(url));
    return new Response('<select><option>Sat, Dec 26, 2026 7:30 PM</option></select>');
  };
  try {
    const result = await parseJazzAlley(html, context);
    assert.ok(result.events.some((event) => event.date === "2026-12-26" && event.time === "7:30 PM"));
    assert.equal(requests.length, 2, "does not fetch January 5 detail outside this week");
    assert.ok(result.events.some((event) => event.title === "Pearl Django" && event.date === "2027-01-05"), "retains later listing dates without fetching their details");
    assert.equal(result.uncertainCount, 0);
  } finally { globalThis.fetch = original; }
});

test("KEXP accepts a real Seattle address without // and rolls January into next year", () => {
  const listings = extractKexpListings(fixture("kexp"), context);
  assert.equal(listings.length, 1);
  assert.match(listings[0].title, /MLK Unity Party/);
  assert.equal(listings[0].date, "2027-01-17");
  assert.equal(listings[0].venue, "Clock-Out Lounge");
  assert.match(listings[0].location, /4864 Beacon/);
});

test("KEXP does not advertise unmarked broadcast-only studio sessions", async () => {
  const html = fixture("kexp").replace(/Clock-Out Lounge\s*4864 Beacon Ave South, Seattle, WA/, "KEXP Studio (NW Rooms)");
  assert.equal(extractKexpListings(html, context).length, 0);
  const result = await parseKexp(html, context);
  assert.equal(result.parserConfidence, "High");
  assert.match(result.statusMessage, /broadcast-only/);
  assert.equal((await parseKexp("<html></html>", context)).parserConfidence, "Low");
});

test("seasonal sources distinguish explicit empty calendars from unrecognized pages", () => {
  for (const [parser, name] of [[parseMarymoor, "marymoor"], [parseChateauSteMichelle, "chateau"]] as const) {
    const empty = parser(fixture(name), context);
    assert.equal(empty.events.length, 0);
    assert.equal(empty.parserConfidence, "High");
    assert.equal(empty.uncertainCount, 0);
    assert.match(empty.statusMessage, /explicitly reports no upcoming/);
    const broken = parser("<html>Unavailable</html>", context);
    assert.equal(broken.parserConfidence, "Low");
    assert.equal(broken.uncertainCount, 1);
  }
});

test("Climate Pledge official dated cards include concerts and exclude sports", () => {
  const html = fixture("climate");
  assert.equal(extractClimatePledgeCalendarEvents(html, context).length, 2);
  const result = parseClimatePledge(html, context);
  assert.equal(result.events.length, 1);
  assert.equal(result.events[0].title, "Gracie Abrams");
  assert.equal(result.events[0].date, "2027-01-26");
  assert.equal(result.events[0].time, "8:00 PM");
  assert.match(result.events[0].basis, /official public calendar/);
  assert.equal(result.parserConfidence, "High");
  const sportOnly = html.split('<div data-elementor-type="loop-item"')[1];
  const sports = parseClimatePledge('<div data-elementor-type="loop-item"'+sportOnly, context);
  assert.equal(sports.events.length, 0);
  assert.equal(sports.parserConfidence, "High");
  const partial = parseClimatePledge(html+'<a class="usheru-events-archive__page-link--next">Next</a>', { ...context, detailEndKey: "2027-02-01" });
  assert.equal(partial.uncertainCount, 1);
  assert.match(partial.statusMessage, /later pages/);
  assert.equal(parseClimatePledge("<html>Unknown</html>", context).parserConfidence, "Low");
});
