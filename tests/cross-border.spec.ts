import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

for (const width of [390, 1440]) {
  test(`cross-border planning at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.locator("#decisions .decision")).toHaveCount(4);
    await page.getByRole("link", { name: "珠港跨年计划" }).click();
    await expect(page.getByRole("heading", { name: "珠港跨年", exact: true })).toBeVisible();
    await expect(page.locator("output")).toHaveText("¥2,814");
    await page.getByRole("button", { name: /住旺角/ }).click();
    await page.getByRole("button", { name: "01.01 赴港" }).click();
    await expect(page.getByText("去旺角北极熊旅舍入住。", { exact: false })).toBeVisible();
    await expect(page.locator("output")).toHaveText("¥2,719");
    await page.getByRole("button", { name: /回珠海/ }).click();
    await expect(page.locator("output")).toHaveText("¥2,585");
    await page.getByLabel("珠海第二晚").fill("500");
    await expect(page.locator("output")).toHaveText("¥2,628");
    await expectNoHorizontalOverflow(page);
  });
}
