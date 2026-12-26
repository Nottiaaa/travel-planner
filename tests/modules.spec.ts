import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow, waitForTiles } from "./helpers";

test.describe("desktop · expanded Phase 1 modules", () => {
  test("hotel comparison: three real candidates, switching details, explicit unknown prices, official links", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto("/#/trips/2027-new-year/hotels");
    await expect(page.locator("h1")).toContainText("住哪里");
    await expect(page.locator(".hotel-table")).toBeVisible();
    await expect(page.locator(".hotel-table__name")).toHaveCount(3);
    await expect(page.locator(".hotel-switcher__item")).toHaveCount(3);
    await expect(page.locator(".hotel-detail")).toHaveAttribute("data-hotel-detail", "zhuhai-marriott");
    await expect(page.locator(".hotel-detail__top")).toContainText("房价待核实");
    await expect(page.locator(".module-note")).toContainText("周边环境 / 建筑照片已明确标注");
    await expect(page.locator(".hotel-table__pending")).toHaveCount(3);
    await expect(page.locator(".hotel-table")).toContainText("未预订");
    await expect(page.locator(".hotel-detail__actions a.btn--primary")).toHaveAttribute(
      "href",
      "https://www.marriott.com/en-us/hotels/zuhmc-zhuhai-marriott-hotel/rooms/",
    );

    await page.locator(".hotel-switcher__item").nth(1).click();
    await expect(page.locator(".hotel-detail")).toHaveAttribute("data-hotel-detail", "intercontinental-zhuhai");
    await expect(page.locator(".hotel-detail h3")).toHaveText("珠海仁恒洲际酒店");
    await expect(page.locator(".hotel-detail__actions a.btn--primary")).toHaveAttribute(
      "href",
      "https://www.ihg.com.cn/intercontinental/hotels/cn/zh/zhuhai/zuhzh/hoteldetail",
    );
    await expect(page.locator(".hotel-detail__actions a.btn--primary")).toHaveAttribute("target", "_blank");

    await page.locator(".hotel-table__name").nth(2).click();
    await expect(page.locator(".hotel-detail")).toHaveAttribute("data-hotel-detail", "yijingwan-hotel");
    await expect(page.locator(".hotel-detail")).toContainText("正对海滨泳场");
    await expect(page.locator(".hotel-detail__actions a.btn--primary")).toHaveAttribute(
      "href",
      "https://hotels.ctrip.com/hotels/371230.html",
    );
    await expect(page.locator(".hotel-detail__action-note")).toContainText("非官方");
    await waitForTiles(page);
    await expect(page.locator(".atlas-pin.is-selected")).toHaveCount(1);
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("budget: planned/reserved/actual separation, category chart and local cap trial", async ({ page }) => {
    await page.goto("/#/trips/2027-new-year/budget");
    await expect(page.locator("h1")).toContainText("先把钱花在哪里");
    await expect(page.locator(".budget-stat--lead > strong")).toHaveText("待你们确认");
    await expect(page.locator(".budget-summary")).toContainText("¥1,830–¥2,990");
    await expect(page.locator(".budget-summary")).toContainText("¥0 / ¥0");
    await expect(page.locator(".budget-legend__item")).toHaveCount(7);
    await expect(page.getByRole("img", { name: /预计预算分布/ })).toBeVisible();
    await expect(page.locator(".budget-line")).toHaveCount(9);
    await expect(page.locator(".budget-line.is-pending, .budget-line").filter({ hasText: "待核实" })).toHaveCount(4);
    await expect(page.locator(".budget-stat--remaining")).toContainText("设置上限后计算");

    await page.locator(".budget-kind-tab").nth(1).click();
    await expect(page.locator(".budget-empty")).toContainText("还没有已预订消费");
    await page.locator(".budget-kind-tab").nth(2).click();
    await expect(page.locator(".budget-empty")).toContainText("还没有实际消费");
    await page.locator(".budget-kind-tab").first().click();

    await page.locator("#budget-cap-input").fill("5000");
    await page.locator(".budget-cap-form").getByRole("button", { name: "保存" }).click();
    await expect(page.locator(".budget-stat--lead > strong")).toHaveText("¥5,000");
    await expect(page.locator(".budget-stat--remaining")).toContainText("¥2,010–¥3,170");
    await expect(page.locator(".budget-stat--remaining")).toContainText("还有余量");
    await page.reload();
    await expect(page.locator(".budget-stat--lead > strong")).toHaveText("¥5,000");
    await page.getByRole("button", { name: "清除本机预算上限" }).click();
    await expect(page.locator(".budget-stat--lead > strong")).toHaveText("待你们确认");
    await expectNoHorizontalOverflow(page);
  });

  test("alternatives: weights change ranks, day selection changes routes, local preference persists", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto("/#/trips/2027-new-year/alternatives");
    await expect(page.locator("h1")).toContainText("没有完美方案");
    await expect(page.locator(".alt-card")).toHaveCount(3);
    await expect(page.locator(".alt-weight")).toHaveCount(6);
    await waitForTiles(page);
    await expect(page.locator(".alt-detail-head h2")).toHaveText("海岸线慢行");
    await expect(page.locator(".atlas-pin--stop")).toHaveCount(6);
    await expect(page.locator("path.atlas-route-main")).toHaveCount(5);
    await expect(page.locator(".alt-metrics")).toContainText("1 小时 41 分钟");
    await expect(page.locator(".alt-metrics")).toContainText("12 小时");

    const scoresBefore = await page.locator(".alt-card__score strong").allInnerTexts();
    const ranksBefore = await page.locator(".alt-rank").allInnerTexts();
    const scenery = page.locator('input[aria-label="景色与游玩体验权重"]');
    await scenery.focus();
    await page.keyboard.press("Home");
    await expect
      .poll(async () => (await page.locator(".alt-card__score strong").allInnerTexts()).join("|"))
      .not.toBe(scoresBefore.join("|"));
    expect(await page.locator(".alt-rank").allInnerTexts()).not.toEqual(ranksBefore);

    await page.locator(".alt-card__title-button").nth(1).click();
    await expect(page.locator(".alt-detail-head h2")).toHaveText("三日慢居");
    await expect(page.locator(".alt-metrics")).toContainText("1 小时 27 分钟");
    await expect(page.locator(".alt-metrics")).toContainText("10 小时 45 分钟");
    await expect(page.locator(".atlas-pin--stop")).toHaveCount(6);
    await page.locator(".alt-day-tab").nth(2).click();
    await expect(page.locator(".alt-day-stops li")).toHaveCount(1);
    await expect(page.locator(".atlas-pin--stop")).toHaveCount(1);
    await expect(page.locator("path.atlas-route-main")).toHaveCount(0);

    await page.getByRole("button", { name: "设为本机首选" }).click();
    await expect(page.getByRole("dialog").locator(".modal__title")).toHaveText("设为本机第一选择？");
    await page.getByRole("button", { name: "确认本机首选" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator(".alt-hero-status")).toContainText("本机首选 = B");
    await page.reload();
    await expect(page.locator(".alt-hero-status")).toContainText("本机首选 = B");
    await expect(page.locator(".alt-card").nth(1)).toContainText("本机首选");
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("preparation checklist: ten categories, checkbox progress, filters and persistence", async ({ page }) => {
    await page.goto("/#/trips/2027-new-year/checklist");
    await expect(page.locator("h1")).toContainText("把未知");
    await expect(page.locator(".checklist-category")).toHaveCount(10);
    await expect(page.locator(".checklist-item")).toHaveCount(11);
    await expect(page.locator(".checklist-progress-card__top strong")).toHaveText(/0\s*\/\s*11/);
    await expect(page.locator(".checklist-progress-card")).toContainText("3 项高优先事项仍待完成");

    await page.locator(".checklist-item").first().click();
    await expect(page.locator(".checklist-progress-card__top strong")).toHaveText(/1\s*\/\s*11/);
    await expect(page.locator(".checklist-item")).toHaveCount(10);
    await page.locator(".checklist-filter").filter({ hasText: "已完成" }).click();
    await expect(page.locator(".checklist-item")).toHaveCount(1);
    await page.reload();
    await expect(page.locator(".checklist-progress-card__top strong")).toHaveText(/1\s*\/\s*11/);
    await page.locator(".checklist-filter").filter({ hasText: "已完成" }).click();
    await expect(page.locator(".checklist-item")).toHaveCount(1);
    await expect(page.locator(".checklist-item")).toContainText("若后续赴港");
    await expectNoHorizontalOverflow(page);
  });

  test("local time editor: validates real route buffers, saves locally, exports JSON and restores the repo draft", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto("/#/trips/2027-new-year");
    await expect(page.locator(".wb-main")).toBeVisible();
    await waitForTiles(page);
    await page.getByRole("button", { name: "本机编辑" }).click();
    await expect(page.locator(".modal__title")).toHaveText("本机调整行程时间");
    await expect(page.locator(".itinerary-editor__times input")).toHaveCount(12);

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "下载当前行程 JSON" }).click(),
    ]);
    expect(download.suggestedFilename()).toContain("atlas-2027-new-year-itinerary-local.json");
    const exportPath = await download.path();
    const exported = JSON.parse(fs.readFileSync(exportPath, "utf8"));
    expect(exported.days).toHaveLength(3);
    expect(exported.days[0].items[0].start).toBe("15:10");

    exported.days[0].items[0].start = "15:20";
    const importFile = path.join(process.cwd(), "test-results", "import-itinerary.json");
    fs.mkdirSync(path.dirname(importFile), { recursive: true });
    fs.writeFileSync(importFile, JSON.stringify(exported));
    await page.locator('input[type="file"]').setInputFiles(importFile);
    await expect(page.locator(".itinerary-editor__saved")).toContainText("已读入导入的时间表");
    await expect(page.locator(".itinerary-editor__times input").first()).toHaveValue("15:20");
    await expect(page.locator(".itinerary-editor__hint")).toContainText("已改动 1 个时间点");
    await page.getByRole("button", { name: "保存本机调整" }).click();
    await expect(page.locator(".itinerary-editor")).toHaveCount(0);
    await expect(page.locator(".wb-topbar")).toContainText("本机时间调整");
    await expect(page.locator(".tl-stop__time").first()).toContainText("15:20");
    await page.reload();
    await expect(page.locator(".tl-stop__time").first()).toContainText("15:20");

    await page.getByRole("button", { name: "本机编辑" }).click();
    await page.locator(".itinerary-editor__times input").nth(1).fill("15:50");
    await expect(page.locator(".itinerary-editor__issues")).toContainText("路线需要 7 分钟");
    await expect(page.getByRole("button", { name: "保存本机调整" })).toBeDisabled();
    await page.getByRole("button", { name: "恢复仓库草案" }).click();
    await expect(page.locator(".itinerary-editor__times input").first()).toHaveValue("15:10");
    await page.locator(".itinerary-editor__actions-right").getByRole("button", { name: "取消" }).click();
    await expect(page.locator(".itinerary-editor")).toHaveCount(0);
    await expect(page.locator(".tl-stop__time").first()).toContainText("15:10");
    expect(await page.getByText("本机时间调整").count()).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe("mobile · expanded modules fit the phone layout", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("hotels, budget, alternatives, checklist and the new More links are usable at 390px", async ({ page }) => {
    const expected: Array<[string, string]> = [
      ["hotels", "住哪里"],
      ["budget", "先把钱花在哪里"],
      ["alternatives", "没有完美方案"],
      ["checklist", "把未知"],
    ];
    for (const [path, heading] of expected) {
      await page.goto(`/#/trips/2027-new-year/${path}`);
      await expect(page.locator("h1").first()).toContainText(heading);
      await expectNoHorizontalOverflow(page);
    }

    await page.goto("/#/trips/2027-new-year/execution?preview=1&at=2026-12-31T17%3A20%3A00%2B08%3A00");
    await page.locator(".mobile-tabbar__item").filter({ hasText: "更多" }).click();
    await page.getByRole("link", { name: /住宿对比/ }).click();
    await expect(page.locator("h1").first()).toContainText("住哪里");
    await expect(page.locator(".hotel-table-wrap")).toBeVisible();
  });
});
