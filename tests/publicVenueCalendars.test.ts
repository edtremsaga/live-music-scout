import assert from "node:assert/strict";
import test from "node:test";

import { classifyEvents } from "../src/classifyEvents.js";
import { generateEmailHtml, generateEmailPreview, generateWeeklyEmailHtml, selectEmailSections } from "../src/generateEmail.js";
import { parsers } from "../src/parsers/index.js";
import { rankEvents } from "../src/rankEvents.js";
import type { ParserContext } from "../src/types.js";

function context(parser: string, name = "Test Venue", url = "https://example.com/calendar"): ParserContext {
  return { now: new Date("2026-12-03T18:00:00Z"), timezone: "America/Los_Angeles", source: { name, url, parser } };
}

test("public comedy and dance classes reach the evaluated section of daily and full weekly emails", async () => {
  const descriptions = [
    ["Friday Laughs", "A stand-up show with local performers"],
    ["Salsa Lessons", "Beginner instruction with a live band"],
    ["Private Event: Comedy Night", ""],
    ["Canceled Dance Class", ""],
    ["Photography Workshop", ""],
    ["Trivia Night", ""]
  ];
  const listings = descriptions.map(([name, description]) => ({
    "@type": "Event", name, description, startDate: "2026-12-04T19:00:00-08:00"
  }));
  const html = `<script type="application/ld+json">${JSON.stringify(listings)}</script>`;
  const { events } = await parsers.auroraBorealis(html, context("auroraBorealis", "Aurora Borealis"));
  const ranked = rankEvents(classifyEvents(events), {
    homeBase: "Seattle", targetAreas: [], preferredGenres: ["salsa"], avoidGenres: [],
    venuePreferences: ["Aurora Borealis"], avoidSignals: []
  }, new Set());
  const sections = selectEmailSections(ranked);

  assert.equal(sections.highlights.length, 0);
  assert.equal(sections.alsoWorthChecking.length, 0);
  assert.deepEqual(sections.remaining.map((event) => event.title).sort(), ["Friday Laughs", "Salsa Lessons"]);
  const reportDate = new Date("2026-12-04T12:00:00-08:00");
  const preview = generateEmailPreview(reportDate, ranked);
  assert.match(preview, /Friday Laughs.* — Comedy /);
  assert.match(preview, /Salsa Lessons.* — Dance class /);
  for (const report of [
    generateEmailHtml(reportDate, ranked),
    generateWeeklyEmailHtml(reportDate, ranked, "2026-12-04", "2026-12-11", { includeEvaluatedShows: true })
  ]) {
    assert.match(report, /<strong>Friday Laughs<\/strong>.* — Comedy /);
    assert.match(report, /<strong>Salsa Lessons<\/strong>.* — Dance class /);
  }
});

test("Blue Moon reads the band bill and time from Rain City Wail and skips canceled shows and DJ nights", async () => {
  const show = {
    "@type": "MusicEvent",
    name: "The Low Lonesome Sound, Sister Jack, Worry Surfer",
    startDate: "2026-12-04",
    description: "Lineup · at Blue Moon Tavern · 2026-12-04 · 7pm. Seattle DIY show listing.",
    url: "https://www.raincitywail.com/show/blue-moon-bill"
  };
  const html = `<script type="application/ld+json">${JSON.stringify({ name: "Blue Moon Tavern", event: [
    show,
    { ...show, name: "Cancelled band", eventStatus: "https://schema.org/EventCancelled" },
    { ...show, name: "DJsinaDiveBar Presents Open Decks" }
  ] })}</script>`;
  const result = await parsers.blueMoon(html, context("blueMoon", "Blue Moon Tavern"));
  assert.deepEqual(result.events.map(({ title, venue, date, time, url }) => [title, venue, date, time, url]), [
    [show.name, "Blue Moon Tavern", "2026-12-04", "7:00 PM", show.url]
  ]);
});

