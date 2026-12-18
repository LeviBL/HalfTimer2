import { defineConfig, type Plugin } from "vite";
import dyadComponentTagger from "@dyad-sh/react-vite-component-tagger";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { readFileSync, writeFileSync } from "node:fs";
import { createFaviconPng } from "./src/favicon-png";
import vercel from "./vercel.json";

writeFileSync(path.resolve(__dirname, "public/favicon-transparent.png"), createFaviconPng());

function productionPreviewRouting(): Plugin {
  return {
    name: "production-preview-routing",
    configurePreviewServer(server) {
      const notFound = readFileSync(path.resolve(server.config.root, server.config.build.outDir, "404.html"));
      const rewrites = vercel.rewrites.map(({ source, destination }) => ({
        pattern: new RegExp(`^${source.replace(":gameId", "")}$`), destination,
      }));
      server.middlewares.use((req, res, next) => {
        const [pathname, query] = req.url!.split(/\?(.*)/s, 2);
        if (!pathname.startsWith("/") || pathname.startsWith("//") || pathname.includes("\\")) return next();
        const clean = pathname === "/" ? pathname : pathname.replace(/\/+$/, "");
        const redirect = vercel.redirects.find(route => route.source === clean);
        if (redirect || clean !== pathname) {
          res.writeHead(308, { Location: (redirect?.destination ?? clean) + (query ? `?${query}` : "") });
          res.end();
          return;
        }
        const rewrite = rewrites.find(({ pattern }) => pattern.test(clean));
        if (rewrite) req.url = `${rewrite.destination}.html`;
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
