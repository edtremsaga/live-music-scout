import { classifyEvents } from "../classifyEvents.js";
import { getTonightKey, isDateInRange } from "../dateUtils.js";
import { SCOUT_WEEK_EMAIL_SUBJECT } from "../emailConfig.js";
import { generateWeeklyEmailHtml, generateWeeklyEmailPreview } from "../generateEmail.js";
import { rankEvents } from "../rankEvents.js";
import type { LiveMusicEvent, Preferences } from "../types.js";

export type ReportRequest = {
  id: string;
  email: string;
  kind: "today" | "week";
  start: string;
  end: string;
  requestedAt: string;
};

type Coverage = { checked: number; unavailable: number; checkedAt: string };

export type PreviewReport = {
  subject: string;
  text: string;
  html: string;
  coverage?: Coverage;
  listingCount: number;
};

export const REPORT_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

const sharedPreferences: Preferences = {
  homeBase: "Seattle/Bellevue",
  targetAreas: [],
  preferredGenres: [],
  avoidGenres: [],
  venuePreferences: [],
  avoidSignals: []
};

export function addCalendarDays(date: string, days: number): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

export function parseReportRequest(input: unknown, now: Date): ReportRequest {
  if (!input || typeof input !== "object") throw new Error("Enter an email address and choose a report.");
  const { id, email, kind, start } = input as Record<string, unknown>;
  if (typeof id !== "string" || !REPORT_ID.test(id)) throw new Error("Reload the page and try again.");
  if (typeof email !== "string" || email.trim().length > 254 || !/^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]+$/.test(email.trim())) {
    throw new Error("Enter a valid email address.");
  }

  const today = getTonightKey(now);
  const lastStart = addCalendarDays(today, 7);
  if (kind !== "today" && kind !== "week") throw new Error("Choose Today or Seven days.");
  if (kind === "week" && (typeof start !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(start)
    || !Number.isFinite(Date.parse(`${start}T00:00:00Z`)) || addCalendarDays(start, 0) !== start
    || !isDateInRange(start, today, lastStart))) {
    throw new Error("Choose a start date from today through the next seven days.");
  }
  const startDate = kind === "today" ? today : start as string;
  return {
    id,
    email: email.trim(),
    kind,
    start: startDate,
    end: addCalendarDays(startDate, kind === "week" ? 6 : 0),
    requestedAt: now.toISOString()
  };
}

export function renderWeeklyReport(request: ReportRequest, events: LiveMusicEvent[], coverage?: Coverage): PreviewReport {
  const matched = classifyEvents(events.filter((event) => isDateInRange(event.date, request.start, request.end)));
  const ranked = rankEvents(
    matched.filter((event) => event.classification.isLikelyMusic),
    sharedPreferences,
    new Set()
  );
  const reportDate = new Date(`${request.start}T19:00:00Z`);
  const options = { includeEvaluatedShows: true };
  const report = {
    subject: SCOUT_WEEK_EMAIL_SUBJECT,
    text: generateWeeklyEmailPreview(reportDate, ranked, request.start, request.end, options),
    html: generateWeeklyEmailHtml(reportDate, ranked, request.start, request.end, options)
  };
  const listingCount = ranked.length;
  if (!coverage) return { ...report, listingCount };
  const checkedAt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles", dateStyle: "medium", timeStyle: "short"
  }).format(new Date(coverage.checkedAt));
  const note = `Calendar check ${checkedAt} Seattle time. ${coverage.checked} of ${coverage.checked + coverage.unavailable} sources checked. ${listingCount} listings in this report.`;
  return {
    ...report, coverage, listingCount,
    text: `${report.text}\n\n${note}`,
    html: report.html.replace("</body>", `<p><em>${note}</em></p></body>`)
  };
}
