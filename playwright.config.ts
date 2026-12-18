import { defineConfig } from "@playwright/test";

const deployedUrl = process.env.SITE_URL;
const localUrl = "http://127.0.0.1:4173";

export default defineConfig({
  testDir: "./tests",
  use: { baseURL: deployedUrl || localUrl, serviceWorkers: "block" },
  webServer: deployedUrl ? undefined : {
    command: "npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    url: localUrl,
    timeout: 120_000,
  },
});
