import { expect, test } from "@playwright/test";

test.use({ locale: "en-US", timezoneId: "Asia/Tokyo" });

test("Super Bowl countdown crosses kickoff and links to the live game", async ({ page }) => {
  const kickoff = Date.parse("2027-02-14T23:30:00Z");
  await page.clock.install({ time: kickoff - 2000 });
  await page.clock.pauseAt(kickoff - 1000);
  await page.goto("/superbowl");
  await expect(page.getByText(/Your local time:/)).toContainText(/Mon, Feb 15.*8:30 AM/);
  await expect(page.getByRole("timer").locator("dd")).toHaveText(["00", "00", "00", "01"]);
  await page.clock.fastForward(1000);
  await expect(page.getByRole("timer")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Open live game card" })).toHaveAttribute("href", "/nfl/401873270");
});
