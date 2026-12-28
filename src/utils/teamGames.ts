import type { Team } from "@/data/teams";
import type { Game } from "@/pages/HalfTimer";
import { ESPN_ENDPOINTS, fetchEspnJson } from "@/utils/gameData";

interface ScheduleEvent {
  date: string;
  competitions?: Array<{
    status?: { type?: { completed?: boolean; state?: string } };
    competitors?: Array<{
      homeAway: "home" | "away";
      team: { abbreviation?: string; displayName?: string };
    }>;
  }>;
}

export async function fetchNextTeamGame(team: Team, signal: AbortSignal) {
  const { league, abbreviation } = team;
  const { events } = await fetchEspnJson<{ events: ScheduleEvent[] }>(
    `${ESPN_ENDPOINTS[league]}/teams/${abbreviation.toLowerCase()}/schedule`, signal,
  );
  if (!Array.isArray(events)) throw new Error("Invalid ESPN schedule response");
  const next = events.find(event => {
    const status = event.competitions?.[0]?.status?.type;
    return status && !status.completed && status.state !== "post";
  });
  if (!next) return null;
  const competitors = next.competitions?.[0]?.competitors;
  const ownTeam = competitors?.find(entry => entry.team.abbreviation === abbreviation);
  const opponent = competitors?.find(entry => entry.homeAway !== ownTeam?.homeAway && entry.team.abbreviation !== abbreviation);
  return {
    date: next.date,
    opponent: opponent?.team.displayName || "TBD",
    venue: ownTeam?.homeAway === "away" ? "at" : "vs.",
  };
}

interface Drive {
  team?: { id?: string };
  start?: { period?: { number?: number } };
}

export async function fetchSecondHalfReceiver(game: Game, signal: AbortSignal) {
  const { drives } = await fetchEspnJson<{ drives?: { previous?: Drive[]; current?: Drive } }>(
    `${ESPN_ENDPOINTS.nfl}/summary?event=${encodeURIComponent(game.id)}`, signal,
  );
  const firstDrive = drives?.previous?.[0] ?? drives?.current;
  const openingReceiverId = firstDrive?.team?.id;
  if (!openingReceiverId) return null;
  const period = firstDrive?.start?.period?.number;
  if (period !== undefined && period !== 1) return null;
  const { home, away } = game.competitors;
  if (!home.id || !away.id || home.id === away.id) return null;
  if (openingReceiverId === home.id) return away.displayName;
  if (openingReceiverId === away.id) return home.displayName;
  return null;
}
