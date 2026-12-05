import { getTonightKey } from "./dateUtils.js";
import { hasEventStatusIssue } from "./eventStatus.js";
import { fetchPage } from "./fetchPage.js";
import { loadElCorazonCalendar } from "./parsers/elCorazon.js";
import { parsers } from "./parsers/index.js";
import type { ParserContext, SourceConfig } from "./types.js";

const weekdays = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const occupancyReaders = new Set([
  "auroraBorealis", "centralSaloon", "clockOut", "conorByrne", "darrells", "haynesHall",
  "shanghaiRoom", "slims", "squarespaceVenue", "substation", "tap1928", "tractor", "wixVenue", "ponoRanch"
]);

export type BookingCalendar = {
  venue: string;
  url: string;
  dates: string[];
  coverage: "checked" | "limited" | "unavailable";
  note?: string;
};

export function shiftBookingDate(date: string, offset: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + offset);
  return value.toISOString().slice(0, 10);
}

function weekday(date: string): string {
  return weekdays[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

export function bookingDates(start: string, end: string, days: Set<string>, exclude: Set<string>): string[] {
  const dates: string[] = [];
  for (let date = start; date <= end; date = shiftBookingDate(date, 1)) {
    if (days.has(weekday(date)) && !exclude.has(date)) dates.push(date);
  }
  return dates;
}

export function evaluateBookingDate(calendar: BookingCalendar, date: string) {
  if (calendar.dates.includes(date)) return { rank: 0, reason: "Event listed" };
  if (calendar.coverage === "unavailable") return { rank: 0, reason: "Couldn’t check the calendar" };
  if (calendar.coverage === "limited") return { rank: 0, reason: "Calendar coverage is limited" };

  const nearby = calendar.dates.filter((other) =>
    other >= shiftBookingDate(date, -28) && other <= shiftBookingDate(date, 28));
  const sameNight = nearby.filter((other) => weekday(other) === weekday(date));
  if (sameNight.some((other) => other < date) && sameNight.some((other) => other > date)) {
    return { rank: 2, reason: "No show listed between published shows on the same weekday" };
  }

  const withinTwoWeeks = nearby.filter((other) =>
    other >= shiftBookingDate(date, -14) && other <= shiftBookingDate(date, 14));
  if (sameNight.length >= 2 && withinTwoWeeks.some((other) => other < date) && withinTwoWeeks.some((other) => other > date)) {
    return { rank: 1, reason: "No show listed; nearby bookings and other shows on this weekday" };
  }

  return { rank: 0, reason: "Too little published schedule around this date" };
}

export async function readBookingCalendars(
  source: SourceConfig, venues: string[], now: Date, timezone: string
): Promise<BookingCalendar[]> {
  const context: ParserContext = { source, now, timezone, purpose: "booking" };
  const base = { url: source.url, dates: [] };
  if (source.parserStatus === "todo" || !parsers[source.parser]) {
    return venues.map((venue) => ({ ...base, venue, coverage: "unavailable", note: "No active calendar reader" }));
  }

  try {
    if (source.parser === "elCorazon") {
      const { listings, coverage } = await loadElCorazonCalendar(context);
      const today = getTonightKey(now, timezone);
      return venues.map((venue) => {
        const dates = new Set<string>();
        for (const listing of listings) {
          if (listing.venue !== venue || !listing.date || hasEventStatusIssue(listing)) continue;
          const startDate = listing.date < today ? today : listing.date;
          for (let date = startDate; date <= (listing.endDate ?? listing.date); date = shiftBookingDate(date, 1)) {
            dates.add(date);
          }
        }
        return {
          ...base, venue, dates: [...dates].sort(), coverage: coverage === "calendar" ? "checked" : "limited",
          note: coverage === "homepage" ? "Homepage only; full calendar unavailable" : undefined
        };
      });
    }

    const result = await parsers[source.parser](await fetchPage(source.url), context);
    const coverage = /parser TODO/i.test(result.statusMessage) ? "unavailable"
      : occupancyReaders.has(source.parser) ? "checked" : "limited";
    return venues.map((venue) => {
      const events = result.events.filter((event) =>
        (!source.coveredVenues?.length || event.venue === venue) && !hasEventStatusIssue(event));
      return {
        ...base, venue, coverage, dates: [...new Set(events.map((event) => event.date))].sort(),
        note: coverage === "unavailable" ? "Calendar reader could not recognize the public listings"
          : coverage === "limited" ? "Music listings only; occupancy coverage has not been checked" : undefined
      };
    });
  } catch {
    return venues.map((venue) => ({ ...base, venue, coverage: "unavailable", note: "Calendar could not be read" }));
  }
}
