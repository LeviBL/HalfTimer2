"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import GameCard from "@/components/GameCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import MobileNavMenu from "@/components/MobileNavMenu";
import Footer from "@/components/Footer";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import SEO from "@/components/SEO";
import AnnouncementBar from "@/components/AnnouncementBar";
import TimeSavedCalculator from "@/components/TimeSavedCalculator";
import TrophySmackAdCard from '@/components/TrophySmackAdCard';
import { supabase } from "@/integrations/supabase/client";
import { SCORE_REFRESH_INTERVAL, scoreboardOptions, useScoreboardUnavailable } from "@/hooks/use-scoreboard";

const SHOW_SPONSOR_AD = false;
const FAVORITE_GAMES_STORAGE_KEY_PREFIX = "favoriteGameIds_";
const NO_GAMES: Game[] = [];

interface TeamData {
  id?: string;
  color?: string;
  abbreviation?: string;
  displayName: string;
  logo: string;
  score: string;
  seed?: string;
}

interface CompetitionData {
  id: string;
  date: string;
  bracketPosition?: number;
  status: {
    type: {
      description: string;
      state: "pre" | "in" | "post";
      detail: string;
      shortDetail: string;
    };
  };
  competitors: Array<{
    homeAway: "home" | "away";
    score: string;
    curatedRank?: { current: number };
    seed?: string;
    team: {
      id?: string;
      color?: string;
      abbreviation?: string;
      displayName: string;
      logo?: string;
      logos?: Array<{ href: string }>;
    };
  }>;
  situation?: { possession?: string | number };
  notes?: Array<{ text: string }>;
}

export interface EventData {
  id: string;
  name: string;
  shortName: string;
  date: string;
  status: {
    type: {
      description: string;
      state: "pre" | "in" | "post";
      detail: string;
      shortDetail: string;
    };
  };
  competitions: CompetitionData[];
}

export interface Game {
  id: string;
  name: string;
  shortName: string;
  date: string;
  status: {
    type: {
      description: string;
      state: "pre" | "in" | "post";
      detail?: string;
      shortDetail?: string;
    };
  };
  competitors: {
    home: TeamData;
    away: TeamData;
  };
  possessionId?: string;
  notes?: Array<{ text: string }>;
  round?: number;
  bracketPosition?: number;
}

interface HalfTimerProps {
  defaultSport?: 'nfl' | 'nba';
}

function readFavorites(sport: 'nfl' | 'nba'): Set<string> {
  if (typeof window === "undefined") return new Set();
  const stored = localStorage.getItem(`${FAVORITE_GAMES_STORAGE_KEY_PREFIX}${sport}`);
  return stored ? new Set(JSON.parse(stored)) : new Set();
}

