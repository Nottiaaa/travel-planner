import type { FactStatus, LayerId, TripStatus } from "../types/travel";

export const tripStatusLabels: Record<TripStatus, string> = {
  idea: "构思中",
  planning: "规划中",
  ready: "待出发",
  traveling: "旅行中",
  completed: "已结束",
  archived: "已归档",
};

export const layerLabels: Record<LayerId | "all", string> = {
  all: "全部",
  sights: "景点",
  beaches: "沙滩",
  food: "餐饮",
  transport: "交通",
  stay: "住宿",
};

export const layerDescriptions: Record<LayerId | "all", string> = {
  all: "显示所有地点",
  sights: "城市地标、公园与博物馆",
  beaches: "可步行的海岸与沙滩",
  food: "餐饮与休息点",
  transport: "车站与港口",
  stay: "住宿候选（尚未建立）",
};

export const factStatusLabels: Record<FactStatus, string> = {
  verified: "官方来源",
  secondary: "二手参考",
  pending: "待核实",
};

export const bookingStatusLabels: Record<string, string> = {
  not_required: "无需预订",
  pending: "待确认",
  reserved: "已预订",
  confirmed: "已确认",
};

export const categoryLabels: Record<string, string> = {
  landmark: "城市地标",
  beach: "公共海滩",
  theatre: "建筑 / 演出",
  mall: "餐饮 / 商场",
  rail_station: "城际铁路",
  ferry_terminal: "港口码头",
  museum: "博物馆",
  park: "城市公园",
  island: "海岛",
  hotel: "酒店候选",
};

export function categoryLabel(category: string): string {
  return categoryLabels[category] ?? category;
}

export const sourceTypeLabels: Record<string, string> = {
  official: "官方",
  osm: "OpenStreetMap",
  secondary: "二手资料",
  photo: "图片",
  other: "其他",
};

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function dateParts(isoDate: string): [number, number, number] {
  const [y, m, d] = isoDate.split("-").map(Number);
  return [y, m, d];
}

export function weekdayOf(isoDate: string): string {
  const [y, m, d] = dateParts(isoDate);
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] ?? "";
}

export function formatMonthDay(isoDate: string): string {
  const [, m, d] = dateParts(isoDate);
  return `${String(m).padStart(2, "0")}.${String(d).padStart(2, "0")}`;
}

export function formatDateDots(isoDate: string): string {
  const [y, m, d] = dateParts(isoDate);
  return `${y}.${String(m).padStart(2, "0")}.${String(d).padStart(2, "0")}`;
}

export function formatDateCN(isoDate: string, withYear = false): string {
  const [y, m, d] = dateParts(isoDate);
  return `${withYear ? `${y} 年 ` : ""}${m} 月 ${d} 日`;
}

export function formatDateRange(start: string, end: string): string {
  return `${formatDateDots(start)} — ${formatDateDots(end)}`;
}

export function formatDateRangeNumeric(start: string, end: string): string {
  return `${formatMonthDay(start)} — ${formatMonthDay(end)}`;
}

export function formatNights(n: number): string {
  return `${n} 晚`;
}

export function formatYuan(amount: number | null | undefined): string {
  if (amount == null) return "待定";
  return `¥${amount.toLocaleString("zh-CN")}`;
}

export function formatCurrency(amount: number, currency = "CNY"): string {
  try {
    return new Intl.NumberFormat("zh-CN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("zh-CN")}`;
  }
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} 分钟`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} 小时` : `${h} 小时 ${m} 分钟`;
}

export function formatDistance(meters: number | null | undefined): string {
  if (meters == null) return "待核实";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatCoord(lat: number, lng: number): string {
  return `${lat.toFixed(5)}° N · ${lng.toFixed(5)}° E`;
}

export function formatStay(minutes: number): string {
  return formatMinutes(minutes).replace(" ", "");
}

export function formatCount(n: number, unit: string): string {
  return `${n} ${unit}`;
}

export function padIndex(index: number): string {
  return String(index + 1).padStart(2, "0");
}

/** "2026-12-31" + "17:20" -> a Date in Asia/Shanghai. */
export function shanghaiDate(date: string, time = "12:00"): Date {
  return new Date(`${date}T${time}:00+08:00`);
}

/** Turn an ISO date/time into the wall clock at Asia/Shanghai. */
export function zonedClock(instant: Date, timeZone = "Asia/Shanghai"): { date: string; minutes: number; timeText: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  const date = `${get("year")}-${get("month")}-${get("day")}`;
  const hour = get("hour");
  const minute = get("minute");
  return {
    date,
    minutes: Number(hour) * 60 + Number(minute),
    timeText: `${hour}:${minute}`,
  };
}

export function todayISO(): string {
  return zonedClock(new Date()).date;
}

export function dayNumberLabel(label: string): string {
  return label.replace("DAY ", "D").replace("DAY", "D");
}
