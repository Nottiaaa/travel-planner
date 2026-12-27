import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

for (const width of [390, 1440]) {
  test(`cross-border planning at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.locator("#decisions")).toHaveCount(0);
    await page.getByRole("link", { name: "珠港跨年计划" }).click();
    await expect(page.getByRole("heading", { name: "珠港跨年", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "住梅窝 ¥686" })).toBeVisible();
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

test("desktop planning routes retain the same sidebar and scroll independently", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 650 });
  await page.goto("/#/trips/2027-new-year");
  const sidebar = page.getByRole("complementary", { name: "旅行工作台导航" });
  const sidebarBody = sidebar.locator(".wb-sidebar__body");
  const navDivider = page.getByRole("separator", { name: "调整左侧导航宽度" });
  await navDivider.focus();
  await navDivider.press("ArrowRight");
  const expandedWidth = (await sidebar.boundingBox())?.width;
  await sidebar.evaluate((node) => { node.dataset.testPersistent = "yes"; });

  const lastDay = sidebar.getByRole("button", { name: /DAY 03/ });
  await lastDay.click();
  await expect(page.locator(".day-tab.is-active")).toContainText("DAY 03");
  expect(await sidebarBody.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
  await expect(sidebar.getByRole("button", { name: "数据与来源" })).toBeInViewport();

  for (const name of ["珠港跨年", "候选方案", "住宿对比", "预算管理", "行前清单"]) {
    const link = sidebar.getByRole("link", { name });
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(sidebar).toHaveAttribute("data-test-persistent", "yes");
    expect((await sidebar.boundingBox())?.width).toBe(expandedWidth);
    await expect(page.locator(".module-header")).toBeHidden();
    await expectNoHorizontalOverflow(page);
  }

  await sidebar.getByRole("button", { name: "折叠侧栏" }).click();
  await sidebar.getByRole("link", { name: "珠港跨年" }).click();
  await expect(sidebar.getByRole("button", { name: "展开侧栏" })).toBeVisible();
  await lastDay.click();
  await expect(page.locator(".day-tab.is-active")).toContainText("DAY 03");
  await expect(sidebar.getByRole("button", { name: "展开侧栏" })).toBeVisible();
  expect(errors).toEqual([]);
});
