# Atlas 架构与地图技术方案

更新：2026-12-26  
适用版本：v0.1.0 · 视觉方向已确认，Phase 1 功能扩展

## 1. 结论摘要

| 问题 | 选择 | 理由 |
| --- | --- | --- |
| 前端形态 | **Vite + React 18 + TypeScript** 的纯静态 SPA | 轻量、易部署到 GitHub Pages；组件化适合地图 / 时间轴共享选中态；不需要后端即可长期存放 JSON 数据 |
| 路由 | **HashRouter** | GitHub Pages 无需 404 rewrite；`/#/trips/...` 深链刷新可用 |
| 地图引擎 | **Leaflet 1.9** + 手写 React 封装 | 体积小、API 稳定、无 Key；瓦片 / marker / polyline 可控；无需把整个地图塞进 React 组件树 |
| 底图 | **OpenStreetMap 标准瓦片** + 浏览器端低饱和滤镜 | 真实、无需 Key；不伪造地图截图。CARTO 的公共瓦片在 2026-12-26 检查时显示 “API KEY REQUIRED”，因此弃用，改用合法可用的 OSM 瓦片与本地视觉处理 |
| 地点聚合 | **Supercluster**（headless，直接调用） | 不依赖全局 `L`、不绑定某个地图 GUI；今日编号站点绕过聚合，探索地点聚合，点击簇放大 |
| 路线 | **FOSSGIS OSRM**（`routed-foot` / `routed-car`）在维护时计算，几何保存为静态 JSON | 真实路网几何；线上零运行时依赖 / 零 API Key；耗时注明为模型估算而非实时 |
| 数据格式 | 每趟旅行一组 **JSON** + **JSON Schema**（draft 2020-12）+ AJV 语义校验 | 界面 / 数据解耦；AI 可直接改数据；不通过校验就不能构建 |
| 样式 | CSS 自定义属性 tokens + 原生 CSS | 设计语言强约束、无框架锁定；可读、可移植 |
| 字体 | **DM Serif Display / Inter / Noto Sans SC**，全部自托管 | 中文不依赖 Google Fonts 在线请求；离线可用 |
| 离线 | 手写 **Service Worker**（app shell + 同源静态资源） | 手机执行页核心信息离线可看；不缓存 / 伪造外部地图 |
| 部署 | **GitHub Actions → GitHub Pages** | 免费、独立仓库与网址、无 Secrets；构建时校验 |

没有接入大语言模型 API（不属于 Phase 1）；AI 是通过读取 / 修改结构化 JSON 来维护项目的外部协作者。

## 2. 系统边界与数据流

```text
用户 / AI 维护者
   │ 编辑 data/trips/<slug>/*.json
   ▼
GitHub 仓库 (main)
   │ push
   ▼
GitHub Actions: npm ci → npm run validate → npm run build → Pages artifact
   │
   ▼
GitHub Pages: dist/ (静态 HTML / JS / CSS / 图片 / 字体 / sw.js)
   │
   ▼
浏览器（HashRouter）
   ├── data 静态打包到 JS bundle（import.meta.glob）
   ├── React 页面（首页 / 工作台 / 手机应用 / Design System）
   ├── Leaflet + Supercluster（真实地图 / 路线 / marker）
   ├── localStorage 覆盖层（旅行摘要本地编辑、收藏、待办、主题）
   └── Service Worker（同源 shell 资源离线缓存）
```

浏览器运行时不会读取 `data/` 的在线文件；JSON 在构建时被 Vite 打包进 bundle。因此“改 JSON → 重新构建部署 → 页面更新”。这换来零后端、稳定离线；代价是改数据需要部署，而不是即时热更新。未来的云端同步会是完全不同的写入路径，不能和本地覆盖层混为一谈。

## 3. 目录与模块

