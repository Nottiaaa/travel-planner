# Atlas · Travel Planner

**一个由 AI 协助维护的私人旅行决策中心。**  
Editorial Atlas — 高级旅行杂志的视觉、真实地图的交互、专业工具的清晰。

[在线访问](https://nottiaaa.github.io/travel-planner/) · [在线 Design System](https://nottiaaa.github.io/travel-planner/#/design) · [GitHub 仓库](https://github.com/Nottiaaa/travel-planner)

> **当前里程碑（2026-12-26）：第一阶段设计确认稿，等待视觉方向确认。**  
> 按补充规范，本轮先完成 Design System、旅行项目首页、地图与每日行程工作台、手机端执行页，并用真实浏览器截图供确认。住宿横向比较、预算模块、候选方案对比、完整行前清单与行程编辑等，会在视觉方向确认后继续扩展，因此这里不把它们标成“已完成”。

![旅行项目首页](docs/screenshots/home-desktop.png)

## 本轮交付内容

- **Atlas 品牌与 Design System**：暖纸底 `#F7F6F2`、森林绿 `#29483C`、鼠尾草 `#A8B5A2`、陶土强调 `#C98C6B`；DM Serif Display + Inter + Noto Sans SC 字体全部自托管；8px 间距体系；统一状态、按钮、输入、抽屉、地图钉与路线语言。
- **旅行项目首页**：编辑式摄影 Hero、当前待决策、旅行档案列表、风险提醒、重要来源入口；支持在浏览器本地新建 / 编辑 / 归档 / 恢复旅行。
- **地图与每日行程工作台**：可拖拽三栏、可折叠导航、真实 OpenStreetMap 地图、Leaflet 缩放拖动、Supercluster 聚合、分类图层、编号地图钉、三日路线、时间轴 ↔ 地图双向联动、地点详情抽屉、地图全屏。
- **真实路线，不是直线示意图**：9 段步行 / 打车路径由 FOSSGIS OSRM 路网服务计算并静态保存。未核实的公交、地铁、铁路、轮渡没有画成路线；跨年活动、酒店、班次、票价均未虚构。
- **手机端执行模式**：当前活动、下一站、倒计时、下一站地址、一键高德导航、今日交通与住宿信息、今日待办、附近备用、临时调整入口；五个底部页签（总览 / 行程 / 地图 / 收藏 / 更多）均可用。
- **设计细节**：手机端为独立交互（不是桌面缩小版）；移动端安全区；底部抽屉；浅色 / 深色主题；重点操作在拇指区；地图与时间轴共享选中状态。
- **离线核心**：首次在线加载后，Service Worker 缓存应用壳、字体、照片与已打包的 JSON 行程；离线仍可查看当前 / 下一站、地址、时间与待办。离线不含瓦片或外部导航。
- **数据与校验**：6 份 JSON Schema、AJV 校验器、跨文件语义校验（路线连续性、地点存在、时间缓冲、ID 唯一、图片文件、来源引用）；`npm run validate` 通过。
- **来源透明**：每个地点的详情里可以查看来源、查阅日期、待核实状态、图片作者与 CC 许可；全局「数据与来源」对话框列出 OSM、OSRM、字体与图片授权。
- **真实浏览器测试**：9 条 Playwright 测试通过，覆盖桌面 / 手机、真实地图瓦片与缩放拖动、地图时间轴联动、图层 / 日期切换、全屏、面板拖拽、本地旅行管理、主题持久化、离线与手机五页签。

### 核心截图

| 页面 | 截图 |
| --- | --- |
| 旅行项目首页 | [home-desktop.png](docs/screenshots/home-desktop.png) · [完整首页](docs/screenshots/home-desktop-full.png) · [手机首页](docs/screenshots/home-mobile.png) |
| 地图与每日行程工作台 | [workbench-desktop.png](docs/screenshots/workbench-desktop.png) · [地点详情抽屉](docs/screenshots/workbench-place-detail.png) |
| 手机端旅行执行页 | [execution-mobile.png](docs/screenshots/execution-mobile.png) · [手机地图](docs/screenshots/execution-mobile-map.png) · [手机行程](docs/screenshots/execution-mobile-itinerary.png) |
| Design System | [design-system-desktop.png](docs/screenshots/design-system-desktop.png) · [完整 Design System](docs/screenshots/design-system-desktop-full.png) |

截图说明与复现方式见 [docs/screenshots/README.md](docs/screenshots/README.md)。手机截图用演示时钟 **2026-12-31 17:20（北京时间）** 展示执行状态；实际旅行日期内自动使用当前时间。演练预览 URL 示例：

```text
http://127.0.0.1:4173/#/trips/2027-new-year/execution?preview=1&at=2026-12-31T17%3A20%3A00%2B08%3A00
```

## 快速开始

需要 Node.js 20+（本机用 Node 26 验证）和 npm。没有后端、数据库、环境变量或地图 API Key。

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run validate   # JSON Schema + 跨文件语义校验
npm run build      # tsc --noEmit && vite build → dist/
npm run preview    # http://127.0.0.1:4173
npm run test:e2e   # Playwright：默认使用本机 Google Chrome
npm run screenshots
```

测试默认 `channel: "chrome"`。没有 Chrome 的机器可先安装 Playwright Chromium，并用 `PLAYWRIGHT_CHANNEL=chromium npm run test:e2e`。`npm test` 会先跑数据校验再跑 Playwright。

## 现在怎么用

1. **首页** 查看当前旅行、四个待确认决策与三个重要风险；点「新建旅行」可在本机创建另一趟旅行。
2. 点 **打开规划工作台** 进入三栏地图与行程。点时间轴卡片，右侧地图飞到地点并打开详情；点地图钉，时间轴也会选中对应节点。
3. 在工作台切换 DAY 01 / 02 / 03：「交通、停留、留白、餐饮预留」会按当天数据重新计算；路线与地图钉同步变化。上方图层按钮能筛选「全部 / 景点 / 沙滩 / 餐饮 / 交通 / 住宿（0，明示未建立）」。
4. 点地图右上角全屏按钮可把地图铺满窗口，`Esc` 退出；拖动面板之间的竖线可调整宽度；侧栏左上角按钮可折叠。
5. 点「执行预览」打开手机执行页。不指定预览参数时，只有旅行日期内才显示实时执行状态；未到日期会展示「执行模式尚未开始」，可按演示时钟预览。
6. 手机端底部页签：**总览**（此刻 / 下一站）、**行程**（逐日时间轴）、**地图**（真实地图 + 底部详情抽屉）、**收藏**（本机）、**更多**（来源、工作台、设计系统、主题）。

### 本地修改 vs GitHub 数据 vs 云端同步

| 层 | 作用 | 是否自动同步 | 现在的状态 |
| --- | --- | --- | --- |
| 浏览器本地 | 新建 / 编辑 / 归档旅行摘要；收藏；完成今日待办；主题 | 否 | **已实现**，存在 `localStorage` |
| GitHub JSON + Pages | 行程、地点、路线、来源等结构化数据 | 推送后经 Actions 校验、构建、部署 | **已实现** |
| 云端同步 | 账号、多人协作、跨设备更新 | 需要后端与权限模型 | **未实现**（Phase 3），不会假装存在 |

本地新建的旅行只有摘要，不会产生结构化地点 / 路线数据。按 [AGENTS.md](AGENTS.md) 的流程在 `data/trips/<slug>/` 补齐 JSON 后，重新校验并部署，它才有真正的工作台与地图。公开仓库禁止证件、订单号、个人敏感信息、API Key 与私密旅行记录。

## 地图、坐标与路线

| 项目 | 选择与说明 |
| --- | --- |
| 地图引擎 | Leaflet 1.9 + 自定义图层 / HTML 地图钉；不是截图或 SVG 模拟 |
| 底图 | OpenStreetMap 标准瓦片（无需密钥），由浏览器端 CSS 滤镜调成低饱和纸感；深浅主题共用瓦片、不同处理 |
| 聚合 | Supercluster；**今日编号站点不参与聚合**，探索地点聚合；聚合点击会放大展开 |
| 路线 | 9 段 FOSSGIS OSRM `routed-foot` / `routed-car` 真实路网几何；生成时保存为静态 `routes.json`，线上不实时请求路由服务 |
| 路线状态 | 只有 `calculated` / `confirmed` 且有几何的路线会被绘制。草案用点线，正式方案用实线；无真实路线时显示待核实，不画直线 |
| 坐标体系 | 数据统一 **WGS84**（OSM / Google Maps / Leaflet）；高德导航链接生成时转换 **GCJ-02**，Google Maps 保持 WGS84 |
| 路线耗时 | OSRM 路网模型估算，**不是实时路况**；不含候车、排队与找路。页面与详情里明确标注 |
| 未接入的方式 | 公交、地铁、跨城铁路、轮渡的实时 / 时刻表路线：未核实，不绘制。现状只把可确认部分画出来 |
| 底图不可用时 | 地图上显示提示；地点地址、时间轴、交通文字、来源、外部导航仍保留 |

**公开服务使用限制**：`tile.openstreetmap.org` 的瓦片使用政策面向合理的小流量使用，不保证 SLA，也不允许批量抓取；在中国大陆网络下可能较慢或不可达。个人小流量使用可接受；若未来日常高频或需国内稳定访问，推荐接入已获授权的高德地图 JS API（需要你申请 Key，或由部署环境注入）、MapTiler / Stadia 等有服务条款的底图，而不是继续加大 OSM 公共瓦片压力。FOSSGIS OSRM 也没有 SLA，维护时刷新路线请间隔 ≥1 秒 / 次；线上页面**不调用**它。

要刷新路线，管理员可在联网环境运行：

```bash
npm run routes:fetch     # 重新计算 9 段几何 / 距离 / 耗时，仅写 data/trips/.../routes.json
npm run validate          # 重新检查时间缓冲；如时长变化需手工调整 itinerary
```

换底图或接入需要 Key 的服务时，只改 `src/map/MapCanvas.tsx` 的底图配置与 `.env`（不要提交 Key）；不要改旅行 JSON 的坐标体系。

## 数据与目录

```text
data/
├── trips.json                         # 旅行索引（首页）
└── trips/2027-new-year/
    ├── overview.json                  # 需求、日期状态、待决策、风险
    ├── places.json                    # 11 个地点：坐标、照片、理由、注意点、来源
    ├── routes.json                    # 9 段 FOSSGIS OSRM 路线（含几何）
    ├── itinerary.json                 # 3 天草案：时间、费用估算、预约状态
    └── checklist.json                 # 行前待办 + 执行日待办
schemas/                               # 6 份 JSON Schema（draft 2020-12）
scripts/validate-data.mjs              # AJV + 语义检查
scripts/fetch-routes.mjs               # 维护时刷新真实路线
src/
├── pages/                             # Home / Workbench / Execution / Design System
├── map/                               # MapCanvas / MapSurface / PlaceDetailCard / 地图钉
├── mobile/                            # 手机端 5 页签执行 / 规划应用
├── components/                        # Brand、Modal、表单、来源对话框…
├── lib/                               # 数据加载、时间计算、坐标转换、主题、本地存储
├── styles/                            # Design tokens 与各页面样式
└── assets/fonts/                      # 自托管字体（112 个 woff2 + OFL 许可）
docs/                                  # 架构、设计、研究、测试与截图
tests/                                 # 真实浏览器端到端测试
public/                                # 真实照片、封面、favicon、Service Worker
```

**核心设计原则：界面框架与旅行数据分离。** JSON 是事实来源，不是每次旅行生成一份 HTML。改数据 → `npm run validate` → 构建 / 部署；界面与所有页面自动跟着数据变化。

关键数据类型与状态：

- `verified`（官方来源）、`secondary`（二手参考）、`pending`（待核实）；`free`、`estimate`（估算）、`pending`；`draft`（草案）、`confirmed`（确认）；`not_required`、`pending`、`reserved`、`confirmed` 预约状态；`proposed` / `undecided` / `confirmed` 目的地 & 日期状态。
- 预算上限 **未设定**（`null`），未用任何假价格填充；时间轴中的餐饮只是明确标出的预留区间。
- 目的地（珠海）和日期（2026.12.31–2027.01.02）都是 **proposed**，不是已确认。
- 跨年倒计时、烟花、演出、酒店、车次、口岸 / 船班均未确认，页面中不会当成事实显示。

完整字段与新增旅行步骤见 [docs/DATA_MODEL.md](docs/DATA_MODEL.md)；架构细节见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)；视觉语言与参考研究见 [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)；数据来源、图片许可与待核实项见 [docs/RESEARCH.md](docs/RESEARCH.md)。

## 部署（GitHub Pages）

当前仓库的线上地址：

- 仓库：<https://github.com/Nottiaaa/travel-planner>
- 网站：<https://nottiaaa.github.io/travel-planner/>
- 使用 **HashRouter**，所以直接访问 `/#/trips/2027-new-year` 等深链不需要任何服务器重写规则。

仓库内已包含 `.github/workflows/deploy.yml`：push 到 `main` 后安装依赖、运行 `npm run validate`、构建 `dist/`，用官方 GitHub Pages Actions 上传并部署。Pages 的 Source 设为 **GitHub Actions**。资源路径在构建时是相对的（`base: './'`），因此 GitHub Pages 子路径与自定义域名都能用；不需要任何环境变量或 Secrets。

本地只做静态预览：`npm run build && npm run preview`。如需自定义域名，在 GitHub Pages 设置中配置，并确保不要改坏相对资源路径与 HashRouter；不需要额外服务器。

## 测试与结果

```text
npm run validate   → 6 schemas, 1 trip, 0 errors, 0 warnings
npm run test:e2e   → 9 passed (Chrome via Playwright, desktop + 390×844 mobile)
```

已覆盖：首页与来源对话框；本地新建 / 编辑 / 归档 / 恢复；真实地图瓦片加载、OSRM 折线数量、日期切换；时间轴 ↔ 地图钉双向选中；图层筛选与住宿空状态；Leaflet 缩放与拖动；地图全屏及 Esc；三栏拖拽调宽；高德 / Google Maps 链接与坐标转换；主题持久化；手机执行视图当前 / 下一站、倒计时、一键导航、待办持久化与五页签；手机地图抽屉；收藏 / 来源；手机规划视图重排；离线 Service Worker。详细记录见 [docs/TEST_REPORT.md](docs/TEST_REPORT.md)。

**未验证 / 已知限制（不要忽略）：**

- 本阶段只有 2027 跨年这一趟正式数据。新建的本地旅行若未按 AGENTS.md 补齐结构化 JSON，只能显示明确的空状态，不会有假行程。
- 只在本机 macOS + Chrome（headless）+ 390×844 模拟视口验证；未做真机 iOS Safari / Android Chrome、弱网、中国大陆网络与屏幕阅读器实测。
- 未做酒店 / 预算 / 候选方案 / 完整清单 / 拖拽排序与时间编辑；这些按「先确认视觉，再扩展」推迟。原有 `budget.json` / `hotels.json` / `alternatives.json` 还没有建立，避免用空壳或虚构数据充数。
- JSON 导入 / 导出按钮、自动冲突重排、正式方案锁定、实时天气、交通信息更新、云同步 / 多人协作、AI 调研接口、旅行相册均为后续阶段。
- OSM 底图和 FOSSGIS 路由均是公共 / 无 SLA 服务；见上文使用限制。实时路况、公交地铁、铁路、轮渡的真实路线数据未接入。
- 所有营业时间、价格、开放安排与交通信息均需出发前在官方渠道复核；数据当前核实日期为 2026-12-26。

## AI 维护方式

以后让 AI 改旅行内容时，先让它阅读 [AGENTS.md](AGENTS.md)。它规定了：先读当前需求与数据 → 明确本轮任务 → 调研并保留来源 / 核实日期 → 提出候选 → **重大决策等用户确认** → 改对应 JSON → `npm run validate` → 检查地图 / 路线 / 时间 / 预算冲突 → 汇报改动与待确认项。AI 不得为了填页面虚构价格、开放时间、酒店余房、班次、跨年活动或预订状态。

## 图片与许可

- 代码：MIT（见 [LICENSE](LICENSE)）。
- 字体：DM Serif Display、Inter、Noto Sans SC，SIL OFL 1.1，许可文本在 [docs/licenses/](docs/licenses/)。
- 照片：Wikimedia Commons 的真实珠海实景照片，作者 / CC 许可链接在详情抽屉及 [docs/ATTRIBUTIONS.md](docs/ATTRIBUTIONS.md)；照片不按 MIT 重新授权。
- 地图与路线数据：© OpenStreetMap contributors（ODbL）；Routing © FOSSGIS e.V. / OSRM。
- 设计研究只提取原则，没有复制参考产品界面、图片或源码。