test("The Lime uses the Pacific date and start time from its music calendar", async () => {
  const ical = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "DTSTART:20261205T053000Z",
    "SUMMARY:Got 90's? at The Lime",
    "DESCRIPTION:A cover band. End time not posted\\, so this entry runs two hours.",
    "URL:https://thelimekirkland.com/",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTSTART:20261206T050000Z",
    "SUMMARY:Monday Night Football at The Lime",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
  const result = await parsers.theLime(ical, context("theLime", "The Lime"));
  assert.deepEqual(result.events.map(({ title, venue, date, time, url, description }) => [title, venue, date, time, url, description]), [
    ["Got 90's?", "The Lime", "2026-12-04", "9:30 PM", "https://thelimekirkland.com/", "A cover band."]
  ]);
});

test("Central Saloon uses the matching event description to correct a bad calendar time", async () => {
  const url = "https://centralsaloon.com/events/23rd-annual-aspj-2/";
  const html = `
    <script type="application/ld+json">${JSON.stringify({
      url, startDate: "2026-12-05", description: "Holiday rock benefit. 7pm Doors 8pm Show // $25 // 21+"
    })}</script>
    <article class="mec-event-article mec-toggle-202612-526">
      <h3 class="mec-event-title"><a href="${url}">23rd Annual ASPJ – NIGHT 2</a></h3>
      <span class="mec-start-date-label">05 Dec</span><span class="mec-start-time">7:00 am</span>
    </article>
    <article class="mec-event-article mec-toggle-202612-526">
      <h3 class="mec-event-title"><a href="${url}">23rd Annual ASPJ – NIGHT 2</a></h3>
      <span class="mec-start-date-label">06 Dec</span><span class="mec-start-time">6:00 pm</span>
    </article>`;
  const { events } = await parsers.centralSaloon(html, context("centralSaloon", "The Central Saloon", "https://centralsaloon.com/events/"));
  assert.deepEqual(events.map(({ date, time }) => [date, time]), [
    ["2026-12-05", "8:00 PM (7:00 PM doors)"],
    ["2026-12-06", "6:00 PM"]
  ]);
});

test("Vera Project uses its own Rain City Wail listings", async () => {
  const html = `<script type="application/ld+json">{"name":"The Vera Project","event":[{
    "@type":"MusicEvent","name":"Apes of the State","startDate":"2026-12-04",
    "description":"Apes of the State · at The Vera Project · 2026-12-04 · 7pm."
  }]}</script>`;
  const { events } = await parsers.veraProject(html, context("veraProject", "The Vera Project"));
  assert.deepEqual(events.map(({ title, venue, time }) => [title, venue, time]), [
    ["Apes of the State", "The Vera Project", "7:00 PM"]
  ]);
});

test("Zen Arts Group reads the music start time from its event detail", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () =>
    new Response("<p>Doors Open: 7:00 PM | Music Starts: 7:30 PM</p>"));
  const html = `<h2>Finn &amp; Heyona - Dec 4, 2026</h2><h3>folk</h3><a href="/finnheyona">event details</a>`;
  const { events } = await parsers.zenArtsGroup(html, context("zenArtsGroup", "Zen Arts Group"));
  assert.equal(request.mock.callCount(), 1);
  assert.deepEqual(events.map(({ title, date, time }) => [title, date, time]), [
    ["Finn & Heyona", "2026-12-04", "7:30 PM"]
  ]);
});

test("Rain City Wail keeps the configured room and excludes sound baths", async () => {
  const bill = { "@type": "MusicEvent", name: "Scott Yoder, Good Job, Enfield", startDate: "2026-12-05",
    description: "Scott Yoder · at Belltown Yacht Club · 2026-12-05 · 9pm." };
  const rooms = [
    { name: "Another Venue", event: [bill] },
    { name: "Belltown Yacht Club", event: [bill, { ...bill, name: "Sound Bath" }] }
  ];
  const html = rooms.map((room) => `<script type="application/ld+json">${JSON.stringify(room)}</script>`).join("");
  const { events } = await parsers.rainCityWail(html, context("rainCityWail", "Belltown Yacht Club"));
  assert.deepEqual(events.map(({ title, venue, time }) => [title, venue, time]), [
    [bill.name, "Belltown Yacht Club", "9:00 PM"]
  ]);
});

