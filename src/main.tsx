import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient } from "@tanstack/react-query";
import App from "./App.tsx";
import "./globals.css";

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(registration => {
      console.log('SW registered: ', registration);
    }).catch(registrationError => {
      console.log('SW registration failed: ', registrationError);
    });
  });
}

const root = document.getElementById("root")!;
const queryClient = new QueryClient();
const prerenderedMatchup = root.dataset.matchup ? { path: window.location.pathname, name: root.dataset.matchup } : undefined;
const app = <BrowserRouter><App queryClient={queryClient} prerenderedMatchup={prerenderedMatchup} /></BrowserRouter>;
const kind = root.dataset.prerendered;
if (kind === "page" || (kind === "game" && /^\/(nfl|nba)\/\d+\/?$/.test(window.location.pathname))) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
