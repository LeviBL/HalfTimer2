import { expect, test } from "@playwright/test";

const nflFeed = /\/sports\/football\/nfl\/scoreboard$/;
const nbaFeed = /\/sports\/basketball\/nba\/scoreboard$/;

function scoreboard(id: string, away: string, home: string) {
  const status = { type: { state: "post", description: "Final", shortDetail: "Final" } };
  return { events: [{
    id, name: `${away} vs ${home}`, date: "2026-01-01T20:00:00Z", status,
    competitions: [{ competitors: [
      { homeAway: "away", score: "20", team: { displayName: away } },
      { homeAway: "home", score: "24", team: { displayName: home } },
    ] }],
  }] };
}

async function blockExternalNoise(page: import("@playwright/test").Page) {
  await page.route(/googletagmanager|googlesyndication/, route => route.abort());
  await page.route(/\/rest\/v1\/halftime_timers\b/, route => route.fulfill({ json: [] }));
}

test("retains scores and timestamp, expires after five elapsed minutes, then recovers automatically", async ({ page }) => {
  await blockExternalNoise(page);
  await page.clock.install();
  let fail = false;
  await page.route(nflFeed, route => route.fulfill(fail
    ? { status: 503 }
    : { json: scoreboard("101", "Bears", "Lions") }));
  await page.route(nbaFeed, route => route.fulfill({ json: { events: [] } }));
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const card = page.getByRole("link", { name: "Open Bears vs Lions" });
  const updated = page.getByText(/^Last Updated:/);
  await expect(card).toBeVisible();
  const time = await updated.textContent();
  fail = true;
  await page.clock.fastForward(21_000);
  await expect(page.getByText("Unable to update", { exact: true })).toBeVisible();
  await expect(updated).toHaveText(time!);
  await expect(card).toBeVisible();
  await page.clock.fastForward(276_000);
  await expect(card).toBeVisible();
  await page.clock.fastForward(5_000);
  await expect(page.getByText(/Failed to load NFL game data/)).toBeVisible();
  await expect(card).toHaveCount(0);
  await expect(updated).toHaveText(time!);
  fail = false;
  await page.clock.fastForward(21_000);
  await expect(card).toBeVisible();
  await expect(page.getByText("Unable to update", { exact: true })).toHaveCount(0);
  await expect(updated).not.toHaveText(time!);
});

test("offers retry on initial failure and keeps cached cards separate when switching sports", async ({ page }) => {
  await blockExternalNoise(page);
  let validNba = false;
  await page.route(nflFeed, route => route.fulfill({ json: scoreboard("101", "Bears", "Lions") }));
  await page.route(nbaFeed, route => route.fulfill({ json: validNba ? scoreboard("101", "Celtics", "Knicks") : {} }));
  await page.goto("/nba", { waitUntil: "domcontentloaded" });
  await expect(page.getByText(/Failed to load NBA game data/)).toBeVisible();
  await expect(page.getByText(/^Last Updated:/)).toHaveCount(0);
  validNba = true;
  await page.getByRole("button", { name: "Try again" }).click();
  const nba = page.getByRole("link", { name: "Open Celtics vs Knicks" });
  const nfl = page.getByRole("link", { name: "Open Bears vs Lions" });
  await expect(nba).toBeVisible();
  await page.getByRole("link", { name: "NFL", exact: true }).click();
  await expect(nfl).toBeVisible();
  await expect(nba).toHaveCount(0);
  await page.getByRole("link", { name: "NBA", exact: true }).click();
  await expect(nba).toBeVisible();
  await expect(nfl).toHaveCount(0);
});
