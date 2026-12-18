/**
 * The sitemap, built from the same data as the pages so a new town or guide is listed
 * without a second edit. Town and guide pages carry a last-modified date; pages whose
 * change date isn't tracked leave it out rather than claim one.
 */
import type { APIRoute } from "astro";
import { site } from "../data/site";
import { guides, guideHref, guidesModified } from "../data/guides";
import { seriesTowns, slugify } from "../data/pickleball-towns";
import { pickleballLocalDate } from "../data/pickleball-series";

export const GET: APIRoute = () => {
  // Program pages list live sessions and are rebuilt whenever the series data changes.
  const built = pickleballLocalDate();
  const urls: [path: string, lastmod?: string][] = [
    ["/"],
    ["/programs/"],
    ["/programs/pickleball/", built],
    ...seriesTowns.map((t): [string, string] => [`/programs/pickleball/${slugify(t)}/`, built]),
    ["/programs/request/"],
    ["/guides/", guidesModified],
    ...guides.map((g): [string, string] => [guideHref(g.slug), guidesModified]),
    ["/partner/"],
    ["/support/"],
    ["/about/"],
    ["/contact/"],
    ["/privacy/"],
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([path, lastmod]) => `  <url><loc>${new URL(path, site.url).href}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
