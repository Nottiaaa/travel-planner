# 数据模型与更新指南

更新：2026-12-26

## 文件

| 文件 | 作用 | Schema |
| --- | --- | --- |
| `data/trips.json` | 首页索引；摘要字段与 `/data/trips/<slug>/overview.json` 保持一致 | `schemas/trips.schema.json` |
| `data/trips/<slug>/overview.json` | 旅行目的、核心体验、要求、来源地、目的地候选、日期状态、预算状态、进度、待决策、风险 | `schemas/overview.schema.json` |
| `data/trips/<slug>/places.json` | 地点 + 来源 + 图片版权 + 事实状态 | `schemas/places.schema.json` |
| `data/trips/<slug>/routes.json` | 真实路线几何、方式、距离、耗时、provider、说明 | `schemas/routes.schema.json` |
| `data/trips/<slug>/itinerary.json` | 每日主题与节点、时间、费用、预约、备用 | `schemas/itinerary.schema.json` |
| `data/trips/<slug>/checklist.json` | 行前 items 与执行日 dayTasks | `schemas/checklist.schema.json` |
| `data/trips/<slug>/hotels.json` | 3 个住宿候选：真实 placeId、房型 / 景观 / 设施 / 交通 / 价格 / 退订 / 预订状态 / 来源 / areaPhoto | `schemas/hotels.schema.json` |
| `data/trips/<slug>/budget.json` | 7 类、9 行的预算；`kind: planned | booked | actual`；`cap` `null` 表示未定 | `schemas/budget.schema.json` |
| `data/trips/<slug>/alternatives.json` | A/B/C 的日配方 itemIds、6 维 1–10 初评、默认权重、优缺点 / 风险 / pending | `schemas/alternatives.schema.json` |

JSON Schema 版本：draft 2020-12（`https://json-schema.org/draft/2020-12/schema`）。AJV 校验器在 `scripts/validate-data.mjs` 中同时加载 9 个 schema，并做交叉语义检查。新增的 3 家酒店同时也是 `places.json` 中 `layer: "stay"` 的地点（因此地点总数为 14，其中 11 个行程地点、3 个住宿候选）。

## 关键字段

### 行程节点 `itinerary.days[].items[]`

```json
{
  "id": "d1-xianglu",
  "placeId": "xianglu-bay",
  "start": "17:05",
  "end": "17:45",
  "title": "香炉湾沙滩 · 日落前到海边",
  "activity": "沿沙滩慢走，等光线变暖。只走一段，不用把整片海滩走完。",
  "cost": { "text": "免费", "status": "free", "amountMin": 0, "amountMax": 0, "currency": "CNY" },
  "bookingStatus": "not_required",
  "bookingLabel": "无需预订",
  "flexibility": "flexible",
  "incomingRouteId": "d1-lovers-xianglu",
  "backup": "若风大或下雨，改到海韵城室内，把日落留给下一次。",
  "backupPlaceId": "haiyun-city"
}
```

- `incomingRouteId`：用于画路线和计算缓冲。第一天第一站为 `null`；之后必须匹配上一站与本站；不是首站时不能为 `null`。
- `bookingStatus`：`not_required` / `pending` / `reserved` / `confirmed`。没有用户确认就使用 `pending`。
- `cost.status`：`free` / `estimate` / `pending`。`estimate` 必须给 `amountMin`、`amountMax`、`currency`，按人计价时 `perPerson: true`；`pending` 不计入合计。
- `flexibility`：`fixed` / `flexible`；偏好不等于硬约束。

### 地点 `places[].`

- `id`、`name`、`layer`（`sights | beaches | food | transport | stay`）、`category`
- `coordinates: { lat, lng, crs: "WGS84" }`
- `address`, `addressStatus`, `why`, `watchouts[]`
- `hours: { text, status, verifiedAt, note?, sourceIds[] }`
- `cost: { text, status, amountMin?, amountMax?, currency, perPerson?, note? }`
- `suggestedStayMinutes`, `bookingRequired`, `tags[]`, `favoriteDefault?`
- `photo: { src, alt, credit: { author, license, licenseUrl, sourceUrl } } | null`
- `sources: [{ id, title, publisher, type, url, accessedAt, publishedAt? }]`
- `lastVerifiedAt`

`layer` 同时决定地图筛选和默认图标：`sights`（景点 / 公园 / 博物馆）、`beaches`、`food`、`transport`、`stay`（3 家候选酒店；无候选时显示空态而非虚构酒店）。

