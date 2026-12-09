import { setTimeout } from "node:timers/promises";

import { processPreviewReports } from "./processPreviewReports.js";

async function run() {
  const stop = new AbortController();
  process.once("SIGINT", () => stop.abort());
  process.once("SIGTERM", () => stop.abort());
  console.log("Preview worker ready. Reports are saved locally.");
  while (!stop.signal.aborted) {
    await processPreviewReports();
    await setTimeout(500);
  }
}

run().catch((error) => {
  console.error("Preview worker stopped", error);
  process.exitCode = 1;
});
