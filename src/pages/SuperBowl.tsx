import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { gamePath } from "@/utils/gameData";

const kickoff = "2027-02-14T23:30:00Z";
const kickoffMs = Date.parse(kickoff);
const gameId = "401873270";
const units = [["Days", 86400, Infinity], ["Hours", 3600, 24], ["Minutes", 60, 60], ["Seconds", 1, 60]] as const;

export default function SuperBowl() {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [localKickoff, setLocalKickoff] = useState("");

  useEffect(() => {
    setLocalKickoff(new Date(kickoff).toLocaleString(undefined, {
      weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short",
    }));

    let timeout: ReturnType<typeof setTimeout>;
    function tick() {
      const remaining = kickoffMs - Date.now();
      setSecondsLeft(Math.max(0, Math.ceil(remaining / 1000)));
      if (remaining > 0) timeout = setTimeout(tick, remaining % 1000 || 1000);
    }
    tick();
    return () => clearTimeout(timeout);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-slate-950">
      <SEO title="Super Bowl 2027 Countdown & Halftime Timer" includeSiteName={false}
        description="Count down to Super Bowl LXI at SoFi Stadium on February 14, 2027. See kickoff in your local time and follow the live game and halftime timer."
        canonicalUrl="https://thehalftimer.com/superbowl" />
      <nav className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-3 sm:px-6" aria-label="Super Bowl navigation">
        <Button asChild variant="ghost" className="-ml-2 gap-2 font-bold">
          <Link to="/"><ArrowLeft className="h-5 w-5" /> Home</Link>
        </Button>
        <Link to="/" className="text-lg font-extrabold tracking-tight">HalfTimer</Link>
      </nav>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-3 sm:px-6">
        <section aria-labelledby="super-bowl-heading" className="overflow-hidden rounded-xl border border-emerald-200 border-t-4 border-t-emerald-500 bg-emerald-50 shadow-sm">
          <div className="px-4 pb-6 pt-8 sm:px-10 sm:pb-8 sm:pt-12">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-800">February 14, 2027</p>
            <h1 id="super-bowl-heading" className="mt-2 text-4xl font-black uppercase leading-none tracking-tighter sm:text-7xl">Super Bowl LXI</h1>
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-700 sm:text-base">
              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-700" /> SoFi Stadium · Inglewood, California
            </p>
            {secondsLeft === 0 ? (
              <Button asChild className="mt-8 gap-2 bg-emerald-700 font-bold text-white hover:bg-emerald-800">
                <Link to={gamePath("nfl", gameId)}>Open live game card <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
              </Button>
            ) : (
              <div className="mt-8" role="timer" aria-label="Time until kickoff">
                <p className="mb-3 text-xs font-bold uppercase tracking-widest text-emerald-800">Kickoff countdown</p>
                <dl className="grid grid-cols-4 divide-x divide-emerald-100 rounded-lg border border-emerald-200 bg-white py-4 text-center sm:py-6">
                  {units.map(([label, divisor, cycle]) => {
                    const value = secondsLeft === null ? "–" : String(Math.floor(secondsLeft / divisor) % cycle).padStart(2, "0");
                    return (
                      <div key={label} className="flex min-w-0 flex-col-reverse gap-1">
                        <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-600 sm:text-xs">{label}</dt>
                        <dd className="text-2xl font-black tabular-nums leading-none text-emerald-800 sm:text-6xl">{value}</dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            )}
          </div>
          <div className="border-t border-emerald-200 bg-white/60 px-4 py-4 text-sm text-slate-700 sm:px-10">
            <p>Kickoff: <time dateTime={kickoff} className="font-semibold text-slate-950">Sunday, February 14, 2027 · 6:30 p.m. ET</time></p>
            {localKickoff && <p className="mt-1">Your local time: <time dateTime={kickoff}>{localKickoff}</time></p>}
          </div>
        </section>
        <section className="mt-6 rounded-xl border bg-white p-5 sm:p-7" aria-labelledby="super-bowl-halftime">
          <h2 id="super-bowl-halftime" className="text-xl font-bold tracking-tight">How long is Super Bowl halftime?</h2>
          <p className="mt-2 leading-relaxed text-slate-700">Usually about 25 to 30 minutes, roughly twice a normal NFL halftime. When the Super Bowl LXI halftime starts, our timer shows exactly when the second half begins.</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
