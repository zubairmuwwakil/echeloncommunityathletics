# Echelon Community Athletics — website

Public website for **Echelon Community Athletics Inc.**, a federally incorporated Canadian not-for-profit (corporation no. 1832701-7). Not a registered charity. Domain: **echeloncommunity.ca**.

Built with [Astro](https://astro.build) as a static site, plus one small Cloudflare Worker route for form submissions.

## Run locally

```bash
npm install
npm run dev        # http://127.0.0.1:4321, live reload (forms show the email fallback)
npm run preview    # builds, then runs the real Worker locally on :8787
npm test           # form handler tests
```

## Where things live

| What | Where |
| --- | --- |
| Programs, prices, towns, contact email, registration link | `src/data/site.ts` (edit this for a new season) |
| Pages | `src/pages/` |
| Design tokens, every style | `src/styles/global.css` |
| Brand mark and program pictograms | `src/components/BrandMark.astro`, `Glyph.astro` |
| Form handler (`POST /api/inquiry`) | `worker/handler.js`, tested in `worker/handler.test.js` |
| Security headers | `public/_headers` + the CSP in `astro.config.mjs` |

## Review mode

`review: false` in `src/data/site.ts` permits indexing and hides the draft review panel. The layout outputs a `robots=index,follow` tag. `public/robots.txt` allows crawling and points to the sitemap, which `src/pages/sitemap.xml.ts` builds from the town and guide data. To pause indexing again while reviewing copy, set `review: true`.

## Before publishing

- [x] Replace placeholder founder content with a factual public introduction; a personal first-person story can still be added later
- [ ] Real photos of real programs, with permission from the people in them
- [ ] Confirm `hello@echeloncommunity.ca` reaches the Echelon Google Workspace inbox
- [ ] Configure a **separate Echelon organization** on PB Social and replace the current contact-based inquiry links with that organization’s real registration URLs
- [ ] Play Fund set up as its own line in Echelon's books before asking anyone to give to it
- [x] Remove unverified numeric impact statements until reliable sources and dates are ready
- [ ] Review the public privacy notice, confirm an actual data-retention policy, and record a formal policy effective date
- [ ] Domain and Cloudflare account owned by Echelon, not a personal or Zemi account

## Hosting (recommended: Cloudflare Workers, free tier)

1. Create a Cloudflare account under an Echelon email, and add `echeloncommunity.ca` to it.
2. `npx wrangler login`, then `npm run deploy`. Or connect this GitHub repo in the Cloudflare dashboard (Workers → Import a repository, build command `npm run build`) so every push to `main` deploys.
3. Add `echeloncommunity.ca` and `www.echeloncommunity.ca` as custom domains on the Worker.

## Automatic production deployment

Every push to `main` runs `.github/workflows/deploy-cloudflare.yml`, which:

1. Installs dependencies, runs the form handler tests, and builds the Astro site.
2. Checks the generated sitemap, robots.txt, and indexable home page.
3. Uses Wrangler to deploy the static site and Worker configured in `wrangler.jsonc`.

**Required one-time setup:** in GitHub repository Settings → Secrets and variables → Actions, or in its `production` environment, configure:

- `CLOUDFLARE_API_TOKEN` — a scoped Cloudflare token with permission to edit Workers scripts/routes for the nonprofit Cloudflare account.
- `CLOUDFLARE_ACCOUNT_ID` — that account's ID (not a secret token; kept in secrets for consistent configuration).

In Cloudflare, associate the `echelon-site` Worker with `echeloncommunity.ca` (and `www` if desired) as custom domains, using the **nonprofit-owned** account. Deploying the Worker does not automatically provision a domain, an email inbox, or email delivery bindings.

Review Actions → **Deploy Echelon website to Cloudflare** for success or clear missing-credential errors. You can also run it manually using **Run workflow**.

## Forms

The waitlist, partner and contact forms post to `/api/inquiry`. A Cloudflare Worker validates each submission and passes it to an Echelon-owned Google Apps Script that emails `zubair@echeloncommunity.ca`. Nothing is stored in a database on this site.

Until email is configured, the endpoint answers `503` and the page offers a mailto link populated with the visitor's form details. To turn on direct delivery:

1. Under `zubair@echeloncommunity.ca`, create a Google Apps Script project with the code in `google-apps-script/Code.gs`. Add a random 32-byte or longer `INQUIRY_SIGNING_KEY` in Project Settings → Script properties. Keep that value out of this repository.
2. Deploy the script as a web app, **execute as me**, accessible to **anyone**. The script accepts only recent requests carrying a valid signature and sends only to the hardcoded Echelon inbox. Authorize Google's `script.send_mail` permission when prompted; it cannot read the inbox.
3. In Cloudflare's `echelon-site` Worker, set `GOOGLE_SCRIPT_URL` to the web app's `/exec` URL and `INQUIRY_SIGNING_KEY` to the same value as Worker secrets. Also set `RESEND_API_KEY` (the key for Echelon's Resend account, never PB Social's) as a Worker secret, so waitlist sign-ups are added to the audience. Without it that step is skipped. Deploy the Worker.
4. Submit a test from each form and verify that the messages reach Gmail. Check that the public `hello@echeloncommunity.ca` address also receives mail.

### Monthly audience export

`google-apps-script/Export.gs` copies Echelon's whole email audience from its own Resend account to Drive. Add it to the same Apps Script project as `Code.gs`, then:

1. Add `RESEND_API_KEY` (the key for Echelon's Resend account, never PB Social's) in Project Settings → Script properties.
2. Add a time-driven trigger for `exportAudience`, monthly. Run it once by hand to authorize Drive access.
3. Each run writes `echelon-audience-YYYY-MM-DD.csv` to the Drive folder **Email audience exports** (created if missing). Columns: `email, first_name, unsubscribed, created_at, consent_text, consent_source, consent_at, program, town`, every field quoted. Unsubscribed contacts are included.

This file is the migration file: to move to another email provider, import the latest CSV, including its unsubscribes. It holds personal data, so keep the folder private to Echelon and never commit it.

Waitlist sign-ups reach the email provider through one adapter, `worker/subscriber.js`. To change provider, replace that file and import the latest export.

Spam protection has four layers:

- A honeypot field and a minimum fill time, which get a quiet "ok" and nothing else.
- A rate limit of 5 submissions a minute per IP address (the `INQUIRY_LIMITER` binding in `wrangler.jsonc`; over the limit answers `429`).
- Cloudflare Turnstile. In the Cloudflare dashboard (Turnstile → Add widget, hostname `echeloncommunity.ca`, managed mode), put the public site key in `turnstileSiteKey` in `src/data/site.ts` and set the secret key as the Worker secret `TURNSTILE_SECRET_KEY`. Without the secret the check is skipped; without the site key the widget is not shown. If Cloudflare's check is unreachable the visitor is let through.
- Waitlist sign-ups are single opt-in: the form's consent checkbox is the consent record, with its wording, source and time stored on the contact.

## Boundaries

- Echelon owns this site and brand. PB Social is a separate company's software used for registration.
- Don't publish participant counts, impact figures, sponsors, grants or testimonials unless they are verified.
- Don't use nonprofit discounts or credits for any commercial product.
- Internal and governance documents never go in this repository; it is public. `private/` is git-ignored.

## Search indexing and connected identity

- Indexable pages have canonical URLs under `https://echeloncommunity.ca` and `robots=index,follow` when `review: false`.
- The sitemap is at `https://echeloncommunity.ca/sitemap.xml`; `robots.txt` references it.
- The About page and footer identify **Zubair Muwwakil** and link to the personal engineering portfolio.
- Links to **Zemi Echelon** and **PB Social** clarify connected people and software; neither is owned by this nonprofit, and the nonprofit is not a commercial subsidiary.
- Submit this sitemap to Google Search Console **only after the custom domain is serving the current build**; indexing is permitted, not guaranteed.
- Confirm Cloudflare deployment, the `hello@echeloncommunity.ca` mailbox, and the separate PB Social registration organization before promoting active registration links.

## Website analytics

1. Create a dedicated Echelon Community Athletics Google Analytics 4 property and a web data stream for `https://echeloncommunity.ca`. Turn on enhanced measurement (scrolls, outbound clicks, site search, form interactions, video, file downloads), set event data retention to 14 months, and leave Google signals disabled. The property is linked to the `https://echeloncommunity.ca/` Search Console property (linked 2026-12-04).
2. Set `PUBLIC_GA4_MEASUREMENT_ID` in the GitHub `production` environment variables to the new stream's `G-` ID. Run the deployment workflow. Builds without an ID leave analytics off.
3. Analytics is opt-out. Open the website in a private window: the Google tag loads at once and a notice offers **OK** or **Turn off**. Check for the page view in the Echelon property's Realtime report. Choosing **Turn off**, or clearing the footer checkbox, keeps the Google tag unloaded on later pages.
4. The site sends `generate_lead` (with `form_kind`) when an inquiry or waitlist form is delivered, and `begin_registration` when a visitor follows a PB Social link. GA only lists an event after it first arrives: once a form has been delivered, star `generate_lead` in GA Admin → Data display → Events to make it a key event.
5. Links to pbsocial.ca get `ga_cid` and `ga_sid` (the visitor's GA client and session IDs) at click time, unless analytics is turned off. PB Social stores them for Echelon programs and sends a GA4 `purchase` event by Measurement Protocol when the registration is paid; mark `purchase` as a key event once it arrives.
6. Cloudflare Web Analytics (cookieless) is allowed by the Content-Security-Policy and counts every visit, including people who turn Google Analytics off.
