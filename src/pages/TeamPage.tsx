import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, X } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import GameCard from "@/components/GameCard";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { type Team, teamDescription, teamNickname, teamPath, teamTitle } from "@/data/teams";
import { supabase } from "@/integrations/supabase/client";
import { fetchScoreboard, mapEspnEvent } from "@/utils/gameData";
import { fetchNextTeamGame, fetchSecondHalfReceiver } from "@/utils/teamGames";

export default function TeamPage({ team }: { team: Team }) {
  const { league, abbreviation, name } = team;
  const nickname = teamNickname(team);
  const [showWelcome, setShowWelcome] = useState(true);
  const scoreboard = useQuery({
    queryKey: ["team-scoreboard", league],
    queryFn: ({ signal }) => fetchScoreboard(league, "", signal),
    refetchInterval: 20000,
    staleTime: 20000,
    retry: 1,
  });
  const matches = scoreboard.data?.events.filter(event =>
    event.competitions[0].competitors.some(({ team }) => team.abbreviation === abbreviation),
  );
  const event = (["in", "pre", "post"] as const)
    .map(state => matches?.find(event => (event.status || event.competitions[0].status).type.state === state))
    .find(Boolean);
  const game = event && mapEspnEvent(event);
  const status = game?.status;
  const isFirstHalf = league === "nfl" && (
    status?.type.description === "Halftime" || status?.type.shortDetail === "HT" ||
    (status?.type.state === "in" && (status.period === 1 || status.period === 2))
  );
  const kickoff = useQuery({
    queryKey: ["team-second-half-receiver", game?.id],
    queryFn: ({ signal }) => fetchSecondHalfReceiver(game!, signal),
    enabled: isFirstHalf,
    staleTime: 20000,
    refetchInterval: query => query.state.data ? false : 20000,
    retry: 1,
  });
  const timer = useQuery({
    queryKey: ["team-halftime-start", league, game?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("halftime_timers").select("start_time")
        .eq("sport", league).eq("game_id", game!.id).maybeSingle();
      if (error) throw error;
      return data ? new Date(data.start_time).getTime() : null;
    },
    enabled: !!game,
    refetchInterval: 10000,
  });
  const schedule = useQuery({
    queryKey: ["team-schedule", league, abbreviation],
    queryFn: ({ signal }) => fetchNextTeamGame(team, signal),
    enabled: !game && (scoreboard.isSuccess || scoreboard.isError),
    staleTime: 60000,
    retry: 1,
  });
  const nextGame = schedule.data;

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <SEO title={teamTitle(team)} description={teamDescription(team)}
        canonicalUrl={`https://thehalftimer.com${teamPath(team)}`} includeSiteName={false} />
      <nav className="flex items-center justify-between px-4 py-3 sm:px-6" aria-label="Team navigation">
        <Button asChild variant="ghost" className="gap-2 font-bold">
          <Link to="/teams"><ArrowLeft className="h-5 w-5" /> All teams</Link>
        </Button>
        <Link to={league === "nba" ? "/nba" : "/"} className="text-lg font-extrabold tracking-tight">HalfTimer</Link>
      </nav>
      <main className="mx-auto w-full max-w-3xl flex-1 px-3 pb-8 pt-4 sm:px-6">
        <header className="mb-4 text-center">
          <h1 className="text-2xl font-extrabold sm:text-3xl">{nickname} Nation</h1>
          <p className="mt-1 whitespace-nowrap text-[clamp(0.6875rem,3.6vw,1rem)] text-gray-600">Score Tracker, Time Left, &amp; Halftime Timer</p>
        </header>
        {game ? (
          <GameCard key={game.id} game={scoreboard.isError ? { ...game, possessionId: undefined } : game}
            sport={league} detailed halftimeStartTime={timer.data ?? undefined}
            secondHalfReceivingTeam={isFirstHalf ? kickoff.data ?? null : null} />
        ) : (
          <section className="rounded-xl border bg-white p-6 text-center" aria-live="polite">
            {nextGame ? (
              <>
                <h2 className="text-lg font-bold">Next game: {nextGame.venue} {nextGame.opponent}</h2>
                <time dateTime={nextGame.date} className="mt-2 block text-gray-600">
                  {new Date(nextGame.date).toLocaleString("en-US", { dateStyle: "full", timeStyle: "short" })}
                </time>
              </>
            ) : schedule.isError ? (
              <p>Couldn’t load the {name} schedule. <Button variant="link" onClick={() => schedule.refetch()}>Try again</Button></p>
            ) : schedule.isSuccess ? (
              <p>No upcoming game is listed for the {name}.</p>
            ) : (
              <p>Live scores and the next {name} game load in the browser.</p>
            )}
          </section>
        )}
        {scoreboard.isError && <p className="mt-3 text-center text-xs text-gray-600">Live score updates are temporarily unavailable.</p>}
        {showWelcome && (
          <aside className="mt-4 flex items-start justify-between gap-2 rounded-xl border bg-white py-3 pl-4 pr-2 text-sm leading-relaxed text-gray-700" aria-label="Team welcome">
            <p className="py-2"><strong>Welcome {nickname} fans!</strong> See {nickname} game time left, live score and halftime countdown. See when the second half starts and when the {nickname} play next.</p>
            <Button type="button" variant="ghost" size="icon" className="shrink-0" aria-label="Dismiss welcome message" onClick={() => setShowWelcome(false)}>
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </aside>
        )}
      </main>
      <Footer />
    </div>
  );
}
