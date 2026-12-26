# 2027 跨年旅行 · 公开资料研究记录

研究 / 查阅日期：**2026-12-26**（Asia/Shanghai）  
范围：2027 跨年珠海草案 A 的地点、坐标、照片、路线、开放信息与未核实项。  
本文件是研究日志，不是预订确认单。出发前必须再次向官方渠道核实。

## 1. 已知的用户需求

- 两人，情侣；分别从 **广州** 与 **珠海 · 唐家湾** 出发。
- 希望舒适地度过跨年夜；喜欢海景、沙滩、自然；夜间要有灯光、餐饮和娱乐；住宿不要偏僻，舒适且价格合理。
- 后续计划赴香港；尽量减少折返和不必要换乘。
- **具体日期、预算上限、酒店和正式路线尚未确认。**
- 结论：本阶段只形成“珠海 · 3 天 2 夜”的 **草案 A**；日期与目的地仍为 `proposed`，预算 `cap = null`，酒店未筛选，跨年活动未核实。

## 2. 地点与坐标（WGS84）

坐标主要来自 OpenStreetMap Nominatim / Overpass（2026-12-26 查询），地址与来源逐项写入 `places.json`。

| 地点 | 纬度, 经度（WGS84） | 类别 | 核实到的关键信息 |
| --- | --- | --- | --- |
| 珠海站 | 22.2180959, 113.5439406 | 交通 / 铁路 | 地址：香洲区拱北街道昌盛路 5 号（珠海市政府公示文件）；具体班次未查 |
| 爱情邮局 · 灯塔 | 22.2601318, 113.5870210 | 景点 / 地标 | 灯塔位于海滨泳场旁；旅行平台约 09:00–22:00，出发前复核；外观免费 |
| 香炉湾沙滩 | 22.2682749, 113.5792899 | 沙滩 | OSM 海滩；公共开放；沙滩管理 / 夜间照明未查官方公告 |
| 珠海渔女 | 22.2650277, 113.5830398 | 景点 / 地标 | 公共雕塑；本地指南显示全天开放；免费 |
| 海韵城 · 华发新天地 | 22.2857802, 113.5850484 | 餐饮 / 商场 | 渔湾路 29 号；旅行平台参考 10:30–22:00；具体餐厅未定 |
| 日月贝 · 珠海大剧院 | 22.2858906, 113.5842512 | 景点 / 建筑 | 地址：香洲区渔湾路 129 号（珠海市文化广电旅游体育局 2025-07-19 公示）；剧院外岸线全天，内部 / 演出以官方为准 |
| 野狸岛 | 22.2833719, 113.5848457 | 景点 / 海岛 | OSM 海岛；开放时间只按待核实处理，免费 |
| 景山公园 · 索道 | 22.268054, 113.5742785 | 景点 / 公园 | 索道：周一 09:00–18:30、周二至周日 09:00–20:00（官方公众号通知，2026-08-31 起）；票价未核实 |
| 珠海博物馆 | 22.2960255, 113.5716702 | 景点 / 博物馆 | 官网：周二至周日 09:00–17:00，16:30 停止入馆；周一闭馆（法定节假日除外）；海虹路 88 号；个人免预约入馆 |
| 海滨公园 | 22.2620583, 113.5801167 | 景点 / 公园 | OSM 公园；开放时间待核实；免费 |
| 九洲港 | 22.2429944, 113.5862350 | 交通 / 港口 | 后续赴港候选；船班 / 票价 / 口岸均未核实，不在本次 3 天草案内 |

> 说明：OSM 的坐标只表示地点位置，不代表对营业时间或门票的背书。`hours.status = pending/secondary` 的地点没有被写成“已核实”。

### 已使用的资料入口