```text
src/
├── main.tsx                     入口、样式加载、Service Worker 注册
├── App.tsx                      Theme + TripStore + HashRouter + 页面路由
├── types/travel.ts              JSON 数据的 TypeScript 类型
├── lib/
│   ├── data.ts                  trips.json + import.meta.glob 读取 bundle；assetUrl；来源收集
│   ├── store.tsx                ThemeProvider、TripStoreProvider（本地覆盖层）、useFavorites
│   ├── time.ts                  时间计算、日统计、执行快照、附近备用、缓冲 / 冲突
│   ├── geo.ts                   haversine、WGS84→GCJ-02、高德 / Google 链接
│   ├── format.ts                日期、时长、状态、类别等格式化
│   ├── useStoredState.ts        localStorage hook、媒体查询 hook
├── map/
│   ├── MapCanvas.tsx            Leaflet 实例、瓦片主题、几何绘制、Supercluster、marker、fit / fly
│   ├── MapSurface.tsx           图层筛选、图例、顶部控件、空状态、详情挂载
│   ├── mapIcons.tsx             分类图标、编号钉 / 探索钉 / 簇的 HTML（renderToStaticMarkup）
│   └── PlaceDetailCard.tsx      地点详情、收藏、事实 / 来源 / 外部导航
├── pages/
│   ├── HomePage.tsx             编辑式首页、本地旅行管理、来源 / 解释对话框
│   ├── WorkbenchPage.tsx        三栏工作台、拖拽分隔条、时间轴、路线 connector、全屏
│   ├── ExecutionPage.tsx        执行页外壳：解析预览时钟、桌面手机预览舞台
│   ├── DesignSystemPage.tsx     设计 token / 字体 / 组件 / 研究实页
│   └── NotFoundPage.tsx
├── mobile/MobileTripApp.tsx     手机端五页签、执行视图、规划总览、行程、收藏、更多
├── components/                  Brand、StatusBadge、ThemeToggle、Modal、Toast、TripFormDialog、SourcesDialog
└── styles/                      tokens / global / components / home / map / workbench / mobile / execution / design-system
```

## 4. 数据模型

`data/trips.json` 只存首页摘要。每趟有结构数据的旅行放 `data/trips/<slug>/` 下八个文件：

| 文件 | 核心内容 | 读取方 |
| --- | --- | --- |
| `overview.json` | purpose、coreExperiences、requirements、destination、dates、travelers、budget、planning、decisions、risks | 首页决策 / 风险；工作台侧栏；手机规划总览；来源对话框 |
| `places.json` | 地点坐标（WGS84）、photo + credit、why、watchouts、hours、cost、suggestedStay、bookingRequired、sources | 地图、时间轴、手机、详情、来源对话框 |
| `routes.json` | 每段 `from/to/day/mode/profile/status`、真实几何、`distanceMeters/durationMinutes`、via、provider、说明 | 地图 polyline、时间轴 connector、统计、校验 |
| `itinerary.json` | `draft/confirmed`、逐日主题 / 颜色 / reminders、items（start/end、placeId、cost、预约状态、incomingRouteId、backup） | 工作台、手机执行 / 行程、统计 |
| `checklist.json` | `items` 行前待办与 `dayTasks` 执行日待办 | 手机今日待办；校验日期 |
| `hotels.json` | 候选酒店（真实 `placeId`、房型 / 设施 / 交通 / 价格 / 退订 / 预订状态 / 来源 / 周边照） | 住宿对比页、酒店地图、方案详情、来源对话框 |
| `budget.json` | 7 个分类、9 个预算行、预计 / 已预订 / 实际 `kind`、`cap` | 预算页、方案预算引用 |
| `alternatives.json` | 6 个评分维度、默认权重、A/B/C 的日配方（`itemIds`）、优缺点 / 风险 / 待核实 | 候选方案页、权重计算、本机首选 |

9 份 Schema：`schemas/{trips,overview,places,routes,itinerary,checklist,hotels,budget,alternatives}.schema.json`。  
字段与扩展步骤详见 [DATA_MODEL.md](DATA_MODEL.md)。

### 关键不变量（`scripts/validate-data.mjs` 强制或检查）

