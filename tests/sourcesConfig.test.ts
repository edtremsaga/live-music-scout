import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import type { SourceConfig } from "../src/types.js";

function loadSources(): SourceConfig[] {
  const filePath = resolve(process.cwd(), "data/sources.json");
  return JSON.parse(readFileSync(filePath, "utf8")) as SourceConfig[];
}

test("configured allowlist includes the new venue and seasonal sources", () => {
  const sources = loadSources();
  const names = new Set(sources.map((source) => source.name));

  assert.equal(names.has("Hidden Hall"), true);
  assert.equal(names.has("Bake's Place"), true);
  assert.equal(names.has("The Triple Door"), true);
  assert.equal(names.has("Skylark Cafe"), true);
  assert.equal(names.has("Tim's Tavern"), true);
  assert.equal(names.has("El Corazon"), true);
  assert.equal(names.has("Slim's Last Chance"), true);
  assert.equal(names.has("The Central Saloon"), true);
  assert.equal(names.has("Substation Seattle"), true);
  assert.equal(names.has("Marymoor Park Concerts"), true);
  assert.equal(names.has("Chateau Ste. Michelle Summer Concerts"), true);
  assert.equal(names.has("Climate Pledge Arena"), true);
  assert.equal(names.has("KEXP Events"), true);
  assert.equal(names.has("Neumos"), true);
  assert.equal(names.has("Barboza"), true);
  assert.equal(names.has("Chop Suey"), true);
  assert.equal(names.has("Showbox Presents"), true);
  assert.equal(names.has("Conor Byrne Pub"), true);
  assert.equal(names.has("The Crocodile"), true);
});

test("The Triple Door is configured as a live parsed venue source", () => {
  const sources = loadSources();
  const tripleDoor = sources.find((source) => source.name === "The Triple Door");

  assert.ok(tripleDoor);
  assert.equal(tripleDoor.parser, "tripleDoor");
  assert.equal(tripleDoor.parserStatus, "live");
  assert.equal(tripleDoor.musicOnly, true);
});

test("Bake's Place is configured as a live parsed venue source", () => {
  const sources = loadSources();
  const bakesPlace = sources.find((source) => source.name === "Bake's Place");

  assert.ok(bakesPlace);
  assert.equal(bakesPlace.parser, "bakesPlace");
  assert.equal(bakesPlace.parserStatus, "live");
  assert.equal(bakesPlace.musicOnly, true);
});

test("Sunset Tavern is configured as a live parsed venue source", () => {
  const sources = loadSources();
  const sunset = sources.find((source) => source.name === "Sunset Tavern");

  assert.ok(sunset);
  assert.equal(sunset.parser, "sunset");
  assert.equal(sunset.parserStatus, "live");
  assert.equal(sunset.musicOnly, true);
  assert.match(sunset.notes ?? "", /DICE event widget/i);
});

test("Neumos and Barboza are configured as live parsed Capitol Hill venue sources", () => {
  const sources = loadSources();
  const neumos = sources.find((source) => source.name === "Neumos");
  const barboza = sources.find((source) => source.name === "Barboza");

  assert.ok(neumos);
  assert.equal(neumos.url, "https://www.neumos.com/events/");
  assert.equal(neumos.parser, "neumos");
  assert.equal(neumos.parserStatus, "live");
  assert.equal(neumos.sourceType, "venue");
  assert.equal(neumos.musicOnly, true);
  assert.equal(neumos.areaTags?.includes("Capitol Hill"), true);
  assert.match(neumos.notes ?? "", /public static Carbonhouse event rows/i);

  assert.ok(barboza);
  assert.equal(barboza.url, "https://www.thebarboza.com/events");
  assert.equal(barboza.parser, "barboza");
  assert.equal(barboza.parserStatus, "live");
  assert.equal(barboza.sourceType, "venue");
  assert.equal(barboza.musicOnly, true);
  assert.equal(barboza.areaTags?.includes("Capitol Hill"), true);
  assert.match(barboza.notes ?? "", /public static Carbonhouse event rows/i);
});