- 珠海市文化广电旅游体育局《受市文化广电旅游体育行业监管的演出场馆都有哪些？》(2025-07-19)：<https://wgltj.zhuhai.gov.cn/gzhd/ywzsk/lyl/content/post_3817581.html>（日月贝地址）
- 珠海市人民政府办公室《广珠城际珠海站配套设施提升改造项目—社会稳定风险评估征询意见公示》：<https://www.zhuhai.gov.cn/zw/wgk/jcgk/jcygk/content/post_3833762.html>（珠海站地址）
- 珠海博物馆《关于调整珠海博物馆开放时间的公告》：<https://www.zhmuseum.org.cn/home/xinxigonggaoInfo?id=79>
- 珠海博物馆 2026-04-03 展讯（含 2026 年开放时间与地址）：<https://www.zhmuseum.org.cn/home/xinxixinwenInfo?id=938>
- 景山索道公众号《珠海景山索道营业时间调整通知》(2026-08-30)：<https://mp.weixin.qq.com/s/xrZkjVasTQYfPrp9EWJ9lg>
- 珠海本地宝《2026春节珠海热门景区公园游玩攻略汇总》：<https://m.zh.bendibao.com/xiuxian/91016.shtm>（二手，用于渔女 / 日月贝的公开信息；2026-12-26 访问返回 202，由搜索摘要核对）
- Trip.com 城市指南：海韵城 <https://tw.trip.com/moments/poi-haiyuncheng-61928825>；爱情邮局 / 灯塔 <https://tw.trip.com/moments/detail/zhuhai-27-143027809/>（二手，营业时间可能变化）
- 永安旅游《景山公园》地址参考：<https://www.wingontravel.com/discovery/scenic-shangyou-20944/list/scenic-lianping-21550/scenic-zhuhai-31/scenic-jingshan-park-10539221>（二手）
- OSM 坐标：逐个地点的 `sources` 中保留了 OSM 查询定位链接；道路 / 自然数据来自 OpenStreetMap contributors（ODbL）

研究过程中发现旧的文旅局页面（`post_3815700.html`）返回 404，所以没有把它留在数据里；使用的是可打开的 `post_3817581.html`。

## 3. 路线（真实路网几何）

路线由 **FOSSGIS OSRM** 计算（`routing.openstreetmap.de`：`routed-foot` 用于步行，`routed-car` 用于打车），2026-12-26 请求并保存到 `routes.json`。每条线的 `provider.queryUrl` 保存了当时的请求 URL。

| 日期 | 段 | 方式 | OSRM 距离 | OSRM 耗时 | 索引主要道路 |
| --- | --- | --- | ---: | ---: | --- |
| 12-31 | 珠海站 → 爱情邮局 · 灯塔 | 打车 / car | 8,091 m | 7 min | 昌盛路 → 情侣南路 → 情侣中路 |
| 12-31 | 爱情邮局 → 香炉湾沙滩 | 步行 / foot | 2,580 m | 34 min | OSRM 未返回道路名 |
| 12-31 | 香炉湾沙滩 → 珠海渔女 | 步行 / foot | 1,082 m | 14 min | OSRM 未返回道路名 |
| 12-31 | 珠海渔女 → 海韵城 | 打车 / car | 3,905 m | 5 min | 情侶中路 → 新月路 → 渔湾路 |
| 12-31 | 海韵城 → 日月贝 | 步行 / foot | 405 m | 5 min | 渔湾路 |
| 01-01 | 景山公园 → 海韵城 | 打车 / car | 5,759 m | 8 min | 海滨北路 → 海滨南路 → 凤凰南路 |
| 01-01 | 海韵城 → 珠海博物馆 | 打车 / car | 4,380 m | 10 min | 渔湾路 → 新月路 → 情侶中路 |
| 01-01 | 珠海博物馆 → 海滨公园 | 打车 / car | 4,365 m | 4 min | 情侶中路 |
| 01-02 | 野狸岛 → 珠海站 | 打车 / car | 12,158 m | 14 min | 渔湾路 → 新月路 → 情侶中路 |

注意事项：

