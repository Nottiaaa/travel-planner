import type { Place } from "../../../src/types/travel";

export const crossBorderSlug = "2027-new-year";
export const checkedAt = "2026-12-27";
export const earlierQuoteDate = "2026-12-26";

export const travelDays = [
  { date: "2026-12-31", label: "12.31 周四", title: "珠海跨年", holiday: "跨年夜 · 内地元旦假期前一天",
    stops: [
      { id: "zhuhai-station", time: "下午", text: "广州方向到珠海站，唐家湾方向直接到吉大。" },
      { id: "dehan", time: "会合", text: "吉大办理入住，首晚酒店待定。" },
      { id: "bathing-beach", time: "傍晚", text: "沿情侣中路到海滨泳场、爱情邮局。" },
      { id: "city-living-room", time: "晚餐", text: "在城市客厅附近找晚餐，饭后回酒店跨年。" },
    ] },
  { date: "2027-01-01", label: "01.01 周五", title: "珠海 → 香港", holiday: "内地元旦假期第 1 天 · 香港公众假期",
    stops: [
      { id: "zhuhai-port", time: "上午", text: "从吉大去珠海口岸，乘金巴过桥。" },
      { id: "hong-kong-port", time: "入境", text: "在香港口岸留出排队和转车时间，再进市区。" },
      { id: "ifc", time: "午餐", text: "到中环后可在 ifc 商场吃饭。" },
      { id: "central-star-ferry", time: "下午", text: "从中环搭天星小轮到尖沙咀。" },
      { id: "harbour-city", time: "傍晚", text: "尖沙咀看维港，晚餐可看海港城的餐厅。" },
    ],
    note: "第二晚住宿待定。住梅窝要从中环 6 号码头转船，住九龙可留在市区，回珠海要预留晚间过关时间。" },
  { date: "2027-01-02", label: "01.02 周六", title: "返程", holiday: "内地元旦假期第 2 天 · 香港周六",
    stops: [
      { id: "west-kowloon", time: "广州", text: "如住香港，可从香港西九龙站搭高铁。" },
      { id: "hong-kong-port", time: "唐家湾", text: "如住香港，经香港口岸搭金巴到珠海，再转市内交通。" },
      { id: "zhuhai-station", time: "珠海出发", text: "如第二晚住珠海，广州方向到珠海站，唐家湾方向市内返程。" },
    ],
    note: "返程从第二晚酒店出发，车次与接驳时间待核对。" },
] as const;

export const holidaySources = [
  { label: "内地 1 月 1 日至 3 日放假", url: "https://chinajob.mohrss.gov.cn/c/2026-11-09/635850.shtml" },
  { label: "香港 1 月 1 日公众假期", url: "https://www.info.gov.hk/gia/general/202605/15/P2026051400304.htm" },
];

export const transportSources = [
  { label: "中环 ↔ 梅窝船班", url: "https://www.sunferry.com.hk/en/route-and-fare/timetable?route=central-to-mui-wo" },
  { label: "金巴票价", url: "https://i.hzmbus.com/info/customer/fare.html" },
  { label: "香港西九龙高铁", url: "https://www.highspeed.mtr.com.hk/res/pdf/short-haul-train-timetable-new.pdf" },
];

export const stayNights = [
  { start: "2026-12-31", end: "2027-01-01", label: "12.31 跨年夜", dates: "2026.12.31 周四入住 → 2027.01.01 周五退房" },
  { start: "2027-01-01", end: "2027-01-02", label: "01.01 元旦夜", dates: "2027.01.01 周五入住 → 01.02 周六退房" },
] as const;

export type StayNight = 0 | 1;
export interface StayQuote {
  night: StayNight;
  placeId: string;
  hotelId: number;
  name: string;
  area: string;
  room: string;
  price: number | null;
  checkedAt?: string;
  payAtHotel?: number;
  note: string;
}

