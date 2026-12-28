# Atlas · Travel Planner

个人旅行规划工具，把行程、地图、住宿、预算和行前清单放在一起。

**[打开在线旅行规划器](https://nottiaaa.github.io/travel-planner/)**

![旅行项目首页](docs/screenshots/home-desktop.png)

## 功能

- **行程规划**：按天查看地点、时间安排和路线。
- **地图**：基于 OpenStreetMap，支持地点标记、路线展示和地图联动。
- **住宿对比**：集中比较候选酒店及相关信息。
- **预算管理**：记录预计、已预订和实际支出。
- **备选方案**：比较不同路线和旅行安排。
- **行前清单**：整理出行准备事项。
- **手机执行页**：查看当前行程、下一站、导航和待办。
- **本地编辑**：调整行程时间，导入 / 导出行程 JSON。

## 本地运行

需要 Node.js 20+。

```bash
git clone https://github.com/Nottiaaa/travel-planner.git
cd travel-planner
npm install
npm run dev
```

其他命令：

```bash
npm run validate   # 检查旅行数据
npm run build      # 构建项目
npm run test:e2e   # 运行端到端测试
```

## 项目文档

- [项目架构](docs/ARCHITECTURE.md)
- [数据模型](docs/DATA_MODEL.md)
- [设计规范](docs/DESIGN_SYSTEM.md)
- [数据来源与图片许可](docs/RESEARCH.md)

## 技术栈

React · TypeScript · Vite · Leaflet · OpenStreetMap · Playwright

## 说明

- 旅行数据与界面分离，行程内容由 JSON 文件维护。
- 本地修改保存在浏览器中，不会自动同步到 GitHub 或其他设备。
- 价格、房态、交通等信息以页面实际标注为准；估算和待核实内容不代表已确认或已预订。
