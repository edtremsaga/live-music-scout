import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { bookingDates, evaluateBookingDate, readBookingCalendars, shiftBookingDate } from "./bookingSearch.js";
import type { BookingCalendar } from "./bookingSearch.js";
import { getDataPath, loadSources } from "./config.js";
import { getPacificTimezone, getTonightKey } from "./dateUtils.js";
import { assertEmailEnv, sendEmail } from "./sendEmail.js";
import type { SourceConfig } from "./types.js";

const usage = `DRVR.8 booking search
npm run booking:scout -- --days wed,fri --weeks 12 --exclude 2027-01-15 --venue "Central Saloon"

--days      Comma-separated weekdays (default wed,fri). Use mon,tue,wed,thu,fri,sat,sun.
--weeks     Search this many weeks from the start date (default range is 90 days).
--start     First date to check (YYYY-MM-DD, default today in Seattle).
--end       Last date to check (YYYY-MM-DD, inclusive, alternative to --weeks).
--exclude   Comma-separated dates the band cannot play (YYYY-MM-DD).
--venue     Narrow the shortlist by venue name. Repeat to select several venues.
--email     Send the report to the configured scout email address.
--output    Save the report to a new text file at this path.
--help      Show these options.

A date with no show listed is a lead to ask about. Only the venue can confirm availability.`;

function validateDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.valueOf())
    || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error(`Invalid date "${date}". Use YYYY-MM-DD.`);
  }
  return date;
}

function normalizeName(name: string): string {
  return name.normalize("NFD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "").trim().replace(/^the /, "");
}

async function main() {
  const { values } = parseArgs({
    options: {
      days: { type: "string", default: "wed,fri" },
      weeks: { type: "string" },
      start: { type: "string" },
      end: { type: "string" },
      exclude: { type: "string", default: "" },
      venue: { type: "string", multiple: true, default: [] },
      email: { type: "boolean" },
      output: { type: "string" },
      help: { type: "boolean", short: "h" }
    }
  });

  if (values.help) {
    console.log(usage);
    return;
  }

  const now = new Date();
  const timezone = getPacificTimezone();
  const today = getTonightKey(now, timezone);
  const start = validateDate(values.start ?? today);
  const weeks = values.weeks === undefined ? undefined : Number(values.weeks);
  if (weeks !== undefined && (!Number.isSafeInteger(weeks) || weeks < 1 || weeks > 52 || values.end)) {
    throw new Error("Use --weeks with a whole number from 1 to 52, or specify --end.");
  }
  const end = values.end ? validateDate(values.end) : shiftBookingDate(start, (weeks ? weeks * 7 : 90) - 1);
  if (start < today || start > end || end > shiftBookingDate(start, 365)) {
    throw new Error("Choose an upcoming date range in chronological order and within one year.");
  }

  const days = new Set(values.days.toLowerCase().split(",").map((day) => day.trim()));
  if ([...days].some((day) => !/^(mon|tue|wed|thu|fri|sat|sun)$/.test(day))) {
    throw new Error("Use comma-separated three-letter weekdays, such as wed,fri.");
  }
  const exclude = new Set(values.exclude ? values.exclude.split(",").map((date) => validateDate(date.trim())) : []);
  const dates = bookingDates(start, end, days, exclude);
  if (!dates.length) {
    console.log("No dates match those weekdays and exclusions.");
    return;
  }

  const [sources, shortlist] = await Promise.all([
    loadSources(),
    readFile(getDataPath("data/booking-venues.json"), "utf8").then((text) => JSON.parse(text) as string[])
  ]);
  const selected = values.venue.length ? [...new Set(values.venue.map((query) => {
    const name = normalizeName(query);
    const exact = shortlist.find((venue) => normalizeName(venue) === name);
    if (exact) return exact;
    const matching = shortlist.filter((venue) => name && normalizeName(venue).includes(name));
    if (matching.length === 1) return matching[0];
    if (matching.length > 1) throw new Error(`"${query}" matches several venues: ${matching.join(", ")}`);
    throw new Error(`"${query}" is not in the DRVR.8 booking shortlist.`);
  }))] : shortlist;

  if (values.email) assertEmailEnv();

  const requests = new Map<SourceConfig, string[]>();
  const calendars: BookingCalendar[] = [];
  for (const venue of selected) {
    const source = sources.find((item) => item.coveredVenues?.includes(venue) || item.name === venue);
    if (source) {
      requests.set(source, [...(requests.get(source) ?? []), venue]);
    } else {
      calendars.push({ venue, url: "", dates: [], coverage: "unavailable", note: "No configured calendar source" });
    }
  }

  const queue = [...requests.entries()];
  const workers = Array.from({ length: Math.min(5, queue.length) }, async () => {
    for (let request = queue.shift(); request; request = queue.shift()) {
      const [source, venues] = request;
      calendars.push(...await readBookingCalendars(source, venues, now, timezone));
    }
  });
  await Promise.all(workers);

  const results = calendars.flatMap((calendar) => dates.map((date) => ({
    calendar, date, ...evaluateBookingDate(calendar, date)
  })));
  const leads = results.filter(({ rank }) => rank > 0).sort((a, b) =>
    b.rank - a.rank || a.date.localeCompare(b.date) || a.calendar.venue.localeCompare(b.calendar.venue));
  const lines = [
    `DRVR.8 booking search | ${start} through ${end} | ${[...days].join(", ")} | ${calendars.length} venues`,
    "",
    "Dates worth asking about. Confirm availability with the venue."
  ];
  if (!leads.length) lines.push("No dates had enough published calendar activity to recommend.");
  for (const { calendar, date, rank, reason } of leads) {
    lines.push(`${date} (${new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })}) | ${calendar.venue} | ${rank === 2 ? "Stronger lead" : "Worth asking"} | ${reason}\n  ${calendar.url}`);
  }

  lines.push("", "Calendar coverage");
  for (const calendar of calendars.sort((a, b) => a.venue.localeCompare(b.venue))) {
    const rows = results.filter((item) => item.calendar === calendar);
    const occupied = dates.filter((date) => calendar.dates.includes(date)).length;
    const recommended = rows.filter(({ rank }) => rank > 0).length;
    const lastDate = calendar.dates.at(-1) ?? "none found";
    const counts = `${recommended} leads, ${occupied} with events listed, ${dates.length - occupied - recommended} unverified`;
    lines.push(`${calendar.venue} | ${counts} | Latest listing: ${lastDate}${calendar.note ? ` | ${calendar.note}` : ""}`);
  }

  const report = lines.join("\n");
  console.log(report);
  if (values.output !== undefined) {
    await writeFile(values.output, `${report}\n`, { encoding: "utf8", flag: "wx" });
    console.log(`Report saved to ${values.output}`);
  }
  if (values.email) {
    const messageId = await sendEmail({ subject: `DRVR.8 booking leads | ${start} through ${end}`, text: report });
    console.log(`Email send succeeded. Message id: ${messageId}`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
