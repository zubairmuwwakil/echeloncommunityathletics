/**
 * The beginner pickleball guides under /guides/. The hub and each guide's
 * "More guides" list read from here, so a new guide is one entry plus its page.
 */

export interface Guide {
  slug: string;
  /** Short name used in links and lists. */
  name: string;
  /** One line on what the guide answers, for the hub and related-guide lists. */
  blurb: string;
  /** ISO date the guide went live, when later than `guidesPublished`. */
  published?: string;
}

export const guides: Guide[] = [
  {
    slug: "what-is-pickleball",
    name: "What is pickleball?",
    blurb: "The game in one minute, why it is easy to start, and what you need to play.",
  },
  {
    slug: "how-to-play-pickleball",
    name: "How to play pickleball",
    blurb: "One rally from serve to point, in plain steps, for someone who has never held a paddle.",
  },
  {
    slug: "pickleball-rules",
    name: "Pickleball rules",
    blurb: "The rules a beginner needs, grouped by the moment you need them.",
  },
  {
    slug: "pickleball-serving-rules",
    name: "Serving rules",
    blurb: "How to serve legally, step by step: where to stand, the two kinds of serve, where it must land, and the faults.",
    published: "2026-12-18",
  },
  {
    slug: "pickleball-scoring",
    name: "Pickleball scoring",
    blurb: "How to call the three-number score, with a worked example, plus singles and rally scoring.",
  },
  {
    slug: "pickleball-kitchen-rules",
    name: "Kitchen rules",
    blurb: "The non-volley zone: what you can and cannot do there, and the mistakes new players make.",
  },
  {
    slug: "pickleball-court-size",
    name: "Court size",
    blurb: "Every court measurement, the space you need, and how to mark a court in a gym, on a badminton court or on a driveway.",
    published: "2026-12-18",
  },
  {
    slug: "pickleball-for-beginners",
    name: "Pickleball for beginners",
    blurb: "What to expect at your first session, what to bring, and how to find a place to learn.",
  },
  {
    slug: "pickleball-tips-for-beginners",
    name: "Tips and drills for beginners",
    blurb: "Five habits that win beginner games, three drills for two people and a wall, and when to move up a level.",
    published: "2026-12-18",
  },
];

export const guideHref = (slug: string) => `/guides/${slug}/`;

/** Month and year the rules in these guides were last checked against the rulebook. */
export const rulesCheckedOn = "December 2026";

/** ISO dates for structured data. Update `guidesModified` whenever guide content changes. */
export const guidesPublished = "2026-12-07";
export const guidesModified = "2026-12-24";