- 这些是特定日期的路网计算结果，**不是实时导航、不是实测步行、不是公交 / 地铁时刻**。不含拥堵、等车、排队、找入口与红绿灯等待。出发前请用实时导航复核。
- 因为单行、步行道连接和 OSM 数据，现实路径可能绕行（例如珠海站 → 爱情邮局的 8.1km 打车线、景山 → 海韵城 5.8km）；我们保留服务返回的真实几何，没有为了好看改成直线或更短的人工路径。
- 行程中为每段预留的 gap 均 ≥ OSRM 耗时；校验器当前 0 errors / 0 warnings。例如 17:45 结束香炉湾 → 18:05 珠海渔女，步行 14 分钟，缓冲 6 分钟。
- **未绘制的交通**：广州南 / 唐家湾 → 珠海站的城际列车时刻与票价；九洲港 / 港珠澳大桥赴港的船班 / 口岸；市内公交 / 地铁（珠海当前没有地铁，跨市铁路另计）。这些没有真实路线数据，不画线、不写具体班次。

## 4. 估算与“未知”的边界

- `budget.cap = null`，预算尚未设定。`overview.budget.status = "undecided"`。
- 唯一进入合计的金额是餐饮预留：DAY 01 晚餐按 ¥120–160 / 人估算、DAY 02 午餐 ¥70–110 / 人估算（2 人，共 **¥380–540**），均明确标 `estimate`，不是任何餐厅报价。
- 景山索道票价 `pending`，未计入；高铁 / 城际票、住宿、市内打车（按实际打表）、跨年活动、赴港交通均未计入。
- 没有把任何酒店价格、余房、房型、促销、跨年套餐、烟花、倒计时、演出、餐厅活动写进数据或界面。
- 免费项（沙滩、渔女、日月贝外观、野狸岛、博物馆、海滨公园）有来源或 OSM；开放时间仍按 `verified` / `secondary` / `pending` 分级。

## 5. 图片与许可

所有照片均来自 Wikimedia Commons，真实地点照片，文件已下载到 `public/images/`（最大宽度 1600，WebP）。许可全文 / 链接见详情与 [ATTRIBUTIONS.md](ATTRIBUTIONS.md)。照片仅作为对应地点实景；封面为日月贝夜景。

