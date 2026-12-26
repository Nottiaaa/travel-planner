import type { Cost, ItineraryDay, ItineraryItem, Place, RouteSegment } from "../types/travel";
import { haversineMeters } from "./geo";

export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function toClock(minutes: number): string {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function itemDuration(item: ItineraryItem): number {
  return toMinutes(item.end) - toMinutes(item.start);
}

export interface DayStats {
  startMinutes: number;
  endMinutes: number;
  spanMinutes: number;
  transportMinutes: number;
  stayMinutes: number;
  slackMinutes: number;
  stops: number;
  estimateMin: number;
  estimateMax: number;
  walkMeters: number;
  rideMeters: number;
  pendingCount: number;
  warningCount: number;
}

function estimateCost(cost: Cost | undefined, travelers: number): [number, number] {
  if (!cost || cost.status !== "estimate") return [0, 0];
  const multiplier = cost.perPerson ? travelers : 1;
  return [(cost.amountMin ?? 0) * multiplier, (cost.amountMax ?? 0) * multiplier];
}

export function getDayStats(day: ItineraryDay, routes: RouteSegment[], travelers = 2): DayStats {
  const items = day.items;
  const routeMap = new Map(routes.map((route) => [route.id, route]));
  const startMinutes = toMinutes(items[0]?.start ?? "00:00");
  const endMinutes = toMinutes(items[items.length - 1]?.end ?? "00:00");
  let transportMinutes = 0;
  let walkMeters = 0;
  let rideMeters = 0;
  let estimateMin = 0;
  let estimateMax = 0;
  let pendingCount = 0;
  let warningCount = 0;
  let previousEnd: number | null = null;
  for (const item of items) {
    const start = toMinutes(item.start);
    const end = toMinutes(item.end);
    const cost = estimateCost(item.cost, travelers);
    estimateMin += cost[0];
    estimateMax += cost[1];
    if (item.bookingStatus === "pending") pendingCount += 1;
    if (previousEnd != null && start < previousEnd) warningCount += 1;
    if (item.incomingRouteId) {
      const route = routeMap.get(item.incomingRouteId);
      if (route) {
        transportMinutes += route.durationMinutes ?? 0;
        if (route.mode === "walk") walkMeters += route.distanceMeters ?? 0;
        else rideMeters += route.distanceMeters ?? 0;
        if (previousEnd != null && start - previousEnd < (route.durationMinutes ?? 0)) warningCount += 1;
      } else {
        warningCount += 1;
      }
    }
    if (previousEnd != null) warningCount += 0;
    previousEnd = end;
  }
  const stayMinutes = items.reduce((total, item) => total + Math.max(0, itemDuration(item)), 0);
  const spanMinutes = Math.max(0, endMinutes - startMinutes);
  return {
    startMinutes,
    endMinutes,
    spanMinutes,
    transportMinutes,
    stayMinutes,
    slackMinutes: Math.max(0, spanMinutes - stayMinutes - transportMinutes),
    stops: items.length,
    estimateMin,
    estimateMax,
    walkMeters,
    rideMeters,
    pendingCount,
    warningCount,
  };
}

export interface ExecutionSnapshot {
  phase: "before" | "current" | "next" | "done";
  current: ItineraryItem | null;
  next: ItineraryItem | null;
  minutesUntilNext: number | null;
  currentEndsIn: number | null;
  nextStartsIn: number | null;
}

export function getExecutionSnapshot(day: ItineraryDay, minutes: number): ExecutionSnapshot {
  const items = day.items;
  let current: ItineraryItem | null = null;
  for (const item of items) {
    if (toMinutes(item.start) <= minutes && minutes < toMinutes(item.end)) {
      current = item;
      break;
    }
  }
  const upcoming = items.find((item) => toMinutes(item.start) > minutes) ?? null;
  const nextAfterCurrent = current
    ? items.find((item) => toMinutes(item.start) >= toMinutes(current!.end)) ?? null
    : upcoming;
  if (current) {
    return {
      phase: "current",
      current,
      next: nextAfterCurrent,
      minutesUntilNext: nextAfterCurrent ? toMinutes(nextAfterCurrent.start) - minutes : null,
      currentEndsIn: toMinutes(current.end) - minutes,
      nextStartsIn: nextAfterCurrent ? toMinutes(nextAfterCurrent.start) - minutes : null,
    };
  }
  if (upcoming) {
    return {
      phase: "next",
      current: null,
      next: upcoming,
      minutesUntilNext: toMinutes(upcoming.start) - minutes,
      currentEndsIn: null,
      nextStartsIn: toMinutes(upcoming.start) - minutes,
    };
  }
  return { phase: "done", current: null, next: null, minutesUntilNext: null, currentEndsIn: null, nextStartsIn: null };
}

export interface NearbyPlace {
  place: Place;
  distanceMeters: number;
}

export function findNearbyBackups(
  places: Place[],
  day: ItineraryDay,
  fromPlaceId: string,
  limit = 2,
  maxDistance = 1800,
): NearbyPlace[] {
  const from = places.find((place) => place.id === fromPlaceId);
  if (!from) return [];
  const activeIds = new Set(day.items.map((item) => item.placeId));
  return places
    .filter((place) => !activeIds.has(place.id) && place.id !== "jiuzhou-port")
    .map((place) => ({
      place,
      distanceMeters: haversineMeters(from.coordinates, place.coordinates),
    }))
    .filter((entry) => entry.distanceMeters <= maxDistance)
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, limit);
}

export function routeForItem(
  item: ItineraryItem,
  routeMap: Map<string, RouteSegment>,
): RouteSegment | null {
  return item.incomingRouteId ? routeMap.get(item.incomingRouteId) ?? null : null;
}

export function buildRouteMap(routes: RouteSegment[]): Map<string, RouteSegment> {
  return new Map(routes.map((route) => [route.id, route]));
}

export function getRouteGuidance(route: RouteSegment): string {
  const time = route.durationMinutes != null ? `${route.durationMinutes} 分钟` : "耗时待核实";
  if (route.mode === "walk") return `步行 ${time}`;
  if (route.mode === "taxi") return `打车约 ${time}`;
  return `${route.modeLabel} ${time}`;
}

export function dateRangeDays(start: string, end: string): number {
  const a = new Date(`${start}T00:00:00Z`).getTime();
  const b = new Date(`${end}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000) + 1;
}

export function isWithinDates(date: string, start: string, end: string): boolean {
  return date >= start && date <= end;
}
