# AGENTS.md · Atlas 旅行数据维护规范

本文件对以后所有 AI 助手（以及维护者）生效。你维护的是一个 **数据驱动的私人旅行决策中心**，不是一次性网页。请把“可信、可核实、可回滚”放在“让页面看起来满”之前。

## 0. 不可违反的规则

1. **不要为了填页面而虚构事实。** 不写无来源的酒店价格、房型、余房、营业时间、演出、烟花、跨年活动、车次、船班、门票、预订、签证或口岸信息。
2. **不覆盖经用户确认的正式方案。** 目的地、日期、预算上限、住宿选择、正式路线是重大决策；只在用户明确确认后改 `status` / 正式方案。未经确认只做 `draft` / `proposed` 候选或研究笔记。
3. **不擅自改网站架构。** 内容维护先改 `data/`；只有用户明确要求，才改 `src/` 框架或依赖。不要为了一个数据字段重做设计系统。
4. **公开仓库没有私密信息。** 禁止证件号、护照、签注、订单号、支付信息、私人姓名 / 联系方式、API Key、门锁密码、私密旅行记录。不要在前端写私密 Key。
5. **来源、状态、核实日期缺一不可。** 重要信息要有 `sources`（标题、发布者、URL、类型、查阅日期）；营业 / 价格 / 坐标 / 路线还需注明是官方来源、二手参考还是待核实。
6. **坐标与路线规则。** `data/` 内坐标统一 WGS84。高德链接的 GCJ-02 转换只发生在显示 / 链接生成时（`src/lib/geo.ts`）。不得用直线 / 示意线冒充真实路线；只有实际路网几何且标明来源、耗时性质的路线才画线。
7. **预算与时间不要拍脑袋。** 费用只有 `free` / `estimate` / `pending` 三种状态；任何估算写范围、依据与“不是报价”。没有预算上限时保持 `budget.cap = null`、`status = "undecided"`，不要编数字。时间必须留缓冲，不默认把每天排满。
8. **先读再改。** 动任何一个 JSON 前，读取本文件、当前 `overview.json`、`itinerary.json`、相关 `places` / `routes` / `checklist` 和 `data/trips.json`。
9. **所有改动必须可校验。** 改完运行 `npm run validate`；涉及界面的改动再运行 `npm run build` 与 `npm run test:e2e`。不要删除失败的测试来让检查变绿。
10. **当前范围。** 2026-12-26 用户已确认 Editorial Atlas 视觉方向，Phase 1 功能扩展（住宿、预算、候选方案、完整清单、本机时间编辑）已上线。不要把这些当作用户已确认的旅行决策：**房价、酒店选择、跨年活动、正式路线仍未确认**。Phase 2/3 的云同步、多人协作、AI API、实时天气 / 交通等仍未实现；不要在没有用户明确要求时自行启动。

## 1. 每次任务的工作流

严格按以下顺序工作，并在最终回复中汇报：

1. **读取当前旅行需求及规划状态**：`data/trips.json` + `data/trips/<slug>/overview.json` + 对于行程任务再读 `itinerary.json` / `places.json` / `routes.json` / `checklist.json`；涉及住宿 / 预算 / 比较时再读 `hotels.json` / `budget.json` / `alternatives.json`。看 `status`，不要把 `draft/proposed` 或 AI 初评当成已确认。
2. **明确本轮任务**：一句话写下打算改什么、不改什么；区分“用户已确认的决策”“只是调研”“只是排版”。
3. **调研并核实信息**：优先官方来源（政府、场馆官网、官方公众号、铁路 12306、官方票务）；二手资料要标 `secondary` 并写“出发前复核”。记录 URL 和查阅日期。无法核实就标 `pending`，并说明还缺什么。
4. **提出候选方案**：若涉及路线、酒店、日期等，先给 2–3 个有取舍的候选及代价；不要直接改正式方案。
5. **等待用户确认重大决策**：不要在用户未回复时把候选变成 `confirmed` / `ready`，不要擅自预订（我们也无法代替用户预订）。
6. **更新对应 JSON 文件**：只改受影响的文件；保留历史 / 来源；不手改生成物 `dist/`。必要时同步更新 `data/trips.json` 摘要与 `updatedAt`。
7. **执行数据校验**：`npm run validate`。失败必须修到 0 error。警告也要逐条解释；不要掩掉。
8. **检查地图、路线、时间、预算冲突**：确认 `placeId` / 路线端点 / 几何存在；路线 day 与 item day 一致；相邻节点之间 gap ≥ 路线耗时；地点有坐标与来源；预算数字范围与状态相符；未核实路线不画线；没有重复 ID；照片有版权信息。
9. **汇报**：列出本轮修改的文件、改了什么、验证命令与结果、仍待确认的事项和未核实项。不要把未做的事说成已完成。

