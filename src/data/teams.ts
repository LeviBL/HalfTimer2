import type { Sport } from "@/utils/gameData";

export interface Team {
  slug: string;
  league: Sport;
  abbreviation: string;
  name: string;
}

const nfl = {
  cardinals: ["ARI", "Arizona Cardinals"],
  falcons: ["ATL", "Atlanta Falcons"],
  ravens: ["BAL", "Baltimore Ravens"],
  bills: ["BUF", "Buffalo Bills"],
  panthers: ["CAR", "Carolina Panthers"],
  bears: ["CHI", "Chicago Bears"],
  bengals: ["CIN", "Cincinnati Bengals"],
  browns: ["CLE", "Cleveland Browns"],
  cowboys: ["DAL", "Dallas Cowboys"],
  broncos: ["DEN", "Denver Broncos"],
  lions: ["DET", "Detroit Lions"],
  packers: ["GB", "Green Bay Packers"],
  texans: ["HOU", "Houston Texans"],
  colts: ["IND", "Indianapolis Colts"],
  jaguars: ["JAX", "Jacksonville Jaguars"],
  chiefs: ["KC", "Kansas City Chiefs"],
  raiders: ["LV", "Las Vegas Raiders"],
  chargers: ["LAC", "Los Angeles Chargers"],
  rams: ["LAR", "Los Angeles Rams"],
  dolphins: ["MIA", "Miami Dolphins"],
  vikings: ["MIN", "Minnesota Vikings"],
  patriots: ["NE", "New England Patriots"],
  saints: ["NO", "New Orleans Saints"],
  giants: ["NYG", "New York Giants"],
  jets: ["NYJ", "New York Jets"],
  eagles: ["PHI", "Philadelphia Eagles"],
  steelers: ["PIT", "Pittsburgh Steelers"],
  "49ers": ["SF", "San Francisco 49ers"],
  seahawks: ["SEA", "Seattle Seahawks"],
  buccaneers: ["TB", "Tampa Bay Buccaneers"],
  titans: ["TEN", "Tennessee Titans"],
  commanders: ["WSH", "Washington Commanders"],
} satisfies Record<string, [string, string]>;

const nba = {
  hawks: ["ATL", "Atlanta Hawks"],
  celtics: ["BOS", "Boston Celtics"],
  nets: ["BKN", "Brooklyn Nets"],
  hornets: ["CHA", "Charlotte Hornets"],
  bulls: ["CHI", "Chicago Bulls"],
  cavaliers: ["CLE", "Cleveland Cavaliers"],
  mavericks: ["DAL", "Dallas Mavericks"],
  nuggets: ["DEN", "Denver Nuggets"],
  pistons: ["DET", "Detroit Pistons"],
  warriors: ["GS", "Golden State Warriors"],
  rockets: ["HOU", "Houston Rockets"],
  pacers: ["IND", "Indiana Pacers"],
  clippers: ["LAC", "LA Clippers"],
  lakers: ["LAL", "Los Angeles Lakers"],
  grizzlies: ["MEM", "Memphis Grizzlies"],
  heat: ["MIA", "Miami Heat"],
  bucks: ["MIL", "Milwaukee Bucks"],
  timberwolves: ["MIN", "Minnesota Timberwolves"],
  pelicans: ["NO", "New Orleans Pelicans"],
  knicks: ["NY", "New York Knicks"],
  thunder: ["OKC", "Oklahoma City Thunder"],
  magic: ["ORL", "Orlando Magic"],
  "76ers": ["PHI", "Philadelphia 76ers"],
  suns: ["PHX", "Phoenix Suns"],
  "trail-blazers": ["POR", "Portland Trail Blazers"],
  kings: ["SAC", "Sacramento Kings"],
  spurs: ["SA", "San Antonio Spurs"],
  raptors: ["TOR", "Toronto Raptors"],
  jazz: ["UTAH", "Utah Jazz"],
  wizards: ["WSH", "Washington Wizards"],
} satisfies Record<string, [string, string]>;

export const teams: Team[] = (["nfl", "nba"] as const).flatMap(league =>
  Object.entries(league === "nfl" ? nfl : nba).map(([slug, [abbreviation, name]]) => ({ slug, league, abbreviation, name })),
);

export const teamNickname = (team: Team) => team.name.split(" ").slice(-team.slug.split("-").length).join(" ");
export const teamTitle = (team: Team) => `${teamNickname(team)} Nation: Score Tracker, Time Left, & Halftime Timer`;
export const teamDescription = (team: Team) =>
  `Check the ${team.name} score, time left, and halftime countdown. See who the ${team.name} play next and when their next ${team.league.toUpperCase()} game starts.`;
export const teamPath = (team: Team) => `/${team.slug}`;