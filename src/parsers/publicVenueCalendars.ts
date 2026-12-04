import { createHash } from "node:crypto";

import { cleanDisplayText, extractTime, getDateKeyWithOffset, getTonightKey, parseMonthDayText, stripHtml } from "../dateUtils.js";
import { fetchPage } from "../fetchPage.js";
import { normalizePublicImageUrl } from "../imageUtils.js";
import type { LiveMusicEvent, ParserContext, SourceParser } from "../types.js";

type CalendarRow = {
  title: string;
  date?: string;
  time?: string;
  url?: string;
  description?: string;
  image?: string;
  genre?: string;
  music?: boolean;
};

type ReadCalendar = (html: string, context: ParserContext) => CalendarRow[];

const NON_CONCERT = /\b(?:trivia|bingo|karaoke|stand[- ]?up|comedy|improv|movie night|film screening|watch party|monday night football|open mic|open jam|private event|closed|workshop|dance (?:class|lesson)|breakfast with santa|cider fest|scotch dinner|author tour|history pub|market)\b/i;
const MUSIC = /\b(?:live music|live (?:band|salsa)|music by|concert|band|trio|quartet|orchestra|jazz|blues|funk|punk|metal|rock|salsa|reggae|folk|singer-songwriter|musician|songwriter|tribute|(?:album|record) release|dueling pianos)\b/i;

function field(html: string, pattern: RegExp): string {
  return stripHtml(html.match(pattern)?.[1] ?? "");
}

function attr(html: string, pattern: RegExp): string | undefined {
  return cleanDisplayText(html.match(pattern)?.[1]) || undefined;
}

function links(html: string, base: string): string | undefined {
  if (!html) return undefined;
  try {
    const url = new URL(html, base);
    return /^https?:$/.test(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function localDate(value: string, context: ParserContext): string | undefined {
  const iso = value.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (iso) return iso;

  const date = parseMonthDayText(value, context.now, context.timezone);
  const today = getTonightKey(context.now, context.timezone);
  if (date && !/\b\d{4}\b/.test(value) && Number(today.slice(5, 7)) - Number(date.slice(5, 7)) >= 6) {
    return `${Number(today.slice(0, 4)) + 1}${date.slice(4)}`;
  }
  return date;
}

function publishedTime(value: string): string | undefined {
  const showTime = explicitShowTime(value);
  return extractTime(showTime ?? value);
}

function explicitShowTime(value: string): string | undefined {
  return value.match(/\b(\d{1,2}(?::\d{2})?\s*[AP]M)\s+show\b/i)?.[1]
    ?? value.match(/\bshow\s*:?\s+(\d{1,2}(?::\d{2})?\s*[AP]M)\b/i)?.[1];
}

function calendarParser(read: ReadCalendar, format: string): SourceParser {
  return (html, context) => {
    const rows = read(html, context);
    const today = getTonightKey(context.now, context.timezone);
    const events = new Map<string, LiveMusicEvent>();

    for (const row of rows) {
      const { title, date, time, description } = row;
      if (!title || !date || date < today || NON_CONCERT.test(title) || /\b(?:cancelled|canceled|postponed)\b/i.test(title)) continue;
      if (!row.music && !MUSIC.test(`${title} ${description ?? ""}`)) continue;

      const url = links(row.url ?? "", context.source.url) ?? context.source.url;
      const id = createHash("sha1")
        .update([context.source.name, title, date, time, url].join("|"))
        .digest("hex")
        .slice(0, 16);
      const imageUrl = normalizePublicImageUrl(row.image, context.source.url);
      events.set(id, {
        id,
        title,
        artist: title,
        date,
        time,
        url,
        venue: context.source.name,
        location: context.source.location ?? "Seattle, WA",
        sourceName: context.source.name,
        genreHints: row.genre ? ["live music", "concert", row.genre] : ["live music", "concert"],
        description,
        imageUrl,
        imageAlt: imageUrl ? title : undefined,
        confidence: time ? "High" : "Medium",
        basis: `Parsed from ${format}`
      });
    }

    return {
      events: [...events.values()],
      candidateCount: rows.length,
      parserConfidence: rows.length ? "Medium" : "Low",
      statusMessage: rows.length
        ? `Read ${format} and kept ${events.size} upcoming music listings`
        : `No recognizable listings in ${format}`
    };
  };
}

export const parseConorByrne = calendarParser((html, context) =>
  Array.from(html.matchAll(/<article\b[^>]*class="card"[^>]*>[\s\S]*?<\/article>/gi), ([card]) => {
    const starts = attr(card, /\bdata-starts="([^"]+)"/i);
    const date = starts && /(?:Z|[+-]\d{2}:\d{2})$/i.test(starts) ? new Date(starts) : undefined;
    const hasStart = date && Number.isFinite(date.valueOf());
    const anchor = card.match(/<h2\b[^>]*>\s*<a\b[^>]*\bhref="(\/events\/[^"\s]+)"[^>]*>([\s\S]*?)<\/a>/i);

    return {
      title: stripHtml(anchor?.[2] ?? ""),
      url: cleanDisplayText(anchor?.[1]),
      date: hasStart ? getTonightKey(date, context.timezone) : undefined,
      time: hasStart ? new Intl.DateTimeFormat("en-US", {
        timeZone: context.timezone, hour: "numeric", minute: "2-digit"
      }).format(date) : undefined,
      image: attr(card, /<img\b[^>]*\bsrc="([^"]+)"/i),
      music: true
    };
  }),
"Conor Byrne Pub’s public calendar cards");

