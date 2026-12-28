import { expect, test } from "@playwright/test";

const headers = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, accept-profile",
};
const bills = { id: "2", abbreviation: "BUF", displayName: "Buffalo Bills" };
const bears = { id: "3", abbreviation: "CHI", displayName: "Chicago Bears" };
const competitors = [
  { homeAway: "home", score: "14", team: bills },
  { homeAway: "away", score: "10", team: bears },
];
const id = "401000023";
const date = "2026-10-04T17:00:00Z";

test("team URLs render the expanded card and show the NFL receiver only in the first half or halftime", async ({ page }) => {
  let period = 1;
  let detail = "12:00 - 1st";
  let drives: unknown = { previous: [{ team: bills }], current: { team: bears } };
  await page.route(/\/sports\/football\/nfl\/scoreboard$/, route => {
    const status = { period, type: { state: "in", description: detail === "HT" ? "Halftime" : "In Progress", shortDetail: detail } };
    return route.fulfill({ headers, json: { events: [{ id, date, status, competitions: [{ competitors, status, date }] }] } });
  });
  await page.route(/\/sports\/football\/nfl\/summary\?event=/, route => route.fulfill({ headers, json: { drives } }));
  await page.route(/\/rest\/v1\/halftime_timers\b/, route => route.fulfill({ headers, json: [{ start_time: new Date().toISOString() }] }));

  await page.goto("/bills");
  await expect(page).toHaveURL(/\/bills$/);
  await expect(page.getByRole("button", { name: "Share game" })).toBeVisible();
  const welcome = page.getByRole("complementary", { name: "Team welcome" });
  await expect(welcome).toContainText("Welcome Bills fans!");
  await welcome.getByRole("button", { name: "Dismiss welcome message" }).click();
  await expect(welcome).toHaveCount(0);
  const receiver = page.getByText("Chicago Bears gets the ball to start the 2nd half", { exact: true });
  await expect(receiver).toBeVisible();

  period = 2;
  detail = "HT";
  drives = { current: { team: bills } };
  await page.reload();
  await expect(page.getByText("Halftime countdown", { exact: true })).toBeVisible();
  await expect(page.getByText(/^\d+:\d{2}$/)).toBeVisible();
  await expect(receiver).toBeVisible();

  drives = { previous: [{ team: { id: "unknown" } }], current: { team: bills } };
  const summary = page.waitForResponse(/\/sports\/football\/nfl\/summary\?event=/);
  await page.reload();
  await summary;
  await expect(page.getByText(/gets the ball to start the 2nd half/)).toHaveCount(0);
  await expect(page.getByText(/to receive second-half kickoff/)).toHaveCount(0);

  period = 3;
  detail = "9:00 - 3rd";
  await page.reload();
  await expect(page.getByText(detail, { exact: true })).toBeVisible();
  await expect(receiver).toHaveCount(0);
});

test("the directory links to NBA schedules and reports when there is no upcoming game", async ({ page }) => {
  let hasNextGame = true;
  const trailBlazers = { abbreviation: "POR", displayName: "Portland Trail Blazers" };
  const lakers = { abbreviation: "LAL", displayName: "Los Angeles Lakers" };
  await page.route(/\/sports\/basketball\/nba\/scoreboard$/, route => route.fulfill({ headers, json: { events: [] } }));
  await page.route(/\/sports\/basketball\/nba\/teams\/por\/schedule$/, route => {
    const event = (completed: boolean) => ({ date, competitions: [{
      status: { type: { completed } },
      competitors: [{ homeAway: "home", team: lakers }, { homeAway: "away", team: trailBlazers }],
    }] });
    return route.fulfill({ headers, json: { events: hasNextGame ? [event(true), event(false)] : [event(true)] } });
  });
  await page.goto("/teams");
  await page.getByRole("link", { name: "Portland Trail Blazers" }).click();
  await expect(page).toHaveURL(/\/trail-blazers$/);
  await expect(page.getByRole("heading", { name: "Next game: at Los Angeles Lakers" })).toBeVisible();
  await expect(page.locator("time")).toHaveAttribute("datetime", date);
  hasNextGame = false;
  await page.reload();
  await expect(page.getByText("No upcoming game is listed for the Portland Trail Blazers.")).toBeVisible();
});
