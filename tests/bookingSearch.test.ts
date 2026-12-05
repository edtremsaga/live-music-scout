import assert from "node:assert/strict";
import test from "node:test";
import { bookingDates, evaluateBookingDate, readBookingCalendars } from "../src/bookingSearch.js";

test("booking dates honor weekdays, exclusions and inclusive date range", () => {
  assert.deepEqual(bookingDates("2027-01-01", "2027-01-13", new Set(["wed", "fri"]), new Set(["2027-01-08"])),
    ["2027-01-01", "2027-01-06", "2027-01-13"]);
});

test("booking leads require supported coverage and nearby weekday bookings", () => {
  const calendar = { venue: "Venue", url: "https://example.com", coverage: "checked" as const,
    dates: ["2027-01-08", "2027-01-22", "2027-07-02"] };
  assert.equal(evaluateBookingDate(calendar, "2027-01-15").rank, 2);
  assert.equal(evaluateBookingDate(calendar, "2027-01-22").reason, "Event listed");
  assert.equal(evaluateBookingDate(calendar, "2027-02-12").rank, 0);
  assert.equal(evaluateBookingDate({ ...calendar, coverage: "limited" }, "2027-01-15").rank, 0);
  assert.equal(evaluateBookingDate({ ...calendar, coverage: "unavailable" }, "2027-01-15").rank, 0);
});

test("booking checks reserve only the listed room, including non-concert and multi-day listings", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(`
    <div role="listitem" class="ec-col-item w-dyn-item">
      <div class="title"><div>Karaoke</div></div>
      <div class="start-date"><div>January 8, 2027</div></div>
      <div class="end-date"><div>January 9, 2027</div></div>
      <div class="venue"><div>The Funhouse</div></div><a href="/shows/karaoke"></a>
    </div>`));
  const calendars = await readBookingCalendars(
    { name: "El Corazon", parser: "elCorazon", url: "https://www.elcorazonseattle.com/calendar" },
    ["El Corazón", "The Funhouse"], new Date("2026-12-05T20:00:00Z"), "America/Los_Angeles"
  );
  assert.deepEqual(calendars.map(({ venue, dates }) => [venue, dates]), [
    ["El Corazón", []], ["The Funhouse", ["2027-01-08", "2027-01-09"]]
  ]);
});
