import test from "node:test";
import assert from "node:assert/strict";

import {
  generateEmailHtml,
  generateEmailPreview,
  generateWeeklyEmailHtml,
  generateWeeklyEmailPreview,
  generateWeeklySlackReport,
  getSourceLinkLabel
} from "../src/generateEmail.js";
import type { RankedEvent } from "../src/types.js";

function makeRankedEvent(overrides: Partial<RankedEvent>): RankedEvent {
  return {
    id: "ranked-event",
    title: "Test Event",
    artist: "Test Event",
    venue: "Test Venue",
    date: "2026-04-25",
    url: "https://example.com/events/test",
    sourceName: "Test Source",
    genreHints: [],
    confidence: "Medium",
    basis: "fixture basis",
    classification: {
      isLikelyMusic: true,
      musicConfidence: "Medium",
      eventType: "music",
      fitReason: "fixture fit reason"
    },
    score: 10,
    verdict: "Go",
    matchReasons: ["fixture reason"],
    isSeen: false,
    ...overrides
  };
}

test("TicketWeb link gets Tractor/TicketWeb label for Tractor event", () => {
  const event = makeRankedEvent({
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/example"
  });

  assert.equal(getSourceLinkLabel(event), "Tractor/TicketWeb listing");
});

test("STG URL gets STG event page label", () => {
  const event = makeRankedEvent({
    sourceName: "STG Presents",
    venue: "The Neptune Theatre",
    url: "https://www.stgpresents.org/events/example"
  });

  assert.equal(getSourceLinkLabel(event), "STG event page");
});

test("Showbox Presents URL gets Showbox event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Showbox Presents",
    venue: "Showbox SoDo",
    url: "https://www.showboxpresents.com/events/detail/1183923"
  });

  assert.equal(getSourceLinkLabel(event), "Showbox Presents event page");
});

test("Jazz Alley URL gets Jazz Alley event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Dimitriou's Jazz Alley",
    venue: "Dimitriou's Jazz Alley",
    url: "https://www.jazzalley.com/www-home/artist.jsp?shownum=8764"
  });

  assert.equal(getSourceLinkLabel(event), "Jazz Alley event page");
});

test("Triple Door URL gets The Triple Door event page label", () => {
  const event = makeRankedEvent({
    sourceName: "The Triple Door",
    venue: "The Triple Door",
    url: "https://thetripledoor.net/event/1/101/test-artist"
  });

  assert.equal(getSourceLinkLabel(event), "The Triple Door event page");
});

test("Bake's Place URL gets Bake's Place event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Bake's Place",
    venue: "Bake's Place",
    url: "https://bakesplacebellevue.com/bellevue-bellevue-bake-s-place-bar-and-bistro-live-music"
  });

  assert.equal(getSourceLinkLabel(event), "Bake's Place event page");
});

test("Nectar Lounge URL gets Nectar Lounge event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Nectar Lounge",
    venue: "Nectar Lounge",
    url: "https://www.tixr.com/groups/nectarlounge/events/test-show"
  });

  assert.equal(getSourceLinkLabel(event), "Nectar Lounge event page");
});

test("Hidden Hall URL gets Hidden Hall event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Hidden Hall",
    venue: "Hidden Hall",
    url: "https://www.tixr.com/groups/hiddenhall/events/test-show"
  });

  assert.equal(getSourceLinkLabel(event), "Hidden Hall event page");
});

test("Skylark Cafe URL gets Skylark Cafe event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Skylark Cafe",
    venue: "Skylark Cafe",
    url: "https://www.skylarkcafe.com/global-events/test-show"
  });

  assert.equal(getSourceLinkLabel(event), "Skylark Cafe event page");
});

test("Sunset Tavern DICE URL gets Sunset Tavern event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Sunset Tavern",
    venue: "Sunset Tavern",
    url: "https://link.dice.fm/example"
  });

  assert.equal(getSourceLinkLabel(event), "Sunset Tavern event page");
});

test("Neumos and Barboza URLs get venue-specific event page labels", () => {
  const neumos = makeRankedEvent({
    sourceName: "Neumos",
    venue: "Neumos",
    url: "https://www.neumos.com/events/detail/grace-ives-tickets-1341247"
  });
  const barboza = makeRankedEvent({
    sourceName: "Barboza",
    venue: "Barboza",
    url: "https://www.thebarboza.com/events/detail/daniel-romanos-outfit-tickets-1352175"
  });

  assert.equal(getSourceLinkLabel(neumos), "Neumos event page");
  assert.equal(getSourceLinkLabel(barboza), "Barboza event page");
});

test("Chop Suey URL gets Chop Suey event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Chop Suey",
    venue: "Chop Suey",
    url: "https://chopsuey.com/tm-event/the-crooked-stuff/"
  });

  assert.equal(getSourceLinkLabel(event), "Chop Suey event page");
});

test("Conor Byrne Pub URL gets Conor Byrne event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Conor Byrne Pub",
    venue: "Conor Byrne Pub",
    url: "https://www.conorbyrnepub.com/#/events/166862"
  });

  assert.equal(getSourceLinkLabel(event), "Conor Byrne event page");
});

test("The Crocodile TicketWeb URL gets Crocodile event page label", () => {
  const event = makeRankedEvent({
    sourceName: "The Crocodile",
    venue: "Madame Lou's",
    url: "https://www.ticketweb.com/event/ground-zero-madame-lous-tickets/2"
  });

  assert.equal(getSourceLinkLabel(event), "The Crocodile/TicketWeb event page");
});

test("El Corazon URL gets El Corazon/Funhouse event page label", () => {
  const event = makeRankedEvent({
    sourceName: "El Corazon",
    venue: "The Funhouse",
    url: "https://www.elcorazonseattle.com/shows/example"
  });

  assert.equal(getSourceLinkLabel(event), "El Corazon/Funhouse event page");
});

test("Slim's Last Chance VenuePilot URL gets Slim's event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Slim's Last Chance",
    venue: "Slim's Last Chance",
    url: "https://tickets.venuepilot.com/e/example"
  });

  assert.equal(getSourceLinkLabel(event), "Slim's Last Chance event page");
});

test("Jules Maes evaluated shows use their own label for VenuePilot links", () => {
  const event = makeRankedEvent({
    title: "Bob and Sheldon // Sean Crozier // James K Summers // Jan Eklund",
    sourceName: "Jules Maes Saloon",
    venue: "Jules Maes Saloon",
    url: "https://tickets.venuepilot.com/e/bob-and-sheldon-sean-crozier-james-k-summers-jan-eklund-2026-12-04-jules-maes-seattle-39617d",
    verdict: "Skip"
  });
  const now = new Date("2026-12-04T20:00:00Z");

  assert.ok(generateEmailPreview(now, [event]).includes(`[Jules Maes Saloon event page](${event.url})`));
  assert.ok(generateEmailHtml(now, [event]).includes(`<a href="${event.url}">Jules Maes Saloon event page</a>`));
  assert.equal(getSourceLinkLabel(makeRankedEvent({ url: event.url })), "Event page");
});

test("SeaMonster Lounge URL gets SeaMonster event page label", () => {
  const event = makeRankedEvent({
    sourceName: "SeaMonster Lounge",
    venue: "SeaMonster Lounge",
    url: "https://www.seamonsterlounge.com/event-info/suffering-yuckheads-2026-04-29-19-30"
  });

  assert.equal(getSourceLinkLabel(event), "SeaMonster Lounge event page");
});

test("Chateau Ste. Michelle URL gets Chateau event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Chateau Ste. Michelle Summer Concerts",
    venue: "Chateau Ste. Michelle Amphitheatre",
    url: "https://www.ste-michelle.com/bob-dylan/5637795577.p"
  });

  assert.equal(getSourceLinkLabel(event), "Chateau Ste. Michelle event page");
});

test("Marymoor URL gets Marymoor Live event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Marymoor Park Concerts",
    venue: "Marymoor Park",
    url: "https://www.marymoorlive.com/tm-event/claypool-gold/"
  });

  assert.equal(getSourceLinkLabel(event), "Marymoor Live event page");
});

test("ZooTunes URL gets ZooTunes event page label", () => {
  const event = makeRankedEvent({
    sourceName: "Woodland Park Zoo / ZooTunes",
    venue: "Woodland Park Zoo",
    url: "https://www.etix.com/ticket/p/82884719/yacht-rock-revue-primetime-seattle-woodland-park-zoo"
  });

  assert.equal(getSourceLinkLabel(event), "ZooTunes event page");
});

test("KEXP URL gets KEXP event page label", () => {
  const event = makeRankedEvent({
    sourceName: "KEXP Events",
    venue: "KEXP Studio (NW Rooms)",
    url: "https://www.kexp.org/events/kexp-events/cabaret-voltaire-live-on-kexp-kexp_481761/"
  });

  assert.equal(getSourceLinkLabel(event), "KEXP event page");
});

test("Climate Pledge Ticketmaster URL gets Climate Pledge source label", () => {
  const event = makeRankedEvent({
    sourceName: "Climate Pledge Arena",
    venue: "Climate Pledge Arena",
    url: "https://www.ticketmaster.com/florence-the-machine-seattle-washington-05-12-2026/event/0F0062E2"
  });

  assert.equal(getSourceLinkLabel(event), "Climate Pledge/Ticketmaster event page");
});

test("fallback URL gets Event page label", () => {
  const event = makeRankedEvent({
    url: "https://example.com/events/test"
  });

  assert.equal(getSourceLinkLabel(event), "Event page");
});

test("markdown preview uses friendly source markdown link", () => {
  const event = makeRankedEvent({
    sourceName: "STG Presents",
    venue: "The Neptune Theatre",
    url: "https://www.stgpresents.org/events/example"
  });

  const output = generateEmailPreview(new Date("2026-04-25T19:00:00-07:00"), [event]);
  assert.match(output, /Source: \[STG event page\]\(https:\/\/www\.stgpresents\.org\/events\/example\)/);
  assert.doesNotMatch(output, /Source link: https:\/\/www\.stgpresents\.org\/events\/example/);
});

test("nightly reports show ticket price text before source when present", () => {
  const event = makeRankedEvent({
    sourceName: "Tractor Tavern",
    venue: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/example",
    ticketPriceText: "$25.08 - $110.57",
    score: 20
  });

  const output = generateEmailPreview(new Date("2026-04-25T19:00:00-07:00"), [event]);
  assert.match(
    output,
    /Tickets: \$25\.08 - \$110\.57\n- Source: \[Tractor\/TicketWeb listing\]\(https:\/\/www\.ticketweb\.com\/event\/example\)/
  );

  const html = generateEmailHtml(new Date("2026-04-25T19:00:00-07:00"), [event]);
  assert.match(
    html,
    /<li><strong>Tickets:<\/strong> \$25\.08 - \$110\.57<\/li><li><strong>Source:<\/strong> <a href="https:\/\/www\.ticketweb\.com\/event\/example">Tractor\/TicketWeb listing<\/a><\/li>/
  );
});

