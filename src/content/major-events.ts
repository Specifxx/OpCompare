// The big events, typed by hand from the page each one links to. Only published dates: an event without exact days waits.
import type { MajorEvent } from "@/lib/events/kit";

// Bandai's own season page and the Melbourne ticket page, read 2 January 2027.
export const MAJOR_EVENTS: MajorEvent[] = [
  { name: "Championship 26-27 Finals, North America", city: "Orlando, FL", country: "US", start: "2027-01-09", end: "2027-01-10", url: "https://en.onepiece-cardgame.com/events/26-27_Finals_Season_2.html", venue: "Orange County Convention Center", note: "Invite only" },
  { name: "Championship 26-27 Finals, Europe", city: "London", country: "GB", start: "2027-01-16", end: "2027-01-17", url: "https://en.onepiece-cardgame.com/events/26-27_Finals_Season_2.html", venue: "ExCeL London", note: "Invite only" },
  { name: "Championship 2026 Finals, Oceania", city: "Melbourne", country: "AU", start: "2027-01-22", end: "2027-01-24", url: "https://events.humanitix.com/one-piece-card-game-championship-2026-melbourne-finals-oceania", venue: "Marvel Stadium", note: "Open entry" },
  { name: "Championship 26-27 Finals, Latin America", city: "Puebla", country: "MX", start: "2027-01-30", end: "2027-01-31", url: "https://en.onepiece-cardgame.com/events/26-27_Finals_Season_2.html", venue: "Centro Expositor", note: "Open entry" },
];
