import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow, PREVIEW_QUERY, waitForTiles } from "./helpers";

test.describe("desktop · editorial home", () => {
  test("home presents the real project, sources and a working source dialog without the decisions strip", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto("/");
    await expect(page).toHaveTitle(/Atlas/);
    await expect(page.locator("h1")).toContainText("珠海跨年");
    await expect(page.locator("h1")).toContainText("元旦去香港");
    await expect(page.locator(".trip-row:not(.trip-row--new)")).toHaveCount(1);
    await expect(page.locator(".trip-row__title")).toHaveText("2027 · 跨年海岸");
    await expect(page.locator("#decisions")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "正在决定" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "风险提醒" })).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    await page.getByRole("button", { name: "数据与来源" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".modal__title")).toHaveText("数据状态与来源");
    await expect(dialog).toContainText("OpenStreetMap");
    await expect(dialog).toContainText("FOSSGIS OSRM");
    await expect(dialog).toContainText("WGS84");
    await expect(dialog.getByRole("link", { name: /关于调整珠海博物馆开放时间的公告/ }).first()).toBeVisible();
    await dialog.getByRole("button", { name: "关闭对话框" }).click();
    await expect(dialog).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("local trips can be created, edited, archived, restored and opened without touching the repo JSON", async ({ page }) => {
    await page.goto("/");
    await page.locator(".site-header__new").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".modal__title")).toHaveText("新建一趟旅行");
    await page.getByLabel("旅行名称").fill("海边测试计划");
    await page.getByLabel("目的地").fill("汕头");
    await page.getByLabel("出发日期").fill("2027-04-02");
    await page.getByLabel("结束日期").fill("2027-04-05");
    await page.getByLabel("一句话摘要").fill("用几天时间测试本地项目管理与归档。");
    await dialog.getByRole("button", { name: "保存这趟旅行" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator(".toast")).toContainText("已在本设备创建旅行");
    await expect(page.locator(".trip-row__title")).toHaveCount(2);

    const row = page.locator(".trip-row:not(.trip-row--new)").filter({ hasText: "海边测试计划" });
    await row.getByRole("button", { name: "编辑" }).click();
    await page.getByLabel("旅行名称").fill("海边测试计划 · 已改");
    await page.getByRole("dialog").getByRole("button", { name: "保存修改" }).click();
    await expect(page.locator(".trip-row__title").filter({ hasText: "海边测试计划 · 已改" })).toHaveCount(1);

    const editedRow = page.locator(".trip-row:not(.trip-row--new)").filter({ hasText: "海边测试计划 · 已改" });
    await editedRow.getByRole("button", { name: "归档" }).click();
    await expect(page.locator(".trip-row__title")).toHaveCount(1);
    await expect(page.locator(".archived__toggle")).toContainText("已归档 · 1");
    await page.locator(".archived__toggle").click();
    await expect(page.locator(".archived__list")).toContainText("海边测试计划 · 已改");
    await page.locator(".archived__list").getByRole("button", { name: "恢复" }).click();
    await expect(page.locator(".trip-row__title")).toHaveCount(2);

    await page.locator(".trip-row__title").filter({ hasText: "海边测试计划 · 已改" }).getByRole("link").click();
    await expect(page.locator(".empty-trip-page__body h1")).toHaveText("海边测试计划 · 已改");
    await expect(page.locator(".empty-trip-page__note")).toContainText("data/trips/");
  });
});

