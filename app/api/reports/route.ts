import { after } from "next/server";
import { getTonightKey } from "../../../src/dateUtils.js";
import { openPreviewQueue } from "../../../src/web/previewQueue.js";
import { processHostedReport, processPreviewReports } from "../../../src/web/processPreviewReports.js";
import { isHostedReportPreview, openHostedReports } from "../../../src/web/hostedReports.js";
import { addCalendarDays, parseReportRequest } from "../../../src/web/report.js";
import { isWebEmailEnabled, isWebEmailRecipient } from "../../../src/web/reportDelivery.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export function GET() {
  const today = getTonightKey(new Date());
  return Response.json({ today, lastStart: addCalendarDays(today, 7), hostedPreview: isHostedReportPreview(), emailDelivery: isWebEmailEnabled() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const hosted = isHostedReportPreview();
  const emailDelivery = isWebEmailEnabled();
  if (process.env.VERCEL === "1" && (!hosted || !emailDelivery)) {
    return Response.json({ error: "Hosted report requests are unavailable in this deployment." }, { status: 503 });
  }
  if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") {
    return Response.json({ error: "Submit the request as JSON." }, { status: 415 });
  }
  let report;
  try {
    report = parseReportRequest(await request.json(), new Date());
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Invalid report request." }, { status: 400 });
  }
  if (emailDelivery) {
    try {
      if (!isWebEmailRecipient(report.email)) {
        return Response.json({ error: "Enter the email address configured for this preview." }, { status: 400 });
      }
    } catch {
      return Response.json({ error: "Email delivery is unavailable. Check the Scout email settings." }, { status: 503 });
    }
  }
  if (hosted) {
    const submitted = await openHostedReports().submit(report);
    if (submitted.status === "queued") after(() => processHostedReport(submitted.id));
    return Response.json(submitted, { status: 202, headers: { "Cache-Control": "no-store" } });
  }
  const queue = openPreviewQueue();
  try {
    const submitted = queue.submit(report, emailDelivery);
    if (submitted.status === "queued") after(processPreviewReports);
    return Response.json(submitted, { status: 202, headers: { "Cache-Control": "no-store" } });
  } finally {
    queue.close();
  }
}
