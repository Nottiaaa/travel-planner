import type {
  Alternative,
  AlternativeCriterionId,
  AlternativesFile,
  AlternativeWeights,
  BudgetCategoryId,
  BudgetFile,
  ItineraryDay,
  ItineraryItem,
  TripBundle,
} from "../types/travel";
import { getDayStats, toMinutes } from "./time";

export interface BudgetSummary {
  plannedMin: number;
  plannedMax: number;
  plannedPendingCount: number;
  plannedEstimateCount: number;
  bookedTotal: number;
  actualTotal: number;
  byCategory: Array<{
    id: BudgetCategoryId;
    label: string;
    min: number;
    max: number;
    pendingCount: number;
    estimateCount: number;
  }>;
}

function lineMax(line: { amountMin: number | null; amountMax: number | null }): number {
  return line.amountMax ?? line.amountMin ?? 0;
}

export function summarizeBudget(budget: BudgetFile): BudgetSummary {
  let plannedMin = 0;
  let plannedMax = 0;
  let plannedPendingCount = 0;
  let plannedEstimateCount = 0;
  let bookedTotal = 0;
  let actualTotal = 0;
  for (const line of budget.lines) {
    if (line.kind === "booked" && typeof line.amountMin === "number") bookedTotal += line.amountMin;
    if (line.kind === "actual" && typeof line.amountMin === "number") actualTotal += line.amountMin;
    if (line.kind !== "planned") continue;
    if (line.status === "pending") plannedPendingCount += 1;
    if (line.status === "estimate") {
      plannedEstimateCount += 1;
      plannedMin += line.amountMin ?? 0;
      plannedMax += line.amountMax ?? 0;
    }
  }
  const byCategory = budget.categories.map((category) => {
    const lines = budget.lines.filter((line) => line.category === category.id && line.kind === "planned");
    return {
      id: category.id,
      label: category.label,
      min: lines.reduce((sum, line) => sum + (line.amountMin ?? 0), 0),
      max: lines.reduce((sum, line) => sum + lineMax(line), 0),
      pendingCount: lines.filter((line) => line.status === "pending").length,
      estimateCount: lines.filter((line) => line.status === "estimate").length,
    };
  });
  return { plannedMin, plannedMax, plannedPendingCount, plannedEstimateCount, bookedTotal, actualTotal, byCategory };
}

/** Resolve an alternative's day recipes against the shared itinerary items. */
export function resolveAlternativeDays(bundle: TripBundle, alternative: Alternative): ItineraryDay[] {
  const baseDayByDate = new Map(bundle.itinerary.days.map((day) => [day.date, day]));
  const allItems = new Map<string, ItineraryItem>();
  for (const day of bundle.itinerary.days) for (const item of day.items) allItems.set(item.id, item);
  return alternative.days.flatMap((spec) => {
    const baseDay = baseDayByDate.get(spec.date);
    if (!baseDay) return [];
    const items = spec.itemIds.flatMap((id, index) => {
      const baseItem = allItems.get(id);
      if (!baseItem) return [];
      // The first kept item starts a new day: any original incoming route from a
      // dropped predecessor must not be attached (otherwise the map would show
      // a route from a stop which is not part of this alternative).
      return [{ ...baseItem, ...(index === 0 ? { incomingRouteId: null } : {}) }];
    });
    return [{
      ...baseDay,
      theme: spec.title,
      summary: spec.summary,
      reminders: spec.reminders ?? baseDay.reminders,
      items,
    }];
  });
}

export interface AlternativeMetrics {
  days: ItineraryDay[];
  transportMinutes: number;
  stayMinutes: number;
  freeWindowMinutes: number;
  stopCount: number;
}

/** Free time = 08:00–22:00 window minus scheduled activities overlapping it and minus routed transport. */
export function getAlternativeMetrics(bundle: TripBundle, alternative: Alternative): AlternativeMetrics {
  const days = resolveAlternativeDays(bundle, alternative);
  const routeById = new Map(bundle.routes.segments.map((segment) => [segment.id, segment]));
  let transportMinutes = 0;
  let stayMinutes = 0;
  let freeWindowMinutes = 0;
  let stopCount = 0;
  for (const day of days) {
    const stats = getDayStats(day, bundle.routes.segments, bundle.overview.travelers.count);
    stayMinutes += stats.stayMinutes;
    stopCount += stats.stops;
    for (const item of day.items) {
      if (!item.incomingRouteId) continue;
      const route = routeById.get(item.incomingRouteId);
      if (route?.durationMinutes) transportMinutes += route.durationMinutes;
    }
    let scheduledInWindow = 0;
    for (const item of day.items) {
      const start = Math.max(toMinutes(item.start), 8 * 60);
      const end = Math.min(toMinutes(item.end), 22 * 60);
      if (end > start) scheduledInWindow += end - start;
    }
    let routedInWindow = 0;
    let previousEnd: number | null = null;
    for (const item of day.items) {
      if (item.incomingRouteId) {
        const route = routeById.get(item.incomingRouteId);
        if (previousEnd != null && route?.durationMinutes) {
          // Routes sit between the previous end and the next start; count the
          // routed minutes inside the 08–22 window so free time is not overstated.
          const routeStart = Math.max(previousEnd, 8 * 60);
          const routeEnd = Math.min(previousEnd + route.durationMinutes, 22 * 60);
          if (routeEnd > routeStart) routedInWindow += routeEnd - routeStart;
        }
      }
      previousEnd = toMinutes(item.end);
    }
    freeWindowMinutes += Math.max(0, 14 * 60 - scheduledInWindow - routedInWindow);
  }
  return { days, transportMinutes, stayMinutes, freeWindowMinutes, stopCount };
}

export function weightedScore(scores: Record<AlternativeCriterionId, number>, weights: AlternativeWeights): number {
  let totalWeight = 0;
  let total = 0;
  for (const id of Object.keys(scores) as AlternativeCriterionId[]) {
    const weight = weights[id] ?? 0;
    totalWeight += weight;
    total += weight * scores[id];
  }
  return totalWeight > 0 ? total / totalWeight : 0;
}

export function rankAlternatives(file: AlternativesFile, weights: AlternativeWeights) {
  return file.alternatives
    .map((alternative) => ({ alternative, score: weightedScore(alternative.scores, weights) }))
    .sort((a, b) => b.score - a.score);
}