export const parse1928Tap = calendarParser((html) =>
  Array.from(html.matchAll(/<article\b[^>]*class="event-agenda-row\b[^"]*"[^>]*>([\s\S]*?)<\/article>/gi), ([, row]) => ({
    title: field(row, /<h4\b[^>]*>([\s\S]*?)<\/h4>/i),
    date: attr(row, /<time\b[^>]*datetime="([^"]+)"/i),
    time: publishedTime(field(row, /class="event-agenda-time"[^>]*>([^<]*)/i)),
    description: field(row, /class="event-description-text"[^>]*>([\s\S]*?)<\/p>/i),
    image: attr(row, /<img\b[^>]*\bsrc="([^"]+)"/i),
    // The calendar labels pure music listings or uses a cover amount and band bill.
    music: /\bwith\b|\+/i.test(field(row, /<h4\b[^>]*>([\s\S]*?)<\/h4>/i))
  })),
"the 1928 Tap public agenda");

export const parseDarrells = calendarParser((html, context) => {
  const rows = html.split(/<h1\b[^>]*>\s*(?=(?:<(?:b|u|strong)>\s*)*(?:MON|TUE|WED|THU|FRI|SAT|SUN)\s+\d)/i).slice(1);
  return rows.flatMap((row) => {
    const match = field(row, /^([\s\S]*?)<\/h1>/i).match(
      /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+(\d{1,2})\.(\d{1,2})\s*\/\s*([^/]+)/i
    );
    if (!match) return [];
    const [, weekday, month, day, time] = match;
    const today = getTonightKey(context.now, context.timezone);
    const year = Number(today.slice(0, 4)) + Number(today.slice(5, 7) === "12" && Number(month) === 1);
    const date = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    const noon = new Date(`${date}T12:00:00-08:00`);
    if (!Number.isFinite(noon.valueOf())
      || new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: context.timezone }).format(noon).toLowerCase() !== weekday.toLowerCase()) return [];

    const acts = Array.from(row.split(/<\/h1>/i)[1]?.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi) ?? [])
      .map(([, body]) => body.split(/<br\s*\/?>/gi).map(stripHtml).filter(Boolean).join(", "))
      .find(Boolean);
    return [{ title: acts ?? "", date, time: publishedTime(time), music: true }];
  });
}, "Darrell’s public live music calendar");

