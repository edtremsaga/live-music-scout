import { createHash } from "node:crypto";

import { cleanDisplayText, extractTime, getDateKeyWithOffset, getTonightKey, parseMonthDayText, stripHtml } from "../dateUtils.js";
import { fetchPage } from "../fetchPage.js";
import { normalizePublicImageUrl } from "../imageUtils.js";
import { getPublicShowFormat, isNonPublicShow } from "../eventFormat.js";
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
  ticketPriceText?: string;
};

type ReadCalendar = (html: string, context: ParserContext) => CalendarRow[];

const NON_CONCERT = /\b(?:trivia|bingo|karaoke|movie night|film screening|watch party|monday night football|open mic|open jam|closed|breakfast with santa|cider fest|scotch dinner|author tour|history pub|market)\b/i;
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
      if (!title || !date || date < today || /\b(?:cancelled|canceled|postponed)\b/i.test(title)) continue;
      const format = getPublicShowFormat(`${title} ${row.genre ?? ""}`, description);
      if (context.purpose !== "booking" && (
        isNonPublicShow(title) || NON_CONCERT.test(title)
        || (!format && (/\bworkshop\b/i.test(title) || (!row.music && !MUSIC.test(`${title} ${description ?? ""}`))))
      )) continue;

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
        genreHints: format ? [format] : row.genre ? ["live music", "concert", row.genre] : ["live music", "concert"],
        description,
        ticketPriceText: row.ticketPriceText,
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
        ? `Read ${format} and kept ${events.size} upcoming listings`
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

function readCentralSaloonShowTimes(html: string, context: ParserContext): Map<string, string> {
  const showTimes = new Map<string, string>();
  for (const [, block] of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let event: { url?: string; startDate?: string; description?: string } | null;
    try {
      event = JSON.parse(block);
    } catch {
      continue;
    }
    if (typeof event?.url !== "string" || typeof event.startDate !== "string" || typeof event.description !== "string") continue;
    const url = links(event.url, context.source.url);
    const date = localDate(event.startDate, context);
    if (!url || !date) continue;

    const description = stripHtml(event.description);
    const schedule = description.match(/\b(\d{1,2}(?::\d{2})?\s*[AP]M)\s+doors\b[\s|,/–—-]*(\d{1,2}(?::\d{2})?\s*[AP]M)\s+show\b/i)
      ?? description.match(/\bdoors\s*:?\s*(\d{1,2}(?::\d{2})?\s*[AP]M)[\s|,/–—-]+show\s*:?\s*(\d{1,2}(?::\d{2})?\s*[AP]M)\b/i);
    const show = extractTime(schedule?.[2] ?? explicitShowTime(description) ?? "");
    const doors = schedule && extractTime(schedule[1]);
    if (show) showTimes.set(`${url}|${date}`, doors ? `${show} (${doors} doors)` : show);
  }
  return showTimes;
}

export const parseCentralSaloon = calendarParser((html, context) => {
  const showTimes = readCentralSaloonShowTimes(html, context);
  return Array.from(html.matchAll(/<article\b[^>]*class="[^"]*\bmec-event-article\b[^"]*"[^>]*>[\s\S]*?<\/article>/gi), ([row]) => {
    const anchor = row.match(/class="mec-event-title"[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const month = attr(row, /class="[^"]*\bmec-toggle-(\d{6})-/i);
    const day = field(row, /class="mec-start-date-label"[^>]*>([^<]*)/i);
    // A calendar range is one event starting on its first published day, not
    // evidence of a separate performance on every day it spans.
    const rangeStart = day.match(/^(\d{1,2})\s*[-–—]\s*\d{1,2}\s+([A-Za-z]+)$/)
      ?? day.match(/^(\d{1,2})\s+([A-Za-z]+)(?:\s*[-–—].*)?$/);
    const dateText = rangeStart ? `${rangeStart[2]} ${rangeStart[1]}${month ? ` ${month.slice(0, 4)}` : ""}` : day;
    const calendarDate = localDate(dateText, context);
    const date = month && calendarDate ? `${month.slice(0, 4)}${calendarDate.slice(4)}` : calendarDate;
    const url = links(cleanDisplayText(anchor?.[1]), context.source.url);
    return {
      title: stripHtml(anchor?.[2] ?? ""),
      url,
      date,
      time: showTimes.get(`${url}|${date}`) ?? publishedTime(field(row, /class="mec-start-time"[^>]*>([^<]*)/i)),
      image: attr(row, /<img\b[^>]*\bsrc="([^"]+)"/i),
      music: true
    };
  });
}, "Central Saloon’s public event cards");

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

