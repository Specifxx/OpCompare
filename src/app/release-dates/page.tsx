import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, InShort, SectionHeader } from "@/components/ui";
import { SET_KINDS } from "@/lib/constants";
import { getCatalog } from "@/lib/data";
import { int, longDate } from "@/lib/format";
import { pageOg } from "@/lib/og/meta";
import { DATA_TABLE } from "@/components/prose";
import { ReleaseCountdownTimer } from "@/components/ReleaseCountdownTimer";
import { ReleaseAlertSlot } from "@/components/ReleaseAlertSlot";
import { announcedUpcoming, printedCode } from "@/lib/announced-sets";
import { preorderPageFor } from "@/lib/preorders";
import { phoneTable } from "@/lib/phone-table";

const PHONE = phoneTable(["Released", "Set", null, "Printings"], 1);

export const metadata: Metadata = {
  title: "One Piece TCG Release Dates — Next Set & Every Past Set",
  description:
    "When the next One Piece Card Game set comes out, and the English release date of every booster set, extra booster, premium booster and starter deck.",
  alternates: { canonical: "/release-dates" },
  openGraph: pageOg("/release-dates"),
};

function daysUntil(iso: string): number {
  return Math.ceil((Date.parse(iso) - Date.now()) / 864e5);
}

export default async function ReleaseDates() {
  const cat = await getCatalog();
  const today = new Date().toISOString().slice(0, 10);
  const main = cat.sets.filter(
    (s) =>
      ["booster", "extra", "premium", "starter"].includes(s.kind) &&
      s.releasedOn,
  );
  const upcoming = main
    .filter((s) => s.releasedOn! > today)
    .sort((a, b) => a.releasedOn!.localeCompare(b.releasedOn!));
  const past = main
    .filter((s) => s.releasedOn! <= today)
    .sort((a, b) => b.releasedOn!.localeCompare(a.releasedOn!));
  // Announced by Bandai, not on TCGplayer yet: listed under the catalogue's own upcoming sets.
  const announced = announcedUpcoming(cat.sets, today);
  // One timeline by month, soonest first (owner, 2027-01-02).
  const ahead = [
    ...upcoming.map((s) => ({ code: s.code, label: s.code, line: SET_KINDS[s.kind]?.label ?? "", name: s.name, href: `/sets/${s.slug}`, date: s.releasedOn!, preorder: preorderPageFor(s, today) })),
    ...announced.map((a) => ({ code: a.code, label: printedCode(a.code), line: a.line, name: a.name, href: a.href, date: a.releasedOn, preorder: null })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const months: { label: string; items: typeof ahead }[] = [];
  for (const x of ahead) {
    const label = new Date(`${x.date}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
    const last = months[months.length - 1];
    if (last?.label === label) last.items.push(x);
    else months.push({ label, items: [x] });
  }
  const next = upcoming[0];
  // A set with a pre-order board links to it until its release day (preorderPageFor).
  const nextPreorder = next ? preorderPageFor(next, today) : null;
  return (
    <div>
      <Breadcrumbs trail={[{ name: "Release dates" }]} />
      <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
        One Piece TCG release dates
      </h1>
      {/* The next set and its day come first: it is what the page is opened for, by people and by AI answers (2026-12-23). */}
      {next ? (
        <div className="mt-6">
          <InShort>
            The next set is{" "}
            <Link href={`/sets/${next.slug}`} className="text-brand-400 hover:underline">
              {next.name}
            </Link>{" "}
            ({next.code}), out {longDate(next.releasedOn)} —{" "}
            {int(Math.max(0, daysUntil(next.releasedOn!)))} days from today.
            {nextPreorder ? (
              <>
                {" "}Pre-orders are open:{" "}
                <Link href={nextPreorder} className="font-semibold text-brand-400 hover:underline">
                  {next.code} pre-order prices from every tracked store →
                </Link>
              </>
            ) : null}
          </InShort>
          {/* The day line above is server-computed (no-JS and crawlers); the ticking
              timer starts from the same date at 00:00 UTC. */}
          <ReleaseCountdownTimer targetIso={`${next.releasedOn}T00:00:00Z`} />
          <p className="mt-4 text-center text-sm">
            <a href="/release-dates/calendar" className="font-semibold text-brand-400 hover:underline">
              Add {next.code} to your calendar (.ics) →
            </a>
          </p>
        </div>
      ) : null}
      <TitleAds />
      {next ? <ReleaseAlertSlot setSlug={next.slug} setName={next.name} releasedOn={next.releasedOn} source="release-dates" className="mt-6 max-w-2xl" /> : null}
      {upcoming.length || announced.length ? (
        <section className="mt-8">
          <SectionHeader title="Coming up" />
          {months.map((m) => (
            <div key={m.label} className="mt-5">
              <h3 className="mb-3 text-base font-bold text-white">{m.label}</h3>
              <ol className="tl text-brand-400">
                {m.items.map((x) => (
                  <li key={x.code} className="card-surface p-4">
                    <p className="rb-eyebrow text-slate-500">
                      {x.label} · {x.line}
                    </p>
                    <p className="mt-1 text-lg font-bold">
                      <Link href={x.href} className="text-white hover:underline">
                        {x.name}
                      </Link>
                    </p>
                    <p className="num mt-1 text-sm text-slate-300">
                      <time dateTime={x.date}>{longDate(x.date)}</time> · in {int(Math.max(0, daysUntil(x.date)))} days
                    </p>
                    {x.preorder ? (
                      <Link href={x.preorder} className="tap-link mt-1 inline-block text-sm font-semibold text-amber-300 hover:underline">
                        {x.label} pre-order prices from every tracked store →
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </section>
      ) : null}
      <section className="mt-10">
        <SectionHeader
          title="Released"
          sub="Every English booster set, extra booster, premium booster and starter deck, newest first. Dates are TCGplayer's listing dates."
        />
        <div className="card-surface overflow-x-auto">
          <table className={`${DATA_TABLE} ${PHONE.className} sm:min-w-[560px]`} style={PHONE.style}>
            <thead>
              <tr>
                <th>Released</th>
                <th>Set</th>
                <th>Type</th>
                <th className="text-right">Printings</th>
              </tr>
            </thead>
            <tbody>
              {past.map((s) => (
                <tr key={s.id}>
                  <td className="num whitespace-nowrap text-slate-300">
                    {longDate(s.releasedOn)}
                  </td>
                  <td>
                    <Link
                      href={`/sets/${s.slug}`}
                      className="font-semibold text-brand-400 hover:underline"
                    >
                      {s.name}
                    </Link>{" "}
                    <span className="text-xs text-slate-500">{s.code}</span>
                  </td>
                  <td className="text-slate-400">{SET_KINDS[s.kind]?.label}</td>
                  <td className="num text-right text-slate-300">
                    {int(s.cardCount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
