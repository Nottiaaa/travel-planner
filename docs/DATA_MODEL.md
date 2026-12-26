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

JSON Schema 版本：draft 2020-12（`https://json-schema.org/draft/2020-12/schema`）。AJV 校验器在 `scripts/validate-data.mjs` 中同时加载 6 个 schema，并做交叉语义检查。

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

`layer` 同时决定地图筛选和默认图标：`sights`（景点 / 公园 / 博物馆）、`beaches`、`food`、`transport`、`stay`（目前空，明确显示空态）。

### 路线 `routes.segments[]`

- `fromPlaceId`, `toPlaceId`, `day`, `mode`（`walk | taxi | drive | bus | metro | rail | ferry`）、`modeLabel`
- `profile`（`foot | driving | public_transit | rail | ferry`）
- `status`: `calculated | pending | confirmed | cancelled`
- `distanceMeters`, `durationSeconds`, `durationMinutes`
- `geometry: { type: "LineString", coordinates: [[lng,lat], ...] } | null`
- `via[]`, `viaSummary`, `transfers`, `provider { name, url, attribution, profile?, queryUrl?, retrievedAt? }`, `note`

校验规则：`calculated` / `confirmed` 必须有几何 + 正时长 + query URL；`pending` 不能有几何。坐标顺序是 GeoJSON 的 `[lng, lat]`（与 `places` 的 `{lat, lng}` 不同，容易写错，务必检查）。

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
2. 建 `data/trips/<slug>/` 五个 JSON；没有足够事实时宁可先写少量真实内容、把 `status` 保持 `draft`，不要编造。
3. 在浏览器直接新建的旅行只是本地摘要，没有 `data/trips/<slug>/` 目录；要成为共享的完整项目，按上面步骤建立 JSON 并提交。
4. 运行 validate / build / e2e / screenshots。

## 校验器还检查什么

- 本地图片存在且路径不越界；图片带 credit；坐标 CRS；schema 的 enum / URI / date / 形状。
- `hours.sourceIds` 必须存在于地点 `sources`。
- 引用的地点、备用地点、路线存在；日期一致；上一站与下一站连续；路线段只使用一次；缓冲 ≥ OSRM 耗时。
- 每天 non-negative slack；dayTasks 的日期存在；`overview.dates.start` 存在。
- 计算汇总：3 天、11 地点、9 路线、现场停留 12h、交通 101min、餐饮预留 ¥380–540（2 人），pending 费用排除。

## 不要做的事

- 不把 `dist/` 当数据源编辑；不修改 `public/images/` 中照片却不更新版权。
- 不把 `geometry` 手改成直线；不把 `pending` 路线加 `geometry`；不以“示意”为由画线。
- 不把 `budget.cap` 设为猜测值；不把 `datesStatus` 改成 `confirmed` 直到用户确认。
- 不把本地新建的 trip 摘要当作已有结构化数据；不生成空壳 hotel/budget 假文件。
- 不提交 `node_modules`、`.env`、密钥、截图 trace、预订凭证或私人资料。