test("weekly reports show ticket price text before source when present", () => {
  const event = makeRankedEvent({
    sourceName: "Tractor Tavern",
    venue: "Tractor Tavern",
    date: "2026-04-27",
    url: "https://www.ticketweb.com/event/example",
    ticketPriceText: "$21.99",
    score: 20
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-25T19:00:00-07:00"),
    [event],
    "2026-04-25",
    "2026-05-02"
  );
  assert.match(
    output,
    /Tickets: \$21\.99\n- Source: \[Tractor\/TicketWeb listing\]\(https:\/\/www\.ticketweb\.com\/event\/example\)/
  );

  const html = generateWeeklyEmailHtml(
    new Date("2026-04-25T19:00:00-07:00"),
    [event],
    "2026-04-25",
    "2026-05-02"
  );
  assert.match(
    html,
    /<li><strong>Tickets:<\/strong> \$21\.99<\/li><li><strong>Source:<\/strong> <a href="https:\/\/www\.ticketweb\.com\/event\/example">Tractor\/TicketWeb listing<\/a><\/li>/
  );
});

test("preview uses highlights and all evaluated sections", () => {
  const event = makeRankedEvent({
    sourceName: "Tractor Tavern",
    venue: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/example"
  });

  const output = generateEmailPreview(new Date("2026-04-25T19:00:00-07:00"), [event]);
  assert.match(output, /## Tonight’s Highlights/);
  assert.match(output, /## All Evaluated Shows/);
});

test("generic daily why-line keeps tonight wording", () => {
  const event = makeRankedEvent({
    sourceName: "Sunset Tavern",
    venue: "Sunset Tavern",
    url: "https://link.dice.fm/example"
  });

  const output = generateEmailPreview(new Date("2026-04-25T19:00:00-07:00"), [event]);

  assert.match(output, /Why it looks good: Looks like a decent live-music option for tonight/);
});

test("SeaMonster highlights use venue-specific why-line wording", () => {
  const event = makeRankedEvent({
    title: "Suffering Yuckheads",
    sourceName: "SeaMonster Lounge",
    venue: "SeaMonster Lounge",
    date: "2026-04-29",
    time: "7:30 PM",
    url: "https://www.seamonsterlounge.com/event-info/suffering-yuckheads-2026-04-29-19-30"
  });

  const output = generateEmailPreview(new Date("2026-04-29T12:00:00-07:00"), [event]);

  assert.match(output, /Why it looks good: Credible local club show at a trusted venue\./);
});

test("Neumos and Barboza highlights use venue-specific why-line wording", () => {
  const neumos = makeRankedEvent({
    title: "Grace Ives",
    sourceName: "Neumos",
    venue: "Neumos",
    date: "2026-05-01",
    time: "5:00 PM",
    url: "https://www.neumos.com/events/detail/grace-ives-tickets-1341247"
  });
  const barboza = makeRankedEvent({
    title: "Daniel Romano's Outfit",
    sourceName: "Barboza",
    venue: "Barboza",
    date: "2026-05-01",
    time: "6:30 PM",
    url: "https://www.thebarboza.com/events/detail/daniel-romanos-outfit-tickets-1352175"
  });

  const output = generateEmailPreview(new Date("2026-05-01T12:00:00-07:00"), [neumos, barboza]);

  assert.match(output, /Why it looks good: Touring club show at Neumos\./);
  assert.match(output, /Why it looks good: Nice early-evening option\./);
});

test("Chop Suey highlights use venue-specific why-line wording", () => {
  const event = makeRankedEvent({
    title: "Beautiful Freaks, Universe, Casino Youth, Fatal Femmes, Nerve Rot",
    sourceName: "Chop Suey",
    venue: "Chop Suey",
    date: "2026-04-30",
    time: "7:30 PM",
    url: "https://chopsuey.com/tm-event/beautiful-freaks/"
  });

  const output = generateEmailPreview(new Date("2026-04-30T12:00:00-07:00"), [event]);

  assert.match(output, /Why it looks good: Good Capitol Hill club show\./);
});

test("Conor Byrne Pub highlights use venue-specific why-line wording", () => {
  const event = makeRankedEvent({
    title: "Moonlight Remedy + Victor Artis + Good Enough",
    sourceName: "Conor Byrne Pub",
    venue: "Conor Byrne Pub",
    date: "2026-04-30",
    time: "8:00 PM",
    url: "https://www.conorbyrnepub.com/#/events/166862"
  });

  const output = generateEmailPreview(new Date("2026-04-30T12:00:00-07:00"), [event]);

  assert.match(output, /Why it looks good: Good Ballard pub show\./);
});

test("The Crocodile highlights use venue-specific why-line wording", () => {
  const event = makeRankedEvent({
    title: "Moonchild, Brittney Carter",
    sourceName: "The Crocodile",
    venue: "The Crocodile",
    date: "2026-05-01",
    time: "8:00 PM",
    url: "https://www.ticketweb.com/event/moonchild-the-crocodile-tickets/1"
  });

  const output = generateEmailPreview(new Date("2026-05-01T12:00:00-07:00"), [event]);

  assert.match(output, /Why it looks good: Touring club show at Belltown\./);
});

test("Climate Pledge highlights use big-arena why-line wording", () => {
  const event = makeRankedEvent({
    title: "Florence + The Machine",
    sourceName: "Climate Pledge Arena",
    venue: "Climate Pledge Arena",
    date: "2026-05-12",
    time: "7:30 PM",
    url: "https://www.ticketmaster.com/florence-the-machine-seattle-washington-05-12-2026/event/0F0062E2"
  });

  const output = generateEmailPreview(new Date("2026-05-12T12:00:00-07:00"), [event]);

  assert.match(output, /Why it looks good: Big touring show\. Good if you already like the artist\./);
});

test("why-lines use event-specific release and tribute cues before venue boilerplate", () => {
  const albumRelease = makeRankedEvent({
    id: "album-release",
    title: "Guest Directors (Album Release) with Model Shop",
    artist: "Guest Directors (Album Release) with Model Shop",
    sourceName: "Conor Byrne Pub",
    venue: "Conor Byrne Pub",
    date: "2026-05-02",
    time: "9:00 PM",
    url: "https://www.conorbyrnepub.com/#/events/album"
  });
  const tribute = makeRankedEvent({
    id: "tribute",
    title: "Big Thief Tribute Night",
    artist: "Big Thief Tribute Night",
    sourceName: "Conor Byrne Pub",
    venue: "Conor Byrne Pub",
    date: "2026-05-07",
    time: "8:00 PM",
    url: "https://www.conorbyrnepub.com/#/events/tribute"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-05-01T12:00:00-07:00"),
    [albumRelease, tribute],
    "2026-05-01",
    "2026-05-08"
  );

  assert.match(output, /Why it looks good: Album release show with a stronger one-night-only signal at Conor Byrne\./);
  assert.match(output, /Why it looks good: Tribute show with a clear hook for Big Thief fans at Conor Byrne\./);
});

test("why-lines vary repeated same-venue stems inside one section", () => {
  const first = makeRankedEvent({
    id: "sea-one",
    title: "SeaMonster One",
    artist: "SeaMonster One",
    sourceName: "SeaMonster Lounge",
    venue: "SeaMonster Lounge",
    date: "2026-05-01",
    time: "7:30 PM",
    url: "https://www.seamonsterlounge.com/event-info/one",
    score: 30
  });
  const second = makeRankedEvent({
    id: "sea-two",
    title: "SeaMonster Two",
    artist: "SeaMonster Two",
    sourceName: "SeaMonster Lounge",
    venue: "SeaMonster Lounge",
    date: "2026-05-01",
    time: "8:30 PM",
    url: "https://www.seamonsterlounge.com/event-info/two",
    score: 29
  });

  const output = generateEmailPreview(new Date("2026-05-01T12:00:00-07:00"), [first, second]);
  const whyLines = Array.from(output.matchAll(/Why it looks good: (.*)/g), (match) => match[1]);

  assert.equal(whyLines.length, 2);
  assert.notEqual(whyLines[0], whyLines[1]);
  assert.match(whyLines[0], /Credible local club show at SeaMonster/);
  assert.match(whyLines[1], /Worth a look if you want a smaller local show/);
});

test("why-lines avoid banned editorial phrases", () => {
  const events = [
    makeRankedEvent({
      id: "album-release-copy",
      title: "Guest Directors (Album Release) with Model Shop",
      artist: "Guest Directors (Album Release) with Model Shop",
      sourceName: "Conor Byrne Pub",
      venue: "Conor Byrne Pub",
      date: "2026-05-02",
      time: "9:00 PM",
      url: "https://www.conorbyrnepub.com/#/events/album",
      score: 25
    }),
    makeRankedEvent({
      id: "tribute-copy",
      title: "Fire to Wolves, Harsh Reality (A tribute to WEEN)",
      artist: "Fire to Wolves, Harsh Reality (A tribute to WEEN)",
      sourceName: "Skylark Cafe",
      venue: "Skylark Cafe",
      date: "2026-05-03",
      time: "7:00 PM",
      url: "https://www.skylarkcafe.com/global-events/fire-to-wolves",
      score: 24
    }),
    makeRankedEvent({
      id: "late-copy",
      title: "Funky 2 Death",
      artist: "Funky 2 Death",
      sourceName: "SeaMonster Lounge",
      venue: "SeaMonster Lounge",
      date: "2026-05-04",
      time: "10:00 PM",
      url: "https://www.seamonsterlounge.com/event-info/funky",
      score: 23
    })
  ];

  const output = generateWeeklyEmailPreview(
    new Date("2026-05-01T12:00:00-07:00"),
    events,
    "2026-05-01",
    "2026-05-08"
  );
  const whyText = Array.from(output.matchAll(/Why it looks good: (.*)/g), (match) => match[1].toLowerCase()).join("\n");

  assert.match(output, /Why it looks good: Tribute show with a clear hook for WEEN fans at Skylark\./);
  assert.doesNotMatch(whyText, /supported by|lane|occasion energy|nightlife-shaped|discovery upside|compelling|elevated|robust|standout|worth a look|strong option|musicianship-first|crowd energy|vibe|local-scene feel|source material|single release show/);
});

test("daily and weekly email recommendations omit My take and keep the reason and availability", () => {
  const now = new Date("2026-05-01T12:00:00-07:00");
  const events = [makeRankedEvent({ title: "Example Concert (Sold out)", artist: "Example Concert (Sold out)", date: "2026-05-01" })];
  const formats = [
    generateEmailPreview(now, events),
    generateEmailHtml(now, events),
    generateWeeklyEmailPreview(now, events, "2026-05-01", "2026-05-08"),
    generateWeeklyEmailHtml(now, events, "2026-05-01", "2026-05-08")
  ];

  for (const output of formats) {
    assert.doesNotMatch(output, /My take:/);
    assert.match(output, /Why it looks good:/);
    assert.match(output, /Availability:(?:<\/strong>)? Sold out/);
  }
});

test("generic weekly why-line uses this-week wording", () => {
  const event = makeRankedEvent({
    sourceName: "Sunset Tavern",
    venue: "Sunset Tavern",
    url: "https://link.dice.fm/example"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-25T19:00:00-07:00"),
    [event],
    "2026-04-25",
    "2026-05-02"
  );

  assert.match(output, /Why it looks good: Looks like a decent live-music option for this week/);
  assert.doesNotMatch(output, /Why it looks good: Looks like a decent live-music option for tonight/);
});

test("weekly Slack report is paste-friendly and keeps styled titles clean", () => {
  const event = makeRankedEvent({
    id: "faux-paws",
    title: "The Faux Paws w/ Eli West *partially seated*",
    artist: "The Faux Paws w/ Eli West *partially seated*",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/the-faux-paws-w-eli-tractor-tickets/14796833?pl=tractor&REFID=clientsitewp",
    date: "2026-05-20",
    time: "07:30 PM",
    score: 30,
    verdict: "Go"
  });

  const output = generateWeeklySlackReport([event], "2026-05-14", "2026-05-21");

  assert.match(output, /The Faux Paws w\/ Eli West partially seated — Tractor Tavern/);
  assert.doesNotMatch(output, /\*The Faux Paws w\/ Eli West \*partially seated\*\*/);
  assert.doesNotMatch(output, /<https:\/\/www\.ticketweb\.com/);
  assert.doesNotMatch(output, /%7CTractor\/TicketWeb listing/);
  assert.match(output, /Source: Tractor\/TicketWeb listing/);
  assert.doesNotMatch(output, /https:\/\/www\.ticketweb\.com\/event\/the-faux-paws-w-eli-tractor-tickets/);
});

test("weekly Slack highlight blurbs stay short and do not include email take copy", () => {
  const event = makeRankedEvent({
    id: "craetorus",
    title: "Craetorus EP Release Show w/ Shelby Natasha, Bonita Fishwife",
    artist: "Craetorus EP Release Show w/ Shelby Natasha, Bonita Fishwife",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/craetorus-ep-release-show-w-tractor-tickets/14848243",
    date: "2026-05-19",
    time: "07:30 PM",
    score: 30,
    verdict: "Go"
  });

  const output = generateWeeklySlackReport([event], "2026-05-14", "2026-05-21");

  assert.match(output, /Cool EP release show at Tractor\./);
  assert.doesNotMatch(output, /stronger one-night-only/);
  assert.doesNotMatch(output, /Worth prioritizing over a generic club night/);
});

test("weekly Slack report includes ticket text for highlights and also-worth rows", () => {
  const tractor = makeRankedEvent({
    id: "tractor-ticket",
    title: "The Faux Paws w/ Eli West",
    artist: "The Faux Paws w/ Eli West",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/faux-paws",
    date: "2026-05-20",
    time: "07:30 PM",
    ticketPriceText: "$25.08",
    score: 40,
    verdict: "Go"
  });
  const jazzAlley = makeRankedEvent({
    id: "jazz-ticket",
    title: "Stanley Clarke",
    artist: "Stanley Clarke",
    venue: "Dimitriou's Jazz Alley",
    sourceName: "Dimitriou's Jazz Alley",
    url: "https://www.jazzalley.com/www-home/artist.jsp?shownum=8774",
    date: "2026-05-15",
    time: "7:30 PM",
    ticketPriceText: "$48.50",
    score: 39,
    verdict: "Go"
  });
  const filler = [1, 2, 3, 4].map((index) => makeRankedEvent({
    id: `filler-${index}`,
    title: `Filler Show ${index}`,
    artist: `Filler Show ${index}`,
    venue: `Filler Venue ${index}`,
    sourceName: `Filler Source ${index}`,
    url: `https://example.com/filler-${index}`,
    date: `2026-05-${15 + index}`,
    time: "8:00 PM",
    score: 30 - index,
    verdict: "Go"
  }));
  const bakes = makeRankedEvent({
    id: "bakes-ticket",
    title: "Massy Ferguson : Amplified Americana Originals &amp; Covers",
    artist: "Massy Ferguson : Amplified Americana Originals &amp; Covers",
    venue: "Bake's Place",
    sourceName: "Bake's Place",
    url: "https://bakesplacebellevue.com/bellevue-bellevue-bake-s-place-bar-and-bistro-live-music",
    date: "2026-05-15",
    time: "08:00 PM - 09:30 PM",
    ticketPriceText: "$20 music charge / $25 food minimum",
    score: 20,
    verdict: "Go"
  });
  const seaMonster = makeRankedEvent({
    id: "sea-no-ticket",
    title: "Extra Thick",
    artist: "Extra Thick",
    venue: "SeaMonster Lounge",
    sourceName: "SeaMonster Lounge",
    url: "https://example.com/extra-thick",
    date: "2026-05-16",
    time: "8:00 PM",
    score: 19,
    verdict: "Go"
  });

  const output = generateWeeklySlackReport(
    [tractor, jazzAlley, ...filler, bakes, seaMonster],
    "2026-05-14",
    "2026-05-21"
  );

  assert.match(output, /The Faux Paws w\/ Eli West — Tractor Tavern[\s\S]*Tickets: \$25\.08[\s\S]*Source: Tractor\/TicketWeb listing/);
  assert.match(output, /Stanley Clarke — Dimitriou's Jazz Alley[\s\S]*Tickets: \$48\.50/);
  assert.match(output, /\*Also Worth a Look\*/);
  assert.match(output, /• Massy Ferguson : Amplified Americana Originals & Covers — Bake's Place\n  Fri, May 15 · 08:00 PM - 09:30 PM · Tickets: \$20 music charge \/ \$25 food minimum\n\n• Extra Thick — SeaMonster Lounge\n  Sat, May 16 · 8:00 PM/);
  assert.doesNotMatch(output, /Massy Ferguson[\s\S]*Source: Bake's Place event page/);
  assert.doesNotMatch(output, /Extra Thick[\s\S]*Tickets:/);
  assert.doesNotMatch(output, /Extra Thick[\s\S]*Source:/);
  assert.doesNotMatch(output, /&amp; Covers/);
  assert.doesNotMatch(output, /https?:\/\//);
});

test("daily preview separates Go highlights from Maybe also-worth-checking items", () => {
  const olllam = makeRankedEvent({
    id: "olllam",
    title: "the olllam w/ Lila Forde",
    artist: "the olllam w/ Lila Forde",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/olllam",
    score: 18,
    verdict: "Go"
  });
  const karrin = makeRankedEvent({
    id: "karrin",
    title: "Karrin Allyson",
    artist: "Karrin Allyson",
    venue: "Dimitriou's Jazz Alley",
    sourceName: "Dimitriou's Jazz Alley",
    url: "https://www.jazzalley.com/www-home/artist.jsp?shownum=8764",
    score: 17,
    verdict: "Go"
  });
  const dervish = makeRankedEvent({
    id: "dervish",
    title: "Dervish",
    artist: "Dervish",
    venue: "The Triple Door",
    sourceName: "The Triple Door",
    url: "https://thetripledoor.net/event/6337819/743008797/dervish",
    score: 16,
    verdict: "Go"
  });
  const alice = makeRankedEvent({
    id: "alice",
    title: "Alice Phoebe Lou",
    artist: "Alice Phoebe Lou",
    venue: "The Neptune Theatre",
    sourceName: "STG Presents",
    url: "https://www.stgpresents.org/events/alice-phoebe-lou/",
    score: 5,
    verdict: "Maybe"
  });
  const helloween = makeRankedEvent({
    id: "helloween",
    title: "Helloween",
    artist: "Helloween",
    venue: "The Paramount Theatre",
    sourceName: "STG Presents",
    url: "https://www.stgpresents.org/events/helloween/",
    score: 4,
    verdict: "Maybe"
  });
  const quiltSessions = makeRankedEvent({
    id: "quilt-sessions",
    title: "The Quilt Sessions: April",
    artist: "The Quilt Sessions: April",
    venue: "The Royal Room",
    sourceName: "The Royal Room",
    url: "https://theroyalroomseattle.com/event/the-quilt-sessions-april26-3/",
    score: -2,
    verdict: "Skip",
    classification: {
      isLikelyMusic: false,
      musicConfidence: "Low",
      eventType: "unknown",
      fitReason: "fixture fit reason"
    }
  });

  const output = generateEmailPreview(
    new Date("2026-04-28T12:00:00-07:00"),
    [olllam, karrin, dervish, alice, helloween, quiltSessions]
  );
  const highlightsSection = output.slice(output.indexOf("## Tonight’s Highlights"), output.indexOf("## Also Worth Checking"));
  const alsoWorthCheckingSection = output.slice(output.indexOf("## Also Worth Checking"), output.indexOf("## All Evaluated Shows"));
  const evaluatedSection = output.slice(output.indexOf("## All Evaluated Shows"));

  assert.match(highlightsSection, /### the olllam w\/ Lila Forde/);
  assert.match(highlightsSection, /### Karrin Allyson/);
  assert.match(highlightsSection, /### Dervish/);
  assert.doesNotMatch(highlightsSection, /### Alice Phoebe Lou/);
  assert.doesNotMatch(highlightsSection, /### Helloween/);
  assert.match(alsoWorthCheckingSection, /### Alice Phoebe Lou/);
  assert.match(alsoWorthCheckingSection, /### Helloween/);
  assert.match(evaluatedSection, /The Quilt Sessions: April/);
  assert.doesNotMatch(evaluatedSection, /Alice Phoebe Lou/);
  assert.doesNotMatch(evaluatedSection, /Helloween/);
});

test("daily top sections apply light venue caps when one venue has many high-scoring events", () => {
  const seaMonsterOne = makeRankedEvent({
    id: "sea-one",
    title: "SeaMonster One",
    artist: "SeaMonster One",
    venue: "SeaMonster Lounge",
    sourceName: "SeaMonster Lounge",
    url: "https://www.seamonsterlounge.com/event-info/one",
    score: 30,
    verdict: "Go"
  });
  const seaMonsterTwo = makeRankedEvent({
    id: "sea-two",
    title: "SeaMonster Two",
    artist: "SeaMonster Two",
    venue: "SeaMonster Lounge",
    sourceName: "SeaMonster Lounge",
    url: "https://www.seamonsterlounge.com/event-info/two",
    score: 29,
    verdict: "Go"
  });
  const seaMonsterThree = makeRankedEvent({
    id: "sea-three",
    title: "SeaMonster Three",
    artist: "SeaMonster Three",
    venue: "SeaMonster Lounge",
    sourceName: "SeaMonster Lounge",
    url: "https://www.seamonsterlounge.com/event-info/three",
    score: 28,
    verdict: "Go"
  });
  const tractor = makeRankedEvent({
    id: "tractor",
    title: "Tractor Pick",
    artist: "Tractor Pick",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/tractor",
    score: 18,
    verdict: "Go"
  });

  const output = generateEmailPreview(
    new Date("2026-04-29T12:00:00-07:00"),
    [seaMonsterOne, seaMonsterTwo, seaMonsterThree, tractor]
  );
  const highlightsSection = output.slice(output.indexOf("## Tonight’s Highlights"), output.indexOf("## All Evaluated Shows"));

  assert.match(highlightsSection, /### SeaMonster One/);
  assert.match(highlightsSection, /### SeaMonster Two/);
  assert.doesNotMatch(highlightsSection, /### SeaMonster Three/);
  assert.match(highlightsSection, /### Tractor Pick/);
});

test("daily evaluated music left out by caps has a bold title and no ranking note", () => {
  const picks = ["One", "Two", "Three"].map((name, index) => makeRankedEvent({
    id: `highlight-${index}`,
    title: `Highlight ${name}`,
    artist: `Highlight ${name}`,
    venue: `Venue ${name}`,
    sourceName: `Venue ${name}`,
    score: 16 - index,
    verdict: "Go"
  }));
  const cappedOut = makeRankedEvent({
    id: "capped-out",
    title: "Good Capped Out Pick",
    artist: "Good Capped Out Pick",
    venue: "Another Venue",
    sourceName: "Another Venue",
    score: 8,
    verdict: "Go"
  });

  const output = generateEmailPreview(
    new Date("2026-04-29T12:00:00-07:00"),
    [...picks, cappedOut]
  );

  assert.match(output, /Good Capped Out Pick — Another Venue \[Event page\]/);
  const html = generateEmailHtml(new Date("2026-04-29T12:00:00-07:00"), [...picks, cappedOut]);
  assert.match(html, /<strong>Good Capped Out Pick<\/strong> — Another Venue/);
  assert.doesNotMatch(output, /Good Capped Out Pick .* already covered in the highlights/);
});

test("evaluated shows label event formats and bold titles in daily and weekly email", () => {
  const shows = [
    makeRankedEvent({ id: "jam", title: "Monday Open Jam", artist: undefined, verdict: "Skip" }),
    makeRankedEvent({ id: "mic", title: "Neighborhood Open Mic", artist: undefined, verdict: "Skip" }),
    makeRankedEvent({
      id: "comedy", title: "Evening with Pat", artist: undefined, verdict: "Skip",
      classification: { isLikelyMusic: false, musicConfidence: "High", eventType: "comedy", fitReason: "Stand-up" }
    }),
    makeRankedEvent({ id: "burlesque", title: "Midnight Burlesque", artist: undefined, verdict: "Skip" }),
    makeRankedEvent({ id: "music", title: "Regular Band", artist: undefined, verdict: "Skip" })
  ];
  const date = new Date("2026-04-25T12:00:00-07:00");
  const daily = generateEmailHtml(date, shows);
  const weekly = generateWeeklyEmailHtml(date, shows, "2026-04-25", "2026-05-02");

  for (const html of [daily, weekly]) {
    assert.match(html, /<strong>Monday Open Jam<\/strong> — Test Venue — Open jam </);
    assert.match(html, /<strong>Neighborhood Open Mic<\/strong> — Test Venue — Open mic </);
    assert.match(html, /<strong>Evening with Pat<\/strong> — Test Venue — Comedy </);
    assert.match(html, /<strong>Midnight Burlesque<\/strong> — Test Venue — Burlesque </);
    assert.match(html, /<strong>Regular Band<\/strong> — Test Venue <a/);
  }
});

test("daily html includes Also Worth Checking when Maybe items are present", () => {
  const highlight = makeRankedEvent({
    id: "highlight",
    title: "Strong Pick",
    artist: "Strong Pick",
    verdict: "Go",
    score: 12
  });
  const maybe = makeRankedEvent({
    id: "maybe",
    title: "Maybe Pick",
    artist: "Maybe Pick",
    verdict: "Maybe",
    score: 4
  });

  const html = generateEmailHtml(new Date("2026-04-28T12:00:00-07:00"), [highlight, maybe]);

  assert.match(html, /<h2>Also Worth Checking<\/h2>/);
  assert.ok(html.indexOf("<h3>Maybe Pick</h3>") > html.indexOf("<h2>Also Worth Checking</h2>"));
});

test("html output includes clickable anchor tags", () => {
  const event = makeRankedEvent({
    sourceName: "The Royal Room",
    venue: "The Royal Room",
    url: "https://theroyalroomseattle.com/event/example"
  });

  const html = generateEmailHtml(new Date("2026-04-25T19:00:00-07:00"), [event]);
  assert.match(html, /<a href="https:\/\/theroyalroomseattle\.com\/event\/example">Royal Room event page<\/a>/);
});

test("weekly preview groups evaluated shows by day", () => {
  const highlight = makeRankedEvent({
    title: "Monday Highlight",
    artist: "Monday Highlight",
    date: "2026-04-27",
    verdict: "Go"
  });
  const remaining = makeRankedEvent({
    id: "remaining-event",
    title: "Tuesday Event",
    artist: "Tuesday Event",
    date: "2026-04-28",
    verdict: "Skip",
    classification: {
      isLikelyMusic: false,
      musicConfidence: "Low",
      eventType: "talk",
      fitReason: "fixture fit reason"
    }
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-25T19:00:00-07:00"),
    [highlight, remaining],
    "2026-04-25",
    "2026-05-02"
  );

  assert.match(output, /## This Week’s Highlights/);
  assert.match(output, /## Evaluated Shows by Day/);
  assert.match(output, /### Tuesday, April 28/);
  assert.match(output, /Tuesday Event — Test Venue/);
});

test("weekly report can omit evaluated shows by day", () => {
  const event = makeRankedEvent({
    title: "Summary Event",
    artist: "Summary Event",
    date: "2026-04-28",
    verdict: "Go"
  });

  const preview = generateWeeklyEmailPreview(
    new Date("2026-04-25T19:00:00-07:00"),
    [event],
    "2026-04-25",
    "2026-05-02",
    { includeEvaluatedShows: false }
  );
  const html = generateWeeklyEmailHtml(
    new Date("2026-04-25T19:00:00-07:00"),
    [event],
    "2026-04-25",
    "2026-05-02",
    { includeEvaluatedShows: false }
  );

  assert.doesNotMatch(preview, /## Evaluated Shows by Day/);
  assert.doesNotMatch(html, /<h2>Evaluated Shows by Day<\/h2>/);
});

test("weekly preview dedupes repeated multi-night highlights but keeps dated events by day", () => {
  const runNightOne = makeRankedEvent({
    id: "vincent-night-one",
    title: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman NIGHT ONE",
    artist: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman NIGHT ONE",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/night-one",
    date: "2026-04-30",
    time: "8:30 PM",
    score: 20,
    verdict: "Go"
  });
  const runNightTwo = makeRankedEvent({
    id: "vincent-night-two",
    title: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman NIGHT TWO",
    artist: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman NIGHT TWO",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/night-two",
    date: "2026-05-01",
    time: "8:30 PM",
    score: 19,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [runNightOne, runNightTwo],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /### KEXP's Roadhouse Presents: Vincent Neil Emerson w\/ Kade Hoffman/);
  assert.doesNotMatch(output, /### .*BOTH SHOWS/);
  assert.doesNotMatch(output, /### .*NIGHT ONE/);
  assert.doesNotMatch(output, /### .*NIGHT TWO/);
  assert.match(output, /- Dates: Thu, Apr 30, Fri, May 1/);
  assert.match(output, /### Thursday, April 30\n- .*NIGHT ONE/);
  assert.match(output, /### Friday, May 1\n- .*NIGHT TWO/);
});

test("weekly preview groups Sunset album-release night runs but keeps nightly evaluated entries", () => {
  const nightOne = makeRankedEvent({
    id: "zookraught-night-one",
    title: "Zookraught Album Release Night 1 w/ Constant Lovers, OGRE, Miscomings",
    artist: "Zookraught, OGRE, Miscomings, Constant Lovers",
    venue: "Sunset Tavern",
    sourceName: "Sunset Tavern",
    url: "https://link.dice.fm/night-one",
    date: "2026-05-01",
    time: "9:00 PM",
    score: 14,
    verdict: "Go"
  });
  const nightTwo = makeRankedEvent({
    id: "zookraught-night-two",
    title: "Zookraught Album Release Night 2 w/ Black Ends, LOOLOWNINGEN, All of Our Cornbread",
    artist: "Zookraught, Black Ends, LOOLOWNINGEN & THE FAR EAST IDIOTS",
    venue: "Sunset Tavern",
    sourceName: "Sunset Tavern",
    url: "https://link.dice.fm/night-two",
    date: "2026-05-02",
    time: "9:00 PM",
    score: 14,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-29T12:00:00-07:00"),
    [nightOne, nightTwo],
    "2026-04-29",
    "2026-05-06"
  );

  assert.match(output, /### Zookraught Album Release/);
  assert.doesNotMatch(output, /### Zookraught, OGRE, Miscomings, Constant Lovers/);
  assert.doesNotMatch(output, /### Zookraught, Black Ends, LOOLOWNINGEN/);
  assert.match(output, /- Dates: Fri, May 1, Sat, May 2/);
  assert.match(output, /### Friday, May 1[\s\S]*Zookraught, OGRE, Miscomings, Constant Lovers/);
  assert.match(output, /### Saturday, May 2[\s\S]*Zookraught, Black Ends, LOOLOWNINGEN & THE FAR EAST IDIOTS/);
});

test("weekly display titles remove decorative standalone emojis near punctuation", () => {
  const luckyTown = makeRankedEvent({
    id: "luckytown",
    title: "🎸 LuckyTown: A High-Octane Tribute to The Boss 🎸",
    artist: "🎸 LuckyTown: A High-Octane Tribute to The Boss 🎸",
    venue: "Bake's Place",
    sourceName: "Bake's Place",
    url: "https://bakesplacebellevue.com/luckytown",
    date: "2026-05-09",
    score: 30,
    verdict: "Go"
  });
  const takenByTheSky = makeRankedEvent({
    id: "taken-by-the-sky",
    title: "🌙 Taken By The Sky: A Fleetwood Mac Experience 🌙: Two Shows",
    artist: "🌙 Taken By The Sky: A Fleetwood Mac Experience 🌙: Two Shows",
    venue: "The Triple Door",
    sourceName: "The Triple Door",
    url: "https://thetripledoor.net/taken-by-the-sky",
    date: "2026-05-10",
    score: 29,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-05-09T12:00:00-07:00"),
    [luckyTown, takenByTheSky],
    "2026-05-09",
    "2026-05-16",
    { includeEvaluatedShows: false }
  );

  assert.match(output, /### LuckyTown: A High-Octane Tribute to The Boss/);
  assert.match(output, /### Taken By The Sky: A Fleetwood Mac Experience: Two Shows/);
  assert.doesNotMatch(output, /### .*🎸/);
  assert.doesNotMatch(output, /### .*🌙/);
});

test("weekly evaluated show titles decode hex HTML apostrophe entities", () => {
  const event = makeRankedEvent({
    id: "mikes-emo-band",
    title: "Mike&#x27;s Emo Band, Less Than Three, Pink-182",
    artist: "Mike&#x27;s Emo Band, Less Than Three, Pink-182",
    venue: "The Funhouse",
    sourceName: "El Corazon",
    url: "https://www.elcorazonseattle.com/shows/mikes-emo-band",
    date: "2026-05-12",
    score: 4,
    verdict: "Maybe"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-05-10T12:00:00-07:00"),
    [event],
    "2026-05-10",
    "2026-05-17"
  );

  assert.match(output, /Mike's Emo Band, Less Than Three, Pink-182/);
  assert.doesNotMatch(output, /Mike&#x27;s Emo Band/);
});

test("weekly preview caps highlights and adds also worth a look", () => {
  const events = Array.from({ length: 8 }, (_, index) => makeRankedEvent({
    id: `weekly-pick-${index + 1}`,
    title: `Weekly Pick ${index + 1}`,
    artist: `Weekly Pick ${index + 1}`,
    venue: `Venue ${index + 1}`,
    sourceName: `Source ${index + 1}`,
    url: `https://example.com/weekly-pick-${index + 1}`,
    date: `2026-05-0${Math.min(index + 1, 5)}`,
    score: 30 - index,
    verdict: "Go"
  }));

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    events,
    "2026-04-26",
    "2026-05-03"
  );
  const highlightsSection = output.slice(output.indexOf("## This Week’s Highlights"), output.indexOf("## Also Worth a Look"));
  const alsoWorthSection = output.slice(output.indexOf("## Also Worth a Look"), output.indexOf("## Evaluated Shows by Day"));

  assert.equal((highlightsSection.match(/^### /gm) ?? []).length, 6);
  assert.match(highlightsSection, /### Weekly Pick 1/);
  assert.match(highlightsSection, /### Weekly Pick 6/);
  assert.doesNotMatch(highlightsSection, /### Weekly Pick 7/);
  assert.match(alsoWorthSection, /### Weekly Pick 7/);
  assert.match(alsoWorthSection, /### Weekly Pick 8/);
  assert.match(output, /Weekly Pick 7 — Venue 7 \[Event page\]/);
  assert.doesNotMatch(alsoWorthSection, /### Weekly Pick 1/);
});

test("weekly html includes Also Worth a Look when secondary picks exist", () => {
  const events = Array.from({ length: 7 }, (_, index) => makeRankedEvent({
    id: `html-weekly-pick-${index + 1}`,
    title: `HTML Weekly Pick ${index + 1}`,
    artist: `HTML Weekly Pick ${index + 1}`,
    venue: `HTML Venue ${index + 1}`,
    sourceName: `HTML Source ${index + 1}`,
    url: `https://example.com/html-weekly-pick-${index + 1}`,
    date: "2026-05-01",
    score: 30 - index,
    verdict: "Go"
  }));

  const html = generateWeeklyEmailHtml(
    new Date("2026-04-26T12:00:00-07:00"),
    events,
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(html, /<h2>Also Worth a Look<\/h2>/);
  assert.ok(html.indexOf("<h3>HTML Weekly Pick 7</h3>") > html.indexOf("<h2>Also Worth a Look</h2>"));
});

test("weekly html renders thumbnails only for usable image URLs", () => {
  const withImage = makeRankedEvent({
    id: "weekly-image",
    title: "Weekly Image Pick",
    artist: "Weekly Image Pick",
    venue: "SeaMonster Lounge",
    sourceName: "SeaMonster Lounge",
    date: "2026-05-01",
    imageUrl: "https://www.seamonsterlounge.com/images/weekly.jpg",
    imageAlt: "Weekly Image Pick poster",
    score: 30
  });
  const invalidImage = makeRankedEvent({
    id: "weekly-invalid-image",
    title: "Weekly Invalid Image Pick",
    artist: "Weekly Invalid Image Pick",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    date: "2026-05-01",
    imageUrl: "http://example.com/not-rendered.jpg",
    score: 29
  });
  const placeholderImage = makeRankedEvent({
    id: "weekly-placeholder-image",
    title: "Weekly Placeholder Image Pick",
    artist: "Weekly Placeholder Image Pick",
    venue: "Bake's Place",
    sourceName: "Bake's Place",
    date: "2026-05-01",
    imageUrl: "https://example.com/images/placeholder.jpg",
    score: 28
  });
  const malformedImage = makeRankedEvent({
    id: "weekly-malformed-image",
    title: "Weekly Malformed Image Pick",
    artist: "Weekly Malformed Image Pick",
    venue: "The Royal Room",
    sourceName: "The Royal Room",
    date: "2026-05-01",
    imageUrl: "not-a-url",
    score: 27
  });

  const html = generateWeeklyEmailHtml(
    new Date("2026-05-01T12:00:00-07:00"),
    [withImage, invalidImage, placeholderImage, malformedImage],
    "2026-05-01",
    "2026-05-08"
  );
  const preview = generateWeeklyEmailPreview(
    new Date("2026-05-01T12:00:00-07:00"),
    [withImage],
    "2026-05-01",
    "2026-05-08"
  );

  assert.match(html, /<img src="https:\/\/www\.seamonsterlounge\.com\/images\/weekly\.jpg" width="112" alt="Weekly Image Pick poster"/);
  assert.doesNotMatch(html, /http:\/\/example\.com\/not-rendered\.jpg/);
  assert.doesNotMatch(html, /placeholder\.jpg/);
  assert.doesNotMatch(html, /not-a-url/);
  assert.match(html, /<h3>Weekly Invalid Image Pick<\/h3><ul>/);
  assert.match(html, /<h3>Weekly Placeholder Image Pick<\/h3><ul>/);
  assert.match(html, /<h3>Weekly Malformed Image Pick<\/h3><ul>/);
  assert.doesNotMatch(preview, /weekly\.jpg/);
});

test("tonight html renders usable thumbnails and suppresses broken image artifacts", () => {
  const withImage = makeRankedEvent({
    id: "tonight-image",
    title: "Tonight Image Pick",
    artist: "Tonight Image Pick",
    venue: "SeaMonster Lounge",
    sourceName: "SeaMonster Lounge",
    date: "2026-05-01",
    imageUrl: "https://www.seamonsterlounge.com/images/tonight.jpg",
    score: 30
  });
  const withoutImage = makeRankedEvent({
    id: "tonight-no-image",
    title: "Tonight No Image Pick",
    artist: "Tonight No Image Pick",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    date: "2026-05-01",
    score: 29
  });
  const malformedImage = makeRankedEvent({
    id: "tonight-bad-image",
    title: "Tonight Bad Image Pick",
    artist: "Tonight Bad Image Pick",
    venue: "The Royal Room",
    sourceName: "The Royal Room",
    date: "2026-05-01",
    imageUrl: "https://example.com/bad image.jpg",
    score: 28
  });

  const html = generateEmailHtml(new Date("2026-05-01T12:00:00-07:00"), [withImage, withoutImage, malformedImage]);

  assert.match(html, /<img src="https:\/\/www\.seamonsterlounge\.com\/images\/tonight\.jpg" width="112" alt="Tonight Image Pick event image"/);
  assert.doesNotMatch(html, /bad image\.jpg/);
  assert.match(html, /<h3>Tonight No Image Pick<\/h3><ul>/);
  assert.match(html, /<h3>Tonight Bad Image Pick<\/h3><ul>/);
});

test("weekly top sections skip generic Royal Room happy hour listings", () => {
  const strongPicks = Array.from({ length: 8 }, (_, index) => makeRankedEvent({
    id: `strong-weekly-${index + 1}`,
    title: `Strong Weekly ${index + 1}`,
    artist: `Strong Weekly ${index + 1}`,
    venue: `Venue ${index + 1}`,
    sourceName: `Source ${index + 1}`,
    url: `https://example.com/strong-weekly-${index + 1}`,
    date: `2026-05-0${Math.min(index + 1, 5)}`,
    score: 30 - index,
    verdict: "Go"
  }));
  const happyHour = makeRankedEvent({
    id: "happy-hour-sheryl",
    title: "Happy Hour with Sheryl Wiser",
    artist: "Happy Hour with Sheryl Wiser",
    venue: "The Royal Room",
    sourceName: "The Royal Room",
    url: "https://theroyalroomseattle.com/event/happy-hour-sheryl-wiser/",
    date: "2026-05-01",
    score: 29,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [strongPicks[0], happyHour, ...strongPicks.slice(1)],
    "2026-04-26",
    "2026-05-03"
  );
  const topSections = output.slice(output.indexOf("## This Week’s Highlights"), output.indexOf("## Evaluated Shows by Day"));
  const evaluatedSection = output.slice(output.indexOf("## Evaluated Shows by Day"));

  assert.doesNotMatch(topSections, /### Happy Hour with Sheryl Wiser/);
  assert.match(evaluatedSection, /Happy Hour with Sheryl Wiser — The Royal Room/);
  assert.doesNotMatch(evaluatedSection, /Happy Hour with Sheryl Wiser[^\n]*Also worth a look above\./);
  assert.doesNotMatch(evaluatedSection, /Happy Hour with Sheryl Wiser[^\n]*Highlighted above\./);
});

test("weekly top sections skip generic Conor Byrne community listings", () => {
  const strongPicks = Array.from({ length: 8 }, (_, index) => makeRankedEvent({
    id: `strong-conor-weekly-${index + 1}`,
    title: `Strong Conor Weekly ${index + 1}`,
    artist: `Strong Conor Weekly ${index + 1}`,
    venue: `Venue ${index + 1}`,
    sourceName: `Source ${index + 1}`,
    url: `https://example.com/strong-conor-weekly-${index + 1}`,
    date: `2026-05-0${Math.min(index + 1, 5)}`,
    score: 30 - index,
    verdict: "Go"
  }));
  const songShare = makeRankedEvent({
    id: "sunday-song-share",
    title: "Sunday Song Share",
    artist: "Sunday Song Share",
    venue: "Conor Byrne Pub",
    sourceName: "Conor Byrne Pub",
    url: "https://www.conorbyrnepub.com/#/events",
    date: "2026-05-03",
    score: 29,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [strongPicks[0], songShare, ...strongPicks.slice(1)],
    "2026-04-26",
    "2026-05-03"
  );
  const topSections = output.slice(output.indexOf("## This Week’s Highlights"), output.indexOf("## Evaluated Shows by Day"));
  const evaluatedSection = output.slice(output.indexOf("## Evaluated Shows by Day"));

  assert.doesNotMatch(topSections, /### Sunday Song Share/);
  assert.match(evaluatedSection, /Sunday Song Share — Conor Byrne Pub/);
  assert.doesNotMatch(evaluatedSection, /Sunday Song Share[^\n]*Also worth a look above\./);
  assert.doesNotMatch(evaluatedSection, /Sunday Song Share[^\n]*Highlighted above\./);
});

test("weekly top sections allow specific Conor Byrne album-release bills", () => {
  const strongPicks = Array.from({ length: 6 }, (_, index) => makeRankedEvent({
    id: `strong-conor-release-${index + 1}`,
    title: `Strong Conor Release ${index + 1}`,
    artist: `Strong Conor Release ${index + 1}`,
    venue: `Venue ${index + 1}`,
    sourceName: `Source ${index + 1}`,
    url: `https://example.com/strong-conor-release-${index + 1}`,
    date: `2026-05-0${Math.min(index + 1, 5)}`,
    score: 30 - index,
    verdict: "Go"
  }));
  const albumRelease = makeRankedEvent({
    id: "guest-directors-album-release",
    title: "Guest Directors (Album Release) with Model Shop & Planets in the Ocean",
    artist: "Guest Directors (Album Release) with Model Shop & Planets in the Ocean",
    venue: "Conor Byrne Pub",
    sourceName: "Conor Byrne Pub",
    url: "https://tickets.venuepilot.com/e/guest-directors-album-release",
    date: "2026-05-02",
    score: 23,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [...strongPicks, albumRelease],
    "2026-04-26",
    "2026-05-03"
  );
  const topSections = output.slice(output.indexOf("## This Week’s Highlights"), output.indexOf("## Evaluated Shows by Day"));

  assert.match(topSections, /### Guest Directors \(Album Release\) with Model Shop & Planets in the Ocean/);
});

test("weekly top sections allow Royal Room happy hour listings with strong music signals", () => {
  const strongPicks = Array.from({ length: 6 }, (_, index) => makeRankedEvent({
    id: `strong-weekly-signal-${index + 1}`,
    title: `Strong Weekly Signal ${index + 1}`,
    artist: `Strong Weekly Signal ${index + 1}`,
    venue: `Venue ${index + 1}`,
    sourceName: `Source ${index + 1}`,
    url: `https://example.com/strong-weekly-signal-${index + 1}`,
    date: `2026-05-0${Math.min(index + 1, 5)}`,
    score: 30 - index,
    verdict: "Go"
  }));
  const happyHourTrio = makeRankedEvent({
    id: "happy-hour-trio",
    title: "Happy Hour Trio Album Release",
    artist: "Happy Hour Trio Album Release",
    venue: "The Royal Room",
    sourceName: "The Royal Room",
    url: "https://theroyalroomseattle.com/event/happy-hour-trio-album-release/",
    date: "2026-05-01",
    score: 23,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [...strongPicks, happyHourTrio],
    "2026-04-26",
    "2026-05-03"
  );
  const topSections = output.slice(output.indexOf("## This Week’s Highlights"), output.indexOf("## Evaluated Shows by Day"));

  assert.match(topSections, /### Happy Hour Trio Album Release/);
});

test("single-date weekly highlights show date and time in markdown and html", () => {
  const jessie = makeRankedEvent({
    id: "jessie",
    title: "Jessie Thoreson & The Crown Fire (album release) w/ Kate Dinsmore",
    artist: "Jessie Thoreson & The Crown Fire (album release) w/ Kate Dinsmore",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/jessie",
    date: "2026-04-30",
    time: "7:30 PM",
    score: 20,
    verdict: "Go"
  });

  const preview = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [jessie],
    "2026-04-26",
    "2026-05-03"
  );
  const html = generateWeeklyEmailHtml(
    new Date("2026-04-26T12:00:00-07:00"),
    [jessie],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(preview, /### Jessie Thoreson & The Crown Fire \(album release\) w\/ Kate Dinsmore\n- Venue: Tractor Tavern\n- Date: Thu, Apr 30\n- Time: 7:30 PM/);
  assert.match(html, /<li><strong>Date:<\/strong> Thu, Apr 30<\/li><li><strong>Time:<\/strong> 7:30 PM<\/li>/);
});

test("weekly evaluated shows suppress BOTH SHOWS aggregate when nightly entries exist", () => {
  const bothShows = makeRankedEvent({
    id: "vincent-both",
    title: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman BOTH SHOWS",
    artist: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman BOTH SHOWS",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/both-shows",
    date: "2026-05-01",
    time: "8:30 PM",
    score: 25,
    verdict: "Go"
  });
  const nightOne = makeRankedEvent({
    id: "vincent-night-one",
    title: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman NIGHT ONE",
    artist: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman NIGHT ONE",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/night-one",
    date: "2026-05-01",
    time: "8:30 PM",
    score: 24,
    verdict: "Go"
  });
  const nightTwo = makeRankedEvent({
    id: "vincent-night-two",
    title: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman NIGHT TWO",
    artist: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman NIGHT TWO",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/night-two",
    date: "2026-05-02",
    time: "8:30 PM",
    score: 23,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [bothShows, nightOne, nightTwo],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /### KEXP's Roadhouse Presents: Vincent Neil Emerson w\/ Kade Hoffman/);
  assert.match(output, /- Dates: Fri, May 1, Sat, May 2/);
  assert.doesNotMatch(output, /### Friday, May 1[\s\S]*BOTH SHOWS/);
  assert.match(output, /### Friday, May 1[\s\S]*NIGHT ONE/);
  assert.match(output, /### Saturday, May 2[\s\S]*NIGHT TWO/);
});

test("weekly evaluated shows keep BOTH SHOWS listing when no nightly entries exist", () => {
  const bothShows = makeRankedEvent({
    id: "vincent-both-only",
    title: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman BOTH SHOWS",
    artist: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman BOTH SHOWS",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/both-shows",
    date: "2026-05-01",
    time: "8:30 PM",
    score: 25,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [bothShows],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /### Friday, May 1[\s\S]*BOTH SHOWS/);
});

test("weekly highlights apply a light venue diversity cap when alternatives exist", () => {
  const tractorOne = makeRankedEvent({
    id: "tractor-one",
    title: "Tractor One",
    artist: "Tractor One",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/tractor-one",
    date: "2026-04-26",
    score: 30,
    verdict: "Go"
  });
  const tractorTwo = makeRankedEvent({
    id: "tractor-two",
    title: "Tractor Two",
    artist: "Tractor Two",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/tractor-two",
    date: "2026-04-27",
    score: 29,
    verdict: "Go"
  });
  const tractorThree = makeRankedEvent({
    id: "tractor-three",
    title: "Tractor Three",
    artist: "Tractor Three",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/tractor-three",
    date: "2026-04-28",
    score: 28,
    verdict: "Go"
  });
  const jazzAlley = makeRankedEvent({
    id: "jazz-alley",
    title: "Pat Metheny Side-Eye III+",
    artist: "Pat Metheny Side-Eye III+",
    venue: "Dimitriou's Jazz Alley",
    sourceName: "Dimitriou's Jazz Alley",
    url: "https://www.jazzalley.com/www-home/artist.jsp?shownum=8739",
    date: "2026-04-29",
    score: 18,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [tractorOne, tractorTwo, tractorThree, jazzAlley],
    "2026-04-26",
    "2026-05-03"
  );
  const highlightsSection = output.includes("## Also Worth a Look")
    ? output.slice(output.indexOf("## This Week’s Highlights"), output.indexOf("## Also Worth a Look"))
    : output.slice(output.indexOf("## This Week’s Highlights"), output.indexOf("## Evaluated Shows by Day"));

  assert.match(highlightsSection, /### Tractor One/);
  assert.match(highlightsSection, /### Tractor Two/);
  assert.doesNotMatch(highlightsSection, /### Tractor Three/);
  assert.match(highlightsSection, /### Pat Metheny Side-Eye III\+/);
});

test("weekly top sections apply combined venue caps across highlights and also worth a look", () => {
  const seaMonsterEvents = Array.from({ length: 6 }, (_, index) => makeRankedEvent({
    id: `sea-${index + 1}`,
    title: `SeaMonster Pick ${index + 1}`,
    artist: `SeaMonster Pick ${index + 1}`,
    venue: "SeaMonster Lounge",
    sourceName: "SeaMonster Lounge",
    url: `https://www.seamonsterlounge.com/event-info/pick-${index + 1}`,
    date: `2026-05-0${index + 1}`,
    score: 40 - index,
    verdict: "Go"
  }));
  const otherVenueEvents = ["Tractor Tavern", "The Royal Room", "Skylark Cafe", "Bake's Place"].map((venue, index) => makeRankedEvent({
    id: `other-${index + 1}`,
    title: `${venue} Pick`,
    artist: `${venue} Pick`,
    venue,
    sourceName: venue,
    url: `https://example.com/${index + 1}`,
    date: `2026-05-0${index + 1}`,
    score: 20 - index,
    verdict: "Go"
  }));

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-29T12:00:00-07:00"),
    [...seaMonsterEvents, ...otherVenueEvents],
    "2026-04-29",
    "2026-05-06"
  );
  const topSections = output.slice(output.indexOf("## This Week’s Highlights"), output.indexOf("## Evaluated Shows by Day"));
  const seaMonsterTopSectionCount = (topSections.match(/### SeaMonster Pick/g) ?? []).length;

  assert.equal(seaMonsterTopSectionCount, 3);
  assert.match(topSections, /### Tractor Tavern Pick/);
  assert.match(topSections, /### The Royal Room Pick/);
});

test("weekly highlights apply a large-scale concert cap when club alternatives exist", () => {
  const outdoorEvents = [
    ["Marymoor Park Concerts", "Marymoor Park"],
    ["Chateau Ste. Michelle Summer Concerts", "Chateau Ste. Michelle Amphitheatre"],
    ["Woodland Park Zoo / ZooTunes", "Woodland Park Zoo"],
    ["Climate Pledge Arena", "Climate Pledge Arena"]
  ].map(([sourceName, venue], index) => makeRankedEvent({
    id: `large-scale-${index + 1}`,
    title: `Large-Scale Pick ${index + 1}`,
    artist: `Large-Scale Pick ${index + 1}`,
    venue,
    sourceName,
    url: `https://example.com/large-scale-${index + 1}`,
    date: `2026-06-0${index + 1}`,
    score: 40 - index,
    verdict: "Go"
  }));
  const clubEvents = ["Tractor Tavern", "The Royal Room", "SeaMonster Lounge", "Sunset Tavern"].map((venue, index) => makeRankedEvent({
    id: `club-${index + 1}`,
    title: `${venue} Pick`,
    artist: `${venue} Pick`,
    venue,
    sourceName: venue,
    url: `https://example.com/club-${index + 1}`,
    date: `2026-06-0${index + 1}`,
    score: 30 - index,
    verdict: "Go"
  }));

  const output = generateWeeklyEmailPreview(
    new Date("2026-05-31T12:00:00-07:00"),
    [...outdoorEvents, ...clubEvents],
    "2026-05-31",
    "2026-06-07"
  );
  const highlightsSection = output.slice(output.indexOf("## This Week’s Highlights"), output.indexOf("## Also Worth a Look"));
  const topSections = output.slice(output.indexOf("## This Week’s Highlights"), output.indexOf("## Evaluated Shows by Day"));

  assert.equal((highlightsSection.match(/### Large-Scale Pick/g) ?? []).length, 2);
  assert.equal((topSections.match(/### Large-Scale Pick/g) ?? []).length, 3);
  assert.match(highlightsSection, /### Tractor Tavern Pick/);
  assert.match(highlightsSection, /### The Royal Room Pick/);
});

test("grouped multi-night strong run can beat a generic one-off weekly highlight", () => {
  const tractorOne = makeRankedEvent({
    id: "tractor-one",
    title: "Tractor One",
    artist: "Tractor One",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/tractor-one",
    date: "2026-04-26",
    score: 32,
    verdict: "Go"
  });
  const tractorTwo = makeRankedEvent({
    id: "tractor-two",
    title: "Tractor Two",
    artist: "Tractor Two",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/tractor-two",
    date: "2026-04-27",
    score: 31,
    verdict: "Go"
  });
  const vincentOne = makeRankedEvent({
    id: "vincent-one",
    title: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman NIGHT ONE",
    artist: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman NIGHT ONE",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/vincent-one",
    date: "2026-05-01",
    score: 24,
    verdict: "Go"
  });
  const vincentTwo = makeRankedEvent({
    id: "vincent-two",
    title: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman NIGHT TWO",
    artist: "KEXP's Roadhouse Presents: Vincent Neil Emerson w/ Kade Hoffman NIGHT TWO",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/vincent-two",
    date: "2026-05-02",
    score: 23,
    verdict: "Go"
  });
  const jazz = makeRankedEvent({
    id: "jazz",
    title: "Pat Metheny Side-Eye III+",
    artist: "Pat Metheny Side-Eye III+",
    venue: "Dimitriou's Jazz Alley",
    sourceName: "Dimitriou's Jazz Alley",
    url: "https://www.jazzalley.com/www-home/artist.jsp?shownum=8739",
    date: "2026-04-26",
    score: 27,
    verdict: "Go"
  });
  const stg = makeRankedEvent({
    id: "stg",
    title: "Alice Phoebe Lou",
    artist: "Alice Phoebe Lou",
    venue: "The Neptune Theatre",
    sourceName: "STG Presents",
    url: "https://www.stgpresents.org/events/alice-phoebe-lou/",
    date: "2026-04-28",
    score: 26,
    verdict: "Maybe"
  });
  const genericRoyal = makeRankedEvent({
    id: "generic-royal",
    title: "Happy Hour with Sheryl Wiser",
    artist: "Happy Hour with Sheryl Wiser",
    venue: "The Royal Room",
    sourceName: "The Royal Room",
    url: "https://theroyalroomseattle.com/event/happy-hour-sheryl-wiser/",
    date: "2026-05-01",
    score: 18,
    verdict: "Go"
  });
  const otherOne = makeRankedEvent({
    id: "other-one",
    title: "Other One",
    artist: "Other One",
    venue: "Another Venue",
    sourceName: "Another Source",
    url: "https://example.com/other-one",
    date: "2026-04-29",
    score: 21,
    verdict: "Go"
  });
  const otherTwo = makeRankedEvent({
    id: "other-two",
    title: "Other Two",
    artist: "Other Two",
    venue: "Another Venue 2",
    sourceName: "Another Source 2",
    url: "https://example.com/other-two",
    date: "2026-04-30",
    score: 20,
    verdict: "Go"
  });
  const otherThree = makeRankedEvent({
    id: "other-three",
    title: "Other Three",
    artist: "Other Three",
    venue: "Another Venue 3",
    sourceName: "Another Source 3",
    url: "https://example.com/other-three",
    date: "2026-05-03",
    score: 19,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [tractorOne, tractorTwo, vincentOne, vincentTwo, jazz, stg, genericRoyal, otherOne, otherTwo, otherThree],
    "2026-04-26",
    "2026-05-03"
  );
  const highlightsSection = output.includes("## Also Worth a Look")
    ? output.slice(output.indexOf("## This Week’s Highlights"), output.indexOf("## Also Worth a Look"))
    : output.slice(output.indexOf("## This Week’s Highlights"), output.indexOf("## Evaluated Shows by Day"));

  assert.match(highlightsSection, /### KEXP's Roadhouse Presents: Vincent Neil Emerson w\/ Kade Hoffman/);
  assert.doesNotMatch(highlightsSection, /### Happy Hour with Sheryl Wiser/);
});

test("weekly diversity does not force weak events into highlights", () => {
  const tractorOne = makeRankedEvent({
    id: "strong-one",
    title: "Strong One",
    artist: "Strong One",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/strong-one",
    date: "2026-04-26",
    score: 30,
    verdict: "Go"
  });
  const tractorTwo = makeRankedEvent({
    id: "strong-two",
    title: "Strong Two",
    artist: "Strong Two",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/strong-two",
    date: "2026-04-27",
    score: 29,
    verdict: "Go"
  });
  const tractorThree = makeRankedEvent({
    id: "strong-three",
    title: "Strong Three",
    artist: "Strong Three",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/strong-three",
    date: "2026-04-28",
    score: 28,
    verdict: "Go"
  });
  const weakOtherVenue = makeRankedEvent({
    id: "weak-other",
    title: "Weak Other",
    artist: "Weak Other",
    venue: "The Paramount Theatre",
    sourceName: "STG Presents",
    url: "https://www.stgpresents.org/events/weak-other",
    date: "2026-04-29",
    score: -2,
    verdict: "Skip",
    classification: {
      isLikelyMusic: false,
      musicConfidence: "Low",
      eventType: "talk",
      fitReason: "fixture fit reason"
    }
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [tractorOne, tractorTwo, tractorThree, weakOtherVenue],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /### Strong One/);
  assert.match(output, /### Strong Two/);
  assert.match(output, /### Strong Three/);
  assert.doesNotMatch(output, /### Weak Other/);
});

test("ambiguous Royal Room wording stays soft in evaluated shows", () => {
  const highlighted = makeRankedEvent({
    id: "highlighted",
    title: "Clear Headliner",
    artist: "Clear Headliner",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/highlighted",
    date: "2026-04-26",
    score: 30,
    verdict: "Go"
  });
  const ambiguousRoyal = makeRankedEvent({
    id: "ambiguous-royal",
    title: "Zoë's Birthday Bash",
    artist: "Zoë's Birthday Bash",
    venue: "The Royal Room",
    sourceName: "The Royal Room",
    url: "https://theroyalroomseattle.com/event/zoes_bday_bash/",
    date: "2026-04-27",
    score: 1,
    verdict: "Skip",
    classification: {
      isLikelyMusic: false,
      musicConfidence: "Low",
      eventType: "unknown",
      fitReason: "fixture fit reason"
    }
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [highlighted, ambiguousRoyal],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /Royal Room[^\n]*\[Royal Room event page\]/);
});

test("obvious STG non-music wording is specific", () => {
  const highlighted = makeRankedEvent({
    id: "highlighted",
    title: "Clear Headliner",
    artist: "Clear Headliner",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/highlighted",
    date: "2026-04-26",
    score: 30,
    verdict: "Go"
  });
  const stgNonMusic = makeRankedEvent({
    id: "silent-movie",
    title: "Silent Movie Mondays – Faust (1926)",
    artist: "Silent Movie Mondays – Faust (1926)",
    venue: "The Paramount Theatre",
    sourceName: "STG Presents",
    url: "https://www.stgpresents.org/events/silent-movie-mondays-faust/",
    date: "2026-04-27",
    score: -3,
    verdict: "Skip",
    classification: {
      isLikelyMusic: false,
      musicConfidence: "High",
      eventType: "theater",
      fitReason: "fixture fit reason",
      exclusionReason: "non-music signals: film"
    }
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [highlighted, stgNonMusic],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /Theater, ballet or film/);
});

test("STG workshop and audition wording is specific", () => {
  const highlighted = makeRankedEvent({
    id: "highlighted",
    title: "Clear Headliner",
    artist: "Clear Headliner",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/highlighted",
    date: "2026-04-26",
    score: 30,
    verdict: "Go"
  });
  const workshop = makeRankedEvent({
    id: "stg-workshop",
    title: "DANCE This Workshop + Auditions with THE OUTSIDERS",
    artist: "DANCE This Workshop + Auditions with THE OUTSIDERS",
    venue: "Kerry Hall",
    sourceName: "STG Presents",
    url: "https://www.stgpresents.org/events/dance-this-workshop-auditions-with-the-outsiders/",
    date: "2026-04-30",
    score: -3,
    verdict: "Skip",
    classification: {
      isLikelyMusic: false,
      musicConfidence: "High",
      eventType: "theater",
      fitReason: "fixture fit reason",
      exclusionReason: "non-music signals: workshop, audition"
    }
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [highlighted, workshop],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /Workshop or audition/);
  assert.doesNotMatch(output, /DANCE This Workshop \+ Auditions[\s\S]*maybe — check a clip first/);
});


test("weekly preview lists lower-ranked STG music without a ranking note", () => {
  const highlighted = makeRankedEvent({
    id: "highlighted",
    title: "Clear Headliner",
    artist: "Clear Headliner",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/highlighted",
    date: "2026-04-26",
    score: 30,
    verdict: "Go"
  });
  const helloween = makeRankedEvent({
    id: "helloween",
    title: "Helloween",
    artist: "Helloween",
    venue: "The Paramount Theatre",
    sourceName: "STG Presents",
    url: "https://www.stgpresents.org/events/helloween/",
    date: "2026-04-28",
    score: 1,
    verdict: "Skip",
    genreHints: ["touring act", "larger venue", "metal"],
    classification: {
      isLikelyMusic: true,
      musicConfidence: "Medium",
      eventType: "music",
      fitReason: "fixture fit reason"
    }
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [highlighted, helloween],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /Helloween — The Paramount Theatre \[STG event page\]/);
  assert.doesNotMatch(output, /Helloween[\s\S]*probably not a live-music fit/);
});

test("weekly preview labels recurring jams at Nectar", () => {
  const highlighted = makeRankedEvent({
    id: "highlighted",
    title: "Clear Headliner",
    artist: "Clear Headliner",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/highlighted",
    date: "2026-04-26",
    score: 30,
    verdict: "Go"
  });
  const jamMondays = makeRankedEvent({
    id: "jam-mondays",
    title: "Mo' Jam Mondays",
    artist: "Mo' Jam Mondays",
    venue: "Nectar Lounge",
    sourceName: "Nectar Lounge",
    url: "https://www.tixr.com/groups/nectarlounge/events/mo-jam-mondays-186268",
    date: "2026-04-27",
    score: 1,
    verdict: "Skip",
    classification: {
      isLikelyMusic: true,
      musicConfidence: "Medium",
      eventType: "music",
      fitReason: "fixture fit reason"
    }
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [highlighted, jamMondays],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /Recurring jam night/);
  assert.doesNotMatch(output, /Mo' Jam Mondays[\s\S]*probably not a live-music fit/);
});

test("weekly preview lists non-highlighted Skylark bands without a ranking note", () => {
  const highlighted = makeRankedEvent({
    id: "highlighted",
    title: "Clear Headliner",
    artist: "Clear Headliner",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/highlighted",
    date: "2026-04-26",
    score: 30,
    verdict: "Go"
  });
  const skylarkListing = makeRankedEvent({
    id: "skylark-band-bill",
    title: "Swinson, The Rolling Thunder, Will Rainier & the Pines",
    artist: "Swinson, The Rolling Thunder, Will Rainier & the Pines",
    venue: "Skylark Cafe",
    sourceName: "Skylark Cafe",
    url: "https://www.skylarkcafe.com/global-events/swinson-the-rolling-thunder-will-rainier-the-pines",
    date: "2026-05-01",
    score: 1,
    verdict: "Skip",
    classification: {
      isLikelyMusic: true,
      musicConfidence: "Medium",
      eventType: "music",
      fitReason: "fixture fit reason"
    }
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [highlighted, skylarkListing],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /Swinson, The Rolling Thunder, Will Rainier & the Pines — Skylark Cafe \[Skylark Cafe event page\]/);
  assert.doesNotMatch(output, /Swinson, The Rolling Thunder, Will Rainier & the Pines[\s\S]*probably not a live-music fit/);
});

test("weekly preview uses mixed-format wording for Dina Martina", () => {
  const highlighted = makeRankedEvent({
    id: "highlighted",
    title: "Clear Headliner",
    artist: "Clear Headliner",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/highlighted",
    date: "2026-04-26",
    score: 30,
    verdict: "Go"
  });
  const dina = makeRankedEvent({
    id: "dina-martina",
    title: "Dina Martina",
    artist: "Dina Martina",
    venue: "The Triple Door",
    sourceName: "The Triple Door",
    url: "https://thetripledoor.net/event/6347358/744005898/dina-martina",
    date: "2026-04-29",
    score: 2,
    verdict: "Skip",
    classification: {
      isLikelyMusic: true,
      musicConfidence: "Medium",
      eventType: "music",
      fitReason: "fixture fit reason"
    }
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [highlighted, dina],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /Mixed-format performance/);
});

test("recurring jam nights do not become weekly highlights by default", () => {
  const jamMondays = makeRankedEvent({
    id: "jam-mondays",
    title: "Mo' Jam Mondays",
    artist: "Mo' Jam Mondays",
    venue: "Nectar Lounge",
    sourceName: "Nectar Lounge",
    url: "https://www.tixr.com/groups/nectarlounge/events/mo-jam-mondays-186268",
    date: "2026-04-27",
    score: 9,
    verdict: "Go",
    classification: {
      isLikelyMusic: true,
      musicConfidence: "High",
      eventType: "music",
      fitReason: "fixture fit reason"
    }
  });
  const stronger = makeRankedEvent({
    id: "stronger",
    title: "Jessie Thoreson & The Crown Fire",
    artist: "Jessie Thoreson & The Crown Fire",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/stronger",
    date: "2026-04-30",
    score: 20,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [jamMondays, stronger],
    "2026-04-26",
    "2026-05-03"
  );

  assert.doesNotMatch(output, /## This Week’s Highlights[\s\S]*### Mo' Jam Mondays/);
  assert.match(output, /Mo' Jam Mondays — Nectar Lounge[\s\S]*Recurring jam night/);
});

test("weekly preview does not merge unrelated shows that share generic words", () => {
  const first = makeRankedEvent({
    id: "first-album-release",
    title: "Jessie Thoreson & The Crown Fire (album release) w/ Kate Dinsmore",
    artist: "Jessie Thoreson & The Crown Fire (album release) w/ Kate Dinsmore",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/jessie",
    date: "2026-04-30",
    score: 18,
    verdict: "Go"
  });
  const second = makeRankedEvent({
    id: "second-album-release",
    title: "Som da Massa Album Release",
    artist: "Som da Massa Album Release",
    venue: "The Royal Room",
    sourceName: "The Royal Room",
    url: "https://theroyalroomseattle.com/event/som",
    date: "2026-05-03",
    score: 17,
    verdict: "Go"
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [first, second],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /### Jessie Thoreson & The Crown Fire \(album release\) w\/ Kate Dinsmore/);
  assert.match(output, /### Som da Massa Album Release/);
});

test("postponed events cannot become weekly highlights and get status-aware wording", () => {
  const strongWeeklyPick = makeRankedEvent({
    id: "stronger",
    title: "Vincent Neil Emerson",
    artist: "Vincent Neil Emerson",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/stronger",
    date: "2026-05-01",
    score: 20,
    verdict: "Go"
  });
  const postponed = makeRankedEvent({
    id: "vnv-postponed",
    title: "VNV Nation – Postponed",
    artist: "VNV Nation – Postponed",
    venue: "The Neptune Theatre",
    sourceName: "STG Presents",
    url: "https://www.stgpresents.org/events/vnv-nation/",
    date: "2026-04-29",
    score: 18,
    verdict: "Go",
    classification: {
      isLikelyMusic: true,
      musicConfidence: "High",
      eventType: "music",
      fitReason: "fixture fit reason"
    }
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [postponed, strongWeeklyPick],
    "2026-04-26",
    "2026-05-03"
  );

  assert.doesNotMatch(output, /## This Week’s Highlights[\s\S]*### VNV Nation – Postponed/);
  assert.match(output, /VNV Nation – Postponed[\s\S]*postponed\/rescheduled — check the source for current status/);
  assert.doesNotMatch(output, /VNV Nation – Postponed[\s\S]*maybe — check a clip first/);
});

test("cancelled or rescheduled events get status-aware wording in nightly preview", () => {
  const highlighted = makeRankedEvent({
    id: "highlighted",
    title: "Clear Headliner",
    artist: "Clear Headliner",
    venue: "Tractor Tavern",
    sourceName: "Tractor Tavern",
    url: "https://www.ticketweb.com/event/highlighted",
    date: "2026-04-27",
    score: 30,
    verdict: "Go"
  });
  const cancelled = makeRankedEvent({
    id: "cancelled",
    title: "Artist Name – Cancelled",
    artist: "Artist Name – Cancelled",
    venue: "Nectar Lounge",
    sourceName: "Nectar Lounge",
    url: "https://www.tixr.com/groups/nectarlounge/events/cancelled",
    date: "2026-04-27",
    score: 12,
    verdict: "Maybe",
    classification: {
      isLikelyMusic: true,
      musicConfidence: "High",
      eventType: "music",
      fitReason: "fixture fit reason"
    }
  });
  const rescheduled = makeRankedEvent({
    id: "rescheduled",
    title: "Artist Name – Rescheduled",
    artist: "Artist Name – Rescheduled",
    venue: "Skylark Cafe",
    sourceName: "Skylark Cafe",
    url: "https://www.skylarkcafe.com/global-events/rescheduled",
    date: "2026-04-27",
    score: 12,
    verdict: "Go",
    classification: {
      isLikelyMusic: true,
      musicConfidence: "High",
      eventType: "music",
      fitReason: "fixture fit reason"
    }
  });

  const output = generateEmailPreview(
    new Date("2026-04-27T18:00:00-07:00"),
    [highlighted, cancelled, rescheduled]
  );

  assert.doesNotMatch(output, /## Tonight’s Highlights[\s\S]*### Artist Name – Cancelled/);
  assert.doesNotMatch(output, /## Tonight’s Highlights[\s\S]*### Artist Name – Rescheduled/);
  assert.match(output, /Artist Name – Cancelled[\s\S]*postponed\/rescheduled — check the source for current status/);
  assert.match(output, /Artist Name – Rescheduled[\s\S]*postponed\/rescheduled — check the source for current status/);
});

test("valid events stay highlight-eligible even if description mentions a past reschedule", () => {
  const valid = makeRankedEvent({
    id: "valid-event",
    title: "Normal Tour Stop",
    artist: "Normal Tour Stop",
    venue: "The Neptune Theatre",
    sourceName: "STG Presents",
    url: "https://www.stgpresents.org/events/normal-tour-stop/",
    date: "2026-04-29",
    score: 18,
    verdict: "Go",
    description: "Originally rescheduled from last year, now confirmed for April 29.",
    classification: {
      isLikelyMusic: true,
      musicConfidence: "High",
      eventType: "music",
      fitReason: "fixture fit reason"
    }
  });

  const output = generateWeeklyEmailPreview(
    new Date("2026-04-26T12:00:00-07:00"),
    [valid],
    "2026-04-26",
    "2026-05-03"
  );

  assert.match(output, /## This Week’s Highlights[\s\S]*### Normal Tour Stop/);
  assert.doesNotMatch(output, /postponed\/rescheduled — check the source for current status/);
});

test("display text decodes HTML entities without changing URLs", () => {
  const decodedTitleEvent = makeRankedEvent({
    title: "Brazilian Showcase &#038; Solstice Parade Launch &#8211; Late Set",
    artist: "Brazilian Showcase &#038; Solstice Parade Launch &#8211; Late Set",
    venue: "The Royal Room",
    sourceName: "The Royal Room",
    url: "https://theroyalroomseattle.com/event/brazilianshowase/?foo=bar&baz=qux",
    verdict: "Skip",
    classification: {
      isLikelyMusic: false,
      musicConfidence: "Low",
      eventType: "unknown",
      fitReason: "fixture fit reason"
    }
  });

  const output = generateEmailPreview(new Date("2026-04-25T19:00:00-07:00"), [decodedTitleEvent]);
  assert.match(output, /Brazilian Showcase & Solstice Parade Launch – Late Set/);
  assert.match(output, /\[Royal Room event page\]\(https:\/\/theroyalroomseattle\.com\/event\/brazilianshowase\/\?foo=bar&baz=qux\)/);
});
