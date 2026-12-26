# 测试报告 · Phase 1 扩展

执行日期：2026-12-26（Asia/Shanghai）  
对象：Atlas Travel Planner v0.1.0（视觉已确认，Phase 1 扩展）  
结果：**数据校验通过，生产构建通过，Playwright 15/15 通过。** 未做真机 / 弱网 / 屏幕阅读器实测，详见“未覆盖范围”。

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
# 2027-new-year: 3 days · 14 places · 9 routed segments
# on-site 12h · transport 101min · estimated meals ¥380–540 for two
# 3 hotel candidates · planned budget ¥1830–2990 across 5 estimate lines · 4 pending lines excluded
# alternative A 12.0h stay / 101min transport; B 10.8h / 87min; C 8.8h / 79min
# Data validation passed — 9 schemas, 1 trip(s), 0 errors, 0 warning(s).

npm run build
# tsc --noEmit && vite build ✓
# dist JS 694.02 kB (gzip 208.97 kB), CSS 253.33 kB (gzip 73.43 kB)
# Vite warning: one JS chunk > 500 kB (bundle size; not a failure)

npx playwright test
# Running 15 tests using 1 worker
# 15 passed (25.5s)
```

完整 Playwright 断言见 `tests/atlas.spec.ts` 与 `tests/modules.spec.ts`；截图复现见 `scripts/capture-screenshots.mjs` 与 `docs/screenshots/README.md`。

2026-12-26 晚（第一轮 UI 文案精简后复跑）：`npm run validate` 0 errors / 0 warnings；`npm run build` 通过；`npx playwright test` 15 passed (23.8s)；`npm run screenshots` 16 张全部重拍。第一轮只调整四个模块页与手机更多页的说明文字、冗余按钮、留白和卡片标题点击提示；数据、来源状态与校验规则未变。

2026-12-26 晚（第二轮全站文案精简后复跑）：`npm run validate` 0 errors / 0 warnings；`npm run build` 通过；`npx playwright test` 15 passed (25.5s)；`npm run screenshots` 16 张全部重拍。第二轮继续删减首页、工作台、执行页与手机执行端的旁白式说明和重复按钮，并把预算行备注缩为短语；来源、待核实状态、安全提醒和操作标注保留。

## 行为测试覆盖

### 桌面（1440×1000）

1. 首页：标题与 2027 跨年档案、4 个待决策、3 个风险；无横向溢出。
2. 「数据与来源」对话框：标题、OSM / FOSSGIS OSRM / WGS84 说明、珠海博物馆官方来源链接、关闭。
3. 本地旅行：新建（名称 / 目的地 / 日期 / 摘要）→ 卡片出现；编辑改名；归档后从 active 移除；展开「已归档」→ 恢复；打开本地空旅行 → 明确提示无结构化数据与 `data/trips/` 下一步。
4. 工作台：
   - Leaflet 地图加载；`.leaflet-tile-loaded` 图片 `naturalWidth > 0`，URL 来自 `tile.openstreetmap.org`；
   - 6 个今日编号钉（01–06）、5 条真实 OSRM 路线（DAY 01）；探索簇与 3 家酒店候选也在地图上；
   - 点时间轴第 3 站（香炉湾沙滩）→ 抽屉 `data-place-detail="xianglu-bay"`、标题、状态、`沙滩 · 公共海滩`、时间轴与地图钉同时选中；
   - 抽屉显示高德链接（`uri.amap.com/navigation...coordinate=gaode...`，GCJ-02 坐标 `113.584325,22.265258`）、Google Maps 链接（WGS84 `22.268275,113.579290`），都是 `target=_blank` 且 `rel=noopener`；来源链接可见；
   - 点地图上的「珠海渔女」marker → 时间轴对应卡片选中（地图 → 时间轴）；
   - 图层：沙滩 → 1 个 pin / 0 条路线；住宿 → 3 家真实酒店地点、0 条路线，不再是空态；“全部” → 恢复 6 个编号钉、5 条路线；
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
   - 更多：9 行（4 个新规划模块 + 原有 trip / data / design 行）；打开「数据状态与来源」、关闭；回总览后仍是执行预览；
   - 手机计划工作台 `/trips/2027-new-year` 自动进入 `mobile-app[data-mode="planning"]`，初始 tab=itinerary；总览显示目的 / 决策，打开地图 → 6 个编号钉、5 条路线；
   - 手机首页：编辑式 Hero、无桌面导航、新建按钮可点、可进入执行预览。
8. 离线：在线加载执行页（`navigator.serviceWorker.ready` + reload + controller 存在）→ `context.setOffline(true)` → reload 后当前活动、下一站、地址与 2 个待办仍显示。地图瓦片 / 外部导航离线不可用是设计边界。

### 桌面 · Phase 1 扩展（5 条）

1. **住宿对比**：3 列表格与候选名称切换；初始万豪详情、3 个「指定日期房价待核实」、全部「未预订」；切换洲际后官方 IHG 链接、`target="_blank"`；切换怡景湾后说明正对海滨泳场、地图只剩 1 个选中酒店 marker；1440 宽无横向溢出；0 console / page errors。
2. **预算**：默认上限「待你们确认」、预计 ¥1,830–¥2,990、已预订 ¥0 / 实际 ¥0；7 个分类图例；9 个预计行（4 个待核实）；已预订 / 实际空态；本机输入 5000 → 余量 ¥2,010–¥3,170 → reload 仍保留 → 清除后回到未确认；无横向溢出。
3. **候选方案**：3 张方案卡 + 6 个权重滑杆；初始 A 详情 6 站 / 5 条真实路线 / 1 小时 41 分钟 / 12 小时；将「景色」权重滑到 0 后分数与排名变化；切 B → 6 站仍匹配，DAY 03 → 1 站 / 0 条路线；选择本机首选 B 后 reload 仍显示；无横向溢出；0 errors。
4. **行前清单**：10 个类别、11 项待办、进度 0/11、3 个高优先事项；勾选第 1 项 → 1/11、待办 10 项；筛选已完成 → 1 项；reload 后进度保留；第 1 项为「若后续赴港，核对签注与口岸」。
5. **本机时间编辑**：下载行程 JSON（3 天，原始 15:10）、把第一站开始时间改为 15:20 → 改动提示 → 保存 → 顶栏「本机时间调整」+ 时间轴 15:20 → reload 保留；把第一站结束改 15:50 → 报「路线需要 7 分钟」并禁用保存；恢复仓库草案 → 15:10、徽标消失。

### 手机 · 新模块与 390px 适配

9. `/hotels`、`/budget`、`/alternatives`、`/checklist` 四个页面在 390×844 下标题正确、`scrollWidth` 无横向溢出；从手机执行页「更多」点击「住宿对比」进入对应页并看到横向可滚的酒店比较表。

## 外部链接连通性（手工，2026-12-26）

```text
200  https://uri.amap.com/navigation?to=113.584325,22.265258,...&coordinate=gaode...
200  https://www.google.com/maps/dir/?api=1&destination=22.268275%2C113.579290&travelmode=walking
```

外部导航页面可达，但导航内容 / 实时路况 / 实际路线由服务方返回，不由本项目保证；高德链接使用 GCJ-02，Google 链接使用 WGS84。没有自动化测试会去实际下单、登录或预订。

住宿外部链接（`curl -L`，浏览器 UA，2026-12-26）：[万豪官方房型页](https://www.marriott.com/en-us/hotels/zuhmc-zhuhai-marriott-hotel/rooms/) 200、[IHG 官方酒店页](https://www.ihg.com.cn/intercontinental/hotels/cn/zh/zhuhai/zuhzh/hoteldetail) 200、[携程怡景湾](https://hotels.ctrip.com/hotels/371230.html) 200、[永安旅游](https://www.wingontravel.com/hotel/detail?CityID=31&HotelID=3742268) 200。怡景湾官网 `harbourviewzhuhai.cn` 本次 HTTP / HTTPS 均连接超时（20s），因此页面的预订入口改为明确标注 **OTA 参考（非官方）** 的携程链接，不再声称有已核实的官方直订链接。

## 真实浏览器发现并修复的问题

1. **CARTO 公共底图水印 “API KEY REQUIRED”**：初版使用 CARTO Positron，在 1440×1000 的 Chrome 中实际渲染时出现重复水印。已改为 `tile.openstreetmap.org`，用 CSS 滤镜做纸感；不使用带水印或需要密钥的底图。
2. **相邻编号钉相互遮挡**：海韵城与日月贝相距约 80m，地图上两个今日站钉重叠，06 被 05 遮住。已对距离 <170m 的同日站点按经度做 ±13px / ±6px 的**视觉偏移**（坐标与路线不变），并提高今日钉的 zIndex。
3. **图层弹层被地点抽屉遮挡**：选中地点后点图层按钮，弹层选项无法点击。已让打开图层筛选时先关闭地点抽屉。
4. **手机地点 Sheet 下 Leaflet 控件盖在照片上**：`.leaflet-control` 的 z-index 高于 sheet；已提高 sheet 层级、把控件收到 sheet 后面，桌面则把 attribution / zoom 移到抽屉左侧保证可见。
5. **手机执行页 next route 文案语义混淆**：原先显示“距出发 31 分钟”，已改为明确的“转场缓冲 6 分钟”。
6. **测试竞态（非 UI bug）**：`fitBounds` 动画未结束就测缩放，导致错误。测试等待 1s 后再测，真实 UI 无改动。
7. **预算上限保存按钮被浏览器原生校验拦截**：`input type=number min=1 step=100` 的步进基准是 1，输入 5000 被判 stepMismatch，表单不触发 submit；改为 `step="any"`，并保留页面自己的明确错误文案。这个 bug 在浏览器手工操作时也会发生，不是测试凭空造的条件。
8. **候选方案地图多画了被删除的路线**：MapSurface 按日期取所有 `routes.json` 路线；C 的方案去掉某天第一站时，会把已删除站点出发的路线也画上。改为向 MapSurface 传入只包含方案内 item `incomingRouteId` 用到的路线，且当天只画实际连接；测试用 B 的 DAY 03 检查 1 站 / 0 条路线。
9. **数据 schema 与类型对齐**：初始数据里怡景湾的 facilities 缺 `sourceIds`、transit 多一个 `sourceIds`，validate 精确报错；按 schema 修正后通过。同时让 `getTripBundle` 同时加载 8 个数据文件，避免缺少新文件时仍显示半成品页面。最终 validate 0 errors。

## 部署后线上验证（2026-12-26）

### Phase 1 扩展（commit `2781741`）

- GitHub Actions run [51951489027](https://github.com/Nottiaaa/travel-planner/actions/runs/51951489027)：Validate → Build → Configure Pages → Upload → Deploy 全部 **success**。
- 线上 Chrome（1440×1000）直接打开：
  - `/#/trips/2027-new-year/hotels`：H1「住哪里，先看它和海岸线的关系。」、3 列候选、0 横向溢出；
  - `/#/trips/2027-new-year/budget`：H1「先把钱花在哪里，说清楚。」、9 个预算行、0 横向溢出；
  - `/#/trips/2027-new-year/alternatives`：H1「没有完美方案，只有你们更在意的取舍。」、3 张卡；地图 6 个编号钉 / 5 条 DAY 01 路线 / 12 张瓦片；
  - `/#/trips/2027-new-year/checklist`：10 类、11 个清单项、0 横向溢出；
  - 工作台点「本机编辑」：modal 标题「本机调整行程时间」，12 个时间输入。