test("Chop Suey is configured as a live parsed Capitol Hill venue source", () => {
  const sources = loadSources();
  const chopSuey = sources.find((source) => source.name === "Chop Suey");

  assert.ok(chopSuey);
  assert.equal(chopSuey.url, "https://chopsuey.com/");
  assert.equal(chopSuey.parser, "chopSuey");
  assert.equal(chopSuey.parserStatus, "live");
  assert.equal(chopSuey.sourceType, "venue");
  assert.equal(chopSuey.musicOnly, true);
  assert.equal(chopSuey.areaTags?.includes("Capitol Hill"), true);
  assert.match(chopSuey.notes ?? "", /public TicketWeb-powered event rows/i);
});

test("Showbox Presents is configured as a live parsed Showbox venue source", () => {
  const sources = loadSources();
  const showbox = sources.find((source) => source.name === "Showbox Presents");

  assert.ok(showbox);
  assert.equal(showbox.url, "https://www.showboxpresents.com/events/all");
  assert.equal(showbox.parser, "showboxPresents");
  assert.equal(showbox.parserStatus, "live");
  assert.equal(showbox.sourceType, "promoter");
  assert.equal(showbox.musicOnly, true);
  assert.equal(showbox.coveredVenues?.includes("Showbox at the Market"), true);
  assert.equal(showbox.coveredVenues?.includes("Showbox SoDo"), true);
  assert.match(showbox.notes ?? "", /public static Showbox Presents event cards/i);
});

test("Conor Byrne Pub is configured as a live parsed Ballard venue source", () => {
  const sources = loadSources();
  const conorByrne = sources.find((source) => source.name === "Conor Byrne Pub");

  assert.ok(conorByrne);
  assert.equal(conorByrne.url, "https://calendar.conorbyrnepub.com/all/");
  assert.equal(conorByrne.parser, "conorByrne");
  assert.equal(conorByrne.parserStatus, "live");
  assert.equal(conorByrne.sourceType, "venue");
  assert.equal(conorByrne.musicOnly, true);
  assert.equal(conorByrne.areaTags?.includes("Ballard"), true);
  assert.match(conorByrne.notes ?? "", /public calendar cards/i);
});

test("Blue Moon Tavern and The Lime use live music calendars", () => {
  const sources = loadSources();
  const blueMoon = sources.find((source) => source.name === "Blue Moon Tavern");
  const theLime = sources.find((source) => source.name === "The Lime");
  assert.equal(blueMoon?.url, "https://www.raincitywail.com/venue/blue-moon-tavern");
  assert.equal(blueMoon.parser, "blueMoon");
  assert.equal(blueMoon.parserStatus, "live");
  assert.equal(theLime?.url, "https://seattlelivetonight.com/cal/venue/the-lime-kirkland.ics");
  assert.equal(theLime.parser, "theLime");
  assert.equal(theLime.parserStatus, "live");
});