## 2. 文件职责与状态语义

```text
data/trips.json                         旅行索引；首页只读这里的状态 / 进度 / 日期等摘要
data/trips/<slug>/overview.json         目的、体验、硬性 / 弹性要求、待决策、风险
data/trips/<slug>/places.json           地点、坐标（WGS84）、照片、理由、缺点、时间、费用、来源
data/trips/<slug>/routes.json           真实路线段（来自路网服务或可核实的导入轨迹）
data/trips/<slug>/itinerary.json        逐日时间轴、估算、预约状态；当前是 draft A
data/trips/<slug>/checklist.json        行前待办（items）与执行日待办（dayTasks）
data/trips/<slug>/hotels.json           候选酒店（价格 / 房态 / 实拍图缺失须明示）
data/trips/<slug>/budget.json           预计 / 已预订 / 实际三类预算行（7 个分类）
data/trips/<slug>/alternatives.json     A/B/C 候选方案、6 维评分与默认权重
schemas/*.schema.json                   9 个 JSON Schema；数据格式必须符合
scripts/validate-data.mjs               数据 + 语义检查
scripts/fetch-routes.mjs                维护时重取 FOSSGIS OSRM 几何
src/lib/geo.ts                          WGS84 → GCJ-02 仅用于高德链接
```

状态值（不要自创近义词）：

- 事实：`verified`（官方 / 一手来源）、`secondary`（二手参考）、`pending`（待核实）。
- 费用：`free`、`estimate`、`pending`。估算必须写范围、`perPerson` 与否、不是报价。
- 方案：`draft`、`confirmed`、`archived`。未被用户确认前保持 `draft`。
- 日期 / 目的地：`proposed`、`confirmed`、`undecided`。
- 预约：`not_required`、`pending`、`reserved`、`confirmed`。
- 路线：`calculated`（路网服务真实计算，静态保存）、`pending`（无几何，不绘制）、`confirmed`（用户确认过；仍需真实几何）、`cancelled`。**`pending` 不得有 `geometry`。**
- 旅行状态：`idea`（构思中）、`planning`（规划中）、`ready`（待出发）、`traveling`（旅行中）、`completed`（已结束）、`archived`（已归档）。

## 3. 数据编辑具体规则

### 地点

- 坐标必须 `crs: "WGS84"`，经度 `lng`、纬度 `lat`。不要手填模糊地址当坐标；从 OSM / 官方地图 / 可靠地理数据核实，并在 `sources` 里留 OSM 链接或来源。
- 每条地点至少 1 条 `sources`；`hours.sourceIds` 必须引用本地点 `sources` 里存在的 id。
- `photo` 用仓库内真实照片路径（`images/places/...`），必须有 `alt` 与 `credit`（作者、许可、许可 URL、来源页）；没有真实照片用 `photo: null` + `photoNote`，不要用 AI 生成图冒充实拍。
- `watchouts` 至少一条。理由写“为什么在这趟旅行里值得考虑”，不要只写景点形容词。
- 价格是具体门票 / 餐饮时：使用 `pending` 或注明来源的估算；别写“约 50 元”却没有状态。

### 路线