test("Egan’s preserves separately timed sets and cover charges", async () => {
  const html = `<dl><dt>Fri Dec 11</dt>
    <dd>7pm - First Set
    ($20 cover)</dd>
    <dd>9:30pm - Second Set
    (No cover)</dd></dl>`;
  const { events } = await parsers.egansBallard(html, context("egansBallard", "Egan's Ballard Jam House"));
  assert.deepEqual(events.map(({ title, date, time, ticketPriceText }) => [title, date, time, ticketPriceText]), [
    ["First Set", "2026-12-11", "7:00 PM", "$20 cover"], ["Second Set", "2026-12-11", "9:30 PM", "Free"]
  ]);
});

const fixtures = [
  {
    parser: "owlAndThistle", title: "Patrick Rifflin", date: "2026-12-06", time: "9:00 PM",
    html: `BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART:20261207T050000Z\nSUMMARY:Patrick Rifflin at Owl & Thistle\nEND:VEVENT\nEND:VCALENDAR`
  },
  {
    parser: "blackLodge", title: "Fashion Change, Brainwash Victims + more", date: "2026-12-04", time: "7:00 PM",
    html: `<article class="bill-entry"><time class="bill-start" dateTime="2026-12-05T03:00:00.000Z">7:00 PM</time>
      <h4><a href="/event/black-lodge-bill">Fashion Change, Brainwash Victims + more</a></h4></article>`
  },
  {
    parser: "gallery1412", title: "Thatching / Soft Palate", date: "2026-12-04", time: "7:30 PM",
    html: `<div id="post-1963"><h2 class="entry-title">
      <a href="https://gallery1412dotorg.wordpress.com/2026/10/27/thatching/">December 4th &#8211; Thatching / Soft Palate</a>
      </h2><div class="entry entry-content"><p>Doors at 7 pm, music at 7:30 pm.</p></div><div class="entry-links"></div></div>`
  },
  {
    parser: "wamuTheater", title: "Tape B", date: "2026-12-04", time: "7:00 PM",
    html: `<div class="dbc-home-feat-item w-dyn-item"><a href="/events/tape-b"></a>
      <h2 class="card-feature-headline">Tape B</h2><div class="feature-card-time">7:00 PM</div>
      <div fs-cmssort-field="date, year">2026-12-04</div><div fs-cmsfilter-field="category">Music</div></div>
      <div class="dbc-home-feat-item w-dyn-item"><a href="/events/other"></a>
      <h2 class="card-feature-headline">Sports Exhibition</h2>
      <div fs-cmssort-field="date, year">2026-12-04</div><div fs-cmsfilter-field="category">Sports</div></div>`
  },
  {
    parser: "tap1928", title: "GenFM", date: "2026-12-04", time: "8:00 PM",
    html: `<article class="event-agenda-row event-agenda-with-poster">
      <time class="event-agenda-date" datetime="2026-12-04">4</time>
      <h4>GenFM</h4><p class="event-description-text">Live Music Free Entry</p>
      <p class="event-agenda-time">8:00 PM</p>
    </article><article class="event-agenda-row">
      <time datetime="2026-12-04">4</time><h4>Trivia</h4>
    </article>`
  },
  {
    parser: "auroraBorealis", title: "Orquesta Nueva Era", date: "2026-12-04", time: "10:00 PM",
    html: `<script type="application/ld+json">[
      {"@type":"Event","name":"Orquesta Nueva Era","startDate":"2026-12-04T20:30:00-08:00","description":"Doors: 8:30 PM | Live Band: 10:00 PM"},
      {"@type":"Event","name":"Trivia","startDate":"2026-12-04T19:00:00-08:00"}
    ]</script>`
  },
  {
    parser: "centralSaloon", title: "Jacqueline Tabor", date: "2026-12-03", time: "7:00 PM",
    html: `<article class="mec-event-article mec-toggle-202612-251">
      <h3 class="mec-event-title"><a href="/events/jacqueline-tabor/">Jacqueline Tabor</a></h3>
      <span class="mec-start-date-label">03 Dec</span><span class="mec-start-time">7:00 pm</span>
    </article>`
  },
  {
    parser: "clockOut", title: "Imprecation with Torture Rack", date: "2026-12-03", time: "8:30 PM",
    html: `<div class="tw-section"><div class="tw-name"><a href="/tm-event/imprecation/">Imprecation with Torture Rack</a></div>
      <span class="tw-event-date">December 03, 2026</span><span class="tw-event-door-time">8:00 PM</span>
      <span class="tw-event-show-time">8:30 PM</span></div>`
  },
  {
    parser: "darrells", title: "Bastard Sons of Ballard, ONRY OZZBORN", date: "2026-12-03", time: "8:00 PM",
    html: `<h1><b><u>THU 12.03 / 8PM SHOW / $10</u></b></h1><p>Bastard Sons of Ballard<br><a href="/artist">ONRY OZZBORN</a></p>
      <h1><b><u>MON 12.04 / 8PM SHOW / $10</u></b></h1><p>A card with an incorrect weekday</p>`
  },
  {
    parser: "haynesHall", title: "Nite Wave’s 80s Winter Formal Party", date: "2027-02-05", time: "8:00 PM",
    html: `<div class="uk-panel tm-panel-card event detailed">
      <div class="tm-panel-titlebg"><a href="/events/formal"><h3>Nite Wave’s 80s Winter Formal Party</h3></a></div>
      <div class="tm-card-content uk-padding-right-remove"><h3>Friday, February 5</h3><p class="uk-panel-time">7pm doors, 8pm show</p></div>
    </div>`
  },
  {
    parser: "substation", title: "1788-L", date: "2026-12-03", time: "9:00 PM",
    html: `<article class="event"><time datetime="2026-12-03T21:00:00"><span>9:00 PM</span></time>
      <h3>1788-L</h3><p>Midtempo EDM</p><span class="event-badge">EDM / Electronic</span><a href="/tickets">Get Tickets</a></article>`
  },
  {
    parser: "squarespaceVenue", title: "Joel RL Phelps + Fallen Oaks", date: "2026-12-05", time: "8:00 PM",
    html: `<article class="eventlist-event eventlist-event--upcoming">
      <h1 class="eventlist-title"><a href="/events/joel-rl-phelps">Joel RL Phelps + Fallen Oaks</a></h1>
      <time class="event-date" datetime="2026-12-05">December 5</time>
      <time class="event-time-localized-start">6:00 PM</time>
      <div class="eventlist-excerpt">Doors 7pm - Show 8pm</div>
    </article>`
  },
  {
    parser: "wixVenue", title: "Mountain Room Holiday Biz-R", date: "2026-12-04", time: "5:00 PM",
    html: `<div><a data-hook="title" href="/event-details/holiday">Mountain Room Holiday Biz-R</a></div>
      <div><div data-hook="ev-full-date-location"><div data-hook="date">Dec 04, 2026, 5:00 PM – 11:50 PM</div></div></div>
      <div>Featuring Dancer Prancer Band</div>`
  }
];

