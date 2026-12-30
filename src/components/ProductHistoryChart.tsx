"use client";

import { useEffect, useMemo, useState } from "react";
import { COUNTRIES, type Country } from "@/lib/country";
import type { HistoryPoint } from "@/lib/data";
import { money } from "@/lib/format";
import { DEFAULT_RANGE, FREE_WINDOW, daysOf, isFreeRange, type HistoryRange } from "@/lib/history-access";
import { visitorHistory } from "@/lib/price-history-view";
import { dailyPoints, type StoreSeries } from "@/lib/store-series";
import { HistoryOffer, HistoryRanges, useHistoryGate } from "./HistoryGate";
import { ChartEmpty, buildChartData, type Series } from "./LineChart";
import { LineChartInteractive } from "./LineChartInteractive";

/** What a page sends for a product's chart: the last week only, and how far back the shops' own prices go. */
export interface ProductHistory {
  id: number;
  /** The free window (lib/history-access.ts): the last 8 recorded days. */
  points: HistoryPoint[];
  /** Days of shop prices recorded per market, for the longer ranges a member can open. */
  recorded: Partial<Record<Country, number>>;
}

const dayMonth = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * A card's or sealed product's price history in one market: 1D and 7D for everyone, 7D first; 30D, 3M and All for members
 * (owner, 2026-12-30). The free week draws the cheapest listing and TCGplayer's market price. The paid ranges draw the shops' own
 * prices only (lib/store-series.ts), read from /api/price-history/<id> when a member presses one.
 */
export function ProductHistoryChart({ history, country, live, compact, height, width }: { history: ProductHistory; country: Country; live?: boolean; compact?: boolean; height?: number; width?: number }) {
  const [range, setRange] = useState<HistoryRange>(DEFAULT_RANGE);
  const gate = useHistoryGate<StoreSeries>(`/api/price-history/${history.id}`);
  useEffect(() => setRange(DEFAULT_RANGE), [history.id, country]);
  const co = COUNTRIES[country];
  const recorded = history.recorded[country] ?? 0;
  const paid = !isFreeRange(range) && gate.full != null;

  const data = useMemo(() => {
    let series: Series[];
    if (paid && gate.full) {
      series = [{ label: `Cheapest ${co.adjective} store`, color: "#ff6b6b", points: dailyPoints(gate.full.markets[country], gate.full.through, daysOf(range)) }];
    } else {
      const vh = visitorHistory(history.points, country);
      const n = Math.min(FREE_WINDOW, daysOf(range) + 1);
      series = [
        { label: `Cheapest ${co.adjective} listing`, color: "#ff6b6b", points: vh.low.points.slice(-n) },
        { label: country === "US" ? "TCGplayer market" : "TCGplayer market (converted)", color: "#e9b73a", points: vh.market.points.slice(-n), dashed: true },
      ];
    }
    return buildChartData(series, (v) => money(Math.round(v), country), height, width);
  }, [paid, gate.full, history.points, country, range, co.adjective, height, width]);

  const last = history.points[history.points.length - 1]?.day;
  const since = recorded && last ? dayMonth(Date.parse(last) - (recorded - 1) * 86_400_000) : null;
  const pills = <HistoryRanges recorded={recorded} value={range} member={gate.member} onPress={(k) => gate.press(k) && setRange(k)} />;
  const offer = gate.asked ? <HistoryOffer since={since} onClose={gate.close} /> : null;
  const note = gate.failed ? "The full history could not be read just now. Try again in a minute." : !isFreeRange(range) && !gate.full ? "Reading the full history…" : null;

  return (
    <div data-price-history="">
      {data ? (
        <LineChartInteractive key={`${country}-${paid ? range : `free-${range}`}`} data={data} live={live} compact={compact} controls={pills} under={offer} />
      ) : (
        <>
          <div className="mb-2 flex justify-end">{pills}</div>
          {offer}
          <ChartEmpty text={isFreeRange(range) ? "No price recorded on two days of the last week." : "No store has listed it in this range."} />
        </>
      )}
      {note ? (
        <p className="mt-1 text-xs text-slate-400" role="status">
          {note}
        </p>
      ) : null}
    </div>
  );
}
