# 视觉确认截图

全部由真实浏览器（Playwright + 本机 Google Chrome）在 **2026-12-26** 渲染，截图内是网站实际 UI，不是设计稿或合成图。

| 文件 | 视口 / 说明 |
| --- | --- |
| `home-desktop.png` | 1440×1000 · 旅行项目首页首屏 |
| `home-desktop-full.png` | 1440×2215 · 整页（待决策 / 旅行档案 / 提醒 / 页脚） |
| `workbench-desktop.png` | 1440×1000 · 地图与每日行程工作台；真实 OSM 瓦片与 FOSSGIS 路线 |
| `workbench-place-detail.png` | 1440×1000 · 点选时间轴后，地图飞到地点并打开详情抽屉 |
| `execution-mobile.png` | 390×844 @2x（780×1688）· 手机端执行页，演示时钟 2026-12-31 17:20 |
| `execution-mobile-map.png` | 390×844 @2x · 手机全屏地图页 |
| `execution-mobile-itinerary.png` | 390×844 @2x · 手机每日行程页 |
| `home-mobile.png` | 390×844 @2x · 手机首页首屏 |
| `design-system-desktop.png` | 1440×1000 · Design System 实页首屏 |
| `design-system-desktop-full.png` | 1440×2836 · 完整 Design System 实页 |

## 截图条件

- 主题：浅色（`atlas.theme.v1 = light`），独立干净浏览器上下文；没有本地新建旅行、没有已勾选待办。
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

## 本轮等待你确认的问题

1. 首页的“杂志封面”张力是否合适？是否想把中文主标题、英文衬线或摄影比例再调整？
2. 工作台的三栏比例、字号密度、地图低饱和滤镜与点线草案路线，是否符合你想要的高级感？
3. 手机执行页的深绿照片卡 + 下一站卡片，是否是你愿意每天旅行时打开的界面？
4. 确认之后，再继续住宿、预算、候选方案、完整清单与行程编辑。若视觉方向要调，请直接指出页面与位置。
