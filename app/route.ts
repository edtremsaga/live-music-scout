import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export function GET() {
  return readFile(resolve("public/scout.html"), "utf8").then((html) =>
    new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } })
  );
}