- 只添加来自 OSRM / 其他适用路线服务的真实几何，或经过核实的轨迹。每条路线记录 `provider`、`status`、`profile`、距离、耗时与说明。
- 当前数据来自 `https://routing.openstreetmap.de/routed-foot/...` 和 `.../routed-car/...`。这些是 FOSSGIS 的公共演示服务，没有 SLA；**不要把它们接入浏览器运行时**。`npm run routes:fetch` 只为维护者在本地刷新。
- OSRM 只给路网几何 / 时长估算，不给实时交通。文案必须保留“耗时为模型估算，不含实时路况、候车、排队”。
- 公交、地铁、铁路、轮渡：没有经过核实的路线 / 时刻数据时，不画几何，不写具体班次；`status` 保持 pending 或根本不要添加路线段。
- 修改 `durationMinutes` 后必须检查 `itinerary` 中该段 `end → next.start` 的间隔是否足够（校验器会检查）。
- 草案路线由界面绘制成点线，确认方案为实线；两种线都用同一套真实几何。

### 时间轴与费用

- `start` / `end` 用 24 小时 `HH:mm`，结束必须晚于开始，不允许重叠。
- 第一个 item 不设 incoming 路线；之后每个有地点变更的 item 用 `incomingRouteId` 指向前一段，且该段 `fromPlaceId` 必须是上一站、`toPlaceId` 是本站、`day` 一致。
- `start(next) - end(prev)` 必须 ≥ 路线 `durationMinutes`。校验器会报错；不要为了消除报错而改路线数字，应该调时间或路线。
- 每个 item 写 `bookingStatus`、`bookingLabel`、`backup`。未预订写 `pending`；不要写 `confirmed` 除非用户明确确认。
- 费用 `estimate` 才计入预留合计；`pending` 明确“未计入”。要标明 `perPerson`，界面会用 travelers.count 乘。
- 不把未核实的“跨年倒计时 / 烟花 / 演出 / 跨年套餐”写成时间轴节点；放在 `risks` 或 `reminders` 里说明待核实。

### 住宿 / 预算 / 候选方案（2026-12-26 新增）

- `hotels.json` 的每个 `placeId` 必须在地点中且 `layer: "stay"`。没有核实到指定日期房价时，`price.status = "pending"` 且 `min/max/checkedAt` 为空；不要为了凑比较而引用过期促销。`reservationStatus` 在用户确认前保持 `not_booked`。
- 酒店 / 房型实拍图若没有可用授权，不写 `areaPhoto` 冒充实拍，更不能用库存图或 AI 图；`areaPhoto` 只能标为周边环境 / 建筑照片，并在 `label` 写明“非酒店 / 房型实拍”。官方预订链接必须真实可达，标注官方 / OTA。
- `budget.json` 只有 `kind: "planned"` 且 `status: "estimate"` 的区间进入预计合计；`pending` 的金额为 `null` 且不参与合计。`booked` / `actual` 只有在有真实凭证 / 用户确认时才可写入，必须是 `confirmed` 与单一金额。`cap` 在 `capStatus: "undecided"` 时必须为 `null`。
- `alternatives.json` 的 `days[].itemIds` 必须引用真实 `itinerary.json` item；删除某天开头条目后，剩余第一条不再继承被删站点的 incoming 路线（`resolveAlternativeDays` 负责）。保留的非首条必须能由上一保留条目经真实路线连上。不得虚构评分来源：`scores` 是 AI 初评，必须保留 `scoreNote`；权重默认值之和为 100，但界面允许任意非零总和并归一。`status: "current"` 只能有一套（当前是 A）。
- "本机首选" / 权重 / 本机时间编辑都只写 `localStorage`，不等于正式方案确认；不要据此改写 `itinerary.json` 的 `status`。

### 概览与首页

- `overview.planning.percent` 是人工维护的阶段进度指标，不应虚高；与 `trips.json` 的 `progress.percent` 保持一致。当前为 25%。
- 改变 `overview.dates` / `destination` 等会连带影响首页摘要、Place / 路线日期、执行预览等；同时更新 `data/trips.json` 对应摘要。
- `decisions` 保持 `open`，除非用户明确说已决定；决定的详情、确认记录放进去，不要删历史理由。

## 4. 新增一趟旅行

