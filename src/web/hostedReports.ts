import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import type { PreviewReport, ReportRequest } from "./report.js";

type StoredRequest = {
  request: ReportRequest;
  report: PreviewReport | null;
  status: "queued" | "ready" | "failed";
  delivery: "pending" | "sending" | "sent" | "unconfirmed";
};

export function isHostedReportPreview(): boolean {
  return process.env.VERCEL_ENV === "preview"
    && process.env.SCOUT_HOSTED_PREVIEW === "1"
    && Boolean(process.env.DATABASE_URL);
}

export function openHostedReports(sql = neon(process.env.DATABASE_URL!)) {
  async function read(id: string): Promise<StoredRequest | undefined> {
    const [row] = await sql`SELECT request, report, status, delivery FROM scout_requests WHERE id = ${id}`;
    return row as StoredRequest | undefined;
  }

  return {
    async submit(request: ReportRequest) {
      await sql`INSERT INTO scout_requests (id, request)
        VALUES (${request.id}, ${JSON.stringify(request)}::jsonb) ON CONFLICT (id) DO NOTHING`;
      const saved = await read(request.id);
      if (!saved) throw new Error("The report request could not be saved.");
      return { id: request.id, status: saved.status, start: saved.request.start, end: saved.request.end };
    },
    async read(id: string) {
      const saved = await read(id);
      if (!saved) return undefined;
      const { request: { start, end }, status, report, delivery } = saved;
      return { start, end, status, report, delivery };
    },
    async process(
      id: string,
      render: (request: ReportRequest) => Promise<PreviewReport>,
      deliver: (request: ReportRequest, report: PreviewReport) => Promise<void>
    ) {
      const token = randomUUID();
      // The lease outlasts the function's 300-second execution limit.
      const [claimed] = await sql`UPDATE scout_requests
        SET claim = ${token}, claim_until = now() + interval '6 minutes'
        WHERE id = ${id} AND status = 'queued' AND (claim_until IS NULL OR claim_until <= now())
        RETURNING request, delivery`;
      if (!claimed) return;

      if (claimed.delivery === "sending") {
        // A previous invocation could have sent it before recording the result.
        await sql`UPDATE scout_requests SET status = 'ready', delivery = 'unconfirmed',
          claim = NULL, claim_until = NULL WHERE id = ${id} AND claim = ${token}`;
        return;
      }
      const request = claimed.request as ReportRequest;
      let report: PreviewReport;
      try {
        report = await render(request);
      } catch (error) {
        console.error("Hosted report generation failed", id, error instanceof Error ? error.name : "");
        await sql`UPDATE scout_requests SET status = 'failed', claim = NULL, claim_until = NULL
          WHERE id = ${id} AND claim = ${token}`;
        return;
      }

      const [started] = await sql`UPDATE scout_requests
        SET report = ${JSON.stringify(report)}::jsonb, delivery = 'sending'
        WHERE id = ${id} AND claim = ${token} AND claim_until > now() RETURNING id`;
      if (!started) return;
      let delivery = "sent";
      try {
        await deliver(request, report);
      } catch {
        console.error("Hosted report email delivery could not be confirmed", id);
        delivery = "unconfirmed";
      }
      await sql`UPDATE scout_requests SET status = 'ready', delivery = ${delivery},
        claim = NULL, claim_until = NULL WHERE id = ${id} AND claim = ${token}`;
    },
    async cached<T>(key: string, lifetimeSeconds: number, generate: () => Promise<T>): Promise<T> {
      const readCache = async () => {
        const [row] = await sql`SELECT value FROM scout_report_cache
          WHERE key = ${key} AND expires_at > now()`;
        return row?.value as T | undefined;
      };
      const saved = await readCache();
      if (saved !== undefined) return saved;
      const result = await generate();
      const [published] = await sql`INSERT INTO scout_report_cache (key, value, expires_at)
        VALUES (${key}, ${JSON.stringify(result)}::jsonb, now() + ${lifetimeSeconds} * interval '1 second')
        ON CONFLICT (key) DO UPDATE SET value = excluded.value, expires_at = excluded.expires_at
        WHERE scout_report_cache.expires_at <= now() RETURNING value`;
      return published ? published.value as T : (await readCache()) ?? result;
    }
  };
}