export const parseClockOut = calendarParser((html, context) =>
  html.split(/<div\s+class="tw-section"[^>]*>/i).slice(1).map((row) => {
    const anchor = row.match(/class="tw-name"[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const performers = field(row, /class="tw-attractions"[^>]*>([\s\S]*?)<\/div>/i);
    const showTime = publishedTime(field(row, /class="tw-event-show-time"[^>]*>([^<]*)/i));
    const doorTime = publishedTime(field(row, /class="tw-event-door-time"[^>]*>([^<]*)/i));
    return {
      title: stripHtml(anchor?.[2] ?? ""),
      url: cleanDisplayText(anchor?.[1]),
      date: localDate(field(row, /class="tw-event-date"[^>]*>([^<]*)/i), context),
      time: showTime ?? (doorTime ? `${doorTime} (doors)` : undefined),
      description: performers || undefined,
      image: attr(row, /<img\b[^>]*\bsrc="([^"]+)"/i),
      music: true
    };
  }),
"Clock-Out Lounge’s public TicketWeb calendar");

export const parseCentralSaloon = calendarParser((html, context) =>
  Array.from(html.matchAll(/<article\b[^>]*class="[^"]*\bmec-event-article\b[^"]*"[^>]*>[\s\S]*?<\/article>/gi), ([row]) => {
    const anchor = row.match(/class="mec-event-title"[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const month = attr(row, /class="[^"]*\bmec-toggle-(\d{6})-/i);
    const day = field(row, /class="mec-start-date-label"[^>]*>([^<]*)/i);
    const date = localDate(day.replace(/^(\d{1,2})\s+([A-Za-z]+)$/, "$2 $1"), context);
    return {
      title: stripHtml(anchor?.[2] ?? ""),
      url: cleanDisplayText(anchor?.[1]),
      date: month && date ? `${month.slice(0, 4)}${date.slice(4)}` : date,
      time: publishedTime(field(row, /class="mec-start-time"[^>]*>([^<]*)/i)),
      image: attr(row, /<img\b[^>]*\bsrc="([^"]+)"/i),
      music: true
    };
  }),
"Central Saloon’s public event cards");

export const parseSubstation = calendarParser((html, context) =>
  Array.from(html.matchAll(/<article\b[^>]*class="event"[^>]*>([\s\S]*?)<\/article>/gi), ([, row]) => ({
    title: field(row, /<h3\b[^>]*>([\s\S]*?)<\/h3>/i),
    date: localDate(attr(row, /<time\b[^>]*datetime="([^"]+)"/i) ?? "", context),
    time: publishedTime(field(row, /<time\b[^>]*>([\s\S]*?)<\/time>/i)),
    url: attr(row, /<a\b[^>]*\bhref="([^"]+)"/i),
    description: field(row, /<p\b[^>]*>([\s\S]*?)<\/p>/i),
    genre: field(row, /class="event-badge"[^>]*>([^<]*)/i),
    image: attr(row, /<img\b[^>]*\bsrc="([^"]+)"/i),
    music: true
  })),
"Substation’s public event cards");