- 所有 JSON 符合 schema；tripId 与目录 slug 一致；ID 唯一。
- 时间轴引用地点 / 路线 / 备用地点必须存在；路线 `toPlaceId` 与本站一致；`fromPlaceId` 与上一站一致；路线 day 与 item day 一致。
- 相邻 item 的间隔 ≥ 路线耗时；item 不重叠且 end > start；校验器统计 actual span / transport / stay / slack，若为负则报错。
- `calculated` 路线必须有非空几何、正时长、provider query URL；`pending` 路线不得有几何。几何首尾点与地点偏差 >350m 给 warning；当前为 0 warnings。
- `hours.sourceIds` 必须在本地点 `sources` 存在；图片文件必须存在于 `public/`；来源必须为 `uri`；日期为合法 ISO date。
- dayTasks 日期必须出现在 itinerary；`overview.dates.start` 若存在必须在 itinerary 内。
- `hotels.stayWindow` 与 `overview.dates` 一致，`nights` 正确；酒店 `placeId` 必须存在且 layer=`stay`；`sourceIds` 必须存在；`areaPhoto` 文件存在且有 credit；`price.status = pending` 时不得有金额，估算 / 确认价必须有有序 min/max 与 `checkedAt`。
- `budget` 分类恰好 7 个；预计估算行必须有金额区间；待核实行不得有金额；`booked` / `actual` 只能是 `confirmed` 单一金额；`capStatus = undecided` 时 `cap = null`。
- `alternatives` 六维评分与权重存在且默认权重总和 > 0；A/B/C 的 itemIds 必须存在且属于对应 base day；非首条保留节点必须能经真实路线从上一保留节点连上；`current` 方案覆盖所有 itinerary 日；`hotelIds` 必须存在于 hotels。
- 全部通过后 shell 仍可执行 `tsc --noEmit && vite build`。

## 5. 地图实现

### 5.1 初始化与生命周期

`MapCanvas` 在 `useEffect([])` 里只初始化 Leaflet 一次：

- 容器里放 `react-leaflet` 不使用的普通 `div`；使用 `L.map(host, { zoomControl:false, attributionControl:false, minZoom:10, maxZoom:18, zoomSnap:0.25, zoomDelta:0.5 })`。
- 自定义 zoom / attribution 控件：zoom bottomright，attribution bottomright；缩放按钮与 attribution 用 CSS 与 tokens 样式保持纸面视觉。
- `ResizeObserver` → `map.invalidateSize()`；这样面板拖拽、侧栏折叠、全屏、手机地图页切换时地图尺寸正确。
- 组件卸载时 `map.remove()`，清理 resize observer、tile、图层与事件监听。

### 5.2 底图与降级

- 底图当前 URL：`https://tile.openstreetmap.org/{z}/{x}/{y}.png`，最大 zoom 19。无 Key。
- 主题切换只换本地 filter（`src/styles/map.css`）。浅色 / 深色的滤镜值都在 CSS 中，不改变数据。
- `tileerror` 达 3 次 → 显示 `底图暂时加载受限。地点地址、行程时间与高德 / Google Maps 导航链接仍然可用。` 地点与时间轴不受地图瓦片影响。
- **为什么不用 CARTO**：2026-12-26 在真实浏览器里加载 `basemaps.cartocdn.com/light_all` 时出现 “API KEY REQUIRED” 水印；不出售 / 不假设免费额度，因此换成合法可用的 OSM 瓦片，并把设计视觉放在自己的 CSS 上。
- **高德 / MapTiler 等替代**：需要用户申请 Key 或付费；现在不需要。接入时应通过环境变量 / Secret 注入（不能进前端源码），并按条款配置域名白名单。当前没有假装接入了这些服务。

### 5.3 聚合与地图钉

- 数据每变化一次（day、筛选、选中状态）就清理 content layer 并重建。数据只有 14 个地点（含 3 家酒店），重建成本可忽略；选中时重建也让 `is-selected` 图标统一，不需要额外 sync 状态。
- 当天的 item 先得到 `stopIndex`；它们直接作为 marker 加到 layer（不参与 Supercluster）。其余地点装入 `Supercluster`，`radius: 48, maxZoom: 15, minPoints: 2`。
- 视图 `moveend` / `zoomend` 时按当前视口 `getClusters(bbox, zoom)` 重绘探索 marker；簇 click → `getClusterExpansionZoom` → `flyTo`。
- 编号钉 zIndexOffset 300（选中 1000），探索簇默认 0；这保证今日站点不被探索簇盖住。
- 同一日站点之间直线距离 <170m 时（例如海韵城 / 日月贝 80m），按经度排序给图标锚点加 ±13px x / ±6px y 的视觉错位，避免重叠；**lat/lng、路线几何、来源坐标不变**。这是一项纯呈现补偿。
- marker 的 title / alt 包含地点名；`keyboard: true` 支持键盘；点击 marker 回调到统一 `onSelectPlace`（与时间轴同一个状态来源）。

