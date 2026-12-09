import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { localScoutPath } from "../localScoutPath.js";
import type { PreviewReport, ReportRequest } from "./report.js";
type QueueRow = Pick<ReportRequest, "id" | "kind" | "start" | "end"> & {
  email: string;
  requestedAt: string;
  status: "queued" | "ready" | "failed";
  report: string | null;
  delivery: "pending" | "sending" | "sent" | "unconfirmed" | null;
};

// Keep SQLite's database and journal off sync folders such as OneDrive.
const defaultQueuePath = localScoutPath("requests.sqlite");

export function openPreviewQueue(path = process.env.SCOUT_PREVIEW_DB ?? defaultQueuePath) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path, { timeout: 5000 });
  db.exec(`
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, email TEXT NOT NULL, kind TEXT NOT NULL, start TEXT NOT NULL,
      end TEXT NOT NULL, requestedAt TEXT NOT NULL, status TEXT NOT NULL, report TEXT
    );
    CREATE TABLE IF NOT EXISTS preview_claims (
      id TEXT PRIMARY KEY, token TEXT NOT NULL, expiresAt INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS preview_deliveries (
      id TEXT PRIMARY KEY, state TEXT NOT NULL
    );
  `);

  function transaction<T>(write: () => T): T {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = write();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  return {
    close: () => db.close(),
    submit(request: ReportRequest, emailReport = false) {
      // A repeated submission from the same form keeps the original request.
      transaction(() => {
        const inserted = db.prepare(`
          INSERT INTO requests (id, email, kind, start, end, requestedAt, status)
          VALUES (?, ?, ?, ?, ?, ?, 'queued') ON CONFLICT(id) DO NOTHING
        `).run(request.id, request.email, request.kind, request.start, request.end, request.requestedAt);
        if (inserted.changes === 1 && emailReport) {
          db.prepare("INSERT INTO preview_deliveries (id, state) VALUES (?, 'pending')").run(request.id);
        }
      });
      const { status, start, end } = db.prepare(
        "SELECT status, start, end FROM requests WHERE id = ?"
      ).get(request.id) as Pick<QueueRow, "status" | "start" | "end">;
      return { id: request.id, status, start, end };
    },
    read(id: string) {
      const row = db.prepare(
        `SELECT r.status, r.start, r.end, r.report, d.state AS delivery
         FROM requests r LEFT JOIN preview_deliveries d ON d.id = r.id WHERE r.id = ?`
      ).get(id) as Pick<QueueRow, "status" | "start" | "end" | "report" | "delivery"> | undefined;
      if (!row) return undefined;
      return { ...row, report: row.report ? JSON.parse(row.report) as PreviewReport : null };
    },
    async processNext(
      render: (request: ReportRequest) => Promise<PreviewReport>,
      deliver?: (request: ReportRequest, report: PreviewReport) => Promise<void>
    ) {
      // Commit the claim before fetching calendars so other requests can use SQLite.
      // Expired claims can be recovered if the local server stops while fetching.
      const token = randomUUID();
      const now = Date.now();
      const claim = db.prepare(`
        INSERT INTO preview_claims (id, token, expiresAt)
        SELECT r.id, ?, ? FROM requests r
        LEFT JOIN preview_claims c ON c.id = r.id
        LEFT JOIN preview_deliveries d ON d.id = r.id
        WHERE r.status = 'queued' AND (c.id IS NULL OR c.expiresAt <= ?)
        AND (d.id IS NULL OR d.state = 'sending' OR ? = 1)
        ORDER BY r.requestedAt, r.id LIMIT 1
        ON CONFLICT(id) DO UPDATE SET token = excluded.token, expiresAt = excluded.expiresAt
        RETURNING id
      `).get(token, now + 10 * 60 * 1000, now, Number(Boolean(deliver))) as { id: string } | undefined;
      if (!claim) return false;

      const request = db.prepare(
        `SELECT r.id, r.email, r.kind, r.start, r.end, r.requestedAt, r.report, d.state AS delivery
         FROM requests r LEFT JOIN preview_deliveries d ON d.id = r.id WHERE r.id = ?`
      ).get(claim.id) as ReportRequest & Pick<QueueRow, "report" | "delivery">;
      let report: PreviewReport | undefined;
      let deliveryResult: "sent" | "unconfirmed" | undefined;
      try {
        report = request.report ? JSON.parse(request.report) as PreviewReport : await render(request);
      } catch (error) {
        console.error("Preview report generation failed", request.id, error);
      }
      const serialized = report ? JSON.stringify(report) : null;
      const ownsClaim = () => Boolean(db.prepare(
        "SELECT 1 FROM preview_claims WHERE id = ? AND token = ?"
      ).get(request.id, token));
      if (request.delivery === "sending") {
        // SMTP may have accepted the message before a previous worker exited.
        deliveryResult = "unconfirmed";
      } else if (request.delivery === "pending" && report && deliver) {
        const started = transaction(() => {
          if (!ownsClaim()) return false;
          db.prepare("UPDATE requests SET report = ? WHERE id = ?").run(serialized, request.id);
          db.prepare("UPDATE preview_deliveries SET state = 'sending' WHERE id = ?").run(request.id);
          return true;
        });
        if (!started) return true;
        try {
          await deliver(request, report);
          deliveryResult = "sent";
        } catch {
          console.error("Web report email delivery could not be confirmed", request.id);
          deliveryResult = "unconfirmed";
        }
      }
      transaction(() => {
        if (!ownsClaim()) return;
        db.prepare("UPDATE requests SET status = ?, report = ? WHERE id = ?")
          .run(report ? "ready" : "failed", serialized, request.id);
        if (deliveryResult) {
          db.prepare("UPDATE preview_deliveries SET state = ? WHERE id = ?").run(deliveryResult, request.id);
        }
        db.prepare("DELETE FROM preview_claims WHERE id = ? AND token = ?").run(request.id, token);
      });
      return true;
    }
  };
}
