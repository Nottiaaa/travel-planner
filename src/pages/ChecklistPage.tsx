import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
  BadgeCheck,
  BedDouble,
  Check,
  ChevronDown,
  CloudSun,
  Luggage,
  PhoneCall,
  Route,
  Ticket,
  TrainFront,
  UtensilsCrossed,
  Wifi,
} from "lucide-react";
import { PlannerPageShell } from "../components/PlannerPageShell";
import { PlannerUnavailable } from "../components/PlannerUnavailable";
import { StatusBadge } from "../components/StatusBadge";
import { getTripBundle } from "../lib/data";
import { useTrips } from "../lib/store";
import { useStoredState } from "../lib/useStoredState";
import { cx } from "../lib/cx";
import { formatDateCN, todayISO } from "../lib/format";
import type { ChecklistItem } from "../types/travel";

const CATEGORY_ORDER = [
  "document",
  "transport",
  "stay",
  "attraction",
  "restaurant",
  "packing",
  "network-payment",
  "weather",
  "emergency",
  "backup",
] as const;

type ChecklistCategory = (typeof CATEGORY_ORDER)[number];

const CATEGORY_META: Record<ChecklistCategory, { label: string; icon: typeof BadgeCheck }> = {
  document: { label: "证件与签注", icon: BadgeCheck },
  transport: { label: "交通预订", icon: TrainFront },
  stay: { label: "酒店预订", icon: BedDouble },
  attraction: { label: "景点预约", icon: Ticket },
  restaurant: { label: "餐厅预约", icon: UtensilsCrossed },
  packing: { label: "衣物及行李", icon: Luggage },
  "network-payment": { label: "网络与支付", icon: Wifi },
  weather: { label: "天气检查", icon: CloudSun },
  emergency: { label: "紧急联系方式", icon: PhoneCall },
  backup: { label: "备用交通方案", icon: Route },
};

const PRIORITY_LABELS: Record<ChecklistItem["priority"], string> = {
  high: "重要",
  medium: "普通",
  low: "可选",
};

function daysUntil(isoDate: string): number {
  const today = Date.parse(`${todayISO()}T00:00:00Z`);
  return Math.round((Date.parse(`${isoDate}T00:00:00Z`) - today) / 86400000);
}

function dueLabel(item: ChecklistItem, done: boolean): string {
  if (done) return "已完成";
  const delta = daysUntil(item.due);
  if (delta < 0) return `已过期 ${Math.abs(delta)} 天`;
  if (delta === 0) return "今天截止";
  return `还有 ${delta} 天`;
}

