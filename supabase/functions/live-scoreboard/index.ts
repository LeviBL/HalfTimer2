import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const endpoints: Record<string, string> = {
  nfl: "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?limit=100",
  nba: "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?limit=100",
};
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: corsHeaders });

// Scores are public. Only these two fixed ESPN URLs can be requested.
serve(async request => {
  if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const { sport } = await request.json().catch(() => null) ?? {};
  if (sport !== "nfl" && sport !== "nba") return json({ error: "Unsupported sport" }, 400);

  try {
    const response = await fetch(endpoints[sport], { signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error(`ESPN HTTP ${response.status}`);
    const { events } = await response.json();
    if (!Array.isArray(events)) throw new Error("Invalid ESPN scoreboard");
    return json({ events });
  } catch (error) {
    console.error("[live-scoreboard] ESPN scoreboard request failed", { sport, error });
    return json({ error: "Scoreboard temporarily unavailable" }, 502);
  }
});
