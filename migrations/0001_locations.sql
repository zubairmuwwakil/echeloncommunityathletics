-- Opt-in visitor locations, kept for up to 90 days, and the anonymous monthly totals that outlive them.
-- Never add an IP address, user agent, Analytics ID, name or email to these tables.

CREATE TABLE locations (
  id TEXT PRIMARY KEY,
  lat REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng REAL NOT NULL CHECK (lng BETWEEN -180 AND 180),
  accuracy_m REAL NOT NULL CHECK (accuracy_m >= 0),
  consent_version TEXT NOT NULL,
  -- UTC, as written by JavaScript's toISOString(), so text order is time order.
  created_at TEXT NOT NULL
) STRICT;

CREATE INDEX locations_created_at ON locations (created_at);

CREATE TABLE town_totals (
  -- The UTC month the location was saved, e.g. "2026-12".
  month TEXT NOT NULL,
  town TEXT NOT NULL,
  count INTEGER NOT NULL CHECK (count > 0),
  PRIMARY KEY (month, town)
) STRICT;