### 5.4 路线绘制

- 只选 `route.day === activeDate` 且 `status ∈ {calculated, confirmed}` 且有 `geometry.coordinates.length ≥ 2` 的段。
- 每段两条 `L.polyline`：底层 halo（纸色，7–8px，alpha .85） + 主层（当天颜色，4px，alpha .97，round cap / join）。草案主层 `dashArray: "1 9"`，确认后无 dash。`interactive:false` 让鼠标事件走地图。
- 地图可见路线与 `routes.json` 一一对应；页面不会插值假节点或画直线。隐藏 `geometry` 的 pending 路线不显示折线，只在时间轴显示“待核实”。
- 切换日期时，MapSurface 传入当天 routes / color / activeDay；`fitKey = activeDate|layer|fullscreen|fitNonce|…` 驱动 `fitBounds`。

### 5.5 自适应、选中与抽屉

- `fitBounds(dayPlaces)`（padding 26,92 / 26,88，maxZoom 15.5）。手动「回到当前路线范围」通过 nonce 触发。
- 选中后 `flyTo(place, max(zoom,15))`；桌面上把中心向右上偏 142px，让 marker 出现在抽屉左侧；手机把中心向下偏 120px，让 marker 在底部 sheet 上方。
- 详情抽屉 `position:absolute` 在地图 surface 内（`z-index:1100`），不是页面级路由。手机为底部 sheet，`max-height:82%`，内部滚动。
- 抽屉打开时桌面把 Leaflet zoom / attribution 向右移到抽屉左侧；手机在 z-index 上覆盖 Leaflet control，避免 control 压到照片上图。
- 打开图层筛选会关闭已打开的抽屉，避免弹层与抽屉互相遮挡。
- 图层筛选规则：`layer !== "all"` 时只显示该 layer 的 places，并**收起路线**（activeDay 传 null），避免路线连接不可见站点误导；`stay` 图层现有 3 家真实酒店候选点位。若某图层为 0 个，显示无数据空态与恢复“全部”按钮，不用占位数据填满。
- 全屏：Workbench root 加 `is-map-fullscreen`，隐藏 sidebar / main / resizer；grid 改为 1fr；`Esc` 退出。手机地图本身在全高 tab 里，不需要全屏模式。

### 5.6 路线刷新

`scripts/fetch-routes.mjs` 只针对已存在且非 pending 的线路，按 `from/to` 的 WGS84 坐标调用 FOSSGIS 路由端点；间隔 1.1s；更新几何 / 距离 / 耗时 / via / query URL 并写入 `routes.json`。刷新后必须 `npm run validate`，若时间变化需人工改 itinerary 的时间（校验器会报 buffer 不足）。CI 不运行该脚本，线上不请求路由服务。

## 6. 时间、预算与执行逻辑

`src/lib/time.ts`：

- `toMinutes` / `toClock`；`getDayStats` 从第 1 个 start 到最后 1 个 end 求 span，累加 incoming route 的 duration 和 item 时长，slack = span − transport − stay（不把路线缓冲重复算成闲时）。`estimateCost` 仅对 `cost.status === "estimate"` 计入按人 / 非按人范围，`pending` 明确不计。
- `getExecutionSnapshot(day, minutes)` 返回 `current / next / minutesUntilNext / currentEndsIn / nextStartsIn`。边界 `start <= now < end` 为 current；之后第一个 `start > now` 为 next。
- `findNearbyBackups` 以当前地点 haversine 距离 ≤1800m、不在当天站点中（且排除后续港口）排序取最多 2 个——不会推荐主计划里已经安排的站点。
- 转场缓冲 = next.start − current.end − nextRoute.durationMinutes；手机上一站显示“转场缓冲 6 分钟”。

`ExecutionPage`：