| 使用位置 | 文件 | 作者 | 许可 | 来源 |
| --- | --- | --- | --- | --- |
| 首页封面 / 旅行卡片 | `images/cover-new-year.webp` | Jayden Chao | CC BY-SA 4.0 | [日落下的日月貝 (2026).jpg](https://commons.wikimedia.org/wiki/File:%E6%97%A5%E8%90%BD%E4%B8%8B%E7%9A%84%E6%97%A5%E6%9C%88%E8%B2%9D_(2026).jpg) |
| 爱情邮局 · 灯塔 | `images/places/lovers-post.webp` | 黄/杰 | CC BY-SA 3.0 | [灯塔 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E7%81%AF%E5%A1%94_-_panoramio.jpg) |
| 香炉湾沙滩 | `images/places/xianglu-bay.webp` | 瑞丽江的河水 | CC BY-SA 4.0 | [珠海香炉湾沙滩 - 2026-05-10 01.jpg](https://commons.wikimedia.org/wiki/File:%E7%8F%A0%E6%B5%B7%E9%A6%99%E7%82%89%E6%B9%BE%E6%B2%99%E6%BB%A9_-_2026-05-10_01.jpg) |
| 珠海渔女 | `images/places/fisher-girl.webp` | 瑞丽江的河水 | CC BY-SA 4.0 | [珠海渔女 - 2026-05-10 01.jpg](https://commons.wikimedia.org/wiki/File:%E7%8F%A0%E6%B5%B7%E6%B8%94%E5%A5%B3_-_2026-05-10_01.jpg) |
| 海韵城 | `images/places/haiyun-city.webp` | 茅野ふたば | CC BY-SA 4.0 | [Xiangzhou (August 25, 2025) (18).jpg](https://commons.wikimedia.org/wiki/File:Xiangzhou_(August_25,_2025)_(18).jpg) |
| 日月贝 | `images/places/sun-moon-shell.webp` | Daniel Lu (User:dllu) | CC BY-SA 4.0 | [Deyuefang and Zhuhai Grand Theatre Yeli Island Zhuhai 2026 dllu.jpg](https://commons.wikimedia.org/wiki/File:Deyuefang_and_Zhuhai_Grand_Theatre_Yeli_Island_Zhuhai_2026_dllu.jpg) |
| 野狸岛 | `images/places/yeli-island.webp` | User:Vmenkov | CC BY-SA 3.0 | [Zhuhai-seen-from-Yeli-0725.jpg](https://commons.wikimedia.org/wiki/File:Zhuhai-seen-from-Yeli-0725.jpg) |
| 景山公园 | `images/places/jingshan-park.webp` | lwha88 | CC BY-SA 3.0 | [石景山公园 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:%E7%9F%B3%E6%99%AF%E5%B1%B1%E5%85%AC%E5%9B%AD_-_panoramio.jpg) |
| 珠海博物馆 | `images/places/zhuhai-museum.webp` | 钉钉 | CC BY-SA 4.0 | [珠海博物馆.jpg](https://commons.wikimedia.org/wiki/File:%E7%8F%A0%E6%B5%B7%E5%8D%9A%E7%89%A9%E9%A6%86.jpg) |
| 海滨公园 | `images/places/haibin-park.webp` | Popolon | CC BY-SA 3.0 | [Zhuhai-海滨公园.jpg](https://commons.wikimedia.org/wiki/File:Zhuhai-%E6%B5%B7%E6%BB%A8%E5%85%AC%E5%9B%AD.jpg) |

未用图片：`images/places/xianglu-bay-aerial.webp`（Shasha Zhuhai, CC BY-SA 4.0）与 `images/places/lovers-road.webp`（TWMEAU rOEPPOUL, CC0）保留备用，均在 `ATTRIBUTIONS.md` 中列出。珠海站 / 九洲港没有查到可用真实照片 → `photo: null`，界面明确“实景照片待补”，没有用其他照片冒充。

## 6. 仍未核实、需要确认清单

**需要用户决策**

- [ ] 目的地是否就定珠海，还是还要与其他海滨城市比较？
- [ ] 日期是否 2026.12.31–2027.01.02（3 天 2 夜）？
- [ ] 预算上限与住宿片区 / 档位？目前仅建议吉大—香洲片区，不等于已选酒店。
- [ ] 跨年夜的形式：海边夜景、演出、倒数或安静晚餐？

**需要 AI 下一步调研（用户确认方向后）**

- [ ] 广州南 / 唐家湾到珠海站的真实可订车次、票价与到达时间（12306 官方）。
- [ ] 跨年夜珠海的官方活动 / 灯光秀 / 烟花 / 演出；唯一采信官方渠道，未确认就不写时间轴。
- [ ] 酒店候选、指定日期价格、退订政策、真实位置与周边夜间服务；目前没有酒店数据。
- [ ] 景山索道票价、当日是否检修运营；香炉湾沙滩、野狸岛、海滨公园的官方开放 / 照明公告。
- [ ] 跨年夜餐饮是否需预约 / 是否加价 / 具体店名；目前只写“海韵城，店待定”。
- [ ] 如后续赴港：签注要求、口岸 / 船班、港珠澳大桥金色巴士 / 九洲港班次（以官方为准）。
- [ ] 实时天气、海风、日落时间（临行查看）。

**明确未查到，因此保持 pending / 不写**

- 具体跨年活动与倒计时地点；酒店报价与房态；铁路班次票价；公交 / 地铁线路几何；九洲港船班；任何演出信息。

## 7. 设计研究来源

见 [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) 第 2 节：Wanderlog（Screenrove）、Waymark（Sleek）、Tripsy（ScreensDesign）、Ronas IT（Dribbble 搜索 + Layers.to 索引）、Buddy Travel Planner（Behance 原页 403，未能直接提取）。设计研究只提炼原则，不复制界面或素材。