### 路线 `routes.segments[]`

- `fromPlaceId`, `toPlaceId`, `day`, `mode`（`walk | taxi | drive | bus | metro | rail | ferry`）、`modeLabel`
- `profile`（`foot | driving | public_transit | rail | ferry`）
- `status`: `calculated | pending | confirmed | cancelled`
- `distanceMeters`, `durationSeconds`, `durationMinutes`
- `geometry: { type: "LineString", coordinates: [[lng,lat], ...] } | null`
- `via[]`, `viaSummary`, `transfers`, `provider { name, url, attribution, profile?, queryUrl?, retrievedAt? }`, `note`

校验规则：`calculated` / `confirmed` 必须有几何 + 正时长 + query URL；`pending` 不能有几何。坐标顺序是 GeoJSON 的 `[lng, lat]`（与 `places` 的 `{lat, lng}` 不同，容易写错，务必检查）。

## Phase 1 扩展数据（2026-12-26）

### 酒店候选 `hotels.hotels[]`

- `placeId` 必须存在于 `places.json` 且 `layer: "stay"`；`areaPhoto` 只能是已注明“非酒店 / 房型实拍”的周边 / 建筑照片，必须有 `label` 与 `credit`。若没有可用照片，字段可为 `null`。
- `price` 当前全部 `status: "pending"`、`min/max: null`、`checkedAt: null`；检查指定日期价格之前不要填任何数字。`reservationStatus` 当前全部 `not_booked`。
- `roomInfo / view / facilities` 必须带 `status` 与 `sourceIds`；`transit / nightlife` 也必须带 `status`。`sources` 中要有对应来源，`accessedAt` 是核实日期。3 家酒店当前分别有 3 个来源（官方、OSM、二手）。
- `stayWindow` 是 proposed 的 2 晚（2026-12-31 → 2027-01-02）；若改日期，必须同时改 `overview.dates` 与 `hotels.stayWindow`，并重新核价。

### 预算 `budget.json`

- 7 个 `categories` 固定（transport / stay / food / tickets / entertainment / shopping / other）。`lines[]` 的 `kind` 分 `planned` / `booked` / `actual`，`status` 为 `estimate` / `pending` / `confirmed`。
- 只有 `planned` + `estimate` 的区间进入预计合计；`planned` + `pending` 的 `amountMin/amountMax` 必须是 `null`，不计入合计。`booked`/`actual` 只有在真实有凭证时才能填，必须是 `confirmed` 单一金额；当前两类为空。
- 当前预计合计 ¥1,830–¥2,990（交通 ¥450–650、住宿 ¥1000–1800、餐饮 ¥380–540），4 个 pending 行（索道 / 活动 / 购物 / 其他）未计。`cap: null`, `capStatus: "undecided"`。
- 页面里设置的上限只写 localStorage `atlas.budget.cap.v1.<slug>`，不会写回 `budget.json`。

### 候选方案 `alternatives.json`

- 方案用 `days[].itemIds` 复用 `itinerary.json` 的 item，不复制、不另编节点。界面 `resolveAlternativeDays` 解析时，把每天第一条的 `incomingRouteId` 变为 `null`（不能沿用来自被删节点的路线），其余 item 仍用 base 的 incoming route。
- 校验器检查：item 存在、属于对应日期、顺序保留、非第一条能通过真实路线从上一保留节点连上；`current` 只能一套（目前 A），且必须覆盖所有日期。B/C 的交通 / 有效游玩由 helper 从实际保留的 items 与 routes 算出。
- 评分 `scores` 是 AI 初评（scenery / lodging / transit / night / value / reliability），不是客观测量；`defaultWeights` 30/20/15/10/15/10，界面权重存在本机并归一（总和可为任意 >0）。`getAlternativeMetrics` 的自由时间是 08:00–22:00 窗口 − 已排活动 − 已计算交通；口径保留在 `freeTimeDefinition`，界面用指标 `title` 提示。
- 当前不支持把候选方案直接写为正式 plan；「本机首选」仅写 localStorage。

### 本机覆盖层（不属于仓库数据）

