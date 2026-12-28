import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { teamPath, teams } from "@/data/teams";

export default function Teams() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <nav className="px-4 py-3 sm:px-6" aria-label="Teams navigation">
        <Button asChild variant="ghost" className="gap-2 font-bold">
          <Link to="/"><ArrowLeft className="h-5 w-5" /> Home</Link>
        </Button>
      </nav>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-4 sm:px-6">
        <h1 className="text-3xl font-extrabold">NFL & NBA Teams</h1>
        <p className="mt-2 text-gray-600">Choose a team to see its game score, halftime timer, or next matchup.</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {(["nfl", "nba"] as const).map(league => (
            <section key={league} className="rounded-xl border bg-white p-5">
              <h2 className="text-xl font-bold">{league.toUpperCase()}</h2>
              <ul className="mt-3 divide-y">
                {teams.filter(team => team.league === league).map(team => (
                  <li key={team.slug}>
                    <Link to={teamPath(team)} className="block rounded px-2 py-2 text-gray-800 hover:bg-blue-50 hover:text-blue-700">
                      {team.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
