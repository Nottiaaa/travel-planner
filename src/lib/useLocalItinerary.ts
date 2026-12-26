import { useCallback, useMemo } from "react";
import type { Itinerary, ItineraryDay, RouteSegment } from "../types/travel";
import { useStoredState } from "./useStoredState";
import { toMinutes } from "./time";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Validate a local time-edit overlay against the base itinerary and real routes.
 * The editor only changes times; day/item identity and order must stay intact.
 */
export function validateItineraryDraft(
  base: Itinerary,
  routes: RouteSegment[],
  draft: ItineraryDay[],
): string[] {
  const errors: string[] = [];
  if (!Array.isArray(draft) || draft.length !== base.days.length) {
    return ["天数与仓库草案不一致；请恢复仓库草案后重试。"];
  }
  const routeById = new Map(routes.map((route) => [route.id, route]));
  base.days.forEach((baseDay, dayIndex) => {
    const draftDay = draft[dayIndex];
    if (!draftDay || draftDay.date !== baseDay.date) {
      errors.push(`第 ${dayIndex + 1} 天的日期与仓库草案不一致。`);
      return;
    }
    if (draftDay.items.length !== baseDay.items.length) {
      errors.push(`${baseDay.label}：节点数量与仓库草案不一致。`);
      return;
    }
    let previousEnd: number | null = null;
    baseDay.items.forEach((baseItem, itemIndex) => {
      const item = draftDay.items[itemIndex];
      const label = `${baseDay.label} · ${baseItem.title}`;
      if (!item || item.id !== baseItem.id || item.placeId !== baseItem.placeId) {
        errors.push(`${label}：节点顺序与仓库草案不一致。`);
        return;
      }
      if (!TIME_RE.test(item.start) || !TIME_RE.test(item.end)) {
        errors.push(`${label}：请输入 HH:mm 格式的时间。`);
        return;
      }
      const start = toMinutes(item.start);
      const end = toMinutes(item.end);
      if (end <= start) errors.push(`${label}：结束时间必须晚于开始时间。`);
      if (previousEnd != null) {
        const route = baseItem.incomingRouteId ? routeById.get(baseItem.incomingRouteId) : null;
        if (!route) {
          errors.push(`${label}：缺少可核实的 incoming 路线，无法自动检查缓冲。`);
        } else if (start - previousEnd < (route.durationMinutes ?? 0)) {
          const gap = start - previousEnd;
          errors.push(
            `${label}：上一站结束到本站开始只有 ${gap} 分钟，路线需要 ${route.durationMinutes} 分钟。`,
          );
        }
        if (start < previousEnd) errors.push(`${label}：与上一站时间重叠。`);
      }
      previousEnd = end;
    });
  });
  return errors;
}

export function useLocalItinerary(
  slug: string,
  base: Itinerary | null,
  routes: RouteSegment[],
) {
  const [localDays, setLocalDays] = useStoredState<ItineraryDay[] | null>(
    `atlas.itinerary.local.v1.${slug}`,
    null,
  );
  const issues = useMemo(() => {
    if (!base || !localDays) return [];
    return validateItineraryDraft(base, routes, localDays);
  }, [base, localDays, routes]);
  const isCustom = Boolean(base && localDays && issues.length === 0);
  const days = isCustom && localDays ? localDays : base?.days ?? [];
  const itinerary = useMemo<Itinerary | null>(() => {
    if (!base) return null;
    return isCustom ? { ...base, days, name: `${base.name} · 本机时间调整` } : base;
  }, [base, days, isCustom]);

  const applyDays = useCallback((next: ItineraryDay[]) => setLocalDays(next), [setLocalDays]);
  const clearLocalDays = useCallback(() => setLocalDays(null), [setLocalDays]);

  return { itinerary, days, isCustom, issues, localDays, applyDays, clearLocalDays };
}
