/**
 * schema.org Event markup for one weekly series: one event running from its first night to its
 * last, with the weekly day and time in `eventSchedule`. Everything comes from the series data.
 * A series whose dates give no start ("Through Dec 10") gets no event, because Google requires one.
 */
import type { ParsedSeries } from "./pickleball-towns";
import { venueAddress } from "./pickleball-venues";
import { site } from "./site";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DATES = /^([A-Z][a-z]{2}) (\d+)–(?:([A-Z][a-z]{2}) )?(\d+), (\d{4})$/;
const TIME = /^(\d+)(?::(\d+))?–(\d+)(?::(\d+))? p\.m\.$/;

const pad = (n: string | number) => String(n).padStart(2, "0");
const isoDate = (month: string, day: string, year: string) => `${year}-${pad(MONTHS.indexOf(month) + 1)}-${pad(day)}`;
const clock = (hour: string, minutes = "00") => `${pad((Number(hour) % 12) + 12)}:${minutes}:00`;

/** Toronto's UTC offset on a date, such as "-05:00" in winter and "-04:00" in summer. */
function offset(date: string) {
  const zone = new Intl.DateTimeFormat("en-US", { timeZone: "America/Toronto", timeZoneName: "longOffset" })
    .formatToParts(new Date(`${date}T23:00:00Z`))
    .find((part) => part.type === "timeZoneName")!.value;
  return zone.replace("GMT", "");
}

/** One offer per price in the fee text, so e-transfer and card prices are both listed. */
function offers(series: ParsedSeries) {
  // The data says only whether registration or the waitlist is offered; "Check spots" says neither.
  const availability = /^Register/.test(series.action)
    ? "https://schema.org/InStock"
    : /waitlist/i.test(series.action)
      ? "https://schema.org/SoldOut"
      : null;
  return [...series.fee.matchAll(/\$(\d+(?:\.\d+)?)(?: by (e-transfer|card))?/g)].map(([, price, method]) => ({
    "@type": "Offer",
    ...(method ? { name: `Pay by ${method}` } : {}),
    price,
    priceCurrency: "CAD",
    url: series.url,
    ...(availability ? { availability } : {}),
  }));
}

export function seriesEvent(series: ParsedSeries) {
  const dates = DATES.exec(series.dates);
  const time = TIME.exec(series.time);
  if (!dates || !time) return null;
  const first = isoDate(dates[1], dates[2], dates[5]);
  const last = isoDate(dates[3] ?? dates[1], dates[4], dates[5]);
  const startTime = clock(time[1], time[2]);
  const endTime = clock(time[3], time[4]);
  const address = venueAddress(series.venue);
  const organizer = { "@type": "Organization", name: site.legalName, url: site.url };
  return {
    "@type": "Event",
    name: `${series.name} pickleball`,
    description: `Coached pickleball at ${series.venue} in ${series.town}. ${series.level} level. ${series.day}, ${series.time}, ${series.dates}.`,
    startDate: `${first}T${startTime}${offset(first)}`,
    endDate: `${last}T${endTime}${offset(last)}`,
    eventSchedule: {
      "@type": "Schedule",
      repeatFrequency: "P1W",
      byDay: `https://schema.org/${series.day.replace(/s$/, "")}`,
      startDate: first,
      endDate: last,
      startTime,
      endTime,
      scheduleTimezone: "America/Toronto",
    },
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: series.venue,
      address: {
        "@type": "PostalAddress",
        ...(address ? { streetAddress: address.street, postalCode: address.postalCode } : {}),
        addressLocality: address?.locality ?? series.town,
        addressRegion: "ON",
        addressCountry: "CA",
      },
    },
    image: [new URL(site.ogImage, site.url).href],
    organizer,
    offers: offers(series),
    url: series.url,
  };
}