- 预览 URL：`?preview=1&at=...` → 解析 ISO 日期，`zonedClock` 转 Asia/Shanghai 的日期 / 分钟 / 时间；仅当日期在 itinerary 内才进入执行状态。
- 不带参数时每 30 秒更新 tick；只有当前上海日期在旅行日期内才使用 live 时钟；否则 `MobileTripApp` 显示“执行模式尚未开始”，不谎称实时。 
- 桌面端展示为左侧说明 + 右侧 412px 手机预览框；≤1099px 时 stage 变成全屏应用，手机截图与真实手机一致。
- **真实执行**需要到达旅行日期；当前日期 2026-12-26 早于行程，所以截图通过 preview 参数展示。

`TripStoreProvider`：

- 基础 trips 来自 `data/trips.json`；本机 overlay 存 `created`、`patches`、`archived` 三个字段于 `atlas.trips.edits.v1`。合并顺序：base + created → patch → archived。
- 本地新建的 trip slug 是 `local-<timestamp>-<random>`；无 bundle → 工作台 / 执行页显示空状态与结构化数据指引，不产生假路线。
- 新建 / 编辑 / 归档在 `HomePage` 的 Modal 表单中；校验非空标题、两个日期、end ≥ start。改动不会写回仓库。
- 收藏与今日待办：`atlas.favorites.v1.<slug>`、`atlas.daytasks.v1.<slug>.<date>`；主题：`atlas.theme.v1`。

## 7. 离线 Service Worker

`public/sw.js`：

- `install`：预缓存 scope 与 index.html；`skipWaiting`。
- `activate`：删旧 `atlas-shell-*` 缓存；`clients.claim()`。
- `fetch`：只处理同源 GET。
  - 导航请求 network-first → 成功时刷新 `index.html` 缓存；离线时回退缓存 `index.html`。
  - 资源请求 cache-first，首次成功后缓存；离线时回退。
  - 跨源（OSM 瓦片、外部链接）不拦截，避免假装有离线地图或污染缓存。
- 画面加载的 112 个字体切片按需缓存（已用到的），照片随详情加载缓存；因此是“已加载核心数据离线可查”，不是保证所有未访问地点离线可看。
- 只在 `import.meta.env.PROD` 注册（`src/main.tsx`），dev HMR 不受影响。
- 局限：部署更新时，用户在线导航会先拿到新 HTML；离线仍保留上一次成功加载的版本。若长期离线，需要清理旧缓存或上线；与服务 Worker 生命周期有关的边界在测试报告里列为未做真实真机测试。

## 8. 样式与响应式

- `tokens.css` 定义两套主题语义色；页面只引用变量。深色偏好持久化在 localStorage（`ThemeProvider`）。
- 首页与设计页在 900px 以下单列；工作台在 1099px 以下由 `useMediaQuery` 切到 `MobileTripApp`（不是 CSS 强压三栏）。手机应用内再按 390×844 设计。
- 所有自托管字体只加载使用到的 unicode range 切片，因此首屏不会下载全部 4.8MB。CSS 保留 112 个 unicode-range face，打包后 CSS ~218KB（gzip 68KB）。
- 全局 `prefers-reduced-motion` 缩短动画；坐标 / 鼠标拖拽 resizer 有关闭过渡和键盘支持。

## 9. 安全与隐私

- 没有后端、登录、Secrets、私有 API；公开数据只包含旅行偏好、公开地点、路线与公共图片。
- 高德 / Google 链接在新标签打开并带 `noopener noreferrer`；来源链接同样。
- React 默认转义文本；只有地图钉 / 图层图标用静态的 `renderToStaticMarkup` SVG 注入，不含用户 / JSON 文本。
- 不收集统计、不调用第三方脚本 / 广告 / 分析。Google Fonts 不自托管外的请求；底图 OSM 会收到瓦片请求（正常地图加载所必需）。
- 本地编辑仅存本机 localStorage，不发送。

## 10. 测试与部署