const HalfTimer: React.FC<HalfTimerProps> = ({ defaultSport: activeSport = 'nfl' }) => {
  const queryClient = useQueryClient();
  const scoreboard = useQuery({
    ...scoreboardOptions(activeSport),
    refetchInterval: SCORE_REFRESH_INTERVAL,
    refetchIntervalInBackground: true,
  });
  const games = scoreboard.data ?? NO_GAMES;
  const refreshFailed = scoreboard.isError || (!scoreboard.data && scoreboard.errorUpdatedAt > 0);
  const unavailable = useScoreboardUnavailable(refreshFailed, scoreboard.dataUpdatedAt);
  const loading = !scoreboard.data && !unavailable;
  const lastUpdated = scoreboard.dataUpdatedAt ? new Date(scoreboard.dataUpdatedAt).toLocaleTimeString() : null;

  useEffect(() => {
    void queryClient.prefetchQuery(scoreboardOptions(activeSport === 'nfl' ? 'nba' : 'nfl'));
  }, [activeSport, queryClient]);

  const [favorites, setFavorites] = useState(() => ({ nfl: readFavorites('nfl'), nba: readFavorites('nba') }));
  const favoriteGameIds = favorites[activeSport];

  useEffect(() => {
    localStorage.setItem(`${FAVORITE_GAMES_STORAGE_KEY_PREFIX}${activeSport}`, JSON.stringify([...favoriteGameIds]));
  }, [activeSport, favoriteGameIds]);

  const toggleFavorite = (gameId: string) => {
    setFavorites(previous => {
      const next = new Set(previous[activeSport]);
      if (next.has(gameId)) next.delete(gameId);
      else next.add(gameId);
      return { ...previous, [activeSport]: next };
    });
  };

  const timers = useQuery({
    queryKey: ["matchup-halftime-timestamps", activeSport],
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase.from('halftime_timers')
        .select('game_id, start_time').eq('sport', activeSport).abortSignal(signal);
      if (error) throw error;
      return data.reduce((times: Record<string, number>, timer: { game_id: string; start_time: string }) => {
        times[timer.game_id] = new Date(timer.start_time).getTime();
        return times;
      }, {});
    },
    refetchInterval: 10_000,
    refetchIntervalInBackground: true,
  });

  const sortedGames = useMemo(() => {
    return [...games].sort((a, b) => {
      const aIsFavorited = favoriteGameIds.has(a.id);
      const bIsFavorited = favoriteGameIds.has(b.id);
      if (aIsFavorited && !bIsFavorited) return -1;
      if (!aIsFavorited && bIsFavorited) return 1;

      const getStatePriority = (state: string, desc: string) => {
        if (desc === "Halftime" || desc === "HT" || state === "in") return 0;
        if (state === "pre") return 1;
        return 2;
      };
      const aPriority = getStatePriority(a.status.type.state, a.status.type.description);
      const bPriority = getStatePriority(b.status.type.state, b.status.type.description);
      if (aPriority !== bPriority) return aPriority - bPriority;

      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });
  }, [games, favoriteGameIds]);

  const pageDescription = activeSport === 'nba' 
    ? "Live NBA halftime countdown. Track every game and optimize your viewing. Skip the ads and never miss the second half."
    : "Live NFL halftime countdown. Track every game and optimize your viewing. Skip the ads and never miss the second half.";

  const canonicalUrl = activeSport === 'nba'
    ? "https://thehalftimer.com/nba"
    : "https://thehalftimer.com/";

  return (
    <div className="min-h-screen flex flex-col items-center bg-gray-50 text-gray-800 relative">
      <SEO
        title={`${activeSport.toUpperCase()} Halftime Timer & Live Scores`}
        description={pageDescription}
        canonicalUrl={canonicalUrl}
      />
      
      <AnnouncementBar />
      
      <div className="w-full flex flex-col items-center p-4 pt-16 relative">
        <MobileNavMenu />
        <h1 className="text-5xl font-extrabold text-gray-900 mb-2 text-center drop-shadow-md">HalfTimer</h1>
        <p className="text-lg text-gray-700 text-center mb-6">
          Track live {activeSport.toUpperCase()} scores and see exactly how much halftime is left so you can skip ads.
        </p>

        <div className="w-full max-w-[400px] mb-8 px-2">
          <nav aria-label="Choose sport" className="grid w-full grid-cols-2 h-12 p-1 bg-gray-200/50 backdrop-blur-sm rounded-xl">
            <Link
              to="/"
              aria-current={activeSport === 'nfl' ? 'page' : undefined}
              className={cn("inline-flex items-center justify-center px-3 py-1.5 text-sm sm:text-base font-bold rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", activeSport === 'nfl' ? "bg-white text-foreground shadow-sm" : "text-muted-foreground")}
            >NFL</Link>
            <Link
              to="/nba"
              aria-current={activeSport === 'nba' ? 'page' : undefined}
              className={cn("inline-flex items-center justify-center px-3 py-1.5 text-sm sm:text-base font-bold rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", activeSport === 'nba' ? "bg-white text-foreground shadow-sm" : "text-muted-foreground")}
            >NBA</Link>
          </nav>
        </div>


        {lastUpdated && (
          <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
            <div className="text-sm text-gray-700 bg-white/70 backdrop-blur-sm px-3 py-1 rounded-full shadow-sm flex items-center gap-2">
              Last Updated: {lastUpdated}
              {scoreboard.isFetching && <Loader2 className="h-4 w-4 animate-spin text-blue-500" />}
            </div>
            {refreshFailed && <span className="text-xs text-amber-800" role="status">Unable to update</span>}
            <TimeSavedCalculator />
          </div>
        )}

        <div className="w-full max-w-[1100px] mx-auto sm:px-4">
          <div className="flex flex-row gap-8 justify-center">
            <div className="w-full min-w-0 max-w-[720px]">
            {loading ? (
              <div role="status" className="grid grid-cols-1 md:grid-cols-2 justify-items-center gap-2 w-full max-w-[720px] mx-auto">
                <p className="col-span-full pb-2 text-center text-sm text-gray-600">Live scores and halftime timers load in the browser.</p>
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="w-full max-w-[340px] bg-gradient-to-br from-gray-200 to-gray-300 text-gray-800 shadow-lg rounded-xl overflow-hidden mx-auto">
                    <CardContent className="p-6 flex flex-col justify-between h-[250px]">
                      <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center space-x-3">
                          <Skeleton className="w-10 h-10 rounded-full bg-gray-400" />
                          <Skeleton className="h-6 w-24 bg-gray-400" />
                        </div>
                        <Skeleton className="h-8 w-12 bg-gray-400" />
                      </div>
                      <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center space-x-3">
                          <Skeleton className="w-10 h-10 rounded-full bg-gray-400" />
                          <Skeleton className="h-6 w-24 bg-gray-400" />
                        </div>
                        <Skeleton className="h-8 w-12 bg-gray-400" />
                      </div>
                      <Skeleton className="h-6 w-40 mx-auto bg-gray-400" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : unavailable ? (
              <div className="text-red-600 text-xl p-4 bg-red-100 rounded-lg shadow-md" role="status">
                <p>Failed to load {activeSport.toUpperCase()} game data. Retrying automatically.</p>
                <Button className="mt-3" variant="outline" disabled={scoreboard.isFetching}
                  onClick={() => void scoreboard.refetch({ cancelRefetch: false })}>Try again</Button>
              </div>
            ) : (
              <div className={cn(
                "w-full max-w-[720px] mx-auto",
                sortedGames.length === 1 ? "flex justify-center" : "grid grid-cols-1 md:grid-cols-2 justify-items-center gap-2"
              )}>
                {sortedGames.length > 0 ? (
                  sortedGames.map((game, index) => (
                    <React.Fragment key={`${activeSport}-${game.id}`}>
                      <GameCard
                        game={refreshFailed && game.possessionId ? { ...game, possessionId: undefined } : game}
                        isFavorited={favoriteGameIds.has(game.id)}
                        onToggleFavorite={toggleFavorite}
                        sport={activeSport}
                        halftimeStartTime={timers.data?.[game.id]}
                        scoreUpdatedAt={scoreboard.dataUpdatedAt}
                      />
                      {SHOW_SPONSOR_AD && activeSport === 'nfl' && index === 1 && (
                        <div className="min-[1100px]:hidden my-4">
                          <TrophySmackAdCard />
                        </div>
                      )}
                    </React.Fragment>
                  ))
                ) : (
                  <p className="col-span-full text-center text-gray-600 text-2xl">No {activeSport.toUpperCase()} games currently available.</p>
                )}
              </div>
            )}

            <div className="mt-12 p-6 bg-white/70 backdrop-blur-sm rounded-xl shadow-md text-gray-800 flex flex-col items-center">
              <div className="flex flex-col sm:flex-row gap-4 sm:gap-8 items-center justify-center text-xs font-medium">
                <p className="flex items-center gap-2">
                  <span className="inline-block w-5 h-5 bg-emerald-500 rounded-full shadow-sm"></span>
                  <span>= Live Game</span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="inline-block w-5 h-5 bg-amber-400 rounded-full shadow-sm"></span>
                  <span>= Halftime</span>
                </p>
              </div>
            </div>
            </div>
            {SHOW_SPONSOR_AD && activeSport === 'nfl' && (
              <div className="hidden min-[1100px]:block w-[340px] flex-shrink-0">
                <div className="sticky top-6">
                  <TrophySmackAdCard />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default HalfTimer;
