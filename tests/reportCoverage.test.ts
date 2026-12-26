import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { coverageLines } from "../src/reportCoverage.js";
import { generateEmailPreview, generateEmailHtml, generateWeeklyEmailPreview, generateWeeklyEmailHtml } from "../src/generateEmail.js";
import { parsers } from "../src/parsers/index.js";
import type { SourceConfig, SourceRunStatus } from "../src/types.js";

function source(name: string, todo = false): SourceConfig {
  return { name, url: "https://example.com/", parser: todo ? "configuredTodo" : "centralSaloon", parserStatus: todo ? "todo" : "live" };
}
function status(name: string, extra: Partial<SourceRunStatus> = {}): SourceRunStatus {
  return { sourceName: name, parserName: "centralSaloon", ok: true, fetchStatus: "fetched", message: "Calendar read", candidateCount: 3, matchedCount: 0, matchedLabel: "tonight", parserConfidence: "High", ...extra };
}
const coverage = {
  sources: [source("With Show"), source("No Show"), source("Partial"), source("Timed Out"), source("Pending", true), source("Not Run"), source("Unclear <calendar>")],
  // Deliberately reorder statuses so coverage cannot depend on array positions.
  statuses: [status("No Show"), status("With Show", {matchedCount: 1}), status("Partial", {matchedCount: 2, uncertainCount: 1}),
    status("Timed Out", {ok: false, fetchStatus: "failed", message: "Request timed out after 12000ms"}),
    status("Pending", {fetchStatus: "skipped"}), status("Unclear <calendar>", {parserConfidence: "Low", candidateCount: 0})]
};

test("coverage footer accounts for every configured source and keeps failures separate from empty calendars", () => {
  const lines = coverageLines(coverage, "tonight");
  assert.equal(lines[0], "4 of 7 calendar sources checked.");
  assert.ok(lines.includes("With listings tonight (1): With Show."));
  assert.ok(lines.includes("No matching listings tonight (1): No Show."));
  assert.ok(lines.includes("Limited coverage — results may be incomplete (2): Partial; Unclear <calendar>."));
  assert.ok(lines.includes("Unavailable (1): Timed Out (calendar timed out)."));
  assert.ok(lines.includes("Automatic coverage pending (1): Pending."));
  assert.ok(lines.includes("Not checked (1): Not Run."));
});

test("daily and weekly text and HTML reports include readable escaped coverage, even without matching shows", () => {
  const now = new Date("2026-12-26T12:00:00-08:00");
  const options = { coverage, includeEvaluatedShows: false };
  const texts = [generateEmailPreview(now, [], options), generateWeeklyEmailPreview(now, [], "2026-12-26", "2027-01-02", options)];
  const htmls = [generateEmailHtml(now, [], options), generateWeeklyEmailHtml(now, [], "2026-12-26", "2027-01-02", options)];
  for (const output of [...texts, ...htmls]) {
    assert.match(output, /Calendar coverage/);
    assert.match(output, /4 of 7 calendar sources checked/);
    assert.match(output, /No matching listings/);
    assert.match(output, /Timed Out \(calendar timed out\)/);
    assert.match(output, /Automatic coverage pending/);
    assert.match(output, /Not checked/);
  }
  for (const output of htmls) {
    assert.match(output, /Unclear &lt;calendar&gt;/);
    assert.doesNotMatch(output, /Unclear <calendar>/);
  }
  assert.match(texts[0], /No matching listings tonight/);
  assert.match(texts[1], /No matching listings in this date range/);
  assert.doesNotMatch(generateEmailPreview(now, []), /Calendar coverage/);
});

test("Central Saloon real multi-day card is included on its start date with the correct show time", async () => {
  const html = readFileSync("tests/fixtures/coverage/central-range.html", "utf8");
  const result = await parsers.centralSaloon(html, { source: source("The Central Saloon"), now: new Date("2026-12-26T12:00:00-08:00"), timezone: "America/Los_Angeles" });
  assert.equal(result.events.length, 1);
  assert.equal(result.events[0].date, "2026-12-27");
  assert.equal(result.events[0].time, "7:00 PM (6:00 PM doors)");
  assert.match(result.events[0].title, /Brooklyn Del/);
  assert.equal(result.events.some((event) => event.date === "2026-12-26" || event.date === "2026-12-28"), false);
});

test("Central Saloon range dates use the card's year across December and January", async () => {
  const cards = [
    ["year-end", "202612", "31 Dec – 01 Jan", "2026-12-31"],
    ["new-year", "202701", "01 - 02 Jan", "2027-01-01"]
  ];
  for (const [name, month, day, expected] of cards) {
    const html = `<article class="mec-event-article mec-toggle-${month}-123"><h3 class="mec-event-title"><a href="https://example.com/${name}">Example Band</a></h3><span class="mec-start-date-label">${day}</span><span class="mec-start-time">8:00 PM</span></article>`;
    const result = await parsers.centralSaloon(html, { source: source("The Central Saloon"), now: new Date("2026-12-26T12:00:00-08:00"), timezone: "America/Los_Angeles" });
    assert.deepEqual(result.events.map((event) => event.date), [expected]);
  }
});
