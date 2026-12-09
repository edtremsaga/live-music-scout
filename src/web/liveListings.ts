import { collectScoutListings } from "../collectScoutListings.js";
import { loadSources } from "../config.js";
import { getTonightKey } from "../dateUtils.js";
import { addCalendarDays } from "./report.js";

const CACHE_MS = 10 * 60 * 1000;

async function collectSnapshot(now: Date, today: string) {
  const end = addCalendarDays(today, 13);
  const sources = await loadSources();
  const activeSources = sources.filter((source) => source.parserStatus !== "todo");
  const { events, statuses } = await collectScoutListings(activeSources, {
    now, startKey: today, endKey: end, detailEndKey: end, matchedLabel: "in range", concurrency: 6
  });
  const checked = statuses.filter((source) => source.fetchStatus === "fetched").length;
  if (checked === 0) throw new Error("No venue calendars could be checked.");
  return {
    events,
    coverage: {
      checked,
      unavailable: sources.length - checked,
      checkedAt: new Date().toISOString()
    }
  };
}

let snapshot: { day: string; started: number; promise: ReturnType<typeof collectSnapshot> } | undefined;

export function loadLiveListings(now: Date) {
  const day = getTonightKey(now);
  const started = Date.now();
  if (snapshot?.day === day && started - snapshot.started < CACHE_MS) return snapshot.promise;
  const promise = collectSnapshot(now, day).catch((error) => {
    if (snapshot?.promise === promise) snapshot = undefined;
    throw error;
  });
  snapshot = { day, started, promise };
  return promise;
}
