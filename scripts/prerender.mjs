import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { loadGameRoutes } from "./game-routes.mjs";

process.env.NODE_ENV = "production";
const { render, publishedRoutes } = await import("../dist-ssr/entry-prerender.js");
const dist = "dist";
const template = readFileSync(join(dist, "index.html"), "utf8");
const root = '<div id="root"></div>';
if (!template.includes(root)) throw new Error("Missing prerender root in Vite output");
if (!template.includes("</head>")) throw new Error("Missing prerender head in Vite output");
const routes = [...publishedRoutes, ...await loadGameRoutes()];
if (new Set(routes.map(route => route.path)).size !== routes.length) throw new Error("Duplicate published route");

const xml = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function writePage(location, output, kind = "page", matchup) {
  const { head, body } = render(location, matchup);
  if (kind === "page" && (!head.includes(`href="https://thehalftimer.com${location}"`) || head.includes('content="noindex"'))) {
    throw new Error(`Missing indexable canonical for ${location}`);
  }
  const matchupAttr = matchup ? ` data-matchup="${xml(matchup).replaceAll('"', '&quot;')}"` : "";
  let html = template.replace("</head>", () => `  ${head}\n  </head>`)
    .replace(root, () => `<div id="root" data-prerendered="${kind}"${matchupAttr}>${body}</div>`);
  if (kind === "error") html = html.replace(/<script\b[^>]*type="module"[^>]*><\/script>/g, "");
  const file = join(dist, output);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

for (const { path, matchup } of routes) {
  const segments = path.slice(1).split("/").map(decodeURIComponent);
  if (segments.some(segment => /[\\/\0]/.test(segment) || segment === "." || segment === "..")) {
    throw new Error(`Invalid published path: ${path}`);
  }
  writePage(path, path === "/" ? "index.html" : `${segments.join("/")}.html`, "page", matchup);
}
writePage("/nfl/0", "nfl-game.html", "game");
writePage("/nba/0", "nba-game.html", "game");
writePage("/404", "404.html", "error");

const entries = routes.map(({ path, lastModified }) =>
  `  <url><loc>${xml(`https://thehalftimer.com${path}`)}</loc>${lastModified ? `<lastmod>${lastModified}</lastmod>` : ""}</url>`,
);
writeFileSync(join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`);

// This one-shot CLI has finished all validation and synchronous writes. Flush its final log before exiting.
process.stdout.write(`Prerendered ${routes.length} indexable pages, 2 live shells, and a 404 page.\n`, error => {
  if (error) throw error;
  process.exit(0);
});
