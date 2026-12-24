/**
 * Everything the site says about Echelon and its programs lives here, so a
 * season change is an edit to this file rather than to page markup.
 *
 * `verify` notes appear only in review mode. Resolve each one, then set
 * `review` to false before publishing.
 */

export const site = {
  review: false,
  // Public Cloudflare Turnstile site key (safe to commit). Empty turns the challenge off.
  turnstileSiteKey: "0x4AAAAAAGiVMbgj6C8U1qdb",
  name: "Echelon Community Athletics",
  legalName: "Echelon Community Athletics Inc.",
  url: "https://echeloncommunity.ca",
  email: "hello@echeloncommunity.ca",
  corporationNumber: "1832701-7",
  incorporated: "20 October 2026",
  region: "Durham Region, Ontario",
  vision: "A place to play for everyone, in every community we reach.",
  mission:
    "Echelon Community Athletics Inc. promotes physical health, active living, and community connection through accessible recreational sports programs.",
  registerUrl: "/programs/pickleball/#current-programs",
  /** The live session schedule on PB Social: always current, with registration. */
  scheduleUrl: "https://www.pbsocial.ca/eca/schedule",
  /** Echelon's organizer page on PB Social. */
  organizerUrl: "https://www.pbsocial.ca/o/eca",
  /** Social share image in public/: the brand mark and name, no photos of people. */
  ogImage: "/og.png",
  /** Instagram handle without the @. Leave "" until the account exists: links stay hidden. */
  instagram: "echeloncommunity.ca",
  /** Full URL of the Facebook Page. Leave "" to hide its links. The Page has no custom username yet. */
  facebook: "https://www.facebook.com/profile.php?id=61597377323748",
};

/** The Instagram profile URL, or null while no handle is set. */
export const instagramUrl: string | null = site.instagram ? `https://www.instagram.com/${site.instagram}/` : null;

/** The Facebook Page URL, or null while none is set. */
export const facebookUrl: string | null = site.facebook || null;

/** Echelon's own club page on Pickleball Canada. */
export const pickleballCanadaUrl = "https://secure.pickleballcanada.org/club/echelon-community-athletics/50896/";

/** Pages elsewhere that are about Echelon itself. They become `sameAs` in the homepage's structured data. */
export const profileUrls: string[] = [
  instagramUrl,
  facebookUrl,
  pickleballCanadaUrl,
  "https://www.globalpickleball.network/pickleball-lessons/pickleball-lesson-page/lesson/449-echelon-community-athletics",
].filter((url): url is string => url !== null);

/**
 * Offers "Save my location" after "Find gyms near me" and shows its section on the privacy page.
 * Keep it off until the location database exists and the privacy wording has had legal review.
 * Turning it off again stops new saves only: people who saved can still delete from the pickleball page.
 */
export const locationSavingEnabled = false;

export interface Sponsor {
  name: string;
  url: string;
  /** Logo in public/sponsors/. Without one, the name is shown as text. */
  logo?: { src: string; width: number; height: number };
}

/** Confirmed sponsors only. Shown on the home and support pages. */
export const sponsors: Sponsor[] = [
  { name: "Selkirk Sport", url: "https://www.selkirk.com/", logo: { src: "/sponsors/selkirk.webp", width: 1200, height: 400 } },
  { name: "Skechers Pickleball", url: "https://www.skechers.ca/", logo: { src: "/sponsors/skechers-pickleball.png", width: 355, height: 142 } },
];

/** Bodies Echelon belongs to. They are not sponsors, so they are listed separately. */
export const affiliations: Sponsor[] = [
  { name: "Pickleball Canada", url: pickleballCanadaUrl, logo: { src: "/sponsors/pickleball-canada.jpg", width: 200, height: 200 } },
  { name: "DUPR Clubs", url: "https://www.dupr.com/", logo: { src: "/sponsors/dupr-clubs.jpg", width: 480, height: 480 } },
];

export type Who = "kids" | "adults" | "older";
export type LineId = "pickleball" | "youth" | "active" | "leagues" | "events";

export const whoLabels: Record<Who, string> = {
  kids: "Kids & teens",
  adults: "Adults",
  older: "55+",
};

export interface Line {
  id: LineId;
  name: string;
  short: string;
  /** Status of the line as a whole, shown on the homepage. */
  open: boolean;
}

