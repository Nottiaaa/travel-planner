# 测试报告 · 第一设计里程碑

执行日期：2026-12-26（Asia/Shanghai）  
对象：Atlas Travel Planner v0.1.0（设计确认稿）  
结果：**数据校验通过，生产构建通过，Playwright 9/9 通过。** 未做真机 / 弱网 / 屏幕阅读器实测，详见“未覆盖范围”。

## 环境

| 项 | 值 |
| --- | --- |
| 机器 | macOS 27.3 · arm64 |
| Node / npm | v26.0.0 / 11.12.1 |
| 浏览器 | Google Chrome 159.0.8154.113（Playwright `channel: "chrome"`, headless） |
| 桌面视口 | 1440 × 1000 |
| 手机视口 | 390 × 844，`isMobile: true, hasTouch: true`，DPR 2 截图 |
| 页面服务 | `vite preview` · `http://127.0.0.1:4173` |

## 命令与结果

```bash
npm run validate
# 2027-new-year: 3 days · 11 places · 9 routed segments
# on-site 12h · transport 101min · estimated meals ¥380–540 for two
# pending/unverified costs excluded
# Data validation passed — 6 schemas, 1 trip(s), 0 errors, 0 warning(s).

npm run build
# tsc --noEmit && vite build ✓
# dist JS 617.67 kB (gzip 188.97 kB), CSS 217.87 kB (gzip 68.38 kB)
# Vite warning: one JS chunk > 500 kB (bundle size; not a failure)

npx playwright test
# Running 9 tests using 1 worker
# 9 passed (16.0s)
```

完整 Playwright 断言见 `tests/atlas.spec.ts`；截图复现见 `scripts/capture-screenshots.mjs` 与 `docs/screenshots/README.md`。

## 行为测试覆盖

### 桌面（1440×1000）

1. 首页：标题与 2027 跨年档案、4 个待决策、3 个风险；无横向溢出。
2. 「数据与来源」对话框：标题、OSM / FOSSGIS OSRM / WGS84 说明、珠海博物馆官方来源链接、关闭。
3. 本地旅行：新建（名称 / 目的地 / 日期 / 摘要）→ 卡片出现；编辑改名；归档后从 active 移除；展开「已归档」→ 恢复；打开本地空旅行 → 明确提示无结构化数据与 `data/trips/` 下一步。
4. 工作台：
   - Leaflet 地图加载；`.leaflet-tile-loaded` 图片 `naturalWidth > 0`，URL 来自 `tile.openstreetmap.org`；
   - 6 个今日编号钉（01–06）、5 条真实 OSRM 路线（DAY 01）；11 个总 pin（含探索簇）；
   - 点时间轴第 3 站（香炉湾沙滩）→ 抽屉 `data-place-detail="xianglu-bay"`、标题、状态、`沙滩 · 公共海滩`、时间轴与地图钉同时选中；
   - 抽屉显示高德链接（`uri.amap.com/navigation...coordinate=gaode...`，GCJ-02 坐标 `113.584325,22.265258`）、Google Maps 链接（WGS84 `22.268275,113.579290`），都是 `target=_blank` 且 `rel=noopener`；来源链接可见；
   - 点地图上的「珠海渔女」marker → 时间轴对应卡片选中（地图 → 时间轴）；
   - 图层：沙滩 → 1 个 pin / 0 条路线；住宿 → 明确空态「住宿候选尚未加入 / 不虚构酒店」；“看全部地点” → 恢复 6 个编号钉、5 条路线；
   - 点 Leaflet 放大按钮后，两个地点的屏幕间距显著增大；在真实地图容器里 mouse drag 后 marker 屏幕位置变化；点“回到当前路线范围”恢复；
   - 切到 DAY 02 → 标题、4 个时间轴卡片、4 个编号钉、3 条路线；day tab 正确 active；
   - 全屏 → workbench root `is-map-fullscreen`，侧栏隐藏，地图盒子宽 = 1440；Escape 退出并恢复侧栏；
   - 拖拽 `.resizer--center` 向左 48px → `.wb-main` 宽度减少 > 20px。
5. Design System：4 个 section、8 个色板、5 个字号示例、6 个组件 specimen、无横向溢出；切深色 → data-theme=dark；刷新 & 切换到工作台后仍 dark；再切回 light。

### 手机（390×844，触控模拟）

6. 执行预览（URL `preview=1&at=2026-12-31T17:20:00+08:00`）：
   - 当前 `香炉湾沙滩 · 日落前到海边`，时间 17:20，`演示时钟` 标注；下一站 `珠海渔女`；倒计时 `45 分钟`；地址；步行 14 分钟；`转场缓冲 6 分钟`；
   - 一键导航 href 是 `uri.amap.com/navigation`（coordinate=gaode）、`target=_blank`；Google Maps 链接存在；
   - 底栏 5 项且文字准确 `总览 / 行程 / 地图 / 收藏 / 更多`；无横向溢出；
   - 待办点击后 checked，文案 `1 / 2`；reload 后保持勾选（localStorage）。