for (const { parser, html, title, date, time } of fixtures) {
  test(`${parser} normalizes the public music calendar`, async () => {
    const { events } = await parsers[parser](html, context(parser));
    assert.deepEqual(events.map((event) => [event.title, event.date, event.time, event.sourceName]), [
      [title, date, time, "Test Venue"]
    ]);
  });
}

test("Pono Ranch uses the listed show time when its calendar displays 11:59 PM", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("<p>8pm doors | 8:30 show</p>"));
  const { events } = await parsers.ponoRanch(`
    <article class="eventlist-event eventlist-event--upcoming">
      <h1 class="eventlist-title"><a href="/live-music/elere">ELÉRÉ - Live At Pono Ranch</a></h1>
      <time class="event-date" datetime="2026-12-03">December 3</time>
      <time class="event-time-localized">11:59 PM</time>
    </article>`, context("ponoRanch", "Pono Ranch"));

  assert.deepEqual(events.map((event) => [event.title, event.time]), [["ELÉRÉ - Live At Pono Ranch", "8:30 PM"]]);
});

test("Jules Maes reads its public VenuePilot calendar and skips drag-only listings", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => Response.json({ data: { publicEvents: [
    { id: 7, name: "Prohibition Era Jazz Piano", date: "2026-12-03", startTime: "19:30" },
    { id: 8, name: "Bacon Strip Drag", date: "2026-12-04", startTime: "20:00" }
  ] } }));
  const { events } = await parsers.julesMaes(
    `<script>window.venuepilotSettings = {accountId: '898', server: 'https://www.venuepilot.co'}</script>`,
    context("julesMaes", "Jules Maes Saloon")
  );
  assert.equal(request.mock.callCount(), 1);
  assert.deepEqual(events.map((event) => [event.title, event.time, event.venue]), [
    ["Prohibition Era Jazz Piano", "7:30 PM", "Jules Maes Saloon"]
  ]);
});

