import { useSyncExternalStore } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import GameCard from "@/components/GameCard";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useGameSummary } from "@/hooks/use-game-summary";
import { fetchScoreboard, SCORE_REFRESH_INTERVAL, useScoreboardUnavailable } from "@/hooks/use-scoreboard";
import { gamePath, type Sport } from "@/utils/gameData";
import type { Game } from "@/pages/HalfTimer";

function scoreboardDate(date: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date(date));
  return ["year", "month", "day"].map(type => parts.find(part => part.type === type)?.value).join("");
}

const subscribeToStartup = () => () => {};

const GamePage = ({ sport, prerenderedMatchup }: { sport: Sport; prerenderedMatchup?: { path: string; name: string } }) => {
  const { gameId = "" } = useParams();
  const location = useLocation();
  const homePath = sport === "nba" ? "/nba" : "/";
  const publishedName = prerenderedMatchup?.path === location.pathname ? prerenderedMatchup.name : undefined;
  // A reload can retain browser history state that was not present at build time.
  const hydrated = useSyncExternalStore(subscribeToStartup, () => true, () => false);
  const state = hydrated ? location.state as { game?: Game; halftimeStartTime?: number; scoreUpdatedAt?: number } | null : null;
  const seed = state?.game?.id === gameId ? state.game : undefined;
  const validId = /^\d+$/.test(gameId);
  const summary = useGameSummary(sport, gameId);
  const seedUpdatedAt = seed ? state?.scoreUpdatedAt ?? 0 : 0;
  const preferSeed = seed && (!summary.data || seedUpdatedAt > summary.dataUpdatedAt);
  const initialGame = preferSeed ? seed : summary.data?.game;
  const initialUpdatedAt = preferSeed ? seedUpdatedAt : summary.dataUpdatedAt;
  const date = initialGame ? scoreboardDate(initialGame.date) : undefined;
  const scoreboard = useQuery({
    queryKey: ["matchup-scoreboard", sport, gameId, date],
    queryFn: async ({ signal }) => {
      const game = (await fetchScoreboard(sport, signal, date)).find(entry => entry.id === gameId);
      if (!game) throw new Error("Game missing from ESPN scoreboard");
      return game;
    },
    enabled: validId && !!date,
    refetchInterval: SCORE_REFRESH_INTERVAL,
    refetchIntervalInBackground: true,
    staleTime: SCORE_REFRESH_INTERVAL,
    retry: false,
  });
  const preferScoreboard = !!scoreboard.data && scoreboard.dataUpdatedAt >= initialUpdatedAt;
  const game = preferScoreboard ? scoreboard.data : initialGame;
  const timers = useQuery({
    queryKey: ["matchup-halftime-timestamps", sport],
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase.from("halftime_timers")
        .select("game_id, start_time").eq("sport", sport).abortSignal(signal);
      if (error) throw error;
      return data.reduce((acc: Record<string, number>, timer: { game_id: string; start_time: string }) => {
        acc[timer.game_id] = new Date(timer.start_time).getTime();
        return acc;
      }, {});
    },
    enabled: validId,
    refetchInterval: 10000,
    // This is the same authoritative timestamp already read by the overview.
    placeholderData: seed && state?.halftimeStartTime ? { [gameId]: state.halftimeStartTime } : undefined,
  });

  const updatedAt = preferScoreboard ? scoreboard.dataUpdatedAt : initialUpdatedAt;
  const lastUpdated = updatedAt ? new Date(updatedAt).toLocaleTimeString() : undefined;
  const refreshFailed = scoreboard.isError || (!scoreboard.data && scoreboard.errorUpdatedAt > 0) || (!date && summary.errorUpdatedAt > 0);
  const unavailable = useScoreboardUnavailable(refreshFailed, updatedAt);
  const matchupName = game ? `${game.competitors.away.displayName} vs ${game.competitors.home.displayName}` : publishedName;
  const seoName = publishedName || matchupName;
  // A failed or missing scoreboard response must not leave a stale possession icon.
  const displayGame = game && (!preferScoreboard || refreshFailed) ? { ...game, possessionId: undefined } : game;
  const retryQuery = date ? scoreboard : summary;

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <SEO title={seoName ? `${seoName} Halftime Timer` : `Game · ${sport.toUpperCase()} Live Score & Halftime Timer`}
        description={seoName ? `Follow ${seoName} on HalfTimer for ${sport.toUpperCase()} live scores and the synchronized halftime countdown.` : `Follow ${sport.toUpperCase()} matchups on HalfTimer with live scores and a synchronized halftime countdown.`}
        canonicalUrl={seoName ? `https://thehalftimer.com${gamePath(sport, gameId)}` : undefined}
        noIndex={!seoName} />
      <nav className="flex w-full items-center justify-between px-4 py-3 sm:px-6" aria-label="Game navigation">
        <Button asChild variant="ghost" className="-ml-2 gap-2 font-bold">
          <Link to={homePath}><ArrowLeft className="h-5 w-5" /> Home</Link>
        </Button>
        <Link to={homePath} className="text-lg font-extrabold tracking-tight">HalfTimer</Link>
      </nav>
      <main className="mx-auto w-full max-w-3xl flex-1 px-3 pb-8 pt-1 sm:px-6 sm:pt-4">
        <h1 className={displayGame ? "sr-only" : "mb-2 text-center text-2xl font-bold"}>{displayGame ? matchupName : `${publishedName || `${sport.toUpperCase()} Game`} & Halftime Timer`}</h1>
        {!validId || unavailable ? (
          <div className="rounded-xl border bg-white p-8 text-center">
            <h2 className="mb-2 text-2xl font-bold">Game unavailable</h2>
            <p className="mb-4 text-gray-600">We couldn't load this matchup from ESPN.{validId && " Retrying automatically."}</p>
            {validId && <Button variant="outline" disabled={retryQuery.isFetching}
              onClick={() => void retryQuery.refetch({ cancelRefetch: false })}>Try again</Button>}
          </div>
        ) : !displayGame ? (
          <div className="py-10 text-center text-gray-600" role="status">
            <p>Follow live scores and see how much time is left at halftime.</p>
            <p className="mt-3 flex justify-center gap-2"><Loader2 aria-hidden="true" className="h-5 w-5 animate-spin" /> Live matchup data loads in the browser.</p>
          </div>
        ) : (
          <GameCard key={`${sport}-${gameId}`} game={displayGame} sport={sport} detailed
            halftimeStartTime={timers.data?.[gameId]} />
        )}
        {lastUpdated && <p className="mt-4 text-center text-xs text-gray-500">Last updated: {lastUpdated}</p>}
        {lastUpdated && refreshFailed && <p className="mt-1 text-center text-xs text-amber-800" role="status">Unable to update</p>}
      </main>
      <Footer />
    </div>
  );
};

export default GamePage;
