<div align="center">

# ✈️ Atlas · Travel Planner

**个人旅行规划与行程管理工具**

把每日行程、地图路线、住宿比较、预算和出行清单整合在一个页面中。

**[🌍 打开在线旅行规划器 →](https://nottiaaa.github.io/travel-planner/)**

<p>
  <img src="https://img.shields.io/badge/React-18-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 18">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 6">
  <img src="https://img.shields.io/badge/Map-Leaflet-199900?style=flat-square&logo=leaflet&logoColor=white" alt="Leaflet">
  <img src="https://img.shields.io/badge/Deploy-GitHub%20Pages-222222?style=flat-square&logo=githubpages&logoColor=white" alt="GitHub Pages">
  <img src="https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 20+">
</p>

<p>
  <a href="https://github.com/Nottiaaa/travel-planner/commits/main">
    <img src="https://img.shields.io/github/last-commit/Nottiaaa/travel-planner?style=flat-square&color=8A9A83" alt="Last commit">
  </a>
</p>

</div>

![旅行项目首页](docs/screenshots/home-desktop.png)

---

## 🧭 功能

| 模块 | 内容 |
|:---|:---|
| 🗓️ **行程规划** | 按天安排地点、时间与交通路线 |
| 🗺️ **地图** | 地点标记、路线展示、地图与时间轴联动 |
| 🏨 **住宿对比** | 比较候选酒店及相关信息 |
| 💰 **预算管理** | 区分预计、已预订和实际支出 |
| 🧩 **备选方案** | 对比不同路线与旅行安排 |
| 🎒 **行前清单** | 管理出行准备事项与待办 |
| 📱 **手机执行页** | 查看当前行程、下一站、导航和待办 |
| ✏️ **本地编辑** | 调整行程时间，导入 / 导出行程 JSON |

## 🚀 本地运行

需要 Node.js 20+。

```bash
git clone https://github.com/Nottiaaa/travel-planner.git
cd travel-planner
npm install
npm run dev
```

**常用命令**

```bash
npm run validate   # 检查旅行数据
npm run build      # 构建项目
npm run test:e2e   # 运行端到端测试
```

## 📚 项目文档

| 文档 | 说明 |
|:---|:---|
| [架构说明](docs/ARCHITECTURE.md) | 项目结构与主要模块 |
| [数据模型](docs/DATA_MODEL.md) | 旅行数据的组织方式 |
| [设计规范](docs/DESIGN_SYSTEM.md) | 颜色、字体与界面规范 |
| [数据来源与图片许可](docs/RESEARCH.md) | 资料来源与使用说明 |

## 🛠️ 技术栈

**React** · **TypeScript** · **Vite** · **Leaflet** · **OpenStreetMap** · **Playwright**

## 📝 备注

旅行数据与界面分离，行程内容由 JSON 文件维护。本地修改保存在当前浏览器，不会自动同步到 GitHub 或其他设备。

价格、房态和交通等信息以页面标注为准；估算与待核实内容不代表已确认或已预订。
