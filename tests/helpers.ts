import { expect, type Page } from "@playwright/test";

export const PREVIEW_QUERY = `preview=1&at=${encodeURIComponent("2026-12-31T17:20:00+08:00")}`;

export async function waitForTiles(page: Page): Promise<void> {
  await expect(page.locator(".leaflet-tile-loaded").first()).toBeVisible({ timeout: 25_000 });
  await expect
    .poll(
      async () =>
        page
          .locator(".leaflet-tile-loaded")
          .evaluateAll((images) => images.filter((image) => (image as HTMLImageElement).naturalWidth > 0).length),
      { timeout: 25_000 },
    )
    .toBeGreaterThan(2);
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const result = await page.evaluate(() => ({
    inner: window.innerWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(result.scroll).toBeLessThanOrEqual(result.inner);
}
