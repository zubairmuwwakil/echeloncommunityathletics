/**
 * Street addresses for the school gyms in `pickleball-series.ts`, keyed by the venue name
 * exactly as it is written there. Shown on the town pages and in their structured data.
 *
 * Every address was checked against the Ontario Ministry of Education's school contact list
 * (data.ontario.ca, November 2026) and the school or board website, in December 2026.
 * Add a venue here only after checking it the same way: a wrong address sends someone to
 * the wrong gym. A venue with no entry is shown by name alone.
 *
 * Coordinates (`lat`, `lng`) were checked on 24 December 2026, matching on street address. Each
 * point was compared with a second source and agreed to within 300 metres:
 * - Durham Region open data (COMMUNITY_Education) against OpenStreetMap or, for St. Leo,
 *   Statistics Canada's Open Database of Educational Facilities (ODEF).
 * - Port Hope High School and Scott Central: OpenStreetMap against ODEF.
 * - Northglen Orchard (new, in neither school dataset): Municipality of Clarington address points
 *   against the unnamed construction site OpenStreetMap shows there. Re-check once OSM names it.
 * Leave them out for a venue that can't be confirmed the same way.
 */

export interface VenueAddress {
  street: string;
  /** The community the school is in, which can differ from the town page it is listed under. */
  locality: string;
  postalCode: string;
  lat?: number;
  lng?: number;
}

const ADDRESSES: Record<string, VenueAddress> = {
  "Cartwright Central Public School": { street: "10 Alexander Street", locality: "Blackstock", postalCode: "L0B 1B0", lat: 44.11232, lng: -78.82260 },
  "Charles Bowman Public School": { street: "195 Bons Avenue", locality: "Bowmanville", postalCode: "L1C 0L3", lat: 43.93133, lng: -78.69810 },
  "Harold Longworth Public School": { street: "350 Longworth Avenue", locality: "Bowmanville", postalCode: "L1C 5J5", lat: 43.93232, lng: -78.68311 },
  "Northglen Orchard Public School": { street: "140 Northglen Boulevard", locality: "Bowmanville", postalCode: "L1C 3K2", lat: 43.93793, lng: -78.70715 },
  "Good Shepherd Elementary School": { street: "20 Farmington Drive", locality: "Courtice", postalCode: "L1E 3B9", lat: 43.90390, lng: -78.77977 },
  "Newcastle Public School": { street: "50 Glass Court", locality: "Newcastle", postalCode: "L1B 1M5", lat: 43.91254, lng: -78.58295 },
  "Altona Forest Public School": { street: "405 Woodsmere Crescent", locality: "Pickering", postalCode: "L1V 7A3", lat: 43.82814, lng: -79.13139 },
  "Port Hope High School": { street: "130 Highland Drive", locality: "Port Hope", postalCode: "L1A 2A3", lat: 43.95798, lng: -78.30822 },
  "Good Shepherd Catholic School": { street: "1650 Reach Street", locality: "Port Perry", postalCode: "L9L 1T1", lat: 44.10973, lng: -78.96057 },
  "Port Perry High School": { street: "160 Rosa Street", locality: "Port Perry", postalCode: "L9L 1L7", lat: 44.10274, lng: -78.95171 },
  "RH Cornish Public School": { street: "494 Queen Street", locality: "Port Perry", postalCode: "L9L 1K2", lat: 44.10021, lng: -78.95304 },
  "S.A. Cawker Public School": { street: "16200 Old Simcoe Road", locality: "Port Perry", postalCode: "L9L 1P3", lat: 44.11308, lng: -78.95791 },
  // In Sandford, in the Township of Uxbridge.
  "Scott Central Public School": { street: "421 Regional Road 11", locality: "Sandford", postalCode: "L0C 1E0", lat: 44.13529, lng: -79.20582 },
  // In Brooklin, in the Town of Whitby.
  "St. Leo Catholic School": { street: "120 Watford Street", locality: "Brooklin", postalCode: "L1M 1H2", lat: 43.96427, lng: -78.95092 },
};

export const venueAddress = (venue: string): VenueAddress | null => ADDRESSES[venue] ?? null;

/** "195 Bons Avenue, Bowmanville, ON L1C 0L3" */
export const formatAddress = (a: VenueAddress) => `${a.street}, ${a.locality}, ON ${a.postalCode}`;

/** "Charles Bowman Public School (195 Bons Avenue)", or the name alone when no address is recorded. */
export function venueWithStreet(venue: string, town: string) {
  const a = venueAddress(venue);
  if (!a) return venue;
  return `${venue} (${a.street}${a.locality === town ? "" : `, ${a.locality}`})`;
}

/** A Google Maps search link for the venue at its address. */
export const mapUrl = (venue: string, a: VenueAddress) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venue}, ${formatAddress(a)}`)}`;
