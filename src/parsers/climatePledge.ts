import { createHash } from "node:crypto";

import { cleanDisplayText, extractTime, getTonightKey, normalizeWhitespace, parseMonthDayText, stripHtml } from "../dateUtils.js";
import { getPublicShowFormat, isNonPublicShow } from "../eventFormat.js";
import { normalizePublicImageUrl } from "../imageUtils.js";
import type { LiveMusicEvent, ParserContext, ParserResult } from "../types.js";

const CLIMATE_PLEDGE_LOCATION = "334 1st Ave N, Seattle, WA 98109";

type TicketmasterJsonLdEvent = {
  "@type"?: string | string[];
  url?: string;
  name?: string;
  description?: string;
  image?: string | string[];
  startDate?: string;
  eventStatus?: string;
  location?: {
    name?: string;
  };
};

function makeId(input: string): string {
  return createHash("sha1").update(input).digest("hex").slice(0, 16);
}

function getEventTypes(event: TicketmasterJsonLdEvent): string[] {
  const value = event["@type"];
  return Array.isArray(value) ? value : value ? [value] : [];
}

function isMusicEvent(event: TicketmasterJsonLdEvent): boolean {
  return getEventTypes(event).includes("MusicEvent");
}

function isClimatePledgeEvent(event: TicketmasterJsonLdEvent): boolean {
  return cleanDisplayText(event.location?.name).toLowerCase() === "climate pledge arena";
}

function isAddOnOrPass(event: TicketmasterJsonLdEvent): boolean {
  const blob = `${event.name ?? ""} ${event.description ?? ""} ${event.url ?? ""}`.toLowerCase();
  const blockedSignals = [
    /\badd-?on\b/,
    /\bvip upgrade\b/,
    /\bevent ticket sold separately\b/,
    /\bparking\b/,
    /\bsuites?\b/,
    /\bpasses?\b/,
    /\bpre-?show\b/,
    /\bstargazer\b/,
    /\barena tour\b/,
    /\ball access\b/
  ];

  return blockedSignals.some((signal) => signal.test(blob));
}

function parseDate(value: string | undefined): string | undefined {
  const match = value?.match(/^(\d{4}-\d{2}-\d{2})/);
  return match?.[1];
}

function parseTime(value: string | undefined): string | undefined {
  const match = value?.match(/T(\d{2}):(\d{2})/);
  if (!match) {
    return undefined;
  }

  const hour24 = Number(match[1]);
  const hour12 = hour24 % 12 || 12;
  const suffix = hour24 >= 12 ? "PM" : "AM";
  return `${hour12}:${match[2]} ${suffix}`;
}

function collectGenreHints(event: TicketmasterJsonLdEvent, context: ParserContext): string[] {
  const blob = `${event.name ?? ""} ${event.description ?? ""}`.toLowerCase();
  const hints = new Set<string>(["large arena concert", new URL(context.source.url).hostname === "climatepledgearena.com" ? "public calendar MusicEvent" : "Ticketmaster MusicEvent", "Climate Pledge Arena"]);
  const keywordPairs: Array<[string, string]> = [
    ["rock", "rock"],
    ["pop", "pop"],
    ["country", "country"],
    ["rap", "hip-hop"],
    ["hip hop", "hip-hop"],
    ["r&b", "R&B"],
    ["soul", "soul"],
    ["jazz", "jazz"],
    ["latin", "Latin"],
    ["tour", "touring act"],
    ["world tour", "touring act"]
  ];

  for (const [needle, hint] of keywordPairs) {
    if (blob.includes(needle)) {
      hints.add(hint);
    }
  }

  return [...hints];
}

function extractJsonLdBlocks(html: string): string[] {
  return Array.from(html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi))
    .map((match) => match[1].trim())
    .filter(Boolean);
}

function collectJsonLdEvents(value: unknown, events: TicketmasterJsonLdEvent[]): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectJsonLdEvents(item, events);
    }
    return;
  }

  if (!value || typeof value !== "object") {
    return;
  }

  const candidate = value as TicketmasterJsonLdEvent;
  if (candidate.name && candidate.startDate && candidate.url && candidate["@type"]) {
    events.push(candidate);
  }

  for (const item of Object.values(value)) {
    if (typeof item === "object") {
      collectJsonLdEvents(item, events);
    }
  }
}

export function extractClimatePledgeJsonLdEvents(html: string): TicketmasterJsonLdEvent[] {
  const events: TicketmasterJsonLdEvent[] = [];

  for (const block of extractJsonLdBlocks(html)) {
    try {
      collectJsonLdEvents(JSON.parse(block) as unknown, events);
    } catch {
      continue;
    }
  }

  return events;
}

