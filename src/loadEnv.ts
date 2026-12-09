import { config } from "dotenv";
import { getDataPath } from "./config.js";

let didLoadEnv = false;

export function loadEnv(): void {
  if (didLoadEnv) {
    return;
  }

  config({ path: getDataPath(".env"), quiet: true });
  config({ path: getDataPath(".env.local"), override: true, quiet: true });
  didLoadEnv = true;
}