export const quotes: StayQuote[] = [
  { night: 0, placeId: "dehan", hotelId: 446564, name: "珠海德翰大酒店", area: "珠海 · 吉大", room: "沐光海景大床房", price: 428, checkedAt,
    note: "黄金贵宾价，在线付，无早。31㎡、2 米床、落地窗。入住当天 14:00 前免费取消。" },
  { night: 0, placeId: "hotel-yijingwan", hotelId: 371230, name: "珠海怡景湾大酒店", area: "珠海 · 吉大", room: "180° 枕海大床房", price: 437, checkedAt,
    note: "黄金贵宾价，在线付，无早。28㎡、1.8 米床，不可取消。" },
  { night: 0, placeId: "guangdong-hotel", hotelId: 435309, name: "珠海粤海酒店", area: "珠海 · 拱北", room: "悠享海景大床房", price: 528, checkedAt,
    note: "页面显示领券在线价与到店担保价均为 ¥528，无早。24㎡、1.8 米床，12 月 28 日 18:00 前免费取消。" },
  { night: 1, placeId: "silvermine", hotelId: 1009887, name: "香港银矿湾渡假酒店", area: "香港 · 梅窝", room: "标准大床房", price: 590, checkedAt, payAtHotel: 17,
    note: "在线价含平台税费，无早，不可取消。24㎡、1.5 米床，需配合渡轮。" },
  { night: 1, placeId: "silvermine", hotelId: 1009887, name: "香港银矿湾渡假酒店", area: "香港 · 梅窝", room: "海景大床房", price: 782, checkedAt, payAtHotel: 22,
    note: "在线价含平台税费，含双早，不可取消。24㎡、1.5 米床。" },
  { night: 1, placeId: "polar-bear", hotelId: 91447083, name: "北极熊旅舍", area: "香港 · 旺角", room: "限时入住大床房", price: 591, checkedAt: earlierQuoteDate,
    note: "12.27 未读到该房型报价。快照注明 22:00 后可入住，寄存待确认。" },
  { night: 1, placeId: "dehan", hotelId: 446564, name: "珠海德翰大酒店", area: "珠海 · 吉大", room: "沐光海景大床房", price: 457, checkedAt,
    note: "黄金贵宾价，在线付，无早。入住当天 18:00 前免费取消。连住需确认能否保留原房。" },
  { night: 1, placeId: "h1-mong-kok", hotelId: 778045, name: "香港逸豪酒店", area: "香港 · 旺角", room: "轻享大床房", price: 1658, checkedAt,
    note: "含税费，无早，不可取消。15㎡、1.51 米床。" },
  { night: 1, placeId: "metropark-kowloon", hotelId: 344967, name: "香港九龙维景酒店", area: "香港 · 何文田", room: "豪华大床房", price: 1422, checkedAt,
    note: "含税费，无早，不可取消。23㎡、1.6 米床。" },
];

export function ctripUrl(quote: StayQuote) {
  const { start, end } = stayNights[quote.night];
  return `https://hotels.ctrip.com/hotels/${quote.hotelId}.html?checkin=${start}&checkout=${end}&adult=2&room=1`;
}

export function meituanUrl(keyword: string) {
  return `imeituan://www.meituan.com/search?q=${encodeURIComponent(keyword)}`;
}

export const mallDining: Record<string, { keyword: string; detail: string; url: string; label: string }> = {
  "city-living-room": {
    keyword: "珠海 楠火锅 珠海城市客厅店",
    detail: "楠火锅 · 城市客厅 3 楼",
    url: "https://static.nfnews.com/content/202504/29/c11240590.html?enterColumnId=39",
    label: "餐厅地址",
  },
  "haiyun-city": {
    keyword: "珠海 渔圣大官人 海韵城店",
    detail: "渔圣大官人 · 海韵城 A 区 3 楼",
    url: "https://www.openrice.com/zh/zhuhai/r-%E6%BC%81%E5%9C%A3%E5%A4%A7%E5%AE%98%E4%BA%BA-%E9%A6%99%E6%B4%B2-%E6%B9%98%E8%8F%9C-%E6%B9%96%E5%8D%97-r8241035",
    label: "餐厅与菜单",
  },
  ifc: {
    keyword: "香港 中环 IFC商场 美食",
    detail: "港景街 1 号 · 商场餐饮",
    url: "https://ifc.com.hk/tc/mall/shop/four-bites/",
    label: "商场官网 · 4 口",
  },
  "harbour-city": {
    keyword: "香港 尖沙咀 海港城 美食",
    detail: "广东道 · 商场餐饮",
    url: "https://www.harbourcity.com.hk/tc/shop-dine/restaurant/",
    label: "商场官网 · 餐厅目录",
  },
};