function readSeattleLiveTonight(venueName: string, venuePage: string): ReadCalendar {
  const suffix = ` at ${venueName}`;
  return (ical, context) => readICalendar(ical, context, true)
    .filter((row) => row.title.toLowerCase().endsWith(suffix.toLowerCase()))
    .map((row) => ({
      ...row,
      title: row.title.slice(0, -suffix.length),
      url: row.url || venuePage,
      description: row.description?.split(/\s+End time not posted\b|\s+From SeattleLiveTonight\b/)[0],
      music: true
    }));
}

export const parseTheLime = calendarParser(
  readSeattleLiveTonight("The Lime", "https://seattlelivetonight.com/venues/the-lime-kirkland/"),
  "the SeattleLiveTonight iCalendar feed for The Lime"
);
export const parseOwlAndThistle = calendarParser(
  readSeattleLiveTonight("Owl & Thistle", "https://seattlelivetonight.com/venues/owl-and-thistle/"),
  "the SeattleLiveTonight iCalendar feed for Owl ’N Thistle"
);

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

function readRainCityWail(venueName: string): ReadCalendar {
  return (html) => {
    const rows: CalendarRow[] = [];
    for (const [, block] of html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      let venue: RainCityWailVenue | null;
      try {
        venue = JSON.parse(block);
      } catch {
        continue;
      }
      if (venue?.name !== venueName || !Array.isArray(venue.event)) continue;

      for (const event of venue.event) {
        if (typeof event?.name !== "string" || typeof event.startDate !== "string") continue;
        const music = event["@type"] === "MusicEvent";
        const format = getPublicShowFormat(event.name, event.description);
        if (!music && !format) continue;
        if (event.eventStatus && !String(event.eventStatus).endsWith("/EventScheduled")) continue;
        const date = event.startDate.match(/^\d{4}-\d{2}-\d{2}$/)?.[0];
        const title = cleanDisplayText(event.name);
        if (!date || /\b(?:DJsinaDiveBar|open decks|sound bath)\b/i.test(title)) continue;
        // The venue page places the date and show time in separate description fields.
        const fields = typeof event.description === "string" ? event.description.split(" · ") : [];
        const dateIndex = fields.indexOf(date);
        const time = dateIndex === -1 ? undefined : extractTime(fields[dateIndex + 1] ?? "");
        rows.push({ title, date, time, url: typeof event.url === "string" ? event.url : undefined, genre: format, music });
      }
    }
    return rows;
  };
}

export const parseBlueMoon = calendarParser(readRainCityWail("Blue Moon Tavern"), "the Rain City Wail listings for Blue Moon Tavern");
export const parseVeraProject = calendarParser(readRainCityWail("The Vera Project"), "the Rain City Wail listings for The Vera Project");
export const parseRainCityWail: SourceParser = (html, context) =>
  calendarParser(readRainCityWail(context.source.name), `the Rain City Wail listings for ${context.source.name}`)(html, context);

export const parseEgansBallard = calendarParser((html, context) => {
  const scheduleEnd = getDateKeyWithOffset(context.now, 90, context.timezone);
  return Array.from(html.matchAll(/<dl>\s*<dt>\s*((?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)\s+[^<]+)<\/dt>([\s\S]*?)<\/dl>/gi))
    .flatMap(([, dateLine, shows]) => {
      const date = localDate(dateLine, context);
      if (!date || date > scheduleEnd) return [];

      return Array.from(shows.matchAll(/<dd>([\s\S]*?)<\/dd>/gi), ([, show]) => {
        const headline = cleanDisplayText(show.trimStart().split(/[\r\n<]/)[0]);
        const timedTitle = headline.match(/^(\d{1,2}(?::\d{2})?\s*[AP]M)\s*[-–]\s*(.+)$/i);
        const description = stripHtml(show);
        const cover = description.match(/\(\s*(\$\d+(?:\.\d{2})?\s+cover|no cover)\s*\)/i)?.[1];
        return {
          title: timedTitle?.[2].replace(/,$/, "") ?? "", date, time: extractTime(timedTitle?.[1] ?? ""),
          url: attr(show, /href="(https:\/\/[^"/]*boldtypetickets\.com\/[^"\s]+)"/i),
          description, ticketPriceText: cover?.toLowerCase() === "no cover" ? "Free" : cover, music: true
        };
      });
    });
}, "Egan’s official performance schedule");

