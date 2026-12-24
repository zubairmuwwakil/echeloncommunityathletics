/**
 * Town-level views of `pickleballSeries`, used by the /programs/pickleball/<town>/ pages.
 *
 * The town, level, day, time and dates are all parsed from the series data, and the build
 * fails loudly if a series doesn't fit the pattern, so a new series can't silently end up
 * on the wrong page. Add a series to `pickleball-series.ts` and its town page appears.
 */
import { pickleballSeries } from "./pickleball-series";

export type Series = (typeof pickleballSeries)[number];

export interface ParsedSeries extends Series {
  town: string;
  level: string;
  day: string;
  time: string;
  dates: string;
}

const NAME = /^(.+?) (Learn-to-Play|Advanced Beginner|Beginner)$/;
const SCHEDULE = /^(\w+), (.+?) · (.+)$/;

export const slugify = (town: string) => town.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function parse(series: Series): ParsedSeries {
  const name = NAME.exec(series.name);
  const schedule = SCHEDULE.exec(series.schedule);
  if (!name || !schedule) {
    throw new Error(`Cannot read town, level or schedule from pickleball series "${series.name}" (${series.schedule}).`);
  }
  return { ...series, town: name[1], level: name[2], day: schedule[1], time: schedule[2], dates: schedule[3] };
}

export const parsedSeries = pickleballSeries.map(parse);

/**
 * Nearby venue towns, judged conservatively (roughly 30 minutes' drive or less).
 * Listed once per pair; `nearbyTowns` makes it symmetric. A town only appears on another
 * town's page while it has a current series, so nothing is claimed for a town with none.
 */
const NEAR_PAIRS: [string, string][] = [
  ["Bowmanville", "Newcastle"],
  ["Bowmanville", "Courtice"],
  ["Bowmanville", "Port Hope"],
  ["Newcastle", "Courtice"],
  ["Newcastle", "Port Hope"],
  ["Courtice", "Whitby"],
  ["Whitby", "Pickering"],
  ["Port Perry", "Blackstock"],
  ["Port Perry", "Uxbridge"],
];

export const nearbyTowns = (town: string) =>
  NEAR_PAIRS.flatMap(([a, b]) => (a === town ? [b] : b === town ? [a] : []));

/**
 * Nearby communities without their own Echelon venue that are within an easy drive
 * (roughly 10–30 minutes) of an active venue town. Surfaced on the host town's page
 * instead of creating thin placeholder pages for towns without venues.
 */
const SERVED_NEIGHBOURS: Record<string, string[]> = {
  Pickering: ["Ajax", "Markham", "Whitchurch-Stouffville", "east Scarborough"],
  Whitby: ["Brooklin", "Oshawa", "Ajax"],
  Courtice: ["Oshawa"],
  Bowmanville: ["Oshawa"],
  "Port Hope": ["Cobourg"],
  Uxbridge: ["Whitchurch-Stouffville"],
  "Port Perry": ["Brooklin"],
};

export const nearbyCommunities = (town: string) => SERVED_NEIGHBOURS[town] ?? [];

export interface TownInfo {
  town: string;
  slug: string;
  /** Series that have not ended, in data order. */
  current: ParsedSeries[];
  /** Series that have ended. */
  past: ParsedSeries[];
  venues: string[];
  days: string[];
  levels: string[];
  /** Lowest to highest dollar amount across the current series' fees, or null. */
  priceRange: { low: number; high: number } | null;
}

const unique = <T>(items: T[]) => [...new Set(items)];

/** "Mondays and Thursdays", "Mondays, Tuesdays and Thursdays" */
export const joinList = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const money = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
export const formatPriceRange = (range: NonNullable<TownInfo["priceRange"]>) =>
  range.low === range.high ? money(range.low) : `${money(range.low)}–${money(range.high)}`;

const dayOrder = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];

export function townInfo(town: string, today: string): TownInfo {
  const all = parsedSeries.filter((s) => s.town === town);
  const current = all.filter((s) => s.endsOn >= today);
  const past = all.filter((s) => s.endsOn < today);
  const amounts = current.flatMap((s) => [...s.fee.matchAll(/\$(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1])));
  return {
    town,
    slug: slugify(town),
    current,
    past,
    venues: unique(current.map((s) => s.venue)),
    days: unique(current.map((s) => s.day)).sort((a, b) => dayOrder.indexOf(a) - dayOrder.indexOf(b)),
    levels: unique(current.map((s) => s.level)),
    priceRange: amounts.length ? { low: Math.min(...amounts), high: Math.max(...amounts) } : null,
  };
}

/** Towns that keep their page while no series is listed, so links to it keep working. */
const TOWNS_BETWEEN_SERIES = ["Blackstock", "Port Hope"];

/** Every town with a page: those with a series in the data, then those between series. */
export const seriesTowns = unique([...parsedSeries.map((s) => s.town), ...TOWNS_BETWEEN_SERIES]);

/** Towns with a series that has not ended, A to Z. Use this wherever the page says we run there. */
export const openTowns = (today: string) =>
  seriesTowns.filter((town) => townInfo(town, today).current.length > 0).sort((a, b) => a.localeCompare(b));

/** Level names are shown exactly as they appear in the series data. */
export const levelLabel = (level: string) => level;

/** Towns that have no page on PB Social (it returned 404 when checked in December 2026). */
const NO_PB_SOCIAL_PAGE = new Set(["Blackstock"]);

/** PB Social's page of every place to play in a town, or null when it has none. */
export const pbSocialTownUrl = (town: string) =>
  NO_PB_SOCIAL_PAGE.has(town) ? null : `https://www.pbsocial.ca/play/ontario/${slugify(town)}`;