1. 用户给名称、目的地、日期范围、状态；若未确认就 `proposed/undecided`。更新 `data/trips.json` 的 `trips`（id、slug、summary、cover 等；slug 小写字母数字横线）。
2. 建 `data/trips/<slug>/`，按现有文件结构创建 8 个 JSON（overview / places / routes / itinerary / checklist / hotels / budget / alternatives）；没有住宿事实时 `hotels.hotels` 的 schema `minItems` 目前要求至少 1 家，请先向用户确认或使用单独分支先改 schema —— 不要为了通过 schema 编酒店。可以先用真实候选 + `pending` 价格，但不得造假。新旅行的空壳数据应由 AI 与用户确认后再提交。
3. 先做需求 / 调研 / 候选（overview.decisions/risks），用户确认后再填正式 `itinerary`。
4. 路线先用可信路网数据生成并记录 provider，再排时间。校验。
5. 如需真实封面 / 地点照，使用有明确许可的 Wikimedia Commons 等来源，写清 credit；不要用 Google 图片。当前封面图片在 `public/images/`。
6. 跑 `npm run validate`、`npm run build`、`npm run test:e2e`；本地截图 `npm run screenshots`（如果涉及视觉）。
7. 更新本文件 / README 只会影响维护说明；不要在用户未要求时改设计架构。

## 5. 部署与本地修改

- 线上是 **GitHub Pages 静态站**（仓库 `Nottiaaa/travel-planner`，`main`）。工作流 `.github/workflows/deploy.yml` 在 push 后执行 validate → build → 上传 / 部署。
- 客户端用 HashRouter，因此 `/#/trips/2027-new-year` 深链刷新可用；assets 的相对 base 允许自定义域名。
- 不要提交 `dist/`、`node_modules/`、`.env`、Playwright 报告 / trace。
- 浏览器里的“新建 / 编辑 / 归档旅行”、收藏、待办、主题只在本机 `localStorage`，不会写回 GitHub。修改仓库 JSON 并推送才会在所有设备看到（刷新后，线上部署完成）。
- 本地新建的旅行没有结构化数据时，界面明确展示空状态，不会生成虚假行程。要让它有地图 / 行程，必须按第 4 节建数据并部署。
- 私密信息绝不进公开仓库或前端。预订凭证 / 证件 / 订单号属于私密资料，**不要放到这个站点**。

## 6. 地图 / 代码边界与验证

- 地图实现：`src/map/MapCanvas.tsx`（Leaflet + Supercluster + 真实瓦片）、`MapSurface.tsx`（图层 / 详情 / 控件）、`PlaceDetailCard.tsx`。内容数据变了不需要改这些文件。
- 底图当前是 OpenStreetMap 标准瓦片（`tile.openstreetmap.org`），浏览器端 CSS 滤镜。遵守 OSM 瓦片使用政策：不要批量抓取、不要把它当无限流量 CDN；如果日访问量提高，换有服务条款的底图 / 自有瓦片。需要 Key 时请用户申请，不要把 Key 写进源码，不要伪造“无 Key 的商用底图”。
- 坐标转换逻辑只在 `src/lib/geo.ts`：`wgs84ToGcj02`。高德链接 `coordinate=gaode`，Google Maps 用 WGS84。
- 不要在浏览器里调用 FOSSGIS / OSRM 实时请求；路线已在 `routes.json` 中保存。不要为了让页面“能动态导航”而偷偷换路线来源。
- 文案 / 数据状态：未核实必须可见（`待核实`、`二手参考`、`估算`）。不要隐藏这些状态或用纯色混淆。
- 修改后最少执行：

```bash
npm run validate
npm run build
npm run test:e2e      # 默认 Playwright 用本机 Chrome；无 Chrome 见 README
npm run screenshots   # 如改动视觉 / 数据影响截图
```

测试基线：15 条 Playwright tests 通过；1 个 trip；3 天、14 地点（11 行程地点 + 3 家住宿候选）、9 条路线、3 家酒店、9 个预算行、3 套方案、11 项行前清单；预计预留 ¥1,830–¥2,990 / 2 人（估算，4 行 pending 未计；不是报价）。本机时间编辑器只支持改时间并校验缓冲。

## 7. 最终回复模板

```text
本轮范围：
已改文件：
事实 / 来源 / 状态变化：
验证结果（validate / build / test）：
仍待确认 / 未核实：
下一步（需要用户决定什么）：
```

如果缺少关键用户决策或 API Key，明确说明阻塞点与合法替代方案；不要用猜测的数据或假页面绕过。
