import { after } from "next/server";
import { openPreviewQueue } from "../../../../src/web/previewQueue.js";
import { processHostedReport, processPreviewReports } from "../../../../src/web/processPreviewReports.js";
import { isHostedReportPreview, openHostedReports } from "../../../../src/web/hostedReports.js";
import { REPORT_ID } from "../../../../src/web/report.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const headers = { "Cache-Control": "no-store" };
  const hosted = isHostedReportPreview();
  if ((process.env.VERCEL === "1" && !hosted) || !REPORT_ID.test(id)) {
    return Response.json({ error: "Report not found." }, { status: 404, headers });
  }
  const queue = hosted ? openHostedReports() : openPreviewQueue();
  try {
    const result = await queue.read(id);
    if (!result) return Response.json({ error: "Report not found." }, { status: 404, headers });
    if (result.status === "queued") after(hosted ? () => processHostedReport(id) : processPreviewReports);

    if (new URL(request.url).searchParams.get("format") === "html") {
      if (!result.report?.html) return new Response("Report preview is unavailable.", { status: 404, headers });
      return new Response(result.report.html, {
        headers: {
          ...headers,
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src https:",
          "Referrer-Policy": "no-referrer"
        }
      });
    }
    return Response.json(result, { headers });
  } finally {
    if ("close" in queue) queue.close();
  }
}
