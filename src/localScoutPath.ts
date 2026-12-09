import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

import { scoutProjectRoot } from "./config.js";

const workspaceId = createHash("sha256").update(scoutProjectRoot).digest("hex").slice(0, 16);

export function localScoutPath(...parts: string[]) {
  return resolve(tmpdir(), `live-music-scout-${workspaceId}`, ...parts);
}