test("The Crocodile is configured as a live parsed Belltown venue source", () => {
  const sources = loadSources();
  const crocodile = sources.find((source) => source.name === "The Crocodile");

  assert.ok(crocodile);
  assert.equal(crocodile.url, "https://calendar.thecrocodile.com/");
  assert.equal(crocodile.parser, "crocodile");
  assert.equal(crocodile.parserStatus, "live");
  assert.equal(crocodile.sourceType, "venue");
  assert.equal(crocodile.musicOnly, true);
  assert.equal(crocodile.areaTags?.includes("Belltown"), true);
  assert.match(crocodile.notes ?? "", /official public calendar/i);
  assert.match(crocodile.notes ?? "", /Madame Lou's/i);
  assert.match(crocodile.notes ?? "", /Here-After listings with music, comedy, or dance-class signals/i);
});

test("Nectar Lounge, Hidden Hall, and Skylark Cafe are configured as live parsed venue sources", () => {
  const sources = loadSources();
  const nectar = sources.find((source) => source.name === "Nectar Lounge");
  const hiddenHall = sources.find((source) => source.name === "Hidden Hall");
  const skylark = sources.find((source) => source.name === "Skylark Cafe");

  assert.ok(nectar);
  assert.equal(nectar.parser, "nectar");
  assert.equal(nectar.parserStatus, "live");
  assert.equal(nectar.musicOnly, true);

  assert.ok(hiddenHall);
  assert.equal(hiddenHall.parser, "hiddenHall");
  assert.equal(hiddenHall.parserStatus, "live");
  assert.equal(hiddenHall.musicOnly, true);

  assert.ok(skylark);
  assert.equal(skylark.parser, "skylark");
  assert.equal(skylark.parserStatus, "live");
  assert.equal(skylark.musicOnly, true);
});

test("Tim's Tavern is configured as an honest TODO live-music venue source", () => {
  const sources = loadSources();
  const timsTavern = sources.find((source) => source.name === "Tim's Tavern");

  assert.ok(timsTavern);
  assert.equal(timsTavern.parser, "configuredTodo");
  assert.equal(timsTavern.parserStatus, "todo");
  assert.equal(timsTavern.sourceType, "venue");
  assert.equal(timsTavern.musicOnly, true);
  assert.match(timsTavern.notes ?? "", /Cloudflare challenge/i);
});

test("SeaMonster Lounge is configured as a live parsed venue source", () => {
  const sources = loadSources();
  const seaMonster = sources.find((source) => source.name === "SeaMonster Lounge");

  assert.ok(seaMonster);
  assert.equal(seaMonster.url, "https://www.seamonsterlounge.com/");
  assert.equal(seaMonster.parser, "seaMonster");
  assert.equal(seaMonster.parserStatus, "live");
  assert.equal(seaMonster.sourceType, "venue");
  assert.equal(seaMonster.musicOnly, true);
  assert.match(seaMonster.notes ?? "", /official public Wix Events listings/i);
});

test("El Corazon is configured as a live parsed venue source", () => {
  const sources = loadSources();
  const elCorazon = sources.find((source) => source.name === "El Corazon");

  assert.ok(elCorazon);
  assert.equal(elCorazon.parser, "elCorazon");
  assert.equal(elCorazon.parserStatus, "live");
  assert.equal(elCorazon.sourceType, "venue");
  assert.equal(elCorazon.musicOnly, true);
  assert.match(elCorazon.notes ?? "", /public Webflow event cards/i);
});

test("Slim's Last Chance is configured as a live parsed venue source", () => {
  const sources = loadSources();
  const slims = sources.find((source) => source.name === "Slim's Last Chance");

  assert.ok(slims);
  assert.equal(slims.url, "https://www.slimslastchance.com/shows");
  assert.equal(slims.parser, "slims");
  assert.equal(slims.parserStatus, "live");
  assert.equal(slims.sourceType, "venue");
  assert.equal(slims.musicOnly, true);
  assert.equal(slims.areaTags?.includes("Georgetown"), true);
  assert.match(slims.notes ?? "", /public VenuePilot event widget/i);
});

test("STG stays a promoter source and absorbs Neptune and Moore coverage without duplicate sources", () => {
  const sources = loadSources();
  const stg = sources.find((source) => source.name === "STG Presents");

  assert.ok(stg);
  assert.equal(stg.sourceType, "promoter");
  assert.equal(stg.musicOnly, true);
  assert.equal(stg.coveredVenues?.includes("The Neptune Theatre"), true);
  assert.equal(stg.coveredVenues?.includes("The Moore Theatre"), true);
  assert.equal(stg.coveredVenues?.includes("Remlinger Farms"), true);
  assert.equal(sources.some((source) => source.name === "Remlinger Farms Summer Concerts"), false);

  assert.equal(sources.some((source) => source.name === "Neptune Theatre"), false);
  assert.equal(sources.some((source) => source.name === "Moore Theatre"), false);
});

test("KEXP Events is configured as a live public event source", () => {
  const sources = loadSources();
  const kexp = sources.find((source) => source.name === "KEXP Events");

  assert.ok(kexp);
  assert.equal(kexp.url, "https://www.kexp.org/events/");
  assert.equal(kexp.parser, "kexp");
  assert.equal(kexp.parserStatus, "live");
  assert.equal(kexp.sourceType, "promoter");
  assert.equal(kexp.musicOnly, true);
  assert.equal(kexp.coveredVenues?.includes("KEXP Studio (NW Rooms)"), true);
  assert.match(kexp.notes ?? "", /public KEXP event rows/i);
});

test("Climate Pledge Arena is configured as a live large-venue music source", () => {
  const sources = loadSources();
  const climatePledge = sources.find((source) => source.name === "Climate Pledge Arena");

  assert.ok(climatePledge);
  assert.equal(climatePledge.url, "https://www.ticketmaster.com/climate-pledge-arena-tickets-seattle/venue/123894");
  assert.equal(climatePledge.parser, "climatePledge");
  assert.equal(climatePledge.sourceType, "large_venue");
  assert.equal(climatePledge.musicOnly, true);
  assert.equal(climatePledge.parserStatus, "live");
  assert.match(climatePledge.notes ?? "", /Ticketmaster public JSON-LD/i);
  assert.match(climatePledge.notes ?? "", /MusicEvent/i);
});

test("Chateau Ste. Michelle Summer Concerts is configured as a live seasonal outdoor source", () => {
  const sources = loadSources();
  const chateau = sources.find((source) => source.name === "Chateau Ste. Michelle Summer Concerts");

  assert.ok(chateau);
  assert.equal(chateau.url, "https://www.ste-michelle.com/visit-us/summer-concerts");
  assert.equal(chateau.parser, "chateauSteMichelle");
  assert.equal(chateau.sourceType, "seasonal_outdoor");
  assert.equal(chateau.seasonal, true);
  assert.equal(chateau.musicOnly, true);
  assert.equal(chateau.parserStatus, "live");
  assert.match(chateau.notes ?? "", /public static event rows/i);
});

test("Marymoor Park Concerts is configured as a live seasonal outdoor source", () => {
  const sources = loadSources();
  const marymoor = sources.find((source) => source.name === "Marymoor Park Concerts");

  assert.ok(marymoor);
  assert.equal(marymoor.url, "https://www.marymoorlive.com/");
  assert.equal(marymoor.parser, "marymoor");
  assert.equal(marymoor.sourceType, "seasonal_outdoor");
  assert.equal(marymoor.seasonal, true);
  assert.equal(marymoor.musicOnly, true);
  assert.equal(marymoor.parserStatus, "live");
  assert.match(marymoor.notes ?? "", /public static event rows/i);
});

test("ZooTunes is excluded from the configured scout sources", () => {
  assert.equal(loadSources().some((source) => source.parser === "zooTunes"), false);
});

test("EverOut venue additions use verified calendars or an explicit TODO", () => {
  const sources = loadSources();
  const expected = {
    "Black Lodge": "blackLodge",
    "The Vera Project": "veraProject",
    "The Couth Buzzard": "configuredTodo",
    "Gallery 1412": "gallery1412",
    "Zen Arts Group": "zenArtsGroup",
    "WAMU Theater": "wamuTheater"
  };
  for (const [name, parser] of Object.entries(expected)) {
    const source = sources.find((item) => item.name === name);
    assert.equal(source?.parser, parser);
    assert.equal(source.parserStatus, parser === "configuredTodo" ? "todo" : "live");
  }
});

test("the additional Seattle venues are enabled and Vera Project remains a single source", () => {
  const sources = loadSources();
  for (const name of ["Belltown Yacht Club", "Baba Yaga", "Egan's Ballard Jam House", "Fremont Abbey Arts Center", "Owl ’N Thistle", "The Vera Project"]) {
    assert.deepEqual(sources.filter((source) => source.name === name).map((source) => source.parserStatus), ["live"]);
  }
});
