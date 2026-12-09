const byId = (id) => document.getElementById(id);
const form = byId("request");
const start = byId("start");
const range = byId("date-range");
const submit = byId("submit");
const error = byId("form-error");
const status = byId("request-status");
const report = byId("report");
const storageKey = "liveMusicScoutPreviewRequest";
const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC", weekday: "short", month: "short", day: "numeric"
});
let requestId = localStorage.getItem(storageKey);

function dateLabel(date) {
  return dateFormat.format(new Date(`${date}T00:00:00Z`));
}

function updateDateRange() {
  const weekly = new FormData(form).get("kind") === "week";
  byId("week-dates").hidden = !weekly;
  start.required = weekly;
  if (!start.value) {
    range.textContent = "";
    return;
  }
  const end = new Date(`${start.value}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  range.textContent = `${dateLabel(start.value)} through ${dateFormat.format(end)}`;
}

async function loadDates() {
  const response = await fetch("/api/reports");
  if (!response.ok) throw new Error("Unable to load report dates. Reload the page to try again.");
  const { today, lastStart, emailDelivery, hostedPreview } = await response.json();
  byId("delivery-note").textContent = emailDelivery
    ? `${hostedPreview ? "Hosted preview" : "Local email test"} · Enter the address configured in Live Music Scout.`
    : "Local preview · Live venue listings. Reports appear here.";
  submit.textContent = emailDelivery ? "Email my report" : "Generate report";
  byId("today-date").textContent = dateLabel(today);
  start.min = today;
  start.max = lastStart;
  if (!start.value || start.value < today || start.value > lastStart) start.value = today;
  updateDateRange();
  submit.disabled = false;
}

function showStatus(data, id) {
  form.hidden = true;
  status.hidden = false;

  if (data.status === "ready") {
    byId("status-title").textContent = data.delivery === "sent" ? "Email sent" : "Report ready";
    byId("status-detail").textContent = data.delivery === "sent"
      ? "Check your inbox. You can also read the report below."
      : data.delivery === "unconfirmed"
        ? "We couldn’t confirm the email was sent. You can read the report below."
        : "Your report is below.";
    byId("report-title").textContent = data.report?.coverage ? "Report preview" : "Saved sample report";
    const previewUrl = `/api/reports/${encodeURIComponent(id)}?format=html`;
    byId("open-report").href = previewUrl;
    report.hidden = false;
    byId("report-preview").src = previewUrl;
  } else if (data.status === "failed") {
    byId("status-title").textContent = "Report could not be generated";
    byId("status-detail").textContent = "We couldn’t finish the calendar check. You can request another report.";
  } else {
    byId("status-title").textContent = "Request received";
    byId("status-detail").textContent = data.delivery === "sending"
      ? "Your report is ready and we’re sending it by email."
      : "We’re checking venue calendars. You can close this page and come back when the report is ready.";
  }
}

async function checkStatus(id) {
  if (id !== requestId) return;
  try {
    const response = await fetch(`/api/reports/${encodeURIComponent(id)}`);
    if (id !== requestId) return;
    if (response.status === 404) {
      localStorage.removeItem(storageKey);
      requestId = null;
      status.hidden = true;
      form.hidden = false;
      return;
    }
    if (!response.ok) throw new Error("Status unavailable");
    const data = await response.json();
    if (id !== requestId) return;
    showStatus(data, id);
    if (data.status !== "queued") return;
  } catch {
    if (id === requestId) byId("status-detail").textContent = "Checking your request. It will continue in the background.";
  }
  if (id === requestId) setTimeout(() => checkStatus(id), 1000);
}

form.addEventListener("change", updateDateRange);
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submit.disabled = true;
  error.hidden = true;
  const formData = Object.fromEntries(new FormData(form));
  requestId ??= crypto.randomUUID();

  try {
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...formData, id: requestId })
    });
    const data = await response.json();
    if (!response.ok) {
      if (response.status === 400) await loadDates();
      throw new Error(data.error);
    }
    localStorage.setItem(storageKey, data.id);
    showStatus({ status: "queued" });
    void checkStatus(data.id);
  } catch (problem) {
    error.textContent = problem.message || "Couldn’t submit the request. Try again.";
    error.hidden = false;
  } finally {
    submit.disabled = false;
  }
});

byId("another").addEventListener("click", () => {
  requestId = null;
  localStorage.removeItem(storageKey);
  status.hidden = true;
  report.hidden = true;
  form.hidden = false;
  byId("email").focus();
  void loadDates().catch(showLoadError);
});

function showLoadError(problem) {
  error.textContent = problem.message;
  error.hidden = false;
}

void loadDates().catch(showLoadError);
if (requestId) {
  showStatus({ status: "queued" });
  void checkStatus(requestId);
}
