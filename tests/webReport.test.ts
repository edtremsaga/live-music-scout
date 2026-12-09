import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { getDailyReport } from "../src/dailyReportCache.js";
import type { ScoutRunResult } from "../src/runScout.js";
import { parseReportRequest, renderWeeklyReport } from "../src/web/report.js";
import { sampleEvents } from "../src/web/sampleEvents.js";
import type { LiveMusicEvent } from "../src/types.js";

const now = new Date("2026-10-31T07:30:00Z");
const input = { email: "friend@example.com", id: randomUUID() };

test("reports use the Seattle calendar and allow exactly seven days from a future start", () => {
  const daily = parseReportRequest({ ...input, kind: "today", start: "2026-11-06" }, now);
  assert.equal(daily.start, "2026-10-31");
  assert.equal(daily.end, daily.start);

  const weekly = parseReportRequest({ ...input, kind: "week", start: "2026-10-31" }, now);
  assert.equal(weekly.end, "2026-11-06");
  const latest = parseReportRequest({ ...input, kind: "week", start: "2026-11-07" }, now);
  assert.equal(latest.end, "2026-11-13");

  for (const start of ["2026-10-30", "2026-11-08", "2026-11-31", ""]) {
    assert.throws(() => parseReportRequest({ ...input, kind: "week", start }, now), /start date/);
  }
  assert.throws(() => parseReportRequest({ ...input, kind: "today", email: "not an email" }, now), /email/);
});

test("the weekly preview includes music for the full range", () => {
  const events = sampleEvents(now);
  const example = events[0];
  const makeEvent = (date: string, title: string): LiveMusicEvent => ({ ...example, id: title, title, artist: title, date });
  events.push(makeEvent("2026-11-06", "Last Day Music"), makeEvent("2026-11-07", "Outside Range Music"));

  const coverage = { checked: 46, unavailable: 6, checkedAt: now.toISOString() };
  const weekly = renderWeeklyReport(parseReportRequest({ ...input, kind: "week", start: "2026-10-31" }, now), events, coverage);
  assert.match(weekly.html, /Evaluated Shows by Day/);
  assert.match(weekly.html, /Cedar Street Quartet/);
  assert.match(weekly.html, /Last Day Music/);
  assert.match(weekly.html, /46 of 52 sources checked/);
  assert.deepEqual(weekly.coverage, coverage);
  assert.equal(weekly.listingCount, 8);
  assert.doesNotMatch(weekly.html, /Neighborhood Comedy Night|Outside Range Music/);
});

test("simultaneous Today requests and a later repeat all get the same rendered report", async () => {
  const directory = await mkdtemp(join(tmpdir(), "scout-daily-report-"));
  const date = "2026-10-31";
  const result: ScoutRunResult = {
    generatedAt: now, reportKind: "tonight", startKey: date, endKey: date,
    subject: "Scout Today", preview: "Tonight's report", html: "<p>Tonight's report</p>",
    rankedEvents: [], finalEmailItemCount: 0,
    sources: [{ name: "The Royal Room", url: "https://example.com", parser: "royalRoom" }],
    statuses: [{
      sourceName: "The Royal Room", parserName: "royalRoom", ok: true, fetchStatus: "fetched",
      message: "Calendar checked", candidateCount: 0, matchedCount: 0, matchedLabel: "tonight"
    }]
  };
  try {
    const [first, second] = await Promise.all([
      getDailyReport(date, async () => result, directory),
      getDailyReport(date, async () => ({ ...result, preview: "Other report", html: "<p>Other report</p>" }), directory)
    ]);
    assert.deepEqual(first, second);
    const saved = await getDailyReport(date, async () => assert.fail("Already generated"), directory);
    assert.deepEqual(saved, first);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("an asynchronous calendar check leaves SQLite available and claims each request once", {
  skip: Number(process.versions.node.split(".")[0]) < 24
}, async () => {
  const { openPreviewQueue } = await import("../src/web/previewQueue.js");
  const directory = await mkdtemp(join(tmpdir(), "scout-queue-"));
  const database = join(directory, "requests.sqlite");
  const queue = openPreviewQueue(database);
  const client = openPreviewQueue(database);
  try {
    const today = parseReportRequest({ ...input, kind: "today" }, now);
    const week = parseReportRequest({ ...input, id: randomUUID(), kind: "week", start: today.start }, now);
    queue.submit(today);
    const { promise, resolve } = Promise.withResolvers<void>();
    const render = async () => ({ subject: "Scout report", text: "Report", html: "<p>Report</p>", listingCount: 0 });
    const first = queue.processNext(async () => {
      await promise;
      return render();
    });
    try {
      assert.equal(client.read(today.id)?.status, "queued");
      assert.equal(await client.processNext(render), false);
      client.submit(week);
      assert.equal(await client.processNext(render), true);
      assert.equal(client.read(week.id)?.status, "ready");
    } finally {
      resolve();
      await first;
    }
    assert.equal(client.read(today.id)?.status, "ready");
  } finally {
    client.close();
    queue.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test("local email sends only newly submitted email requests and preserves the report on SMTP failure", {
  skip: Number(process.versions.node.split(".")[0]) < 24
}, async () => {
  const { openPreviewQueue } = await import("../src/web/previewQueue.js");
  const queue = openPreviewQueue(":memory:");
  const requests = Array.from({ length: 3 }, (_, index) =>
    parseReportRequest({ ...input, id: randomUUID(), kind: "today" }, new Date(now.getTime() + index * 1000))
  );
  const [preview, email, failure] = requests;
  const report = { subject: "Scout report", text: "Report", html: "<p>Report</p>", listingCount: 0 };
  const render = async () => report;
  const recipients: string[] = [];
  try {
    queue.submit(preview);
    queue.submit(preview, true);
    queue.submit(email, true);
    queue.submit(failure, true);
    assert.equal(await queue.processNext(render), true);
    assert.equal(queue.read(preview.id)?.delivery, null);
    assert.equal(await queue.processNext(render), false);
    assert.equal(await queue.processNext(render, async (request, message) => {
      recipients.push(request.id);
      assert.deepEqual(message, report);
      assert.equal(queue.read(request.id)?.delivery, "sending");
    }), true);
    assert.equal(queue.read(email.id)?.delivery, "sent");
    assert.deepEqual(recipients, [email.id]);
    assert.equal(await queue.processNext(render, async () => { throw new Error("SMTP unavailable"); }), true);
    assert.equal(queue.read(failure.id)?.delivery, "unconfirmed");
    assert.equal(queue.read(failure.id)?.status, "ready");
    assert.deepEqual(queue.read(failure.id)?.report, report);
    assert.equal(await queue.processNext(render), false);
  } finally {
    queue.close();
  }
});
