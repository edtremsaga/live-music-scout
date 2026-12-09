import { classifyEvents } from "./classifyEvents.js";
import { getPacificTimezone, isDateInRange } from "./dateUtils.js";
import { fetchPage } from "./fetchPage.js";
import { parsers } from "./parsers/index.js";
import { runElCorazonCalendar } from "./parsers/elCorazon.js";
import type { LiveMusicEvent, SourceConfig, SourceRunStatus } from "./types.js";

type CollectionOptions = {
  now: Date;
  startKey: string;
  endKey: string;
  matchedLabel: string;
  detailEndKey?: string;
  concurrency?: number;
};

async function collectSource(source: SourceConfig, {
  now, startKey, endKey, matchedLabel, detailEndKey
}: CollectionOptions): Promise<{ events: LiveMusicEvent[]; status: SourceRunStatus }> {
  const timezone = getPacificTimezone();
  const parser = parsers[source.parser];

  if (!parser) {
    return { events: [], status: {
      sourceName: source.name,
      parserName: source.parser,
      ok: false,
      fetchStatus: "failed",
      message: `No parser registered for "${source.parser}"`,
      candidateCount: 0,
      matchedCount: 0,
      matchedLabel
    } };
  }

  try {
    const context = { source, now, timezone, detailEndKey };
    const result = source.parser === "elCorazon"
      ? await runElCorazonCalendar(context)
      : await parser(source.parser === "configuredTodo" ? "" : await fetchPage(source.url), context);
    const matchedEvents = result.events.filter((event) => isDateInRange(event.date, startKey, endKey));
    const classifiedMatchedEvents = classifyEvents(matchedEvents);
    const likelyMusicCount = classifiedMatchedEvents.filter((event) => event.classification.isLikelyMusic).length;
    const excludedCount = classifiedMatchedEvents.filter(
      (event) => !event.classification.isLikelyMusic && event.classification.eventType !== "unknown"
    ).length;
    const ambiguousCount = classifiedMatchedEvents.filter(
      (event) => !event.classification.isLikelyMusic && event.classification.eventType === "unknown"
    ).length;

    return { events: matchedEvents, status: {
      sourceName: source.name,
      parserName: source.parser,
      ok: true,
      fetchStatus: source.parser === "configuredTodo" ? "skipped" : "fetched",
      message: result.statusMessage,
      candidateCount: result.candidateCount ?? result.events.length,
      matchedCount: matchedEvents.length,
      matchedLabel,
      parserConfidence: result.parserConfidence,
      uncertainCount: result.uncertainCount ?? 0,
      likelyMusicCount,
      excludedCount,
      ambiguousCount
    } };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { events: [], status: {
      sourceName: source.name,
      parserName: source.parser,
      ok: false,
      fetchStatus: "failed",
      message: `fetch or parse failed: ${message}`,
      candidateCount: 0,
      matchedCount: 0,
      matchedLabel
    } };
  }
}

export async function collectScoutListings(sources: SourceConfig[], options: CollectionOptions) {
  const results: Awaited<ReturnType<typeof collectSource>>[] = [];
  let next = 0;
  async function collect() {
    while (next < sources.length) {
      const index = next++;
      results[index] = await collectSource(sources[index], options);
    }
  }
  await Promise.all(Array.from({ length: Math.min(options.concurrency ?? 1, sources.length) }, collect));
  return { events: results.flatMap((result) => result.events), statuses: results.map((result) => result.status) };
}