test.describe("desktop · map + itinerary workbench", () => {
  test("real map, linked timeline; layers, days, fullscreen, zoom/pan and resizing all work", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto("/#/trips/2027-new-year");
    await expect(page.locator(".wb-main")).toBeVisible();
    await waitForTiles(page);
    await expect(page.locator(".atlas-pin--stop")).toHaveCount(6);
    await expect(page.locator("path.atlas-route-main")).toHaveCount(5);
    await expect(page.locator(".tl-card")).toHaveCount(6);

    const tile = await page.locator(".leaflet-tile-loaded").first().evaluate((image) => {
      const img = image as HTMLImageElement;
      return { src: img.src, naturalWidth: img.naturalWidth };
    });
    expect(tile.src).toContain("tile.openstreetmap.org");
    expect(tile.naturalWidth).toBeGreaterThan(0);

    // Timeline → map pin → detail drawer.
    await page.locator(".tl-card").nth(2).click();
    const detail = page.locator(".place-detail");
    await expect(detail).toHaveAttribute("data-place-detail", "xianglu-bay");
    await expect(detail.locator(".place-detail__title")).toHaveText("香炉湾沙滩");
    await expect(detail).toContainText("待核实");
    await expect(detail).toContainText("公共海滩");
    await expect(page.locator(".tl-card.is-selected")).toHaveCount(1);
    await expect(page.locator(".atlas-pin--stop.is-selected")).toHaveCount(1);

    const navLinks = await detail.locator(".place-detail__actions a").evaluateAll((links) =>
      links.map((link) => ({ href: link.getAttribute("href"), target: link.getAttribute("target"), rel: link.getAttribute("rel") })),
    );
    expect(navLinks).toHaveLength(2);
    expect(navLinks[0].href).toContain("https://uri.amap.com/navigation?");
    expect(navLinks[0].href).toContain("coordinate=gaode");
    expect(navLinks[0].href).toContain("113.584325,22.265258");
    expect(navLinks[0].target).toBe("_blank");
    expect(navLinks[0].rel).toContain("noopener");
    expect(navLinks[1].href).toContain("https://www.google.com/maps/dir/?api=1&destination=22.268275%2C113.579290");
    await expect(detail.getByRole("link", { name: /OpenStreetMap/ }).first()).toBeVisible();
    await detail.getByRole("button", { name: "关闭地点详情" }).click();

    // Map pin → timeline card.
    await page.locator('.leaflet-marker-icon[title="珠海渔女"]').click();
    await expect(page.locator(".place-detail__title")).toHaveText("珠海渔女");
    await expect(page.locator(".tl-card.is-selected")).toContainText("珠海渔女 · 海边暮色");
    await page.getByRole("button", { name: "关闭地点详情" }).click();

    // Layer filtering and empty-state honesty.
    await page.getByRole("button", { name: "打开地点图层筛选" }).click();
    await expect(page.locator(".map-filter")).toBeVisible();
    await page.locator(".map-filter__option").filter({ hasText: "沙滩" }).click();
    await expect(page.locator(".atlas-pin")).toHaveCount(1);
    await expect(page.locator("path.atlas-route-main")).toHaveCount(0);
    await page.getByRole("button", { name: "打开地点图层筛选" }).click();
    await page.locator(".map-filter__option").filter({ hasText: "住宿" }).click();
    await expect(page.locator(".map-empty-layer")).toHaveCount(0);
    await expect(page.locator("path.atlas-route-main")).toHaveCount(0);
    await expect(page.locator(".map-surface__context")).toContainText("住宿");
    await page.getByRole("button", { name: "打开地点图层筛选" }).click();
    await page.locator(".map-filter__option").filter({ hasText: "全部" }).click();
    await expect(page.locator(".atlas-pin--stop")).toHaveCount(6);
    await expect(page.locator("path.atlas-route-main")).toHaveCount(5);
    // Let the automatic fitBounds animation settle before measuring zoom geometry.
    await page.waitForTimeout(1000);

    // Zoom with the real Leaflet control: marker separation grows.
    const sep = () =>
      page.evaluate(() => {
        const a = document.querySelector('.leaflet-marker-icon[title="爱情邮局 · 灯塔"]')?.getBoundingClientRect();
        const b = document.querySelector('.leaflet-marker-icon[title="香炉湾沙滩"]')?.getBoundingClientRect();
        if (!a || !b) return 0;
        return Math.hypot(a.x - b.x, a.y - b.y);
      });
    const separationBefore = await sep();
    await page.getByRole("button", { name: "放大地图" }).click();
    await page.waitForTimeout(650);
    expect(await sep()).toBeGreaterThan(separationBefore * 1.25);

    // Drag the real map and confirm markers move on screen.
    const mapBox = await page.locator(".map-canvas").boundingBox();
    if (!mapBox) throw new Error("map has no bounding box");
    const pinBefore = await page.locator('.leaflet-marker-icon[title="珠海站"]').boundingBox();
    await page.mouse.move(mapBox.x + mapBox.width * 0.5, mapBox.y + mapBox.height * 0.48);
    await page.mouse.down();
    await page.mouse.move(mapBox.x + mapBox.width * 0.5 + 42, mapBox.y + mapBox.height * 0.48 + 32, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(450);
    const pinAfter = await page.locator('.leaflet-marker-icon[title="珠海站"]').boundingBox();
    if (!pinBefore || !pinAfter) throw new Error("marker disappeared after pan");
    expect(Math.abs(pinAfter.x - pinBefore.x) + Math.abs(pinAfter.y - pinBefore.y)).toBeGreaterThan(6);
    await page.getByRole("button", { name: "回到当前路线范围" }).click();
    await page.waitForTimeout(600);

    // A different day has a different route set and color variable on its tab.
    await page.locator(".day-tab").nth(1).click();
    await expect(page.locator(".day-header h1")).toHaveText("登高，然后把傍晚留白");
    await expect(page.locator(".tl-card")).toHaveCount(4);
    await expect(page.locator(".atlas-pin--stop")).toHaveCount(4);
    await expect(page.locator("path.atlas-route-main")).toHaveCount(3);
    await expect(page.locator(".day-tab.is-active")).toContainText("DAY 02");

    // Fullscreen map overlays the whole viewport; Escape exits.
    await page.getByRole("button", { name: "地图全屏" }).click();
    await expect(page.locator(".workbench")).toHaveClass(/is-map-fullscreen/);
    await expect(page.locator(".wb-sidebar")).toBeHidden();
    const fullBox = await page.locator(".wb-map").boundingBox();
    expect(Math.round(fullBox?.width ?? 0)).toBe(1440);
    await page.keyboard.press("Escape");
    await expect(page.locator(".wb-sidebar")).toBeVisible();
    await expect(page.locator(".workbench")).not.toHaveClass(/is-map-fullscreen/);

    // Separators resize the three-column workspace.
    const mainBefore = await page.locator(".wb-main").boundingBox();
    const separator = await page.locator(".resizer--center").boundingBox();
    if (!separator || !mainBefore) throw new Error("resizer not found");
    await page.mouse.move(separator.x + 4, separator.y + 400);
    await page.mouse.down();
    await page.mouse.move(separator.x - 48, separator.y + 400, { steps: 6 });
    await page.mouse.up();
    await expect
      .poll(async () => Math.round((await page.locator(".wb-main").boundingBox())?.width ?? 0))
      .toBeLessThan(Math.round(mainBefore.width) - 20);

    expect(errors).toEqual([]);
  });
});