- `npm run validate`：AJV 9 schema + 语义检查；输出当前 3 天 14 地点 9 段、3 家酒店、9 个预算行、3 套方案、0 error 0 warning。
- Playwright 15 条：见 [TEST_REPORT.md](TEST_REPORT.md)。 
- `.github/workflows/deploy.yml`：Node 22（本机 Node 26）→ npm ci → validate → build → configure / upload / deploy Pages；`permissions: pages: write, id-token: write`；concurrency 保证只有一个部署。
- 构建 base 是 `./`，用 HashRouter 后资源与深链在 `/travel-planner/` 子路径可用；失败时人工检查 Actions log。
- 未在 CI 跑 Playwright（避免引入 Chrome / 运行时长）；本地用本机 Chrome。以后可在 CI 增加 `npx playwright install --with-deps chromium` 后运行。

## 11. 视觉确认后的 Phase 1 扩展（2026-12-26）

用户确认 Editorial Atlas 后新增四页与本机编辑：

- `HotelsPage`：3 家真实候选用 **横向对比表**（位置 / 面积 / 景观 / 设施 / 交通 / 夜间 / 价格状态 / 退订 / 预订状态）+ 切换详情（周边 / 建筑照片明确标注非房型实拍）+ `MapCanvas` 仅显示酒店 3 点的真实位置；点击表头酒店名切换详情，并与地图选中联动。价格与房态保持 pending，不显示假数字；万豪 / IHG 官方链接与怡景湾的携程参考链接真实可达，OTA 明确标注为非官方（官方酒店站 2026-12-26 连接超时）。酒店地理信息另存入 `places.json` 的 3 个 layer=`stay` 地点，因此工作台的「住宿」图层自然有 3 个真实 marker。
- `BudgetPage`：`summarizeBudget` 从 `budget.json` 计算预计 / 已预订 / 实际、分类分布（CSS 横向堆叠条，按区间中值归一）、7 类图例；预算上限只存本机 `atlas.budget.cap.v1.<slug>` 用于试算，不写入 `budget.json`。空 booked / actual 显示诚实空态。
- `AlternativesPage`：`resolveAlternativeDays` 把 `alternatives.json` 的 itemIds 配方解析成 ItineraryDay（每个方案第一条不继承已删前驱的 incoming 路线）；`getAlternativeMetrics` 算交通 / 有效游玩 / 自由时间（标为 08:00–22:00 窗口，不是精确预测）；6 个权重滑杆 + `useStoredState` 实时重算 weighted score 与排名；切换方案 / 日期时 MapSurface 收到只包含该方案实际使用路线与节点的 bundle；本机首选只存 localStorage 并明确不等于正式计划。
- `ChecklistPage`：10 个类别、11 项（数据来自 checklist.items），支持折叠、勾选、进度环、待办 / 全部 / 已完成筛选；勾选状态存 `atlas.checklist.v1.<slug>`，不影响仓库。
- `ItineraryEditorDialog` + `useLocalItinerary`：**只改时间**的本机覆盖层。保存前 `validateItineraryDraft` 检查每站 end>start、相邻站点 gap ≥ 路线时长、节点顺序与 ID 与 base 一致；错误时禁用保存并列出原因。有效覆盖层存 `atlas.itinerary.local.v1.<slug>`。`WorkbenchPage` 与 `ExecutionPage` 合并覆盖层后使用；base 数据更新导致覆盖层失效时自动忽略。支持下载当前行程 JSON、导入同构行程 JSON（先校验再用）、恢复仓库草案。修改顺序 / 增删节点 / 正式锁定仍未实现。

## 12. 尚未实现 / 下一步

1. 正式方案转换：目前只有“本机首选”与时间覆盖；把选定方案写入 `itinerary.json`、`routes.json` 并经用户确认锁定正式计划，是下一步。
2. 行程编辑：顺序调整、增删节点、跨天移动需要解决任意地点对的真实路线获取 / 缓存；当前只支持时间。
3. 预算：已预订 / 实际消费的录入表单、多币种汇率换算；当前数据支持多币种，UI 仅按 CNY 汇总当前预留。
4. 住宿：指定日期实时房价 / 房态、房型实拍图授权、真实预订状态更新；当前全部显式 pending / not_booked。
5. Phase 2/3：实时天气、交通更新、账户 / 云同步、多人协作、AI 调研接口、相册。

任何扩展都应复用本架构与数据不变量，不要另起一套与 JSON 脱节的假数据或假页面。