- 全程 0 console / page errors；`curl` 线上首页 HTTP 200。

### UI 文案精简（commit `975db5d`）

- GitHub Actions run [51953074657](https://github.com/Nottiaaa/travel-planner/actions/runs/51953074657)：Validate → Build → Configure Pages → Upload → Deploy 全部 **success**。
- 线上 Chrome（1440×1000，`?v=975db5d` 防缓存）检查四个模块：`hotels` H1「住哪里，先看它和海岸线的关系。」/ 1377 字 / 3 按钮；`budget` H1「先把钱花在哪里，说清楚。」/ 782 字 / 4 按钮 / 剩余显示 `—`；`alternatives` H1「没有完美方案，只有你们更在意的取舍。」/ 1605 字 / 10 按钮 / 默认详情「海岸线慢行」；`checklist` H1「把未知，一件件变成已确认。」/ 868 字 / 13 按钮。四处均 `scrollWidth` 无横向溢出、`.module-note` 为 0、0 console / page errors。
- 精简前后字数为 hotels 1947→1377、budget 1240→782、alternatives 2217→1605、checklist 1151→868；保留房价 pending、未预订、AI 初评、非实拍标注与来源链接。

### 第二轮全站文案精简

- 按“没必要的解释性文字”的反馈，继续处理首页、工作台、执行页、手机执行端、预算页、候选方案页与酒店详情：删掉旁白式说明段落，保留决策、风险、来源、待核实、时间和费用等操作所需信息。
- 预算行的 9 条备注改为短语；酒店卡 / 详情、候选方案卡、首页提醒等处的重复解释缩短；候选方案卡恢复为“点标题看路线”的单一入口，并加箭头提示；首页提醒区改为直接列风险，不再配深绿口号区与页脚品牌口号。
- 手机端执行页删去首段介绍、列表与说明脚注；执行模式仍保留演示时钟、草案、未核实等必要状态。所有数据中的 `scoreNote` / `freeTimeDefinition` 保留，候选方案用 `title` 提示指标口径，评测分数与路线数字未变。
- 复跑结果：`npm run validate` 0 errors / 0 warnings；`npm run build` 通过；`npx playwright test` 15 passed (25.5s)；`npm run screenshots` 16 张全部重拍。`budget` 单测按新文案改为断言“余量充足”；其余 15 项行为断言通过。
- 提交 `cfb0cfe` 推送到 `main`；GitHub Actions run [51957357789](https://github.com/Nottiaaa/travel-planner/actions/runs/51957357789)：Validate → Build → Configure Pages → Upload → Deploy 全部 **success**。
- 线上 Chrome（1440×1000，URL 加 `?v=cfb0cfe` 防缓存）复查：首页不再出现“旅行不是赶路”的说明区、风险仍在；工作台不再出现草案横幅、日期标题为“从黄昏，走到灯火”、提醒标题为“提醒”；预算页不再出现“粗略预留”旧备注、出现短语“2 人往返预留 · 票价未核实”；候选方案不再出现“1–10 分为 AI 规划初评”的说明段、4 处 `title` 指标口径生效；酒店页旧说明条消失、`.hotel-switcher` 为 0。手机执行预览（390×844）旧脚注消失，显示“演示预览 · 非实时”，当前仍是“香炉湾沙滩 · 日落前到海边”；四处 `scrollWidth === innerWidth`，0 console / page errors。

### 第一设计里程碑（首轮，保留记录）

- GitHub Actions run [51948927759](https://github.com/Nottiaaa/travel-planner/actions/runs/51948927759)：build 与 deploy 均 **success**；validate → build → configure-pages → upload artifact → deploy-pages 全部通过。
- `curl -I -L https://nottiaaa.github.io/travel-planner/` 返回 **HTTP/2 200**；实际 Chrome 打开线上首页：标题 `Atlas — 私人旅行档案`，H1 `把跨年夜，留给海风。`，无 console / page errors；点击「打开规划工作台」后进入 `#/trips/2027-new-year`，27 张 OSM 瓦片已加载，11 个地点 pin、5 条 DAY 01 路线。
- 线上手机执行预览（390×844，演示时钟 17:20）在 Chrome 中显示当前 `香炉湾沙滩 · 日落前到海边`、下一站 `珠海渔女`、5 个底部 tab、Service Worker 已接管；切换手机「地图」后 6 张瓦片 / 11 个 pin / 5 条路线，0 errors。
- 线上外部地址 / 链接检查：仓库 `https://github.com/Nottiaaa/travel-planner` 可访问；高德与 Google Maps 导航链接 HTTP 200（内容由服务方决定）。

## 未覆盖范围 / 测试限制

- 真机 iOS Safari、Android Chrome、微信内置浏览器、触摸手势（双指缩放）与设备安全区真实表现：**未测试**；仅 Playwright Chromium 模拟。
- 中国大陆网络访问 OSM 瓦片 / FOSSGIS 的稳定性：**未测试**；如果慢或不可达，页面会显示底图提示并保留地址 / 时间轴 / 外部导航。生产级方案需申请高德等 Key。
- 屏幕阅读器、axe 全量 WCAG 审核、键盘全流程：**未做完整审计**；已做的是语义 HTML、aria-label、焦点管理、Escape、按钮键盘、resizer 方向键等基本可访问性。
- 多浏览器（Firefox / Safari）、多分辨率（如 1024 平板、超宽屏）：未全量测试。
- 性能预算 / Lighthouse / 低端手机长列表：未测；当前 JS bundle 约 699 kB（gzip 211 kB），CSS 约 253 kB（gzip 73 kB），Vite 提示 chunk > 500 kB（未失败）。
- 实时路线 / 实时交通 / 天气 / 公交地铁铁路轮渡的真实数据：**未接入**，因此没有对应测试或断言。
- 指定日期的酒店实时房价、房态、退订政策，以及跨年活动 / 索道 / 班次：**未核实**，页面保持 `pending`，没有对应价格测试或假数据。酒店 / 房型实拍图未取得授权，只有明确标注的周边 / 建筑照。
- 候选方案没有“转正式计划”的写入流程测试；本机首选只验证 localStorage 持久化。三套方案共用预算预留，没有按方案单独核价。
- 本机时间编辑只测试时间修改与路线缓冲冲突；顺序调整、增删节点、跨天移动、多标签页冲突、完整 bundle 导入导出未实现 / 未测试。
- 已预订 / 实际消费的录入表单未实现；预算页只验证空态与预计项、预算上限本机试算。多币种无汇率测试。
- 本地编辑冲突 / 多标签页同步 / Service Worker 升级全生命周期：未测。
- GitHub Pages 线上的缓存刷新与真实外部访问：以部署后的实际 URL 检查为准（见 README 与最终交付）。