export const parseBlackLodge = calendarParser((html, context) =>
  Array.from(html.matchAll(/<article\b[^>]*class="bill-entry"[^>]*>[\s\S]*?<\/article>/gi), ([card]) => {
    const timeTag = card.match(/<time\b[^>]*class="bill-start"[^>]*>/i)?.[0] ?? "";
    const timestamp = attr(timeTag, /\bdatetime="([^"]+)"/i);
    const start = timestamp ? new Date(timestamp) : undefined;
    const validStart = start && /(?:Z|[+-]\d{2}:\d{2})$/i.test(timestamp ?? "") && Number.isFinite(start.valueOf());
    const heading = card.match(/<h4>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    return {
      title: stripHtml(heading?.[2] ?? ""),
      date: validStart ? getTonightKey(start, context.timezone) : undefined,
      time: publishedTime(field(card, /<time\b[^>]*class="bill-start"[^>]*>([^<]*)<\/time>/i)),
      url: attr(card, /href="([^"]+)"[^>]*>\s*Source\s*↗/i) ?? heading?.[1],
      music: true
    };
  }), "the Indie DateBook Black Lodge calendar");

export const parseGallery1412 = calendarParser((html, context) =>
  html.split(/<div\b[^>]*id="post-\d+"/i).slice(1).map((post) => {
    const heading = post.match(/<h2\b[^>]*class="entry-title"[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const parts = stripHtml(heading?.[2] ?? "").match(/^([a-z]+\s+\d{1,2})(?:st|nd|rd|th)?\s*[–—-]\s*(.+)$/i);
    const posted = heading?.[1].match(/\/(\d{4})\/(\d{2})\/\d{2}\//);
    const date = parts && posted ? localDate(`${parts[1]} ${posted[1]}`, context) : undefined;
    const rollsOver = date && posted && Number(posted[2]) - Number(date.slice(5, 7)) > 6;
    const body = field(post, /class="entry entry-content"[^>]*>([\s\S]*?)(?:<!--\s*\.entry|<div class="entry-links")/i);
    const showTime = body.match(/\b(?:music|show)\s+(?:starts\s+)?at\s+(\d{1,2}(?::\d{2})?\s*[AP]M)\b/i)?.[1];
    const datedTime = body.match(/^[a-z]+\s+\d{1,2}(?:st|nd|rd|th)?\s+(\d{1,2}(?::\d{2})?\s*[AP]M)\b/i)?.[1];
    return {
      title: parts?.[2] ?? "", date: rollsOver ? `${Number(date.slice(0, 4)) + 1}${date.slice(4)}` : date,
      time: extractTime(showTime ?? datedTime ?? ""), url: heading?.[1], music: true
    };
  }), "the Gallery 1412 event posts");

const parseZagCalendar = calendarParser((html, context) =>
  html.split(/<h2\b[^>]*>/i).slice(1).map((card) => {
    const heading = field(card, /^([\s\S]*?)<\/h2>/i).match(/^(.+)\s+[–—-]\s+([a-z]+\s+\d{1,2},?\s+\d{4})$/i);
    return {
      title: heading?.[1] ?? "", date: heading ? localDate(heading[2], context) : undefined,
      url: attr(card, /href="([^"]+)"[^>]*>\s*event details\s*<\/a>/i),
      genre: field(card, /<h3\b[^>]*>([^<]*)<\/h3>/i) || undefined, music: true
    };
  }), "the Zen Arts Group season calendar");

export const parseZenArtsGroup: SourceParser = async (html, context) => {
  const result = await parseZagCalendar(html, context);
  const weekEnd = getDateKeyWithOffset(context.now, 7, context.timezone);
  const origin = new URL(context.source.url).origin;
  await Promise.all(result.events.filter((event) => event.date <= weekEnd && event.url !== context.source.url
    && new URL(event.url).origin === origin).map(async (event) => {
    try {
      const details = stripHtml(await fetchPage(event.url));
      event.time = extractTime(details.match(/\b(?:music|show)\s+starts\s*:\s*(\d{1,2}(?::\d{2})?\s*[AP]M)\b/i)?.[1] ?? "");
    } catch {
      // The public season page still supplies the date when the detail page is unavailable.
    }
  }));
  return result;
};

export const parseWamuTheater = calendarParser((html) =>
  html.split(/<div\b[^>]*class="dbc-home-feat-item\s+w-dyn-item"[^>]*>/i).slice(1).map((card) => ({
    title: field(card, /<h2\b[^>]*class="card-feature-headline"[^>]*>([^<]+)<\/h2>/i),
    date: attr(card, /fs-cmssort-field="date, year"[^>]*>(\d{4}-\d{2}-\d{2})</i),
    time: publishedTime(field(card, /class="feature-card-time"[^>]*>([^<]+)</i)),
    url: attr(card, /href="(\/events\/[^"\s]+)"/i),
    image: attr(card, /<img\b[^>]*\bsrc="([^"]+)"/i),
    genre: field(card, /fs-cmsfilter-field="category"[^>]*>([^<]*)/i),
    music: /fs-cmsfilter-field="category"[^>]*>Music</i.test(card)
  })).filter((row) => row.url && (row.music || getPublicShowFormat(`${row.title} ${row.genre}`))), "the official WAMU Theater event calendar");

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