/** Program lines: the five parts of the brand mark, in the order it steps up. */
export const lines: Line[] = [
  { id: "pickleball", name: "Pickleball", short: "Learn the game, then keep playing it.", open: true },
  { id: "youth", name: "Youth & Camps", short: "Day camps and after-school sport.", open: false },
  { id: "active", name: "Active 55+", short: "Daytime play at a friendly pace.", open: false },
  { id: "leagues", name: "Adult Leagues", short: "Volleyball, badminton and more.", open: false },
  { id: "events", name: "Events", short: "Socials, tournaments and team days.", open: false },
];

export const towns = [
  "Ajax",
  "Blackstock",
  "Bowmanville",
  "Courtice",
  "Newcastle",
  "Oshawa",
  "Pickering",
  "Port Hope",
  "Port Perry",
  "Uxbridge",
  "Whitby",
] as const;

export interface Fact {
  label: string;
  value: string;
  verify?: string;
}

export interface Program {
  id: string;
  line: LineId;
  title: string;
  summary: string;
  who: Who[];
  activities: string[];
  status: "open" | "interest";
  /** Towns where it runs. Interest programs are region-wide. */
  where: string[];
  facts: Fact[];
  href?: string;
  verify?: string;
}

const PICKLEBALL_TOWNS = ["Whitby", "Ajax", "Pickering", "Oshawa", "Courtice", "Bowmanville", "Newcastle", "Port Perry", "Uxbridge"];

export const programs: Program[] = [
  {
    id: "pickleball-learn",
    line: "pickleball",
    title: "Learn‑to‑play pickleball",
    summary:
      "An hour of coaching, then an hour of real games. Built for people who have never played, and for anyone who wants their game to feel easier.",
    who: ["adults", "older"],
    activities: ["Pickleball"],
    status: "open",
    where: PICKLEBALL_TOWNS,
    facts: [
      { label: "Format", value: "1 hr coaching + 1 hr games" },
      { label: "Season", value: "6–8 weekly sessions, Jan–Mar 2027" },
      { label: "Price", value: "$161–$215 per season" },
      { label: "Venue", value: "School gymnasiums" },
    ],
    href: "/programs/pickleball/",
    verify: "Confirm each town has a current or recent Echelon session (taken from poster files).",
  },
  {
    id: "youth-camps",
    line: "youth",
    title: "Multi-sport day camps",
    summary:
      "Week-long camps for school breaks: a different sport every day, games that build skills, and counsellors who keep it fun.",
    who: ["kids"],
    activities: ["Multi-sport"],
    status: "interest",
    where: [],
    facts: [{ label: "When", value: "Summer and March Break" }],
    verify: "Planned, not running. Tell families only what is decided; no dates or prices until staffing, safeguarding and insurance are in place.",
  },
  {
    id: "youth-afterschool",
    line: "youth",
    title: "After-school sport",
    summary: "Weekly sessions after the bell. Learn a new sport each term with friends from your area.",
    who: ["kids"],
    activities: ["Multi-sport", "Pickleball"],
    status: "interest",
    where: [],
    facts: [{ label: "When", value: "Weekdays after school" }],
  },
  {
    id: "active-55",
    line: "active",
    title: "Active 55+ daytime play",
    summary:
      "Daytime pickleball and movement sessions at a comfortable pace. Come for the game, stay for the company.",
    who: ["older"],
    activities: ["Pickleball", "Movement"],
    status: "interest",
    where: [],
    facts: [{ label: "When", value: "Weekday daytimes" }],
  },
  {
    id: "adult-leagues",
    line: "leagues",
    title: "Adult rec leagues",
    summary:
      "Co-ed volleyball, badminton and basketball in the same gyms we already use. Sign up solo or bring a team.",
    who: ["adults"],
    activities: ["Volleyball", "Badminton", "Basketball"],
    status: "interest",
    where: [],
    facts: [{ label: "When", value: "Weeknight evenings" }],
  },
  {
    id: "events",
    line: "events",
    title: "Socials and tournaments",
    summary:
      "Round-robins, season finales and community play days. A good first visit if you want to see what Echelon is like.",
    who: ["kids", "adults", "older"],
    activities: ["Pickleball", "Events"],
    status: "interest",
    where: [],
    facts: [{ label: "When", value: "A few times a season" }],
  },
];

export const activities = [...new Set(programs.flatMap((p) => p.activities))];

export const lineName = (id: LineId) => lines.find((l) => l.id === id)!.name;