export const parseSquarespaceVenue = calendarParser((html, context) =>
  Array.from(html.matchAll(/<article\b[^>]*class="[^"]*\beventlist-event--upcoming\b[^"]*"[^>]*>([\s\S]*?)<\/article>/gi), ([, row]) => {
    const anchor = row.match(/<h[1-6]\b[^>]*class="eventlist-title"[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const title = stripHtml(anchor?.[2] ?? "");
    const description = field(row, /class="eventlist-excerpt"[^>]*>([\s\S]*?)<\/div>/i);
    return {
      title,
      date: localDate(attr(row, /<time\b[^>]*class="event-date"[^>]*datetime="([^"]+)"/i) ?? "", context),
      time: publishedTime(explicitShowTime(description) ?? field(row, /<time\b[^>]*class="event-time-localized(?:-start)?"[^>]*>([^<]*)/i)),
      url: cleanDisplayText(anchor?.[1]),
      description,
      image: attr(row, /<img\b[^>]*data-src="([^"]+)"/i),
      music: /\s[+&]\s|,|\bwith\b|\blive at\b/i.test(title)
    };
  }),
"the public Squarespace event cards");

export const parsePonoRanch: SourceParser = async (html, context) => {
  const result = await parseSquarespaceVenue(html, context);
  const weekEnd = getDateKeyWithOffset(context.now, 7, context.timezone);
  for (const event of result.events) {
    if (event.time !== "11:59 PM" || event.date > weekEnd || event.url === context.source.url) continue;
    // The event detail can list a show time where the calendar displays 11:59 PM.
    event.time = undefined;
    event.confidence = "Medium";
    try {
      const detail = stripHtml(await fetchPage(event.url));
      const sameHour = detail.match(/\b(\d{1,2})(?::\d{2})?\s*([AP]M)\s+doors\s*\|\s*(\1:\d{2})\s+show\b/i);
      event.time = extractTime(explicitShowTime(detail) ?? (sameHour ? `${sameHour[3]} ${sameHour[2]}` : ""));
    } catch {
      // Keep the listing with no time when the event page is unavailable.
    }
  }
  return result;
};

function readICalendar(ical: string, context: ParserContext, includeUrl = false): CalendarRow[] {
  const unfolded = ical.replace(/\r?\n[ \t]/g, "");
  const text = (value: string | undefined) => cleanDisplayText(
    (value ?? "").replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1")
  );
  return Array.from(unfolded.matchAll(/^BEGIN:VEVENT\r?\n([\s\S]*?)^END:VEVENT/gm)).flatMap(([, row]) => {
    if (/^(?:STATUS:CANCELLED|RRULE:)/mi.test(row)) return [];
    const start = row.match(/^DTSTART(?:;TZID=([^:\r\n]+))?:(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})\d{2}(Z)?\r?$/m);
    if (!start) return [];
    const [, timezone, year, month, day, hour, minute, utc] = start;
    if (!utc && timezone && timezone !== context.timezone) return [];
    const local = new Date(`${year}-${month}-${day}T${hour}:${minute}:00Z`);
    if (!Number.isFinite(local.valueOf())) return [];
    return [{
      title: text(row.match(/^SUMMARY(?:;[^:\r\n]+)?:([^\r\n]*)/m)?.[1]),
      date: utc ? getTonightKey(local, context.timezone) : `${year}-${month}-${day}`,
      time: new Intl.DateTimeFormat("en-US", {
        timeZone: utc ? context.timezone : "UTC", hour: "numeric", minute: "2-digit"
      }).format(local),
      url: includeUrl ? text(row.match(/^URL(?:;[^:\r\n]+)?:([^\r\n]*)/m)?.[1]) : undefined,
      description: text(row.match(/^DESCRIPTION(?:;[^:\r\n]+)?:([^\r\n]*)/m)?.[1])
    }];
  });
}

const parseShanghaiFeed = calendarParser(readICalendar, "the public Shanghai Room iCalendar feed");

export const parseTheLime = calendarParser((ical, context) =>
  readICalendar(ical, context, true)
    .filter((row) => / at The Lime$/i.test(row.title))
    .map((row) => ({
      ...row,
      title: row.title.replace(/ at The Lime$/i, ""),
      url: row.url || "https://seattlelivetonight.com/venues/the-lime-kirkland/",
      description: row.description?.split(/\s+End time not posted\b|\s+From SeattleLiveTonight\b/)[0],
      music: true
    })), "the SeattleLiveTonight iCalendar feed for The Lime");

type RainCityWailVenue = {
  name?: string;
  event?: Array<{
    "@type"?: string;
    name?: string;
    startDate?: string;
    eventStatus?: string;
    description?: string;
    url?: string;
  }>;
};

export const parseBlueMoon = calendarParser((html) => {
  const rows: CalendarRow[] = [];
  for (const [, block] of html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let venue: RainCityWailVenue | null;
    try {
      venue = JSON.parse(block);
    } catch {
      continue;
    }
    if (venue?.name !== "Blue Moon Tavern" || !Array.isArray(venue.event)) continue;

    for (const event of venue.event) {
      if (event?.["@type"] !== "MusicEvent" || typeof event.name !== "string" || typeof event.startDate !== "string") continue;
      if (event.eventStatus && !String(event.eventStatus).endsWith("/EventScheduled")) continue;
      const date = event.startDate.match(/^\d{4}-\d{2}-\d{2}$/)?.[0];
      const title = cleanDisplayText(event.name);
      if (!date || /\b(?:DJsinaDiveBar|open decks)\b/i.test(title)) continue;
      // The venue page places the date and show time in separate description fields.
      const fields = typeof event.description === "string" ? event.description.split(" · ") : [];
      const dateIndex = fields.indexOf(date);
      const time = dateIndex === -1 ? undefined : extractTime(fields[dateIndex + 1] ?? "");
      rows.push({ title, date, time, url: typeof event.url === "string" ? event.url : undefined, music: true });
    }
  }
  return rows;
}, "the Rain City Wail listings for Blue Moon Tavern");

