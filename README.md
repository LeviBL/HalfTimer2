# Live NFL and NBA Halftime Timer

Production uses Vite, React Router and Vercel. The normal Vercel build prerenders published content, matchup names, metadata, the sitemap and a custom 404 into `dist`. It indexes ESPN NFL and NBA games with two named teams from January 2025 through the announced schedule in the next three calendar months. Older or unverified numeric IDs still use the live lookup, but their initial HTML is `noindex`. Scores and countdowns still load in the browser and are never baked into game HTML.

To enable daily refreshes, create a Vercel Deploy Hook for the production branch and save its URL as the GitHub repository Actions secret `VERCEL_DEPLOY_HOOK_URL`. The **Refresh game pages** workflow uses that hook daily at 09:17 UTC. CI uses a local ESPN fixture; production must leave `ESPN_SCOREBOARD_FIXTURE` unset.

Publishing an entry in `src/data/blogPosts.ts` and deploying the change through the existing Vercel project automatically updates the article HTML, Journal, author pages and sitemap. The public site needs no manual sitemap edits. The sitemap uses the policy pages’ recorded revision dates and omits `lastmod` where no modification date is available.

The **Production rendering checks** workflow builds and serves the production output, checks initial HTTP HTML and sitemap coverage for all published content, and exercises Chromium with JavaScript off and on. The same checks accept a `SITE_URL` environment variable to verify a Vercel deployment of the matching revision (instead of starting a local server). Run them against the domain or preview deployment after publishing to confirm Vercel routing and status codes.
