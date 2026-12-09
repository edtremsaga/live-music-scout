import { countCheckedSources } from "../dailyReportCache.js";
import { runScout } from "../runScout.js";
import { openHostedReports } from "./hostedReports.js";
import { loadLiveListings } from "./liveListings.js";
import { openPreviewQueue } from "./previewQueue.js";
import { renderWeeklyReport, type ReportRequest } from "./report.js";
import { deliverWebReport, isWebEmailEnabled } from "./reportDelivery.js";

let draining: Promise<void> | undefined;

export async function processHostedReport(id: string) {
  const reports = openHostedReports();
  await reports.process(id, (request) => {
    const key = `v1:${request.kind}:${request.start}:${request.end}`;
    const lifetime = request.kind === "today" ? 36 * 60 * 60 : 10 * 60;
    return reports.cached(key, lifetime, () => buildReport(request, true));
  }, deliverWebReport);
}

async function buildReport(request: ReportRequest, hosted = false) {
  const now = new Date(request.requestedAt);
  if (request.kind === "today") {
    const result = await runScout({ now, updateSeen: false, concurrency: 6, fresh: hosted });
    const checked = countCheckedSources(result);
    if (!checked) throw new Error("No venue calendars could be checked.");
    return {
      subject: result.subject,
      text: result.preview,
      html: result.html,
      listingCount: result.finalEmailItemCount,
      coverage: { checked, unavailable: result.sources.length - checked, checkedAt: result.generatedAt.toISOString() }
    };
  }
  const { events, coverage } = await loadLiveListings(now);
  return renderWeeklyReport(request, events, coverage);
}

export function processPreviewReports(): Promise<void> {
  draining ??= drain().finally(() => { draining = undefined; });
  return draining;
}

async function drain() {
  const queue = openPreviewQueue();
  try {
    while (await queue.processNext(buildReport, isWebEmailEnabled() ? deliverWebReport : undefined)) {
      // Continue with any older requests left queued by a previous local run.
    }
  } finally {
    queue.close();
  }
}
