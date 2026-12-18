/**
 * Street addresses for the school gyms in `pickleball-series.ts`, keyed by the venue name
 * exactly as it is written there. Shown on the town pages and in their structured data.
 *
 * Every address was checked against the Ontario Ministry of Education's school contact list
 * (data.ontario.ca, November 2026) and the school or board website, in December 2026.
 * Add a venue here only after checking it the same way: a wrong address sends someone to
 * the wrong gym. A venue with no entry is shown by name alone.
 */

export interface VenueAddress {
  street: string;
  /** The community the school is in, which can differ from the town page it is listed under. */
  locality: string;
  postalCode: string;
}

const ADDRESSES: Record<string, VenueAddress> = {
  "Cartwright Central Public School": { street: "10 Alexander Street", locality: "Blackstock", postalCode: "L0B 1B0" },
  "Charles Bowman Public School": { street: "195 Bons Avenue", locality: "Bowmanville", postalCode: "L1C 0L3" },
  "Harold Longworth Public School": { street: "350 Longworth Avenue", locality: "Bowmanville", postalCode: "L1C 5J5" },
  "Northglen Orchard Public School": { street: "140 Northglen Boulevard", locality: "Bowmanville", postalCode: "L1C 3K2" },
  "Good Shepherd Elementary School": { street: "20 Farmington Drive", locality: "Courtice", postalCode: "L1E 3B9" },
  "Newcastle Public School": { street: "50 Glass Court", locality: "Newcastle", postalCode: "L1B 1M5" },
  "Altona Forest Public School": { street: "405 Woodsmere Crescent", locality: "Pickering", postalCode: "L1V 7A3" },
  "Port Hope High School": { street: "130 Highland Drive", locality: "Port Hope", postalCode: "L1A 2A3" },
  "Good Shepherd Catholic School": { street: "1650 Reach Street", locality: "Port Perry", postalCode: "L9L 1T1" },
  "Port Perry High School": { street: "160 Rosa Street", locality: "Port Perry", postalCode: "L9L 1L7" },
  "RH Cornish Public School": { street: "494 Queen Street", locality: "Port Perry", postalCode: "L9L 1K2" },
  "S.A. Cawker Public School": { street: "16200 Old Simcoe Road", locality: "Port Perry", postalCode: "L9L 1P3" },
  // In Sandford, in the Township of Uxbridge.
  "Scott Central Public School": { street: "421 Regional Road 11", locality: "Sandford", postalCode: "L0C 1E0" },
  // In Brooklin, in the Town of Whitby.
  "St. Leo Catholic School": { street: "120 Watford Street", locality: "Brooklin", postalCode: "L1M 1H2" },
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
