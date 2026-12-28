import type { ComponentProps } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server.js";
import { QueryClient } from "@tanstack/react-query";
import type { HelmetProvider } from "react-helmet-async";
import App, { staticPages } from "./App";
import { blogPosts } from "./data/blogPosts";

export const publishedRoutes: { path: string; lastModified?: string }[] = [
  ...staticPages.map(({ path, lastModified }) => ({ path, lastModified })),
  ...blogPosts.map(({ slug }) => ({ path: `/blog/${slug}` })),
  ...[...new Set(blogPosts.map(({ author }) => author))].map(author => ({ path: `/blog/author/${encodeURIComponent(author)}` })),
];

export function render(location: string, matchup?: string) {
  const context: NonNullable<ComponentProps<typeof HelmetProvider>["context"]> = {};
  const queryClient = new QueryClient();
  try {
    const body = renderToString(
      <StaticRouter location={location}><App queryClient={queryClient} helmetContext={context}
        prerenderedMatchup={matchup ? { path: location, name: matchup } : undefined} /></StaticRouter>,
    );
    const helmet = context.helmet;
    if (!helmet || !body.includes("<h1")) throw new Error(`Incomplete prerender for ${location}`);
    const head = [helmet.title, helmet.meta, helmet.link, helmet.script].map(tag => tag.toString()).join("\n    ");
    return { head, body };
  } finally {
    // A query with an explicit gcTime schedules a timer even without a browser subscription.
    queryClient.clear();
  }
}