export const parseShanghaiRoom: SourceParser = async (html, context) => {
  const embed = attr(html, /<iframe\b[^>]*\bsrc="(https:\/\/calendar\.google\.com\/calendar\/embed\?[^\"]+)"/i);
  const source = embed ? new URL(embed).searchParams.get("src") : null;
  const calendarId = source?.includes("@") ? source : Buffer.from(source ?? "", "base64url").toString("utf8");
  if (!/^[a-z0-9._+-]+@group\.calendar\.google\.com$/i.test(calendarId)) {
    return { events: [], parserConfidence: "Low", statusMessage: "No public Google Calendar embed found" };
  }
  const feed = await fetchPage(`https://calendar.google.com/calendar/ical/${encodeURIComponent(calendarId)}/public/basic.ics`);
  return parseShanghaiFeed(feed, context);
};

export const parseWixVenue = calendarParser((html, context) =>
  html.split(/(?=<a\b[^>]*data-hook="title")/i).slice(1).map((row) => {
    const anchor = row.match(/^<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const title = stripHtml(anchor?.[2] ?? "");
    const dateLine = field(row, /data-hook="date"[^>]*>([\s\S]*?)<\/div>/i);
    const description = field(row, /data-hook="date"[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<div[^>]*>([^<]+)<\/div>/i);
    return {
      title,
      url: cleanDisplayText(anchor?.[1]),
      date: localDate(dateLine, context),
      time: publishedTime(dateLine),
      description,
      music: /\s\+\s|\bw\/|\bwith\b/i.test(title)
    };
  }),
"the public Wix event cards");

export const parseHaynesHall = calendarParser((html, context) =>
  html.split(/<div\b[^>]*class="[^"]*\btm-panel-card event detailed\b[^"]*"[^>]*>/i).slice(1).map((row) => {
    const anchor = row.match(/class="tm-panel-titlebg"[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>\s*<h3[^>]*>([\s\S]*?)<\/h3>/i);
    const title = stripHtml(anchor?.[2] ?? "");
    return {
      title,
      url: cleanDisplayText(anchor?.[1]),
      date: localDate(field(row, /class="tm-card-content uk-padding-right-remove"[^>]*>[\s\S]*?<h3[^>]*>([\s\S]*?)<\/h3>/i), context),
      time: publishedTime(field(row, /class="uk-panel-time[^"]*"[^>]*>([\s\S]*?)<\/p>/i)),
      music: /\bwith\b|\b80s\b/i.test(title)
    };
  }),
"the McMenamins Haynes’ Hall calendar");

type JsonEvent = {
  "@type"?: string;
  name?: string;
  startDate?: string;
  url?: string;
  description?: string;
  eventStatus?: string;
  image?: string;
};

export const parseAuroraBorealis = calendarParser((html, context) =>
  Array.from(html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi))
    .flatMap(([, script]): JsonEvent[] => {
      try {
        const data: unknown = JSON.parse(script);
        return Array.isArray(data) ? data.filter((item) => item && item["@type"] === "Event") : [];
      } catch {
        return [];
      }
    })
    .filter((event) => !/Cancelled|Postponed/i.test(event.eventStatus ?? ""))
    .map((event) => {
      const description = stripHtml(cleanDisplayText(event.description).replace(/&lt;/g, "<").replace(/&gt;/g, ">"));
      const time = event.startDate ? new Date(event.startDate) : undefined;
      return {
        title: cleanDisplayText(event.name),
        date: localDate(event.startDate ?? "", context),
        time: publishedTime(explicitShowTime(description) ?? description.match(/\blive band:\s*(\d{1,2}(?::\d{2})?\s*[AP]M)\b/i)?.[1] ?? "") ?? (time && Number.isFinite(time.valueOf())
          ? new Intl.DateTimeFormat("en-US", { timeZone: context.timezone, hour: "numeric", minute: "2-digit" }).format(time)
          : undefined),
        url: event.url,
        image: typeof event.image === "string" ? event.image : undefined,
        description
      };
    }),
"Aurora Borealis’s public structured event listings");
