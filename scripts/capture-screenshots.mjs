#!/usr/bin/env node
/**
 * Capture real-browser screenshots for visual sign-off.
 * Requires a built app (npm run build) and Google Chrome (Playwright channel).
 *
 *   npm run screenshots
 */
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "docs", "screenshots");
const base = "http://127.0.0.1:4173";
const previewQuery = `preview=1&at=${encodeURIComponent("2026-12-31T17:20:00+08:00")}`;

async function isUp() {
  try {
    const response = await fetch(base);
    return response.ok;
  } catch {
    return false;
  }
}

async function ensureServer() {
  if (await isUp()) return null;
  const child = spawn("npm", ["run", "preview", "--", "--port", "4173"], {
    cwd: root,
    stdio: "ignore",
  });
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    if (await isUp()) return child;
  }
  child.kill();
  throw new Error("Preview server did not start at http://127.0.0.1:4173");
}

async function waitForAssets(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => Array.from(document.images).every((image) => image.complete), undefined, { timeout: 20_000 });
  await page.waitForTimeout(350);
}

async function waitForMap(page) {
  await page.locator(".leaflet-tile-loaded").first().waitFor({ timeout: 25_000 });
  await page.waitForFunction(
    () => Array.from(document.querySelectorAll(".leaflet-tile-loaded")).filter((image) => image.naturalWidth > 0).length > 2,
    undefined,
    { timeout: 25_000 },
  );
  await page.waitForTimeout(1100);
}

async function shot(page, filename, { fullPage = false } = {}) {
  const target = path.join(outDir, filename);
  await page.screenshot({ path: target, fullPage, animations: "disabled" });
  console.log(`captured ${path.relative(root, target)}`);
}

const server = await ensureServer();
await fs.mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome", headless: true });

try {
  // Home — desktop
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    colorScheme: "light",
  });
  await desktop.addInitScript(() => {
    try {
      localStorage.setItem("atlas.theme.v1", "light");
    } catch {
      // ignore
    }
  });
  const home = await desktop.newPage();
  await home.goto(`${base}/`, { waitUntil: "networkidle" });
  await waitForAssets(home);
  await shot(home, "home-desktop.png");
  await shot(home, "home-desktop-full.png", { fullPage: true });

  // Workbench — desktop, clean and with the real place drawer.
  const workbench = await desktop.newPage();
  await workbench.goto(`${base}/#/trips/2027-new-year/coast-draft`, { waitUntil: "networkidle" });
  await waitForAssets(workbench);
  await waitForMap(workbench);
  await shot(workbench, "workbench-desktop.png");
  await workbench.locator(".tl-card").nth(2).click();
  await workbench.locator(".place-detail").waitFor();
  await workbench.waitForTimeout(800);
  await shot(workbench, "workbench-place-detail.png");

  // Expanded Phase 1 modules — desktop.
  const hotels = await desktop.newPage();
  await hotels.goto(`${base}/#/trips/2027-new-year/coast-hotels`, { waitUntil: "networkidle" });
  await waitForAssets(hotels);
  await shot(hotels, "hotels-desktop.png");
  await hotels.locator(".hotel-detail-layout").scrollIntoViewIfNeeded();
  await waitForMap(hotels);
  await shot(hotels, "hotels-detail.png");

  const budget = await desktop.newPage();
  await budget.goto(`${base}/#/trips/2027-new-year/budget`, { waitUntil: "networkidle" });
  await waitForAssets(budget);
  await shot(budget, "budget-desktop.png");

  const alternatives = await desktop.newPage();
  await alternatives.goto(`${base}/#/trips/2027-new-year/alternatives`, { waitUntil: "networkidle" });
  await waitForAssets(alternatives);
  await waitForMap(alternatives);
  await shot(alternatives, "alternatives-desktop.png");
  await alternatives.locator(".alt-detail-layout").scrollIntoViewIfNeeded();
  await alternatives.waitForTimeout(300);
  await shot(alternatives, "alternatives-detail.png");

  const checklist = await desktop.newPage();
  await checklist.goto(`${base}/#/trips/2027-new-year/checklist`, { waitUntil: "networkidle" });
  await waitForAssets(checklist);
  await shot(checklist, "checklist-desktop.png");

  // Living Design System
  const design = await desktop.newPage();
  await design.goto(`${base}/#/design`, { waitUntil: "networkidle" });
  await waitForAssets(design);
  await shot(design, "design-system-desktop.png");
  await shot(design, "design-system-desktop-full.png", { fullPage: true });
  await desktop.close();

  // Mobile execution — 2x DPR so Retina typography is legible when reviewed.
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme: "light",
  });
  await mobile.addInitScript(() => {
    try {
      localStorage.setItem("atlas.theme.v1", "light");
    } catch {
      // ignore
    }
  });
  const execution = await mobile.newPage();
  await execution.goto(`${base}/#/trips/2027-new-year/execution?${previewQuery}`, { waitUntil: "networkidle" });
  await waitForAssets(execution);
  await shot(execution, "execution-mobile.png");

  await execution.locator(".mobile-tabbar__item").filter({ hasText: "地图" }).click();
  await waitForMap(execution);
  await shot(execution, "execution-mobile-map.png");

  await execution.locator(".mobile-tabbar__item").filter({ hasText: "总览" }).click();
  await execution.locator(".mobile-tabbar__item").filter({ hasText: "行程" }).click();
  await execution.waitForTimeout(300);
  await shot(execution, "execution-mobile-itinerary.png");
  await mobile.close();

  // Mobile home — supporting screenshot.
  const mobileHomeContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme: "light",
  });
  const mobileHome = await mobileHomeContext.newPage();
  await mobileHome.goto(`${base}/`, { waitUntil: "networkidle" });
  await waitForAssets(mobileHome);
  await shot(mobileHome, "home-mobile.png");
  await mobileHomeContext.close();
} finally {
  await browser.close();
  if (server) server.kill();
}
