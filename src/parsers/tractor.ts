import { createHash } from "node:crypto";

import { extractTime, getTonightKey, normalizeWhitespace, parseMonthDayText, stripHtml } from "../dateUtils.js";
import { fetchPage } from "../fetchPage.js";
import { normalizePublicImageUrl } from "../imageUtils.js";
import type { LiveMusicEvent, ParserContext, ParserResult } from "../types.js";

function makeId(input: string): string {
  return createHash("sha1").update(input).digest("hex").slice(0, 16);
}

type TractorCardMetadata = {
  url: string;
  ticketPriceText?: string;
  imageUrl?: string;
};

export async function parseTractorCalendar(html: string, context: ParserContext): Promise<ParserResult> {
  const widgetUrl = html.match(/<iframe\b[^>]*\bsrc=["'](https:\/\/app\.opendate\.io\/c\/tractor-tavern-[^"']+)["']/i)?.[1];
  if (!widgetUrl) return parseTractor(html, context);

  const widget = await fetchPage(widgetUrl.replace(/&amp;/g, "&"));
  const cards = widget.split(/<div\b[^>]*class=["'][^"']*\bconfirm-card\b[^"']*["'][^>]*>/i).slice(1);
  const today = getTonightKey(context.now, context.timezone);
  const events = new Map<string, LiveMusicEvent>();

  for (const card of cards) {
    const anchor = card.match(/<a\b[^>]*href=["'](https:\/\/app\.opendate\.io\/e\/[^"']+|\/e\/[^"']+)["'][^>]*>\s*<strong>([\s\S]*?)<\/strong>/i);
    const title = stripHtml(anchor?.[2] ?? "");
    const dateRows = Array.from(card.matchAll(/<p\b[^>]*class=["'][^"']*\bpublic-listing-date\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/gi), ([, text]) => stripHtml(text));
    const [dateText, timeText] = dateRows;
    const date = parseMonthDayText(dateText ?? "", context.now, context.timezone);
    if (!anchor || !title || !date || date < today || /\b(?:canceled|cancelled|postponed)\b/i.test(title)) continue;
    if (context.purpose !== "booking" && /\b(?:watch party|trivia|private event)\b/i.test(title)) continue;

    const showTime = timeText?.match(/\bShow:\s*(\d{1,2}(?::\d{2})?\s*[AP]M)\b/i)?.[1];
    const doorTime = timeText?.match(/\bDoors:\s*(\d{1,2}(?::\d{2})?\s*[AP]M)\b/i)?.[1];
    const url = new URL(anchor[1], widgetUrl).href;
    const id = makeId(`${title}|${date}|${url}`);
    const imageUrl = normalizePublicImageUrl(card.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1], widgetUrl);
    events.set(id, {
      id, title, artist: title, venue: "Tractor Tavern", date,
      time: showTime ? extractTime(showTime) : doorTime ? `${extractTime(doorTime)} (doors)` : undefined,
      location: "5213 Ballard Ave N.W., Seattle, WA 98107", url, sourceName: context.source.name,
      genreHints: ["live music", "concert", "live bands"], imageUrl,
      imageAlt: imageUrl ? `${title} event image` : undefined,
      confidence: "High", basis: "Parsed from Tractor Tavern’s public Opendate calendar"
    });
  }

  return {
    events: [...events.values()], candidateCount: cards.length, parserConfidence: events.size ? "High" : "Low",
    statusMessage: `Read Tractor Tavern’s public Opendate calendar and kept ${events.size} upcoming listings`
  };
}

function htmlToText(value: string): string {
  return normalizeWhitespace(
    value
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ")
  );
}

function extractBackgroundImageUrl(value: string, baseUrl: string): string | undefined {
  const match = value.match(/background-image:\s*url\(\s*(['"]?)(.*?)\1\s*\)/i);
  return normalizePublicImageUrl(match?.[2], baseUrl);
}

function extractTicketPriceText(card: string): string | undefined {
  const priceMatch = card.match(/<span\b[^>]*class="[^"]*\bartistseventsprice\b[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
  const priceText = priceMatch ? htmlToText(priceMatch[1]) : "";

  if (!/^\$\d+(?:\.\d{2})?(?:\s*(?:-|–|to)\s*\$?\d+(?:\.\d{2})?)?$/.test(priceText)) {
    return undefined;
  }

  return priceText;
}

function extractCardMetadataMap(html: string, baseUrl: string): Map<string, TractorCardMetadata> {
  const cards = html.split(/<div\b[^>]*class="[^"]*\bflexmedia\b[^"]*\bflexmedia--artistevents\b[^"]*"[^>]*>/i).slice(1);
  const titleToMetadata = new Map<string, TractorCardMetadata>();

  for (const card of cards) {
    const titleMatch = card.match(/<span\b[^>]*class="[^"]*\bartisteventsname\b[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
    const linkMatch = card.match(/<a\b[^>]*href="([^"]*ticketweb\.com\/event\/[^"]*)"[^>]*class="[^"]*\bbackground-wrapper\b[^"]*"[^>]*>/i);
    const title = titleMatch ? htmlToText(titleMatch[1]) : "";
    const url = linkMatch?.[1]?.replace(/&amp;/g, "&");

    if (!title || !url || titleToMetadata.has(title)) {
      continue;
    }

    titleToMetadata.set(title, {
      url,
      ticketPriceText: extractTicketPriceText(card),
      imageUrl: extractBackgroundImageUrl(linkMatch?.[0] ?? "", baseUrl)
    });
  }

  return titleToMetadata;
}

function extractTitleToUrlMap(html: string): Map<string, string> {
  const matches = html.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi);
  const titleToUrl = new Map<string, string>();

  for (const match of matches) {
    const rawUrl = match[1].replace(/&amp;/g, "&");
    const rawTitle = htmlToText(match[2]);

    if (!rawTitle || rawTitle.toLowerCase().includes("get tickets")) {
      continue;
    }

    if (!rawUrl.includes("ticketweb.com")) {
      continue;
    }

    titleToUrl.set(rawTitle, rawUrl);
  }

  return titleToUrl;
}

export function parseTractor(html: string, context: ParserContext): ParserResult {
  const lines = html
    .split("\n")
    .map((line) => htmlToText(line))
    .filter(Boolean);
  const titleToMetadata = extractCardMetadataMap(html, context.source.url);
  const titleToUrl = extractTitleToUrlMap(html);
  const events: LiveMusicEvent[] = [];
  let candidateCount = 0;
  let uncertainCount = 0;

  for (let index = 0; index < lines.length - 3; index += 1) {
    const title = lines[index];
    const dateLine = lines[index + 1];

    if (!titleToUrl.has(title)) {
      continue;
    }

    const parsedDate = parseMonthDayText(dateLine, context.now, context.timezone);
    if (!parsedDate) {
      uncertainCount += 1;
      continue;
    }

    candidateCount += 1;
    const metadata = titleToMetadata.get(title);
    const url = metadata?.url ?? titleToUrl.get(title) ?? context.source.url;
    const time = extractTime(dateLine);
    const basis = [
      "Parsed from Tractor Tavern calendar listing",
      time ? `listing includes start time ${time}` : "time was not clearly extracted",
      "venue fit suggests roots, Americana, rock, singer-songwriter, and live-band strength"
    ].join("; ");

    events.push({
      id: makeId(`${title}|${parsedDate}|${url}`),
      title,
      artist: title,
      venue: "Tractor Tavern",
      date: parsedDate,
      time,
      location: "5213 Ballard Ave N.W., Seattle, WA 98107",
      url,
      sourceName: context.source.name,
      genreHints: ["roots", "Americana", "rock", "singer-songwriter", "live bands"],
      confidence: "High",
      basis: normalizeWhitespace(basis),
      ticketPriceText: metadata?.ticketPriceText,
      imageUrl: metadata?.imageUrl,
      imageAlt: metadata?.imageUrl ? `${title} event image` : undefined
    });
  }

  return {
    events,
    candidateCount,
    uncertainCount,
    parserConfidence: "High",
    statusMessage:
      candidateCount > 0
        ? "parsed TicketWeb-backed calendar blocks from Tractor Tavern"
        : "page fetched but no Tractor calendar blocks were recognized"
  };
}
