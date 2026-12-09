# Live Music Scout

Live Music Scout is a local TypeScript CLI that checks a curated set of Seattle-area venue pages, extracts candidate events for tonight, ranks them against your preferences, and either prints a markdown email preview or sends that same body as a manual email.

For product direction and next-step planning, see [ROADMAP.md](/Users/edwardtremblay/Library/CloudStorage/OneDrive-Personal/vibe coding/live music scout/ROADMAP.md).

This MVP is intentionally narrow:

- local command only
- no scheduler yet
- manual email sending only
- source-specific parsers with graceful fallbacks
- easy to extend venue-by-venue

## Quick start

```bash
npm install
npm run scout
```

## Commands

Preview mode:

```bash
npm run scout
```

Weekly preview mode:

```bash
npm run scout:week
```

Manual email mode:

```bash
npm run scout:email
```

Weekly email mode:

```bash
npm run scout:week:email
```

## What the script does

`npm run scout` will:

1. Load venue sources from `data/sources.json`
2. Load preferences from `data/preferences.json`
3. Load already-seen events from `data/seen-events.json`
4. Fetch each venue page
5. Parse candidate events using source-specific parsers
6. Keep only events that appear to be happening tonight in the Seattle timezone
7. Rank matches against your preferences
8. Print a markdown email preview
9. Persist newly seen event IDs so future runs can avoid obvious duplicates

`npm run scout:email` runs the same pipeline, prints the same preview and parser summary, and then sends the preview as a plain-text email through SMTP.

`npm run scout:week` evaluates shows from today through the next 7 days, prints a weekly preview, and does not send email.

`npm run scout:week:email` generates the same weekly report and sends it through the existing Gmail SMTP setup.

## Current parser coverage

The canonical source inventory lives in `data/sources.json`. Each entry records
whether the source is live or tracked as a parser TODO.

Notable tracked TODO sources include:

- `Tim's Tavern`: tracked, but blocked by Cloudflare in the first-pass fetch path.
- `Easy Street Records`: tracked, but needs a better official source or manual-events fallback.

Remlinger Farms shows are covered through the STG Presents calendar.

`The Crocodile` is live via its official public calendar, with
explicit venue filtering for The Crocodile, Madame Lou's, and music-specific
Here-After listings.

The implemented parser is intentionally conservative. If the date cannot be determined confidently, the event is not promoted to a top recommendation.

## Project structure

```text
src/
  index.ts
  types.ts
  config.ts
  fetchPage.ts
  dateUtils.ts
  rankEvents.ts
  generateEmail.ts
  storage.ts
  parsers/
    index.ts
    stg.ts
    tractor.ts
    sunset.ts
    royalRoom.ts
    jazzAlley.ts
    nectar.ts
    seaMonster.ts
    easyStreet.ts
data/
  sources.json
  preferences.json
  seen-events.json
```

## Notes for extending parsers

- Add source-specific parsing logic in `src/parsers/<source>.ts`
- Return conservative confidence when genre or timing is inferred from weak text
- Prefer skipping uncertain events rather than inventing details
- Keep parser failures isolated so one bad source never breaks the run

## Environment

Preview mode does not require any secrets.

Manual email mode requires a local `.env` or `.env.local` file with:

```bash
EMAIL_PROVIDER=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your_gmail_address@gmail.com
SMTP_PASS=your_google_app_password
EMAIL_FROM=Live Music Scout <your_gmail_address@gmail.com>
EMAIL_TO=your_email@example.com
```

Recommended setup:

1. Copy `.env.example` to `.env.local`
2. Fill in your SMTP settings and sender/recipient addresses
3. Run `npm run scout:email`

If those variables are missing, `npm run scout:email` fails gracefully and tells you exactly which env vars are missing.

## Gmail SMTP setup

For a simple local setup, Gmail SMTP is the recommended option:

- `SMTP_HOST=smtp.gmail.com`
- `SMTP_PORT=465`
- `SMTP_SECURE=true`
- `SMTP_USER=your Gmail address`
- `SMTP_PASS=your Google App Password`

Important:

- Gmail SMTP requires 2-Step Verification on your Google account
- `SMTP_PASS` must be a Google App Password, not your normal Gmail password
- Keep secrets in `.env.local`
- Never commit `.env.local`, `.env`, or any real credentials

### DRVR.8 booking search

```bash
npm run booking:scout -- --days wed,fri --weeks 12 --exclude 2027-01-15
npm run booking:scout:email -- --days wed,fri --weeks 12 --exclude 2027-01-15
npm run booking:scout -- --output ~/Desktop/drvr8-booking-leads.txt
npm run booking:scout -- --start 2027-01-01 --end 2027-01-31 --venue "Central Saloon"
```

The command uses the booking shortlist in `data/booking-venues.json`. By default it
checks Wednesdays and Fridays over the next 90 days in Seattle time. Repeat
`--venue` to check multiple rooms. Run with `--help` to see all options.

A lead is a date with no show listed and enough nearby calendar activity to make
an inquiry worthwhile. The venue can confirm availability. The output shows the
calendar's latest listing and how many selected dates are unverified. Sources
that only supply music listings, or that cannot be read reliably, do not generate
leads. Terminal output is the default. Use `--output PATH` to save a text copy
at a new path, or `--email` to send the report to the configured Live Music
Scout recipient. You can combine the options. `booking:scout:email` is a
shortcut for `booking:scout -- --email`.

### Local website prototype

Use Node.js 24 or later for the web prototype. From this folder, run `npm install`
and start the site:

```bash
npm run scout:web
```

Open [the local prototype](http://127.0.0.1:3000), enter a sample email address,
and select Today or Seven days. The site can finish a request after you close
the page. Reopen the page in the same browser to read the report.

The local website and the standard CLI share one Today report per Seattle
calendar date. The first successful request checks the calendars, ranks shows
using your saved CLI preferences and seen-event history, and saves the rendered
report. Later Today requests reuse that report. Use the verification commands
when you need a fresh source check. The website's Seven days reports use a
short-lived snapshot and show the calendar check time and source coverage.
The preview keeps its queue and generated reports in your Mac's temporary
directory. The default mode displays reports in the browser. To test real
delivery locally with the same SMTP sender used by the CLI, start the site with:

```bash
SCOUT_WEB_EMAIL=live npm run scout:web -- --port 3031
```

Open [the local email test](http://127.0.0.1:3031) and enter the address
configured in `EMAIL_TO`. New requests in this mode send email and still show
the report in the browser. Previously submitted previews stay in preview mode.

### Private Vercel preview

Use Node.js 24 and enable Vercel Authentication for the preview before enabling
report requests. Connect a Neon Postgres database reserved for this preview,
and run `data/hosted-reports.sql` once against that database.

In Vercel's Preview environment, set `DATABASE_URL` to the Neon connection
string, set `SCOUT_HOSTED_PREVIEW=1` and `SCOUT_WEB_EMAIL=live`, and configure the
SMTP variables in `.env.example`. Keep the SMTP password and database URL in
Vercel's environment settings. The preview accepts only the configured
`EMAIL_TO` address. Production requests remain disabled.

Submit one Today and one Seven days request from the protected preview, and
check the recipient inbox for both. The preview stores job status, delivery
status and cached reports in Postgres. If execution stops while sending an email,
polling can recover the report and show delivery as unconfirmed without resending.
