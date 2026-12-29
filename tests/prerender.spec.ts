import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import { blogPosts } from "../src/data/blogPosts";
import { teamNickname, teamPath, teams } from "../src/data/teams";

const origin = "https://thehalftimer.com";
const staticRoutes = {
  "/": "HalfTimer",
  "/nba": "HalfTimer",
  "/teams": "NFL & NBA Teams",
  "/superbowl": "Super Bowl LXI",
  "/blog": "The Journal",
  "/about": "About The Halftimer",
  "/faq": "FAQ",
  "/contact": "Contact Us",
  "/privacy": "Privacy Policy",
  "/terms": "Terms of Service",
};
const authors = [...new Set(blogPosts.map(post => post.author))];
const missing = "/blog/not-a-published-halftimer-article";

const inspect = (html: string) => {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const texts = (selector: string) => Array.from(doc.querySelectorAll(selector), el => el.textContent?.replace(/\s+/g, " ").trim());
  const attrs = (selector: string, attr: string) => Array.from(doc.querySelectorAll(selector), el => el.getAttribute(attr));
  const fallbacks = doc.querySelectorAll("noscript, #seo-footer, #seo-content-placeholder").length;
  doc.querySelectorAll("script, style, template, noscript").forEach(el => el.remove());
  return {
    fallbacks,
    heading: texts("body h1"),
    title: texts("head title"),
    description: attrs("head meta[name=description]", "content"),
    canonical: attrs("head link[rel=canonical]", "href"),
    noindex: attrs("head meta[name=robots]", "content"),
    paragraphs: texts("article .whitespace-pre-wrap p"),
    articleBody: texts("article .whitespace-pre-wrap"),
    article: texts("article"),
    images: attrs("article img", "src"),
    links: attrs("body a[href]", "href"),
    body: doc.body.textContent?.replace(/\s+/g, " ").trim(),
    footers: doc.querySelectorAll("footer").length,
  };
};