| localStorage key | 内容 |
| --- | --- |
| `atlas.itinerary.local.v1.<slug>` | 本机行程时间覆盖层：完整 days 数组；`validateItineraryDraft` 检查后才会被使用，否则忽略并回落仓库草案。工作台与执行页会合并；其他模块只读仓库基础数据。 |
| `atlas.budget.cap.v1.<slug>` | 本机预算上限试算值 |
| `atlas.alt.weights.v1.<slug>` | 6 维权重 |
| `atlas.alt.preferred.v1.<slug>` | 本机首选方案 id（不是正式确认） |
| `atlas.checklist.v1.<slug>` | 行前清单已完成 id 数组 |
| `atlas.favorites.v1.<slug>` / `atlas.daytasks.v1.<slug>.<date>` / `atlas.theme.v1` | 收藏、执行日待办、主题（原有） |

## 状态字典

| 字段 | 取值 | 中文展示 |
| --- | --- | --- |
| 事实 | `verified` / `secondary` / `pending` | 官方来源 / 二手参考 / 待核实 |
| 费用 | `free` / `estimate` / `pending` | 免费 / 估算 / 待核实 |
| 方案 | `draft` / `confirmed` / `archived` | 草案 / 确认 / 归档 |
| 日期 / 目的地 | `proposed` / `confirmed` / `undecided` | 拟定 / 已确认 / 待定 |
| 预约 | `not_required` / `pending` / `reserved` / `confirmed` | 无需预订 / 待确认 / 已预订 / 已确认 |
| 路线 | `calculated` / `pending` / `confirmed` / `cancelled` | 已计算 / 待核实 / 已确认 / 取消 |
| 旅行状态 | `idea` / `planning` / `ready` / `traveling` / `completed` / `archived` | 构思中 / 规划中 / 待出发 / 旅行中 / 已结束 / 已归档 |

不要把 `secondary` 叫作“已核实”，也不要为了显示绿色把 `pending` 改成 `verified`。验证通过不代表内容真实；来源仍要自己判断。

## 常用更新流程

```bash
# 1. 修改对应 JSON；保持具体日期、来源与状态字段
# 2. 校验
npm run validate
# 3. 如涉及界面：构建并测试
npm run build
npm run test:e2e
# 4. 提交 + 推送到 main；GitHub Actions 自动部署
git add data/trips/<slug>/...
git commit -m "data(<slug>): ..."
git push
```

如果只改行程文字 / 时间，`routes.json` 可不改，但必须通过时间缓冲校验。若改了某段路线（`npm run routes:fetch`），必须查看 `itinerary` 里后续时间是否仍然成立。若改动 `data/trips.json`，请同时核对首页数量、slug 和 cover 路径。

### 新增旅行

1. 在 `data/trips.json` 添加摘要（`id`, `slug`, 标题、目的地、日期、cover 等）。
2. 建 `data/trips/<slug>/` 八个 JSON；没有足够事实时宁可先写少量真实内容、把 `status` 保持 `draft`，不要编造。新结构要求至少 1 家酒店候选，若尚未调研住宿，应先和用户确认范围或调整 schema，不要编酒店来过关。
3. 在浏览器直接新建的旅行只是本地摘要，没有 `data/trips/<slug>/` 目录；要成为共享的完整项目，按上面步骤建立 JSON 并提交。
4. 运行 validate / build / e2e / screenshots。

## 校验器还检查什么

- 本地图片存在且路径不越界；图片带 credit；坐标 CRS；schema 的 enum / URI / date / 形状。
- `hours.sourceIds` 必须存在于地点 `sources`。
- 引用的地点、备用地点、路线存在；日期一致；上一站与下一站连续；路线段只使用一次；缓冲 ≥ OSRM 耗时。
- 每天 non-negative slack；dayTasks 的日期存在；`overview.dates.start` 存在。
- 计算汇总：3 天、14 地点（11 行程 + 3 酒店）、9 路线、现场停留 12h、交通 101min、餐饮预留 ¥380–540（2 人）；另有 3 家酒店、9 个预算行（预计 ¥1,830–¥2,990，其中 4 个 pending 排除）、3 套方案、11 项行前清单。

## 不要做的事

- 不把 `dist/` 当数据源编辑；不修改 `public/images/` 中照片却不更新版权。
- 不把 `geometry` 手改成直线；不把 `pending` 路线加 `geometry`；不以“示意”为由画线。
- 不把 `budget.cap` 设为猜测值；不把 `datesStatus` 改成 `confirmed` 直到用户确认。
- 不把本地新建的 trip 摘要当作已有结构化数据；不生成空壳 hotel/budget 假文件，也不要把 AI 初评分数写成事实。
- 不提交 `node_modules`、`.env`、密钥、截图 trace、预订凭证或私人资料。
