/**
 * Town centres used to turn an expiring location into a monthly town total.
 *
 * Centres are OpenStreetMap's place points (© OpenStreetMap contributors, ODbL), read in December
 * 2026 and compared with the Canadian Geographical Names Database. Natural Resources Canada places
 * Pickering, Whitby and Port Hope at the middle of the municipality, which is countryside, so
 * those points are not used here.
 *
 * Neighbouring towns are listed so that people there are not counted as living in Durham.
 */
const TOWNS = [
  ["Ajax", 43.8505, -79.0209],
  ["Beaverton", 44.4296, -79.155],
  ["Blackstock", 44.1074, -78.82],
  ["Bowmanville", 43.9123, -78.6892],
  ["Brooklin", 43.9587, -78.9601],
  ["Cannington", 44.3502, -79.0386],
  ["Courtice", 43.9118, -78.778],
  ["Newcastle", 43.9175, -78.5888],
  ["Orono", 43.975, -78.6164],
  ["Oshawa", 43.8976, -78.8635],
  ["Pickering", 43.8358, -79.0906],
  ["Port Perry", 44.1054, -78.9425],
  ["Sunderland", 44.2634, -79.0662],
  ["Uxbridge", 44.1089, -79.1227],
  ["Whitby", 43.8798, -78.9422],
  // Outside Durham Region
  ["Cobourg", 43.9596, -78.1678],
  ["Markham", 43.8564, -79.3377],
  ["Port Hope", 43.9516, -78.294],
  ["Stouffville", 43.9718, -79.2454],
];

/** Covers the rural gaps between Durham's towns without reaching central Toronto or Peterborough. */
const MAX_KM = 15;
const EARTH_DIAMETER_KM = 12_742;

export const OUTSIDE_AREA = "Outside our area";

/** Straight-line (haversine) distance. */
function distanceKm(lat1, lng1, lat2, lng2) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return EARTH_DIAMETER_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function nearestTown(lat, lng) {
  let nearest = OUTSIDE_AREA;
  let best = MAX_KM;
  for (const [town, townLat, townLng] of TOWNS) {
    const km = distanceKm(lat, lng, townLat, townLng);
    if (km <= best) {
      best = km;
      nearest = town;
    }
  }
  return nearest;
}