test("initial HTTP HTML, published article bodies, metadata, sitemap and 404s", async ({ page, request }) => {
  test.setTimeout(90_000);
  const titles = new Set<string | undefined>();
  const descriptions = new Set<string | null>();
  const documents = new Set<string>();
  type Initial = ReturnType<typeof inspect>;
  const read = async (path: string, status = 200, indexable = status === 200): Promise<Initial> => {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(status);
    const html = await response.text();
    const result = await page.evaluate(inspect, html);
    expect(result.fallbacks, path).toBe(0);
    expect(result.footers, path).toBe(1);
    expect(result.heading, path).toHaveLength(1);
    expect(result.title, path).toHaveLength(1);
    expect(result.description, path).toHaveLength(1);
    expect(result.description[0], path).toBeTruthy();
    expect(result.links, path).toContain("/blog");
    console.info(`${status} ${path} — ${result.title[0]} — ${result.canonical[0] || "no canonical"} — ${html.length} HTML characters`);
    if (indexable) {
      expect(result.canonical, path).toEqual([origin + path]);
      expect(result.noindex, path).toEqual([]);
      expect(titles.has(result.title[0]), path).toBe(false);
      expect(descriptions.has(result.description[0]), path).toBe(false);
      expect(documents.has(html), path).toBe(false);
      titles.add(result.title[0]);
      descriptions.add(result.description[0]);
      documents.add(html);
    }
    return result;
  };

  let indexLinks: (string | null)[] = [];
  let directoryLinks: (string | null)[] = [];
  for (const [path, heading] of Object.entries(staticRoutes)) {
    const result = await read(path);
    expect(result.heading, path).toEqual([heading]);
    expect(result.article, path).toEqual([]);
    if (path === "/blog") indexLinks = result.links;
    if (path === "/teams") directoryLinks = result.links;
    if (path === "/" || path === "/nba") {
      expect(result.body).toContain(`Track live ${path === "/" ? "NFL" : "NBA"} scores`);
      expect(result.body).toContain("Live scores and halftime timers load in the browser.");
      expect(result.links).toContain("/nba");
      expect(result.links.filter(link => link === "/teams")).toHaveLength(1);
      expect(result.links).not.toContain("/superbowl");
    }
    if (path === "/faq") expect(result.body).toContain("No account is required.");
    if (path === "/superbowl") {
      expect(result.title).toEqual(["Super Bowl 2027 Countdown & Halftime Timer"]);
      expect(result.body).toContain("SoFi Stadium · Inglewood, California");
      expect(result.body).toContain("25 to 30 minutes");
    }
  }

  const expectedUrls = Object.keys(staticRoutes).map(path => origin + path);
  expect(teams.filter(team => team.league === "nfl")).toHaveLength(32);
  expect(teams.filter(team => team.league === "nba")).toHaveLength(30);
  for (const team of teams) {
    const path = teamPath(team);
    expectedUrls.push(origin + path);
    expect(directoryLinks).toContain(path);
    const result = await read(path);
    const nickname = teamNickname(team);
    const subtitle = "Score Tracker, Time Left, & Halftime Timer";
    expect(result.heading).toEqual([`${nickname} Nation`]);
    expect(result.title).toEqual([`${nickname} Nation: ${subtitle}`]);
    expect(result.body).toContain(subtitle);
    expect(result.body).toContain(`Welcome ${nickname} fans! See ${nickname} game time left, live score and halftime countdown. See when the second half starts and when the ${nickname} play next.`);
  }
  for (const post of blogPosts) {
    const path = `/blog/${post.slug}`;
    expectedUrls.push(origin + path);
    expect(indexLinks, path).toContain(path);
    const result = await read(path);
    expect(result.heading, path).toEqual([post.title]);
    expect(result.title, path).toEqual([`${post.title} | HalfTimer`]);
    expect(result.article, path).toHaveLength(1);
    expect(result.article[0], path).toContain(post.author);
    expect(result.article[0], path).toContain(post.date);
    expect(result.images, path).toContain(post.image);
    expect(result.links, path).toContain(`/blog/author/${encodeURIComponent(post.author)}`);
    const sourceHtml = renderToStaticMarkup(createElement(ReactMarkdown, { children: post.content }));
    const expected = await page.evaluate(inspect, `<article><div class="whitespace-pre-wrap">${sourceHtml}</div></article>`);
    expect(expected.paragraphs.length, path).toBeGreaterThan(1);
    expect(result.paragraphs[0], path).toEqual(expected.paragraphs[0]);
    expect(result.paragraphs.at(-1), path).toEqual(expected.paragraphs.at(-1));
    expect(result.articleBody, path).toEqual(expected.articleBody);
    for (const other of blogPosts.filter(item => item !== post)) {
      const unrelated = other.content.split(/\n\s*\n/).at(-1)?.trim();
      if (unrelated && unrelated.length > 40) expect(result.body, path).not.toContain(unrelated);
    }
  }

  for (const author of authors) {
    const path = `/blog/author/${encodeURIComponent(author)}`;
    expect((await read(path)).heading).toEqual([`Articles by ${author}`]);
    expectedUrls.push(origin + path);
  }
  for (const path of [missing, "/not-a-halftimer-route", "/nba/not-a-game-id", "/blog/author/not-a-halftimer-author"]) {
    const result = await read(path, 404);
    expect(result.heading).toEqual(["404: Page not found"]);
    expect(result.noindex).toEqual(["noindex"]);
    expect(result.canonical).toEqual([]);
  }

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const locations = Array.from((await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g), match => match[1]);
  const isGameUrl = (url: string) => url.startsWith(origin + "/") && /^\/(nfl|nba)\/\d+$/.test(url.slice(origin.length));
  expect(locations.filter(url => !isGameUrl(url)).sort()).toEqual(expectedUrls.sort());
  expect(new Set(locations).size).toBe(locations.length);
  for (const league of ["nfl", "nba"]) {
    const unknown = `/${league}/999999999999`;
    const fallback = await read(unknown, 200, false);
    expect(fallback.noindex).toEqual(["noindex"]);
    expect(fallback.canonical).toEqual([]);
    expect(locations).not.toContain(origin + unknown);

    const known = locations.find(url => url.startsWith(`${origin}/${league}/`));
    expect(known).toBeDefined();
    const result = await read(known!.slice(origin.length));
    expect(result.title[0]).toMatch(/.+ vs .+ Halftime Timer/);
    expect(result.heading[0]).toMatch(/.+ vs .+ & Halftime Timer/);
    expect(result.body).toContain("Live matchup data loads in the browser.");
  }
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain(`Sitemap: ${origin}/sitemap.xml`);
});

