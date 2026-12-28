import type { ComponentProps, ReactElement } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import SEO from "@/components/SEO";
import HalfTimer from "./pages/HalfTimer";
import NotFound from "./pages/NotFound";
import About from "./pages/About";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import Contact from "./pages/Contact";
import FAQ from "./pages/FAQ";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import AuthorPosts from "./pages/AuthorPosts";
import ScrollToTop from "./components/ScrollToTop";
import { HalftimeTimersProvider } from "./hooks/use-halftime-timers";
import GamePage from "./pages/GamePage";
import TeamPage from "./pages/TeamPage";
import Teams from "./pages/Teams";
import SuperBowl from "./pages/SuperBowl";
import { teamPath, teams } from "./data/teams";

export const staticPages: { path: string; element: ReactElement; title?: string; description?: string; lastModified?: string }[] = [
  { path: "/", element: <HalfTimer defaultSport="nfl" /> },
  { path: "/nba", element: <HalfTimer defaultSport="nba" /> },
  { path: "/superbowl", element: <SuperBowl /> },
  { path: "/teams", element: <Teams />, title: "NFL & NBA Teams", description: "Browse all NFL and NBA teams for live scores, halftime timers, and upcoming games." },
  ...teams.map(team => ({ path: teamPath(team), element: <TeamPage key={team.slug} team={team} /> })),
  { path: "/blog", element: <Blog />, title: "The Journal", description: "Explore The Halftimer’s articles on sports timing, analytics, the NFL, the NBA, and the fan experience." },
  { path: "/about", element: <About />, title: "About The Halftimer", description: "Learn why The Halftimer was built and how it helps sports fans keep track of halftime and get back to the game." },
  { path: "/faq", element: <FAQ />, title: "Frequently Asked Questions", description: "Find answers about how The Halftimer works, supported sports, timer accuracy, and using the app on mobile." },
  { path: "/contact", element: <Contact />, title: "Contact Us", description: "Get in touch with The Halftimer to ask a question, report an issue, or share feedback and suggestions." },
  { path: "/privacy", element: <PrivacyPolicy />, title: "Privacy Policy", description: "Read how The Halftimer handles information, cookies, analytics, and third-party services.", lastModified: "2026-04-25" },
  { path: "/terms", element: <TermsOfService />, title: "Terms of Service", description: "Read the terms for using The Halftimer’s live sports information and halftime tracking tools.", lastModified: "2026-04-06" },
];

const App = ({ helmetContext, queryClient, prerenderedMatchup }: {
  helmetContext?: ComponentProps<typeof HelmetProvider>["context"];
  queryClient: QueryClient;
  prerenderedMatchup?: { path: string; name: string };
}) => {
  return (
    <QueryClientProvider client={queryClient}>
      <HelmetProvider context={helmetContext}>
        <TooltipProvider>
          <HalftimeTimersProvider>
            <Toaster />
            <Sonner />
            <ScrollToTop />
            <Routes>
              {staticPages.map(({ path, element, title, description }) => (
                <Route key={path} path={path} element={title ? <>
                  <SEO title={title} description={description} canonicalUrl={`https://thehalftimer.com${path}`} />
                  {element}
                </> : element} />
              ))}
              <Route path="/home" element={<Navigate to="/" replace />} />
              <Route path="/nfl" element={<Navigate to="/" replace />} />
              <Route path="/nfl/:gameId" element={<GamePage sport="nfl" prerenderedMatchup={prerenderedMatchup} />} />
              <Route path="/nba/:gameId" element={<GamePage sport="nba" prerenderedMatchup={prerenderedMatchup} />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
              <Route path="/blog/author/:authorName" element={<AuthorPosts />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </HalftimeTimersProvider>
        </TooltipProvider>
      </HelmetProvider>
    </QueryClientProvider>
  );
};

export default App;
