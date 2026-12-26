import { cleanDisplayText } from "./dateUtils.js";
import type { SourceConfig, SourceRunStatus } from "./types.js";

export type ReportCoverage = { sources: SourceConfig[]; statuses: SourceRunStatus[] };

export function coverageLines(coverage: ReportCoverage, period: string): string[] {
  const groups = { listings: [] as string[], empty: [] as string[], limited: [] as string[], unavailable: [] as string[], pending: [] as string[], unchecked: [] as string[] };
  const byName = new Map(coverage.statuses.map((status) => [status.sourceName, status]));
  let checked = 0;
  for (const source of coverage.sources) {
    const name = cleanDisplayText(source.name);
    const status = byName.get(source.name);
    if (source.parserStatus === "todo" || source.parser === "configuredTodo" || status?.fetchStatus === "skipped") {
      groups.pending.push(name);
    } else if (!status) {
      groups.unchecked.push(name);
    } else if (!status.ok || status.fetchStatus === "failed") {
      groups.unavailable.push(`${name}${/timed? ?out|timeout/i.test(status.message) ? " (calendar timed out)" : " (calendar unavailable)"}`);
    } else if (status.fetchStatus === "fetched") {
      checked += 1;
      if (status.parserConfidence === "Low" || (status.uncertainCount ?? 0) > 0
        || (!status.parserConfidence && status.candidateCount === 0)) {
        groups.limited.push(name);
      } else if (status.matchedCount > 0) {
        groups.listings.push(name);
      } else {
        groups.empty.push(name);
      }
    } else {
      groups.unchecked.push(name);
    }
  }
  const lines = [`${checked} of ${coverage.sources.length} calendar sources checked.`];
  const rows: Array<[string, string[]]> = [
    [`With listings ${period}`, groups.listings],
    [`No matching listings ${period}`, groups.empty],
    ["Limited coverage — results may be incomplete", groups.limited],
    ["Unavailable", groups.unavailable],
    ["Automatic coverage pending", groups.pending],
    ["Not checked", groups.unchecked]
  ];
  for (const [label, names] of rows) {
    if (names.length) lines.push(`${label} (${names.length}): ${names.join("; ")}.`);
  }
  return lines;
}
