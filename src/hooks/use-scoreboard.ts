import { useEffect, useReducer } from "react";
import { queryOptions } from "@tanstack/react-query";
import { ESPN_ENDPOINTS, fetchEspnJson, mapEspnEvent, type Sport } from "@/utils/gameData";
import type { EventData } from "@/pages/HalfTimer";

export const SCORE_REFRESH_INTERVAL = 20_000;
const MAX_SCORE_AGE = 5 * 60_000;

export async function fetchScoreboard(sport: Sport, signal: AbortSignal, date?: string) {
  const path = date ? `/scoreboard?dates=${date}` : "/scoreboard";
  const response = await fetchEspnJson<{ events?: EventData[] }>(`${ESPN_ENDPOINTS[sport]}${path}`, signal);
  if (!Array.isArray(response?.events)) throw new Error(`Invalid ${sport.toUpperCase()} scoreboard response`);
  return response.events.map(mapEspnEvent);
}

export const scoreboardOptions = (sport: Sport) => queryOptions({
  queryKey: ["scoreboard", sport],
  queryFn: ({ signal }) => fetchScoreboard(sport, signal),
  staleTime: SCORE_REFRESH_INTERVAL,
  gcTime: 10 * 60_000,
  retry: false,
});

export function useScoreboardUnavailable(failed: boolean, updatedAt: number) {
  const [, checkAge] = useReducer(count => count + 1, 0);
  useEffect(() => {
    if (!failed || !updatedAt) return;
    const remaining = updatedAt + MAX_SCORE_AGE + 1 - Date.now();
    if (remaining <= 0) return;
    const timeout = setTimeout(checkAge, remaining);
    return () => clearTimeout(timeout);
  }, [failed, updatedAt]);
  return failed && (!updatedAt || Date.now() - updatedAt > MAX_SCORE_AGE);
}
