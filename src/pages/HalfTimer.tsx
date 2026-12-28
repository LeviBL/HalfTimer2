"use client";

import React, { useState, useEffect, useMemo } from "react";
import GameCard from "@/components/GameCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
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
import { mapEspnEvent } from "@/utils/gameData";

const SHOW_SPONSOR_AD = false;

const API_ENDPOINTS = {
  nfl: "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard",
  nba: "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard",
};

const REFRESH_INTERVAL = 20 * 1000;
const FAVORITE_GAMES_STORAGE_KEY_PREFIX = "favoriteGameIds_";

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

const HalfTimer: React.FC<HalfTimerProps> = ({ defaultSport = 'nfl' }) => {
  const [activeSport, setActiveSport] = useState<'nfl' | 'nba'>(defaultSport);
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [halftimeStartTimes, setHalftimeStartTimes] = useState<Record<string, number>>({});
  
  const [favoriteGameIds, setFavoriteGameIds] = useState<Set<string>>(() => {
    if (typeof window !== "undefined") {
      const storedFavorites = localStorage.getItem(`${FAVORITE_GAMES_STORAGE_KEY_PREFIX}${activeSport}`);
      return storedFavorites ? new Set(JSON.parse(storedFavorites)) : new Set();
    }
    return new Set();
  });

  useEffect(() => {
    setActiveSport(defaultSport);
  }, [defaultSport]);

  useEffect(() => {
    setGames([]);
    setError(null);
    
    if (typeof window !== "undefined") {
      const storedFavorites = localStorage.getItem(`${FAVORITE_GAMES_STORAGE_KEY_PREFIX}${activeSport}`);
      setFavoriteGameIds(storedFavorites ? new Set(JSON.parse(storedFavorites)) : new Set());
    }
    fetchGames(true);
  }, [activeSport]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(`${FAVORITE_GAMES_STORAGE_KEY_PREFIX}${activeSport}`, JSON.stringify(Array.from(favoriteGameIds)));
    }
  }, [favoriteGameIds, activeSport]);

  const toggleFavorite = (gameId: string) => {
    setFavoriteGameIds(prevFavorites => {
      const newFavorites = new Set(prevFavorites);
      if (newFavorites.has(gameId)) {
        newFavorites.delete(gameId);
      } else {
        newFavorites.add(gameId);
      }
      return newFavorites;
    });
  };

  // Fetches live game data from ESPN, with a server-side fallback for blocked or failed requests.
  const fetchGames = async (initialLoad: boolean = false) => {
    if (initialLoad) setLoading(true);
    else setIsRefreshing(true);

    try {
      let data: { events: EventData[] };
      try {
        const response = await fetch(API_ENDPOINTS[activeSport], { signal: AbortSignal.timeout(6000) });
        if (!response.ok) throw new Error(`ESPN HTTP ${response.status}`);
        data = await response.json();
        if (!Array.isArray(data?.events)) throw new Error("Invalid ESPN scoreboard");
      } catch {
        const fallback = await supabase.functions.invoke<{ events: EventData[] }>("live-scoreboard", {
          body: { sport: activeSport },
        });
        if (fallback.error) throw fallback.error;
        if (!Array.isArray(fallback.data?.events)) throw new Error("Invalid fallback scoreboard");
        data = fallback.data;
      }

      setGames(data.events.map(mapEspnEvent));
      setLastUpdated(new Date().toLocaleTimeString());
      setError(null);
    } catch (err) {
      console.error(`[HalfTimer] Failed to fetch ${activeSport} game data:`, err);
      setError(`${activeSport.toUpperCase()} scores are temporarily unavailable.`);
      setGames([]);
    } finally {
      if (initialLoad) setLoading(false);
      else setIsRefreshing(false);
    }
  };

  // Fetches the universal halftime start times from our database
  useEffect(() => {
    const fetchHalftimeData = async () => {
      const { data, error } = await supabase
        .from('halftime_timers')
        .select('game_id, start_time')
        .eq('sport', activeSport);

      if (error) {
        console.error('Error fetching halftime start times:', error);
        return;
      }

      const newStartTimes = data.reduce((acc: Record<string, number>, timer: { game_id: string; start_time: string }) => {
        acc[timer.game_id] = new Date(timer.start_time).getTime();
        return acc;
      }, {});

      setHalftimeStartTimes(newStartTimes);
    };

    const interval = setInterval(fetchHalftimeData, 10000); // Poll every 10 seconds
    fetchHalftimeData();

    return () => clearInterval(interval);
  }, [activeSport]);

  // Main game data refresh loop
  useEffect(() => {
    const intervalId = setInterval(() => fetchGames(false), REFRESH_INTERVAL);
    return () => clearInterval(intervalId);
  }, [activeSport]);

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
              {isRefreshing && <Loader2 className="h-4 w-4 animate-spin text-blue-500" />}
            </div>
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
            ) : error ? (
              <div className="text-red-700 text-xl p-4 bg-red-100 rounded-lg shadow-md">
                <p role="status">{error}</p>
                <button type="button" onClick={() => fetchGames(true)} disabled={isRefreshing}
                  className="mt-2 text-sm font-semibold underline disabled:opacity-50">
                  {isRefreshing ? "Retrying…" : "Retry now"}
                </button>
              </div>
            ) : (
              <div className={cn(
                "w-full max-w-[720px] mx-auto",
                sortedGames.length === 1 ? "flex justify-center" : "grid grid-cols-1 md:grid-cols-2 justify-items-center gap-2"
              )}>
                {sortedGames.length > 0 ? (
                  sortedGames.map((game, index) => (
                    <React.Fragment key={game.id}>
                      <GameCard
                        game={game}
                        isFavorited={favoriteGameIds.has(game.id)}
                        onToggleFavorite={toggleFavorite}
                        sport={activeSport}
                        halftimeStartTime={halftimeStartTimes[game.id]}
                        lastUpdated={lastUpdated}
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
