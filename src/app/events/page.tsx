import type { Metadata } from "next";
import { TitleAds } from "@/components/TitleAds";
import { Breadcrumbs } from "@/components/ui";
import { EventsBody, eventsIntro } from "@/components/events/EventsSections";
import { MAJOR_EVENTS } from "@/content/major-events";
import { getLocalEvents } from "@/lib/data";
import { dayOf, majorsJsonLd, upcomingMajors } from "@/lib/events/kit";
import { ldJson } from "@/lib/jsonld";
import { pageOg } from "@/lib/og/meta";

// Local events (owner, 2027-01-02: "showing events ... happening like locally within the region"): the shops' own ticket pages, read
// every morning, and the big events. The list comes from GitHub, not the bundle: this site is released once a week. DECISIONS.md, 2027-01-02.
export const revalidate = 21600;

const GAME = "One Piece Card Game";

export const metadata: Metadata = {
  title: "One Piece TCG Events Near You: Locals and Tournaments",
  description: `${GAME} events at local shops in the US, Canada, UK, Europe, Australia and Singapore, with dates, prices and ticket links. Updated every day.`,
  alternates: { canonical: "/events" },
  openGraph: pageOg("/events"),
};

export default async function EventsPage() {
  const file = await getLocalEvents();
  const ld = majorsJsonLd(upcomingMajors(MAJOR_EVENTS, dayOf(new Date())), GAME);
  return (
    <div className="mx-auto max-w-4xl">
      <Breadcrumbs trail={[{ name: "Events" }]} />
      {ld.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />}
      <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">One Piece events near you</h1>
      <p className="mt-2 text-sm text-slate-300">{eventsIntro(file, "Store tournaments, Treasure Cups, release events and weekly play")}</p>
      <TitleAds />
      <EventsBody
        file={file}
        majors={MAJOR_EVENTS}
        text={{ game: "One Piece", prerelease: "Release events", majorsTitle: "Championship finals", finder: { label: "Bandai’s own event list", href: "https://en.onepiece-cardgame.com/events/" }, listHref: "/stores/suggest" }}
      />
    </div>
  );
}