7. 手机五页签：
   - 行程：6 站 / 5 段路线连接；切 DAY 02 → 4 站、主题更新；
   - 地图：真实瓦片、4 个编号钉、3 条路线；点景山 marker → 底部 sheet 标题 / 索道时间文案 `索道周一`；可关闭；
   - 收藏：默认 3 个（爱情邮局 / 香炉湾沙滩 / 日月贝）；点卡片打开地点详情层；
   - 更多：5 行；打开「数据状态与来源」、关闭；回总览后仍是执行预览；
   - 手机计划工作台 `/trips/2027-new-year` 自动进入 `mobile-app[data-mode="planning"]`，初始 tab=itinerary；总览显示目的 / 决策，打开地图 → 6 个编号钉、5 条路线；
   - 手机首页：编辑式 Hero、无桌面导航、新建按钮可点、可进入执行预览。
8. 离线：在线加载执行页（`navigator.serviceWorker.ready` + reload + controller 存在）→ `context.setOffline(true)` → reload 后当前活动、下一站、地址与 2 个待办仍显示。地图瓦片 / 外部导航离线不可用是设计边界。

## 外部链接连通性（手工，2026-12-26）

```text
200  https://uri.amap.com/navigation?to=113.584325,22.265258,...&coordinate=gaode...
200  https://www.google.com/maps/dir/?api=1&destination=22.268275%2C113.579290&travelmode=walking
```

外部导航页面可达，但导航内容 / 实时路况 / 实际路线由服务方返回，不由本项目保证；高德链接使用 GCJ-02，Google 链接使用 WGS84。没有自动化测试会去实际下单、登录或预订。

## 真实浏览器发现并修复的问题

1. **CARTO 公共底图水印 “API KEY REQUIRED”**：初版使用 CARTO Positron，在 1440×1000 的 Chrome 中实际渲染时出现重复水印。已改为 `tile.openstreetmap.org`，用 CSS 滤镜做纸感；不使用带水印或需要密钥的底图。
2. **相邻编号钉相互遮挡**：海韵城与日月贝相距约 80m，地图上两个今日站钉重叠，06 被 05 遮住。已对距离 <170m 的同日站点按经度做 ±13px / ±6px 的**视觉偏移**（坐标与路线不变），并提高今日钉的 zIndex。
3. **图层弹层被地点抽屉遮挡**：选中地点后点图层按钮，弹层选项无法点击。已让打开图层筛选时先关闭地点抽屉。
4. **手机地点 Sheet 下 Leaflet 控件盖在照片上**：`.leaflet-control` 的 z-index 高于 sheet；已提高 sheet 层级、把控件收到 sheet 后面，桌面则把 attribution / zoom 移到抽屉左侧保证可见。
5. **手机执行页 next route 文案语义混淆**：原先显示“距出发 31 分钟”，已改为明确的“转场缓冲 6 分钟”。
6. **测试竞态（非 UI bug）**：`fitBounds` 动画未结束就测缩放，导致错误。测试等待 1s 后再测，真实 UI 无改动。

## 部署后线上验证（2026-12-26）

- GitHub Actions run [51948927759](https://github.com/Nottiaaa/travel-planner/actions/runs/51948927759)：build 与 deploy 均 **success**；validate → build → configure-pages → upload artifact → deploy-pages 全部通过。
- `curl -I -L https://nottiaaa.github.io/travel-planner/` 返回 **HTTP/2 200**；实际 Chrome 打开线上首页：标题 `Atlas — 私人旅行档案`，H1 `把跨年夜，留给海风。`，无 console / page errors；点击「打开规划工作台」后进入 `#/trips/2027-new-year`，27 张 OSM 瓦片已加载，11 个地点 pin、5 条 DAY 01 路线。
- 线上手机执行预览（390×844，演示时钟 17:20）在 Chrome 中显示当前 `香炉湾沙滩 · 日落前到海边`、下一站 `珠海渔女`、5 个底部 tab、Service Worker 已接管；切换手机「地图」后 6 张瓦片 / 11 个 pin / 5 条路线，0 errors。
- 线上外部地址 / 链接检查：仓库 `https://github.com/Nottiaaa/travel-planner` 可访问；高德与 Google Maps 导航链接 HTTP 200（内容由服务方决定）。

## 未覆盖范围 / 测试限制

- 真机 iOS Safari、Android Chrome、微信内置浏览器、触摸手势（双指缩放）与设备安全区真实表现：**未测试**；仅 Playwright Chromium 模拟。
- 中国大陆网络访问 OSM 瓦片 / FOSSGIS 的稳定性：**未测试**；如果慢或不可达，页面会显示底图提示并保留地址 / 时间轴 / 外部导航。生产级方案需申请高德等 Key。
- 屏幕阅读器、axe 全量 WCAG 审核、键盘全流程：**未做完整审计**；已做的是语义 HTML、aria-label、焦点管理、Escape、按钮键盘、resizer 方向键等基本可访问性。
- 多浏览器（Firefox / Safari）、多分辨率（如 1024 平板、超宽屏）：未全量测试。
- 性能预算 / Lighthouse / 低端手机长列表：未测；当前 JS bundle 约 618 kB（gzip 189 kB），Vite 提示 chunk > 500 kB（未失败）。
- 实时路线 / 实时交通 / 天气 / 公交地铁铁路轮渡的真实数据：**未接入**，因此没有对应测试或断言。
- 酒店、预算、候选方案、完整清单、拖拽编辑等延后模块：没有页面、没有数据、没有假测试。
- 本地编辑冲突 / 多标签页同步 / Service Worker 升级全生命周期：未测。
- GitHub Pages 线上的缓存刷新与真实外部访问：以部署后的实际 URL 检查为准（见 README 与最终交付）。