test.describe("desktop · design system and theme", () => {
  test("design system renders its tokens and theme preference persists across reloads", async ({ page }) => {
    await page.goto("/#/design");
    await expect(page.locator("h1")).toHaveText("Editorial Atlas");
    await expect(page.locator(".ds-section")).toHaveCount(4);
    await expect(page.locator(".ds-swatch")).toHaveCount(8);
    await expect(page.locator(".ds-type-row")).toHaveCount(5);
    await expect(page.locator(".ds-specimen")).toHaveCount(6);
    await expectNoHorizontalOverflow(page);

    await page.getByRole("button", { name: "切换到深色模式" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.goto("/#/trips/2027-new-year");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: "切换到浅色模式" }).first().click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });
});

test.describe("mobile · execution mode (390×844)", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("preview clock, current + next activity, one-tap navigation, checklist persistence and five tabs", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto(`/#/trips/2027-new-year/execution?${PREVIEW_QUERY}`);
    await expect(page.locator(".exec-now h2")).toHaveText("香炉湾沙滩 · 日落前到海边");
    await expect(page.locator(".exec-now__kicker")).toContainText("正在进行");
    await expect(page.locator(".exec-heading__time")).toContainText("17:20");
    await expect(page.locator(".exec-heading")).toContainText("演示时钟");
    await expect(page.locator(".exec-next h2")).toHaveText("珠海渔女");
    await expect(page.locator(".exec-next__countdown")).toContainText("45 分钟");
    await expect(page.locator(".exec-next__address")).toContainText("珠海市香洲区情侣中路");
    await expect(page.locator(".exec-next__route")).toContainText("步行 14 分钟");
    await expect(page.locator(".exec-next__route")).toContainText("转场缓冲 6 分钟");

    const navHref = await page.locator(".exec-next__nav").getAttribute("href");
    expect(navHref).toContain("https://uri.amap.com/navigation?");
    expect(navHref).toContain("coordinate=gaode");
    expect(await page.locator(".exec-next__nav").getAttribute("target")).toBe("_blank");
    await expect(page.locator(".exec-next__secondary a")).toHaveAttribute("href", /google\.com\/maps\/dir/);

    const tabs = page.locator(".mobile-tabbar__item");
    await expect(tabs).toHaveCount(5);
    await expect(tabs).toHaveText(["总览", "行程", "地图", "收藏", "更多"]);
    await expectNoHorizontalOverflow(page);

    await expect(page.locator(".m-task")).toHaveCount(2);
    await page.locator(".m-task").first().click();
    await expect(page.locator(".m-task input").first()).toBeChecked();
    await expect(page.locator(".exec-tasks .exec-section__head")).toContainText("1 / 2");
    await page.reload();
    await expect(page.locator(".exec-now h2")).toHaveText("香炉湾沙滩 · 日落前到海边");
    await expect(page.locator(".m-task input").first()).toBeChecked();
    expect(errors).toEqual([]);
  });

  test("itinerary, real mobile map, saved places, more and sources are all reachable from the bottom tabs", async ({ page }) => {
    await page.goto(`/#/trips/2027-new-year/execution?${PREVIEW_QUERY}`);
    await page.locator(".mobile-tabbar__item").filter({ hasText: "行程" }).click();
    await expect(page.locator(".m-itinerary__head h1")).toHaveText("从黄昏，走到灯火");
    await expect(page.locator(".m-stop")).toHaveCount(6);
    await expect(page.locator(".m-route")).toHaveCount(5);
    await expect(page.locator(".m-itinerary__stats")).toContainText("交通");
    await page.locator(".m-day-pill").nth(1).click();
    await expect(page.locator(".m-itinerary__head h1")).toHaveText("登高，然后把傍晚留白");
    await expect(page.locator(".m-stop")).toHaveCount(4);
    await expectNoHorizontalOverflow(page);

    await page.locator(".mobile-tabbar__item").filter({ hasText: "地图" }).click();
    await waitForTiles(page);
    await expect(page.locator(".atlas-pin--stop")).toHaveCount(4);
    await expect(page.locator("path.atlas-route-main")).toHaveCount(3);
    await page.locator('.leaflet-marker-icon[title="景山公园 · 索道"]').click();
    await expect(page.locator(".place-detail--sheet .place-detail__title")).toHaveText("景山公园 · 索道");
    await expect(page.locator(".place-detail--sheet")).toContainText("索道周一");
    await page.locator(".place-detail__close").click();

    await page.locator(".mobile-tabbar__item").filter({ hasText: "收藏" }).click();
    await expect(page.locator(".m-saved-card")).toHaveCount(3);
    await page.locator(".m-saved-card__main").first().click();
    await expect(page.locator(".mobile-detail-layer .place-detail__title")).toBeVisible();
    await page.locator(".mobile-detail-layer .place-detail__close").click();

    await page.locator(".mobile-tabbar__item").filter({ hasText: "更多" }).click();
    await expect(page.locator(".m-more-row")).toHaveCount(10);
    await expect(page.getByRole("link", { name: /珠港跨年/ })).toBeVisible();
    await page.getByRole("button", { name: /数据状态与来源/ }).click();
    await expect(page.getByRole("dialog").locator(".modal__title")).toHaveText("数据状态与来源");
    await page.getByRole("dialog").getByRole("button", { name: "关闭对话框" }).click();
    await page.locator(".mobile-tabbar__item").filter({ hasText: "总览" }).click();
    await expect(page.locator(".exec-now h2")).toHaveText("香炉湾沙滩 · 日落前到海边");
  });

  test("mobile planning workbench reflows to the phone app with itinerary and map tabs", async ({ page }) => {
    await page.goto("/#/trips/2027-new-year");
    await expect(page.locator('.mobile-app[data-mode="planning"]')).toBeVisible();
    await expect(page.locator(".mobile-app")).toHaveAttribute("data-tab", "itinerary");
    await expect(page.locator(".m-itinerary__head h1")).toHaveText("从黄昏，走到灯火");
    await expect(page.locator(".m-stop")).toHaveCount(6);
    await expect(page.locator(".mobile-tabbar__item")).toHaveCount(5);
    await expectNoHorizontalOverflow(page);

    await page.locator(".mobile-tabbar__item").filter({ hasText: "总览" }).click();
    await expect(page.locator(".m-overview h1")).toContainText("珠海跨年");
    await expect(page.locator(".m-overview")).toContainText("为什么是这趟旅行");
    await expect(page.locator(".m-overview")).toContainText("还在等你们拍板");
    await page.getByRole("button", { name: "打开地图" }).click();
    await waitForTiles(page);
    await expect(page.locator(".atlas-pin--stop")).toHaveCount(6);
    await expect(page.locator("path.atlas-route-main")).toHaveCount(5);
  });

  test("mobile home stays editorial and phone-friendly; local create dialog is reachable", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("珠海跨年");
    await expect(page.locator(".site-nav")).toBeHidden();
    await expect(page.locator(".site-header__new")).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.locator(".site-header__new").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "关闭对话框" }).click();
    await page.getByRole("link", { name: "看看执行预览" }).click();
    await expect(page.locator(".exec-now h2")).toHaveText("香炉湾沙滩 · 日落前到海边");
    await expect(page.locator(".exec-heading__time")).toContainText("17:20");
  });

  test("after the first online visit the service worker keeps the core execution information available offline", async ({ page, context }) => {
    const url = `/#/trips/2027-new-year/execution?${PREVIEW_QUERY}`;
    await page.goto(url);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await expect(page.locator(".exec-now h2")).toHaveText("香炉湾沙滩 · 日落前到海边");

    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator(".exec-now h2")).toHaveText("香炉湾沙滩 · 日落前到海边");
    await expect(page.locator(".exec-next h2")).toHaveText("珠海渔女");
    await expect(page.locator(".exec-next__address")).toContainText("珠海市香洲区情侣中路");
    await expect(page.locator(".m-task")).toHaveCount(2);
    await context.setOffline(false);
  });
});
