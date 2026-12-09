import { assertEmailEnv, sendEmail } from "../sendEmail.js";
import type { PreviewReport, ReportRequest } from "./report.js";
import { isHostedReportPreview } from "./hostedReports.js";

export function isWebEmailEnabled(): boolean {
  return process.env.SCOUT_WEB_EMAIL === "live"
    && (process.env.VERCEL !== "1" || isHostedReportPreview());
}

export function isWebEmailRecipient(email: string): boolean {
  return email.trim().toLowerCase() === assertEmailEnv().emailTo.trim().toLowerCase();
}

export async function deliverWebReport(request: ReportRequest, report: PreviewReport): Promise<void> {
  if (!isWebEmailEnabled() || !isWebEmailRecipient(request.email)) {
    throw new Error("Web email delivery is unavailable for this recipient.");
  }
  await sendEmail({ subject: report.subject, text: report.text, html: report.html, to: request.email });
}