export type CrossBorderPlace = Pick<Place, "id" | "name" | "layer" | "category" | "coordinates" | "address">
  & { sources: Pick<Place["sources"][number], "url" | "accessedAt" | "type">[] };

function mapPlace(id: string, name: string, layer: Place["layer"], category: string,
  lat: number, lng: number, address: string, locationSource: string): CrossBorderPlace {
  return {
    id, name, layer, category, coordinates: { lat, lng, crs: "WGS84" }, address,
    sources: [{ type: "secondary", url: locationSource, accessedAt: checkedAt }],
  };
}

export const crossBorderPlaces = [
  mapPlace("dehan", "珠海德翰大酒店", "stay", "hotel", 22.2587299, 113.5840768, "珠海吉大情侣中路 2 号", "https://www.openstreetmap.org/way/1313309768"),
  mapPlace("guangdong-hotel", "珠海粤海酒店", "stay", "hotel", 22.22869, 113.55046, "珠海拱北粤海东路 1145 号", "https://www.openstreetmap.org/way/1287465423"),
  mapPlace("bathing-beach", "海滨泳场", "beaches", "beach", 22.2572, 113.58712, "珠海吉大情侣中路", "https://www.openstreetmap.org/way/165087224"),
  mapPlace("city-living-room", "正方优和汇 · 城市客厅", "food", "mall", 22.2596605, 113.5844022, "珠海吉大情侣中路 639 号", "https://www.openstreetmap.org/way/1313309771"),
  mapPlace("zhuhai-port", "港珠澳大桥珠海口岸", "transport", "border_crossing", 22.2073986, 113.5756352, "珠澳口岸人工岛珠海口岸区域", "https://www.openstreetmap.org/relation/7793948"),
  mapPlace("hong-kong-port", "港珠澳大桥香港口岸", "transport", "border_crossing", 22.31633, 113.95041, "香港口岸巴士站", "https://www.openstreetmap.org/node/6000019367"),
  mapPlace("ifc", "中环 ifc 商场", "food", "mall", 22.2852191, 114.1583274, "香港中环港景街 1 号", "https://www.openstreetmap.org/relation/13849938"),
  mapPlace("central-star-ferry", "中环 7 号码头", "transport", "ferry_terminal", 22.2872, 114.161, "香港中环民光街", "https://commons.wikimedia.org/wiki/Category:Star_Ferry_Pier,_Central"),
  mapPlace("harbour-city", "尖沙咀海港城", "food", "mall", 22.2970031, 114.1670029, "香港尖沙咀广东道", "https://www.openstreetmap.org/way/1443753410"),
  mapPlace("silvermine", "香港银矿湾渡假酒店", "stay", "hotel", 22.2680956, 113.9977685, "香港大屿山梅窝银矿湾", "https://www.openstreetmap.org/way/42391121"),
  mapPlace("polar-bear", "北极熊旅舍", "stay", "hotel", 22.31988, 114.17075, "香港旺角亚皆老街 83 号先施大厦", "https://www.openstreetmap.org/way/316843326"),
  mapPlace("h1-mong-kok", "香港逸豪酒店", "stay", "hotel", 22.3185891, 114.1676047, "香港旺角新填地街 423 号", "https://www.openstreetmap.org/way/316843190"),
  mapPlace("metropark-kowloon", "香港九龙维景酒店", "stay", "hotel", 22.319506, 114.1757805, "香港九龙窝打老道 75 号", "https://www.openstreetmap.org/way/888280089"),
  mapPlace("west-kowloon", "香港西九龙站", "transport", "rail_station", 22.30368, 114.16493, "香港西九龙高铁站", "https://www.openstreetmap.org/node/7919700008"),
];