export function ChecklistPage() {
  const { slug = "" } = useParams();
  const { trips } = useTrips();
  const trip = trips.find((item) => item.slug === slug) ?? null;
  const bundle = getTripBundle(slug);
  const [filter, setFilter] = useState<"open" | "all" | "done">("open");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [localDone, setLocalDone] = useStoredState<string[]>(
    `atlas.checklist.v1.${slug}`,
    bundle?.checklist.items.filter((item) => item.status === "done").map((item) => item.id) ?? [],
  );

  const items = bundle?.checklist.items ?? [];
  const doneSet = useMemo(() => new Set(localDone), [localDone]);

  if (!trip) return <PlannerUnavailable title="没有找到这趟旅行。" message="它可能尚未创建，或链接有误。" />;
  if (!bundle) {
    return <PlannerUnavailable title="还没有行前清单。" message="这趟旅行尚未建立结构化的 checklist.json。请先补齐数据并校验。" />;
  }

  const doneCount = items.filter((item) => doneSet.has(item.id)).length;
  const total = items.length;
  const highOpen = items.filter((item) => item.priority === "high" && !doneSet.has(item.id)).length;
  const percent = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  const toggle = (id: string) => {
    setLocalDone((previous) => (previous.includes(id) ? previous.filter((value) => value !== id) : [...previous, id]));
  };

  const toggleCategory = (category: string) => {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  return (
    <PlannerPageShell trip={trip} active="checklist">
      <div className="module-container">
        <header className="module-hero module-hero--compact checklist-hero">
          <div>
            <p className="eyebrow">行前清单 · {total} 项</p>
            <h1>把未知，一件件变成已确认。</h1>
          </div>
        </header>

        <section className="checklist-progress-card" aria-label="准备进度">
          <div className="checklist-progress-card__top">
            <div>
              <strong>
                {doneCount}
                <span> / {total} 项完成</span>
              </strong>
            </div>
            <div className="checklist-progress-card__ring" aria-hidden>
              <svg viewBox="0 0 56 56">
                <circle cx="28" cy="28" r="23" className="checklist-ring__track" />
                <circle
                  cx="28"
                  cy="28"
                  r="23"
                  className="checklist-ring__value"
                  strokeDasharray={`${2 * Math.PI * 23}`}
                  strokeDashoffset={`${2 * Math.PI * 23 * (1 - percent / 100)}`}
                />
              </svg>
              <span>{percent}%</span>
            </div>
          </div>
          <div className="progress-line" aria-hidden>
            <span style={{ width: `${percent}%` }} />
          </div>
          <div className="checklist-progress-card__bottom">
            <span>{highOpen > 0 ? `${highOpen} 项高优先事项仍待完成` : "高优先事项已全部完成"}</span>
          </div>
        </section>

        <div className="checklist-toolbar">
          <div className="checklist-filters" role="tablist" aria-label="清单筛选">
            {(
              [
                ["open", "待完成"],
                ["all", "全部"],
                ["done", "已完成"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={filter === id}
                className={cx("checklist-filter", filter === id && "is-active")}
                onClick={() => setFilter(id)}
              >
                {label}
                <span>
                  {id === "open" ? total - doneCount : id === "done" ? doneCount : total}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="checklist-categories">
          {CATEGORY_ORDER.map((category) => {
            const categoryItems = items.filter((item) => item.category === category);
            const visibleItems = categoryItems.filter((item) => {
              const done = doneSet.has(item.id);
              return filter === "all" || (filter === "done" ? done : !done);
            });
            const meta = CATEGORY_META[category];
            const Icon = meta.icon;
            const catDone = categoryItems.filter((item) => doneSet.has(item.id)).length;
            const isCollapsed = collapsed.has(category);

            return (
              <section className="checklist-category" key={category} data-checklist-category={category}>
                <button
                  type="button"
                  className="checklist-category__head"
                  aria-expanded={!isCollapsed}
                  onClick={() => toggleCategory(category)}
                >
                  <span className="checklist-category__icon" aria-hidden>
                    <Icon size={18} strokeWidth={1.7} />
                  </span>
                  <span className="checklist-category__title">
                    <strong>{meta.label}</strong>
                  </span>
                  <span className="checklist-category__count">
                    {catDone} / {categoryItems.length || 0}
                  </span>
                  <ChevronDown
                    size={17}
                    strokeWidth={1.8}
                    aria-hidden
                    className={cx("checklist-category__chevron", isCollapsed && "is-collapsed")}
                  />
                </button>

                {!isCollapsed && (
                  <div className="checklist-category__items">
                    {visibleItems.length === 0 ? (
                      <p className="checklist-category__empty">
                        {categoryItems.length === 0
                          ? "这一类还没有加入具体事项。"
                          : filter === "open"
                            ? "这一类的待办已清空。"
                            : "这一类的已完成事项为空。"}
                      </p>
                    ) : (
                      visibleItems.map((item) => {
                        const done = doneSet.has(item.id);
                        const delta = daysUntil(item.due);
                        return (
                          <label className={cx("checklist-item", done && "is-done")} key={item.id}>
                            <input
                              type="checkbox"
                              checked={done}
                              onChange={() => toggle(item.id)}
                              aria-label={`${item.title}，${done ? "已完成" : "待完成"}`}
                            />
                            <span className="checklist-item__box" aria-hidden>
                              {done && <Check size={13} strokeWidth={2.4} />}
                            </span>
                            <span className="checklist-item__content">
                              <span className="checklist-item__title">{item.title}</span>
                              <span className="checklist-item__note">{item.note}</span>
                              <span className="checklist-item__meta">
                                <span className={cx(delta < 0 && !done && "is-overdue")}>
                                  截止 {formatDateCN(item.due)} · {dueLabel(item, done)}
                                </span>
                                <StatusBadge
                                  tone={item.priority === "high" ? "terra" : item.priority === "medium" ? "sage" : "muted"}
                                >
                                  {PRIORITY_LABELS[item.priority]}
                                </StatusBadge>
                              </span>
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </PlannerPageShell>
  );
}
