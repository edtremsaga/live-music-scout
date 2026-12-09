import { randomUUID } from "node:crypto";
import { link, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { localScoutPath } from "./localScoutPath.js";
import type { ScoutRunResult } from "./runScout.js";

export function countCheckedSources({ sources, statuses }: ScoutRunResult): number {
  return statuses.filter((status, index) => status.fetchStatus === "fetched" && sources[index]?.parserStatus !== "todo").length;
}

async function readReport(path: string): Promise<ScoutRunResult | undefined> {
  try {
    const saved = JSON.parse(await readFile(path, "utf8")) as ScoutRunResult;
    return { ...saved, generatedAt: new Date(saved.generatedAt) };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

export async function getDailyReport(
  date: string,
  generate: () => Promise<ScoutRunResult>,
  directory = localScoutPath("daily-reports-v1")
): Promise<ScoutRunResult> {
  const path = join(directory, `${date}.json`);
  const saved = await readReport(path);
  if (saved) return saved;

  const report = await generate();
  if (!countCheckedSources(report)) return (await readReport(path)) ?? report;

  await mkdir(directory, { recursive: true, mode: 0o700 });
  const pending = join(directory, `${date}-${randomUUID()}.tmp`);
  await writeFile(pending, JSON.stringify(report), { mode: 0o600, flag: "wx" });
  try {
    // Publish a complete report once. A simultaneous request reuses the winner.
    await link(pending, path);
    return report;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    return (await readReport(path)) ?? report;
  } finally {
    await unlink(pending);
  }
}
