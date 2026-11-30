# MasterGamer Static Website

A modern dark neon static website for MasterGamer, an Australian indie game and app studio.

## Files

- `index.html` - all page sections and markup.
- `styles.css` - responsive dark neon arcade styling.
- `games.js` - editable game library data, descriptions, media paths, store links, online play availability, and trailer paths.
- `news.js` - editable news and updates data used by the homepage and News & Updates page.
- `main.js` - renders game cards, news cards, mobile navigation, expandable panels, and the arcade background canvas.
- `news.html` - dedicated News & Updates page.
- `privacy.html`, `terms.html`, `cookies.html`, `humding-privacy.html`, `data-request.html` - separate legal and privacy request pages.

## Editing Games

Open `games.js` and update the objects in `MASTERGAMER_GAMES`.

Each game includes:

- `title`
- `initials`
- `accent`
- `summary`
- `description`
- `links.appStore`
- `links.googlePlay`
- `links.playOnline`
- `links.trailer`
- `platforms`
- `featured`

Use `null` for unavailable store, online play, or trailer links. Use `"coming-soon"` for an unpublished online play link. Trailer MP4 files live in `assets/videos/`.

New games can be added by adding one new object to `MASTERGAMER_GAMES`. The Games Library and Featured Games section render from this data file automatically.

## Editing News

Open `news.js` and update the objects in `MASTERGAMER_NEWS`.

Each article includes:

- `title`
- `date`
- `image`
- `summary`
- `url`

The homepage displays the three most recent articles automatically. The full News & Updates page displays every article in date order.

## Running Locally

No build step is required.

Option 1: open `index.html` directly in a browser.

Option 2: run a small local server from this folder:

```powershell
python -m http.server 8080
```

Then visit:

```text
http://localhost:8080
```

## Publishing

Upload the contents of this folder to any static host, such as Netlify, Vercel, GitHub Pages, Cloudflare Pages, or standard web hosting.

If deploying the whole Codex project folder to Vercel, keep the root `vercel.json` file in place. It rewrites root-level requests to the static site in `outputs/` so paths such as `assets/site/mastergamer-logo.png`, `styles.css`, `games.js`, and each page URL resolve correctly.

Before publishing, review store links, online play links, trailer files, and legal text with final studio-approved content.

## Visitor and Speed Measurements

Marketing and legal HTML pages (root pages plus `games/head-down.html` and
`games/wing-chun-chicken.html`) load Vercel Web Analytics and Speed Insights
through the first-party `/_vercel/insights/script.js` and
`/_vercel/speed-insights/script.js` endpoints. New marketing pages need the same
queue initializers and deferred scripts before `</head>`.
Playable game bundles, the Spell Stack challenge, USC and Elina test prototypes
are intentionally excluded. No form contents or custom events are sent.

Web Analytics must be enabled on the Vercel project (it already was when this
integration was prepared). Deploy the instrumentation before expecting new data.
Speed Insights collection uses the free tier; this change does not enable Plus
or change billing. Free Speed Insights exposes a Real Experience Score (RES),
not detailed Core Web Vitals, and is subject to the shared team event allowance.

After merging and deploying:

1. Open the production homepage and news page with blockers disabled for the
   verification session. In browser Network tools, verify both first-party
   scripts load and a page-view request succeeds. Interact with the page and
   navigate away to flush performance measurements; verify the vitals request.
2. Confirm production visitor/pageview data in Web Analytics and a score in Speed
   Insights after ingestion and enough real visits. Preview checks are not proof
   of production collection. Do not count verification visits as organic traffic.
3. Collect a full seven-day baseline before optimizing. Compare visitor/pageview
   trends, landing pages and device mix with RES and request error rates. If
   detailed LCP/INP/CLS diagnostics are needed, explicitly approve Plus pricing
   first; do not treat a Plus-only metrics API denial as a collection failure.

References: [Web Analytics setup](https://vercel.com/docs/analytics/quickstart),
[Speed Insights setup](https://vercel.com/docs/speed-insights/quickstart), and
[Speed Insights limits](https://vercel.com/docs/speed-insights/limits-and-pricing).
