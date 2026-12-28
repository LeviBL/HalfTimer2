import { readFileSync } from "node:fs";

const endpoints = { nfl: "football/nfl", nba: "basketball/nba" };
const ymd = date => date.toISOString().slice(0, 10).replaceAll("-", "");

export async function loadGameRoutes() {
  const fixture = process.env.ESPN_SCOREBOARD_FIXTURE;
  const scoreboards = fixture ? JSON.parse(readFileSync(fixture, "utf8")) : { nfl: [], nba: [] };
  if (!fixture) {
    // Index the site's schedule archive and announced upcoming games, not the entire ESPN archive.
    const date = new Date();
    const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 4, 1));
    const requests = [];
    for (let month = new Date("2025-01-01"); month < end; month = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1))) {
      const last = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0));
      const dates = `${ymd(month)}-${ymd(last)}`;
      for (const [league, endpoint] of Object.entries(endpoints)) {
        requests.push(async () => {
          const response = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${endpoint}/scoreboard?dates=${dates}&limit=1000`, { signal: AbortSignal.timeout(7000) });
          if (!response.ok) throw new Error(`ESPN ${league} ${dates}: HTTP ${response.status}`);
          const { events } = await response.json();
          if (!Array.isArray(events)) throw new Error(`Invalid ESPN ${league} schedule for ${dates}`);
          scoreboards[league].push(...events);
        });
      }
    }
    for (let i = 0; i < requests.length; i += 10) await Promise.all(requests.slice(i, i + 10).map(request => request()));
  }

  const routes = new Map();
  for (const league of Object.keys(endpoints)) {
    let found = false;
    for (const event of scoreboards[league]) {
      if (!/^\d+$/.test(event.id ?? "")) continue;
      const competitors = event.competitions?.[0]?.competitors;
      const teamName = side => {
        const team = competitors?.find(competitor => competitor.homeAway === side)?.team;
        return team?.shortDisplayName || team?.displayName;
      };
      const away = teamName("away");
      const home = teamName("home");
      if (!away || !home || /^(TBD|TBA|To Be Determined)$/i.test(away) || /^(TBD|TBA|To Be Determined)$/i.test(home)) continue;
      const path = `/${league}/${event.id}`;
      routes.set(path, { path, matchup: `${away} vs ${home}` });
      found = true;
    }
    if (!found) throw new Error(`No verified games in ESPN ${league} schedule`);
  }
  return [...routes.values()].sort((a, b) => a.path.localeCompare(b.path));
}
