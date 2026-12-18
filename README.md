# Live NFL and NBA Halftime Timer

Production uses Vite, React Router and Vercel. The normal Vercel build (`npm run build`) prerenders the published pages into `dist`, including the sitemap and a custom 404. The initial HTML is hydrated by the same React pages. Numeric NFL/NBA matchup URLs serve league-specific placeholders until the browser loads ESPN data; the build never fetches or embeds scores or timers. Unknown paths return the custom HTTP 404. Whether a numeric game ID has data is determined by the live feed in the browser, not by Vercel’s path matching.

Publishing an entry in `src/data/blogPosts.ts` and deploying the change through the existing Vercel project automatically updates the article HTML, Journal, author pages and sitemap. The public site needs no manual sitemap edits. The sitemap uses the policy pages’ recorded revision dates and omits `lastmod` where no modification date is available.

The **Production rendering checks** workflow builds and serves the production output, checks initial HTTP HTML and sitemap coverage for all published content, and exercises Chromium with JavaScript off and on. The same checks accept a `SITE_URL` environment variable to verify a Vercel deployment of the matching revision (instead of starting a local server). Run them against the domain or preview deployment after publishing to confirm Vercel routing and status codes.
