import { defineConfig, type Plugin } from "vite";
import dyadComponentTagger from "@dyad-sh/react-vite-component-tagger";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { createFaviconPng } from "./src/favicon-png";
import vercel from "./vercel.json";

writeFileSync(path.resolve(__dirname, "public/favicon-transparent.png"), createFaviconPng());

function productionPreviewRouting(): Plugin {
  return {
    name: "production-preview-routing",
    configurePreviewServer(server) {
      const outDir = path.resolve(server.config.root, server.config.build.outDir);
      const notFound = readFileSync(path.join(outDir, "404.html"));
      const fallbacks = vercel.routes.flatMap(route => route.src && route.dest?.endsWith("-game.html")
        ? [{ pattern: new RegExp(route.src), destination: route.dest }]
        : []);
      server.middlewares.use((req, res, next) => {
        const [pathname, query] = req.url!.split(/\?(.*)/s, 2);
        if (!pathname.startsWith("/") || pathname.startsWith("//") || pathname.includes("\\")) return next();
        const clean = pathname === "/" ? pathname : pathname.replace(/\/+$/, "");
        const alias = clean === "/home" || clean === "/nfl";
        if (alias || clean !== pathname) {
          res.writeHead(308, { Location: (alias ? "/" : clean) + (query ? `?${query}` : "") });
          res.end();
          return;
        }
        const htmlPath = clean === "/" ? "/index.html" : `${clean}.html`;
        let segments: string[];
        try {
          segments = htmlPath.slice(1).split("/").map(decodeURIComponent);
        } catch {
          return next();
        }
        if (segments.some(segment => /[\\/\0]/.test(segment) || segment === "." || segment === "..")) return next();
        const destination = statSync(path.join(outDir, ...segments), { throwIfNoEntry: false })?.isFile()
          ? htmlPath : fallbacks.find(({ pattern }) => pattern.test(clean))?.destination;
        if (destination) req.url = destination + (query ? `?${query}` : "");
        next();
      });
      return () => server.middlewares.use((_req, res) => {
        res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        res.end(notFound);
      });
    },
  };
}

export default defineConfig(({ isPreview, isSsrBuild }) => ({
  appType: isPreview ? "mpa" : "spa",
  build: { copyPublicDir: !isSsrBuild },
  ssr: { noExternal: ["react-helmet-async"] },
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [dyadComponentTagger(), react(), productionPreviewRouting()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
