# 视觉确认截图 · Phase 1 扩展

全部由真实浏览器（Playwright + 本机 Google Chrome）在 **2026-12-26** 渲染，截图内是网站实际 UI，不是设计稿或合成图。

2026-12-26 晚按用户“没必要的解释性文字”的反馈做了两轮精简并重拍：四个模块页、手机端，以及首页、工作台、执行页的旁白式说明与重复按钮已删减；来源 / 待核实状态与数据不变。

| 文件 | 视口 / 说明 |
| --- | --- |
| `home-desktop.png` | 1440×1000 · 旅行项目首页首屏 |
| `home-desktop-full.png` | 1440×2215 · 整页（待决策 / 旅行档案 / 提醒 / 页脚） |
| `workbench-desktop.png` | 1440×1000 · 地图与每日行程工作台；真实 OSM 瓦片与 FOSSGIS 路线 |
| `workbench-place-detail.png` | 1440×1000 · 点选时间轴后，地图飞到地点并打开详情抽屉 |
| `hotels-desktop.png` | 1440×1000 · 住宿对比页上方：3 家候选横向矩阵，价格 / 房态明示未核实 |
| `hotels-detail.png` | 1440×1000 · 酒店详情（周边 / 建筑照片明确标注）+ 真实位置地图，选中万豪 |
| `budget-desktop.png` | 1440×1000 · 预算页：摘要、7 类分布、预算行入口；默认预算上限未确认 |
| `alternatives-desktop.png` | 1440×1000 · 候选方案页：权重滑杆 + 三张方案卡 + 实时排名 |
| `alternatives-detail.png` | 1440×1000 · 方案 A 的 DAY 01 完整路线 + 真实地图（6 站 / 5 条路线） |
| `checklist-desktop.png` | 1440×1000 · 10 类 / 11 项行前清单、进度与筛选 |
| `execution-mobile.png` | 390×844 @2x（780×1688）· 手机端执行页，演示时钟 2026-12-31 17:20 |
| `execution-mobile-map.png` | 390×844 @2x · 手机全屏地图页 |
| `execution-mobile-itinerary.png` | 390×844 @2x · 手机每日行程页 |
| `home-mobile.png` | 390×844 @2x · 手机首页首屏 |
| `design-system-desktop.png` | 1440×1000 · Design System 实页首屏 |
| `design-system-desktop-full.png` | 1440×2836 · 完整 Design System 实页 |

## 截图条件

- 主题：浅色（`atlas.theme.v1 = light`），独立干净浏览器上下文；没有本地新建旅行、没有已勾选待办。
- 新模块截图使用默认状态：预算上限未确认（未填本机试算）、权重为默认值、本机首选为空、本机时间覆盖层为空；住宿默认选中万豪。没有以修改状态冒充初始状态。
- 日期 / 时钟：执行页使用 URL 参数  
  `?preview=1&at=2026-12-31T17:20:00%2B08:00`，演示时钟 **17:20 北京时间**。当前活动是“香炉湾沙滩 · 日落前到海边”（17:05–17:45），下一站“珠海渔女”（18:05 开始）。页面顶部和底部都写明这是演示预览，不是实时状态。
- 地图：等待 `.leaflet-tile-loaded` 的图片 `naturalWidth > 0` 后再截图；路线数据来自 `routes.json`。
- 手机：`isMobile: true, hasTouch: true, deviceScaleFactor: 2`。
- 字体：等待 `document.fonts.ready`；字体自托管。

## 复现

```bash
npm install
npm run build
npm run preview     # http://127.0.0.1:4173，另开终端，或让脚本自行启动
npm run screenshots
```

脚本：`scripts/capture-screenshots.mjs`。截图尺寸 / 名称稳定，便于与上一轮 diff。

## 确认结果与下一轮

用户在 2026-12-26 明确选择「确认视觉方向，继续扩展 Phase 1」。因此首轮首页 / 工作台 / 手机执行页 / Design System 保持原有视觉，不做重新设计；住宿、预算、候选方案、完整行前清单与本机时间编辑在同一套 Editorial Atlas 语言里补齐。截图仍保留原首轮文件，便于 diff。
