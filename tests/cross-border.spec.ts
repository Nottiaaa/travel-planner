import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

for (const width of [390, 1440]) {
  test(`itinerary and hotel prices share the map at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.getByRole("link", { name: "珠港跨年计划" }).click();
    await expect(page.getByRole("heading", { name: "珠港跨年", exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "珠港跨年行程地图" })).toBeVisible();
    await expect(page.getByText("跨年夜 · 内地元旦假期前一天")).toBeVisible();

    await page.getByRole("button", { name: "珠海德翰大酒店" }).click();
    const hotel = page.getByRole("complementary", { name: "珠海德翰大酒店 地点详情" });
    await expect(hotel).toContainText("¥428");
    await expect(hotel.getByRole("link", { name: "携程查当天房态" })).toHaveAttribute("href",
      "https://hotels.ctrip.com/hotels/446564.html?checkin=2026-12-31&checkout=2027-01-01&adult=2&room=1");

    await page.getByRole("button", { name: /01.01 周五/ }).click();
    await expect(hotel).toHaveCount(0);
    await expect(page.getByText("内地元旦假期第 1 天 · 香港公众假期", { exact: true })).toBeVisible();

    const mallMarker = page.locator('.leaflet-marker-icon[title="尖沙咀海港城"]');
    await expect(mallMarker).toBeVisible();
    await mallMarker.click();
    const mall = page.getByRole("complementary", { name: "尖沙咀海港城 地点详情" });
    await expect(mall.getByRole("link", { name: "美团 App 搜索" })).toHaveAttribute("href", /^imeituan:/);
    await expect(mall.getByRole("link", { name: "商场官网 · 餐厅目录" })).toHaveAttribute("href", /harbourcity.com.hk/);
    await expect(page.getByRole("button", { name: "尖沙咀海港城" })).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("link", { name: "看携程住宿对比" }).click();
    await expect(page.getByRole("heading", { name: "住宿对比" })).toBeVisible();
    await expect(page.getByText("2027.01.01 周五入住 → 01.02 周六退房", { exact: true })).toBeVisible();
    const resort = page.locator(".cross-border__hotels > li").filter({ hasText: "香港银矿湾渡假酒店" });
    await expect(resort).toContainText("合计约 ¥607");
    await resort.getByRole("button", { name: "地图上看" }).click();
    const resortPin = page.getByRole("complementary", { name: "香港银矿湾渡假酒店 地点详情" });
    await expect(resortPin).toContainText("¥590");
    await expect(resortPin.getByRole("link", { name: "携程查当天房态" })).toHaveAttribute("href",
      "https://hotels.ctrip.com/hotels/1009887.html?checkin=2027-01-01&checkout=2027-01-02&adult=2&room=1");
    await page.getByRole("button", { name: "12.31 跨年夜" }).click();
    await expect(resortPin).toHaveCount(0);
    await expect(page.locator(".cross-border__hotels > li")).toHaveCount(3);
    await expectNoHorizontalOverflow(page);
  });
}

test("desktop planning routes keep the same sidebar and display the current itinerary", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 650 });
  await page.goto("/#/trips/2027-new-year");
  const sidebar = page.getByRole("complementary", { name: "旅行工作台导航" });
  const navDivider = page.getByRole("separator", { name: "调整左侧导航宽度" });
  await navDivider.focus();
  await navDivider.press("ArrowRight");
  const expandedWidth = (await sidebar.boundingBox())?.width;
  await sidebar.evaluate(node => { node.dataset.testPersistent = "yes"; });
  await expect(sidebar.getByRole("link", { name: "候选方案" })).toHaveCount(0);

  for (const name of ["珠港跨年", "住宿对比", "预算管理", "行前清单"]) {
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
  await page.getByRole("button", { name: /01.02 周六/ }).click();
  await expect(page.getByRole("button", { name: "香港西九龙站" })).toBeVisible();
  await expect(sidebar.getByRole("button", { name: "展开侧栏" })).toBeVisible();
  await expect(sidebar.getByRole("button", { name: "数据与来源" })).toBeInViewport();
  expect(errors).toEqual([]);
});