test("read an article and open a FAQ answer on mobile without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  const response = await page.goto("/blog", { waitUntil: "domcontentloaded" });
  expect(response?.status(), "GET /blog").toBe(200);
  const post = blogPosts.find(post => post.slug === "aj-brown-patriots-trade")!;
  await page.getByRole("heading", { name: post.title }).click();
  await expect(page.locator("article h1")).toHaveText(post.title);
  await expect(page.locator("article .whitespace-pre-wrap p").last()).toBeVisible();
  await page.getByRole("link", { name: "FAQ", exact: true }).click();
  const answer = page.getByText("No account is required.", { exact: false });
  await expect(answer).toBeHidden();
  await page.locator("summary").filter({ hasText: "Do I need to create an account?" }).focus();
  await page.keyboard.press("Enter");
  await expect(answer).toBeVisible();
  await context.close();
});

test("hydrate an article without replacing its content and retain live game interactions", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(baseURL!).origin });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route(/googletagmanager/, route => route.abort());
  let release!: () => void;
  const hold = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/assets/*.js", async route => { await hold; await route.continue(); });
  const heading = await (async () => {
    try {
      const response = await page.goto("/blog/the-science-of-nba-halftime", { waitUntil: "commit" });
      expect(response?.status(), "GET /blog/the-science-of-nba-halftime").toBe(200);
      return await page.locator("article h1").elementHandle({ timeout: 5000 });
    } finally {
      release();
    }
  })();
  await page.waitForLoadState("domcontentloaded");
  await page.getByRole("button", { name: "Share Article" }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain("/blog/the-science-of-nba-halftime");
  expect(await heading.evaluate(el => el.isConnected && el === document.querySelector("article h1"))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole("link", { name: "Back to Blog" }).click();
  await expect(page.locator("h1")).toHaveText("The Journal");
  await expect(page.locator("head link[rel=canonical]")).toHaveAttribute("href", `${origin}/blog`);
  await expect(page.locator("head meta[name=description]")).toHaveCount(1);

  const date = new Date().toISOString();
  const start = new Date(Date.now() - 120_000).toISOString();
  const status = { type: { state: "in", description: "Halftime", shortDetail: "HT" } };
  const game = {
    id: "401000001", name: "Visitor vs Host", shortName: "VIS @ HST", date, status,
    competitions: [{ status, date, competitors: [
      { homeAway: "away", score: "72", team: { id: "1", displayName: "Visitor" } },
      { homeAway: "home", score: "74", team: { id: "2", displayName: "Host" } },
    ] }],
  };
  const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, accept-profile" };
  await page.route(/\/sports\/basketball\/nba\/scoreboard\b/, route => new URL(route.request().url()).hostname === "site.api.espn.com"
    ? route.fulfill({ headers, status: 503 })
    : route.fulfill({ headers, json: { events: [game] } }));
  await page.route(/\/sports\/basketball\/nba\/summary\b/, route => route.fulfill({ headers, json: { header: game } }));
  await page.route(/\/rest\/v1\/halftime_timers\b/, route => route.fulfill({ headers, json: [{ game_id: game.id, start_time: start }] }));
  await page.goto("/nba");
  await expect(page.getByText(/^Halftime: \d+:\d{2}$/)).toBeVisible();
  await page.getByRole("button", { name: "Favorite game", exact: true }).click();
  await expect(page.getByRole("button", { name: "Unfavorite game" })).toBeVisible();
  await page.getByRole("button", { name: "Share game" }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(`/nba/${game.id}`);
  const seconds = (text: string | null) => {
    const [, m, s] = text?.match(/(\d+):(\d{2})/) || [];
    return Number(m) * 60 + Number(s);
  };
  const before = seconds(await page.getByText(/^Halftime: \d+:\d{2}$/).textContent());
  await page.getByRole("link", { name: "Open Visitor vs Host" }).click();
  const timer = page.getByText(/^\d+:\d{2}$/);
  await expect(timer).toBeVisible();
  await page.reload();
  await expect(timer).toBeVisible();
  expect(seconds(await timer.textContent())).toBeLessThanOrEqual(before);
  await expect(page.locator("main")).toContainText("Last updated:");
  expect(errors).toEqual([]);
});