// The arena publishes dated event cards in ordinary public HTML.
export function extractClimatePledgeCalendarEvents(html: string, context: ParserContext): TicketmasterJsonLdEvent[] {
  const events: TicketmasterJsonLdEvent[] = [];
  for (const block of html.split(/<div\b(?=[^>]*data-elementor-type="loop-item")/i).slice(1)) {
    const root = block.slice(0, block.indexOf(">"));
    const title = block.match(/<h3\b[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const dateText = stripHtml(block.match(/<div class="usheru-event-dates">([\s\S]*?)<\/div>/i)?.[1] ?? "");
    const date = parseMonthDayText(dateText, context.now, context.timezone);
    if (!title || !date || !/\btribe_events\b/.test(root)) continue;
    const time = extractTime(dateText);
    const clock = time?.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
    const hour = clock ? Number(clock[1]) % 12 + (clock[3].toUpperCase() === "PM" ? 12 : 0) : undefined;
    events.push({
      "@type": /\bevent_type-sports\b|\bcat_sports\b/.test(root) ? "SportsEvent"
        : /\bevent_type-music\b|\bcat_concerts\b/.test(root) ? "MusicEvent" : "Event",
      name: cleanDisplayText(stripHtml(title[2])), url: title[1],
      startDate: date + (hour !== undefined ? `T${String(hour).padStart(2, "0")}:${clock?.[2] ?? "00"}:00` : ""),
      image: block.match(/<img\b[^>]*\bsrc="([^"]+)"/i)?.[1],
      description: /\bcomedy\b/i.test(root) ? "Public comedy show" : undefined,
      location: { name: "Climate Pledge Arena" }
    });
  }
  return events;
}

export function normalizeClimatePledgeEvent(event: TicketmasterJsonLdEvent, context: ParserContext): LiveMusicEvent | undefined {
  const title = cleanDisplayText(event.name);
  const description = cleanDisplayText(event.description);
  const format = getPublicShowFormat(title, description);
  if ((!isMusicEvent(event) && (!format || getEventTypes(event).includes("SportsEvent")))
    || !isClimatePledgeEvent(event)
    || isAddOnOrPass(event)
    || isNonPublicShow(title)
    || /cancelled|canceled|postponed/i.test(event.eventStatus ?? "")) {
    return undefined;
  }

  const date = parseDate(event.startDate);
  const url = cleanDisplayText(event.url);

  if (!title || !date || !url) {
    return undefined;
  }

  const dedupeKey = `${title}|${date}|${event.startDate ?? ""}|${url}`;
  const rawImage = Array.isArray(event.image) ? event.image[0] : event.image;
  const imageUrl = normalizePublicImageUrl(rawImage, context.source.url);

  return {
    id: makeId(dedupeKey),
    title,
    artist: title,
    venue: "Climate Pledge Arena",
    date,
    time: parseTime(event.startDate),
    location: CLIMATE_PLEDGE_LOCATION,
    url,
    sourceName: context.source.name,
    genreHints: format ? [format] : collectGenreHints(event, context),
    description: description || undefined,
    imageUrl,
    imageAlt: imageUrl ? `${title} event image` : undefined,
    confidence: "High",
    basis: normalizeWhitespace([
      new URL(context.source.url).hostname === "climatepledgearena.com"
        ? "Parsed from Climate Pledge Arena official public calendar cards"
        : "Parsed from Ticketmaster public JSON-LD for Climate Pledge Arena",
      format ?? "schema.org MusicEvent",
      "sports, add-ons, passes, suites, parking, and arena tours are excluded"
    ].join("; "))
  };
}

export function parseClimatePledge(html: string, context: ParserContext): ParserResult {
  const todayKey = getTonightKey(context.now, context.timezone);
  const cardEvents = extractClimatePledgeCalendarEvents(html, context);
  const jsonLdEvents = [...cardEvents, ...extractClimatePledgeJsonLdEvents(html)];
  const hasNextPage = /usheru-events-archive__page-link--next/.test(html);
  const lastVisibleDate = cardEvents.map((event) => event.startDate!.slice(0, 10)).sort().at(-1);
  const requestedEnd = context.detailEndKey ?? getTonightKey(new Date(context.now.getTime() + 7 * 86400000), context.timezone);
  const partialCalendar = hasNextPage && (!lastVisibleDate || lastVisibleDate < requestedEnd);
  const events: LiveMusicEvent[] = [];
  const seenIds = new Set<string>();
  let candidateCount = 0;

  for (const jsonLdEvent of jsonLdEvents) {
    const event = normalizeClimatePledgeEvent(jsonLdEvent, context);

    if (!event) {
      continue;
    }

    if (event.date < todayKey) {
      continue;
    }

    candidateCount += 1;

    if (seenIds.has(event.id)) {
      continue;
    }

    events.push(event);
    seenIds.add(event.id);
  }

  return {
    events,
    candidateCount,
    uncertainCount: partialCalendar || jsonLdEvents.length === 0 ? 1 : 0,
    parserConfidence: partialCalendar ? "Medium" : jsonLdEvents.length > 0 ? "High" : "Low",
    statusMessage: partialCalendar
      ? "Climate Pledge Arena calendar read, but later pages are needed to cover the requested dates"
      : cardEvents.length > 0
        ? "parsed official Climate Pledge Arena public calendar; sports and non-show extras excluded"
        : events.length > 0
          ? "parsed Climate Pledge Arena events from Ticketmaster public JSON-LD"
          : "Calendar fetched, but no dated Climate Pledge Arena event rows were recognized"
  };
}
