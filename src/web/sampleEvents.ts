import { getTonightKey } from "../dateUtils.js";
import type { LiveMusicEvent } from "../types.js";
import { addCalendarDays } from "./report.js";

const bills = [
  ["Cedar Street Quartet", "The Royal Room", "jazz", "7:30 PM"],
  ["North Sound Brass Band", "Nectar Lounge", "funk", "8:00 PM"],
  ["Low Tide and June Arcade", "Tractor Tavern", "indie", "8:30 PM"],
  ["Rain Shadow Trio", "SeaMonster Lounge", "jazz", "7:00 PM"],
  ["Signal Fires", "The Central Saloon", "rock", "8:00 PM"],
  ["Alder & Ash", "Conor Byrne Pub", "folk", "7:30 PM"],
  ["Westbound Soul Revue", "Slim’s Last Chance", "soul", "8:00 PM"]
];

export function sampleEvents(requestedAt: Date): LiveMusicEvent[] {
  const today = getTonightKey(requestedAt);
  const events: LiveMusicEvent[] = Array.from({ length: 14 }, (_, index) => {
    const [artist, venue, genre, time] = bills[index % bills.length];
    return {
      id: `sample-${index}`, title: artist, artist, venue, time,
      date: addCalendarDays(today, index),
      url: "https://example.com/",
      sourceName: "Sample listings", genreHints: ["live music", "concert", genre],
      confidence: "High", basis: "Fictional listing for the local prototype"
    };
  });
  events.push({
    ...events[0], id: "sample-comedy", title: "Neighborhood Comedy Night",
    artist: "Neighborhood Comedy Night", genreHints: ["comedy"]
  });
  return events;
}
