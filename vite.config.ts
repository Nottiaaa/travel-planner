import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative asset URLs keep the static build portable to GitHub Pages:
// https://<user>.github.io/travel-planner/ as well as any future custom domain.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === "build" ? "./" : "/",
  server: { host: "127.0.0.1", port: 5173 },
  preview: { host: "127.0.0.1", port: 4173 },
  build: { target: "es2022", sourcemap: false },
}));