test("Shanghai Room converts the public calendar start to Pacific time and skips recurring karaoke", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(`BEGIN:VCALENDAR
BEGIN:VEVENT
DTSTART:20261204T040000Z
SUMMARY:Live Music: Example Band
END:VEVENT
BEGIN:VEVENT
DTSTART;TZID=America/Los_Angeles:20261203T210000
RRULE:FREQ=WEEKLY
SUMMARY:Karaoke
END:VEVENT
END:VCALENDAR`));
  const { events } = await parsers.shanghaiRoom(
    '<iframe src="https://calendar.google.com/calendar/embed?src=scout-test%40group.calendar.google.com"></iframe>',
    context("shanghaiRoom", "The Shanghai Room")
  );
  assert.deepEqual(events.map((event) => [event.title, event.date, event.time]), [
    ["Live Music: Example Band", "2026-12-03", "8:00 PM"]
  ]);
});

test("Conor Byrne reads the current calendar in Pacific time and skips open mic", async () => {
  const html = `
    <article class="card" data-starts="2026-12-05T04:30:00.000Z">
      <a href="/events/sara-camille/" class="card-image"><img src="/sara.jpg" alt=""></a>
      <div class="card-copy">
        <span class="date">Fri, Dec 4, 8:30 PM</span>
        <h2><a href="/events/sara-camille/" target="_top">Sara Camille EP Release &amp; Guests</a></h2>
      </div>
    </article>
    <article class="card" data-starts="2026-12-07T04:00:00.000Z">
      <h2><a href="/events/open-mic/">Conor Byrne Open Mic</a></h2>
    </article>
    <article class="card" data-starts="invalid">
      <h2><a href="/events/invalid/">Band with invalid date</a></h2>
    </article>`;
  const source = context("conorByrne", "Conor Byrne Pub", "https://calendar.conorbyrnepub.com/all/");
  const result = await parsers.conorByrne(html, source);

  assert.equal(result.events.length, 1);
  assert.deepEqual(
    [result.events[0].title, result.events[0].date, result.events[0].time, result.events[0].url],
    ["Sara Camille EP Release & Guests", "2026-12-04", "8:30 PM", "https://calendar.conorbyrnepub.com/events/sara-camille/"]
  );
});

test("Squarespace reads the start time inside the calendar wrapper", async () => {
  const html = `<article class="eventlist-event eventlist-event--upcoming">
    <h1 class="eventlist-title"><a href="/live-music/stingshark">Stingshark, Mattlock and The Keys</a></h1>
    <time class="event-date" datetime="2026-12-04">December 4</time>
    <span class="event-time-localized">
      <time class="event-time-localized-start">8:00 PM</time>
      <time class="event-time-localized-end">11:59 PM</time>
    </span>
  </article>`;
  const { events } = await parsers.squarespaceVenue(html, context("squarespaceVenue", "Pono Ranch"));
  assert.equal(events[0]?.time, "8:00 PM");
});
