import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./styles/global.css";
import "./styles/components.css";
import "./styles/home.css";
import "./styles/map.css";
import "./styles/workbench.css";
import "./styles/mobile.css";
import "./styles/execution.css";
import "./styles/modules.css";
import "./styles/design-system.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Offline core: after the first visit the app shell and bundled itinerary remain
// readable without a network. Disabled in dev so HMR is never shadowed by a SW.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    const swUrl = `${import.meta.env.BASE_URL}sw.js`;
    navigator.serviceWorker.register(swUrl).catch(() => {
      // Offline caching is a progressive enhancement; the app remains usable online.
    });
  });
}
