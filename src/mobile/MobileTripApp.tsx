import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Bookmark,
  BookmarkCheck,
  CalendarRange,
  CarFront,
  Check,
  ChevronRight,
  Compass,
  Database,
  Columns3,
  Ellipsis,
  ExternalLink,
  Footprints,
  House,
  Info,
  Map as MapIcon,
  MapPin,
  ListChecks,
  Navigation,
  Route,
  SlidersHorizontal,
  Sparkles,
  SunMoon,
  WalletCards,
} from "lucide-react";
import { Brand } from "../components/Brand";
import { Modal } from "../components/Modal";
import { SourcesDialog } from "../components/SourcesDialog";
import { StatusBadge } from "../components/StatusBadge";
import { ThemeToggle } from "../components/ThemeToggle";
import { MapSurface } from "../map/MapSurface";
import { PlaceDetailCard } from "../map/PlaceDetailCard";
import { assetUrl, getTripBundle } from "../lib/data";
import { amapNavigationUrl, googleMapsUrl } from "../lib/geo";
import { cx } from "../lib/cx";
import { useFavorites, useTrips } from "../lib/store";
import { useStoredState } from "../lib/useStoredState";
import {
  formatDateCN,
  formatDateRange,
  formatDistance,
  formatMinutes,
  tripStatusLabels,
  weekdayOf,
  zonedClock,
} from "../lib/format";
import {
  buildRouteMap,
  findNearbyBackups,
  getDayStats,
  getExecutionSnapshot,
  getRouteGuidance,
  toMinutes,
} from "../lib/time";
import type {
  ItineraryDay,
  ItineraryItem,
  RouteSegment,
  TripBundle,
  TripSummary,
} from "../types/travel";

export type MobileTab = "overview" | "itinerary" | "map" | "saved" | "more";

export interface ExecutionClock {
  date: string;
  minutes: number;
  timeText: string;
  isPreview: boolean;
}

interface MobileTripAppProps {
  trip: TripSummary;
  bundle: TripBundle;
  mode: "planning" | "execution";
  initialTab?: MobileTab;
  initialDate?: string;
  executionClock?: ExecutionClock | null;
  onEditItinerary?: () => void;
}

const DAY_TABS: { id: MobileTab; label: string; icon: typeof Compass }[] = [
  { id: "overview", label: "总览", icon: Compass },
  { id: "itinerary", label: "行程", icon: CalendarRange },
  { id: "map", label: "地图", icon: MapIcon },
  { id: "saved", label: "收藏", icon: Bookmark },
  { id: "more", label: "更多", icon: Ellipsis },
];

function daysFromToday(isoDate: string): number {
  const today = zonedClock(new Date()).date;
  const a = Date.parse(`${today}T00:00:00+08:00`);
  const b = Date.parse(`${isoDate}T00:00:00+08:00`);
  return Math.ceil((b - a) / 86400000);
}

function ModeTag({ mode, executionClock }: { mode: MobileTripAppProps["mode"]; executionClock: ExecutionClock | null }) {
  if (mode === "planning") {
    return <span className="mobile-mode-tag">规划草案</span>;
  }
  if (!executionClock) return <span className="mobile-mode-tag mobile-mode-tag--muted">出发前</span>;
  return (
    <span className={cx("mobile-mode-tag", executionClock.isPreview ? "mobile-mode-tag--terra" : "mobile-mode-tag--live")}>
      <span className="mobile-mode-tag__dot" aria-hidden />
      {executionClock.isPreview ? "执行预览" : "执行中"}
    </span>
  );
}

function NextRouteLine({ route, color }: { route: RouteSegment | null; color: string }) {
  if (!route) {
    return (
      <div className="m-route m-route--pending">
        <span className="m-route__line" style={{ background: color }} aria-hidden />
        <span className="m-route__icon">?</span>
        <span>交通方式待核实 · 不绘制未核实路线</span>
      </div>
    );
  }
  const ModeIcon = route.mode === "walk" ? Footprints : CarFront;
  return (
    <div className="m-route">
      <span className="m-route__line" style={{ background: color }} aria-hidden />
      <span className="m-route__icon">
        <ModeIcon size={13} strokeWidth={1.9} aria-hidden />
      </span>
      <span className="m-route__copy">
        <strong>
          {getRouteGuidance(route)} · {formatDistance(route.distanceMeters)}
        </strong>
        <small>{route.viaSummary || "直达"} · {route.status === "calculated" ? "OSRM 已计算" : "待核实"}</small>
      </span>
    </div>
  );
}

function MobileTaskCheckbox({
  checked,
  onToggle,
  title,
  detail,
}: {
  checked: boolean;
  onToggle: () => void;
  title: string;
  detail: string;
}) {
  return (
    <label className={cx("m-task", checked && "is-done")}>
      <input type="checkbox" checked={checked} onChange={onToggle} />
      <span className="m-task__box" aria-hidden>
        {checked && <Check size={13} strokeWidth={2.4} />}
      </span>
      <span className="m-task__text">
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
    </label>
  );
}

interface ExecutionViewProps {
  trip: TripSummary;
  bundle: TripBundle;
  day: ItineraryDay;
  clock: ExecutionClock;
  onOpenPlace: (id: string) => void;
  onOpenAdjust: () => void;
}

function ExecutionView({ trip, bundle, day, clock, onOpenPlace, onOpenAdjust }: ExecutionViewProps) {
  const places = bundle.places.places;
  const placeMap = new Map(places.map((place) => [place.id, place]));
  const routeMap = buildRouteMap(bundle.routes.segments);
  const snapshot = getExecutionSnapshot(day, clock.minutes);
  const stats = getDayStats(day, bundle.routes.segments, bundle.overview.travelers.count);
  const current = snapshot.phase === "current" ? snapshot.current : null;
  const nextAfterCurrent = snapshot.phase === "current" ? snapshot.next : null;
  const heroItem = current ?? snapshot.next;
  const heroPlace = heroItem ? placeMap.get(heroItem.placeId) ?? null : null;
  const nextPlace = nextAfterCurrent ? placeMap.get(nextAfterCurrent.placeId) ?? null : null;
  const nextRoute = nextAfterCurrent?.incomingRouteId ? routeMap.get(nextAfterCurrent.incomingRouteId) ?? null : null;
  const transferBuffer =
    current && nextAfterCurrent && nextRoute?.durationMinutes != null
      ? toMinutes(nextAfterCurrent.start) - toMinutes(current.end) - nextRoute.durationMinutes
      : null;
  const tasks = bundle.checklist.dayTasks.filter((task) => task.date === day.date);
  const taskStorageKey = `atlas.daytasks.v1.${trip.slug}.${day.date}`;
  const [completedTaskIds, setCompletedTaskIds] = useStoredState<string[]>(taskStorageKey, []);
  const completedTaskSet = new Set(completedTaskIds);
  const toggleTask = (id: string) => {
    setCompletedTaskIds((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id],
    );
  };
  const anchor = heroPlace ?? placeMap.get(day.items[day.items.length - 1]?.placeId ?? "");
  const backups = anchor ? findNearbyBackups(places, day, anchor.id, 2, 1800) : [];
  const nextStartsIn =
    snapshot.phase === "current"
      ? snapshot.minutesUntilNext
      : snapshot.phase === "next"
        ? snapshot.nextStartsIn
        : null;
  const heroRoute = heroItem?.incomingRouteId ? routeMap.get(heroItem.incomingRouteId) ?? null : null;

  return (
    <div className="execution-view">
      <header className="exec-heading">
        <div>
          <p className="eyebrow">
            {clock.isPreview ? "EXECUTION PREVIEW · 演示时钟" : "TODAY · 执行中"}
          </p>
          <p className="exec-heading__date">
            {formatDateCN(day.date, true)} · {weekdayOf(day.date)}
          </p>
        </div>
        <div className="exec-heading__time">
          <span>{clock.timeText}</span>
          <small>北京时间</small>
        </div>
      </header>

      {heroItem && heroPlace ? (
        <article className="exec-now" aria-label={current ? "当前活动" : "下一项活动"}>
          {heroPlace.photo && <img className="exec-now__photo" src={assetUrl(heroPlace.photo.src)} alt="" />}
          <div className="exec-now__shade" aria-hidden />
          <div className="exec-now__content">
            <div className="exec-now__topline">
              <span className="exec-now__kicker">
                {current ? "NOW · 正在进行" : "UP NEXT · 接下来"}
              </span>
              <span className="exec-now__remaining">
                {current && snapshot.currentEndsIn != null
                  ? `还有 ${formatMinutes(snapshot.currentEndsIn)}`
                  : snapshot.phase === "next" && snapshot.nextStartsIn != null
                    ? `${formatMinutes(snapshot.nextStartsIn)}后开始`
                    : ""}
              </span>
            </div>
            <h2>{heroItem.title}</h2>
            <p className="exec-now__copy">{heroItem.activity}</p>
            <div className="exec-now__meta">
              <span>
                <MapPin size={13} strokeWidth={1.8} aria-hidden /> {heroPlace.name}
              </span>
              <span>{heroItem.start} — {heroItem.end}</span>
              <button type="button" onClick={() => onOpenPlace(heroPlace.id)}>
                地点详情 <ArrowUpRight size={13} strokeWidth={1.8} aria-hidden />
              </button>
            </div>
          </div>
        </article>
      ) : (
        <div className="exec-done">
          <span className="eyebrow">DAY COMPLETE</span>
          <h2>今天的硬性安排到这里。</h2>
          <p>把剩下的时间留给海风和临时起意。下面是今天的事实信息。</p>
        </div>
      )}

      {current && nextAfterCurrent && nextPlace ? (
        <section className="exec-next" aria-labelledby="exec-next-title">
          <div className="exec-next__head">
            <div>
              <span className="eyebrow">NEXT STOP / 下一站</span>
              <h2 id="exec-next-title">{nextPlace.name}</h2>
            </div>
            <div className="exec-next__countdown">
              <strong>
                {nextStartsIn != null ? (nextStartsIn <= 0 ? "现在" : `${formatMinutes(nextStartsIn)}`) : "待定"}
              </strong>
              <span>后开始</span>
            </div>
          </div>
          <p className="exec-next__title">{nextAfterCurrent.title}</p>
          <p className="exec-next__address">
            <MapPin size={14} strokeWidth={1.8} aria-hidden /> {nextPlace.address}
          </p>
          <div className="exec-next__route">
            {nextRoute ? (
              <>
                <Footprints size={15} strokeWidth={1.8} aria-hidden />
                <span>
                  {getRouteGuidance(nextRoute)} · {formatDistance(nextRoute.distanceMeters)}
                </span>
                <small>
                  {transferBuffer != null
                    ? transferBuffer >= 0
                      ? `转场缓冲 ${formatMinutes(transferBuffer)}`
                      : "转场时间待核实"
                    : "时间待核实"}
                </small>
              </>
            ) : (
              <span>交通方式待核实，不绘制未核实的路线。</span>
            )}
          </div>
          <a
            className="btn btn--primary btn--full exec-next__nav"
            href={amapNavigationUrl(nextPlace)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Navigation size={17} strokeWidth={1.9} aria-hidden />
            一键导航（高德地图）
            <ArrowUpRight size={15} strokeWidth={1.8} aria-hidden />
          </a>
          <div className="exec-next__secondary">
            <a href={googleMapsUrl(nextPlace)} target="_blank" rel="noopener noreferrer">
              Google Maps
              <ExternalLink size={12} strokeWidth={1.8} aria-hidden />
            </a>
            <span>从当前地点出发 · {nextAfterCurrent.start} 开始</span>
          </div>
        </section>
      ) : snapshot.phase === "current" && !nextAfterCurrent ? (
        <div className="exec-after-current">
          <Sparkles size={17} strokeWidth={1.7} aria-hidden />
          <div>
            <strong>这是今天的最后一站。</strong>
            <p>结束后没有硬性安排；住宿与返程仍待确认。</p>
          </div>
        </div>
      ) : null}

      <div className="exec-facts" aria-label="今日交通与住宿">
        <div>
          <span className="eyebrow">今日交通</span>
          <strong>{formatMinutes(stats.transportMinutes)}</strong>
          <small>步行 {(stats.walkMeters / 1000).toFixed(1)} km · 车行 {(stats.rideMeters / 1000).toFixed(1)} km</small>
        </div>
        <div>
          <span className="eyebrow">今晚住宿</span>
          <strong>未定</strong>
          <small>尚未筛选 · 吉大—香洲优先</small>
        </div>
      </div>

      {tasks.length > 0 && (
        <section className="exec-section exec-tasks" aria-labelledby="exec-tasks-title">
          <div className="exec-section__head">
            <h2 id="exec-tasks-title">今日待办</h2>
            <span>{completedTaskIds.filter((id) => tasks.some((task) => task.id === id)).length} / {tasks.length}</span>
          </div>
          <div className="m-task-list">
            {tasks.map((task) => (
              <MobileTaskCheckbox
                key={task.id}
                checked={completedTaskSet.has(task.id)}
                onToggle={() => toggleTask(task.id)}
                title={task.title}
                detail={task.detail}
              />
            ))}
          </div>
        </section>
      )}

      {backups.length > 0 && (
        <section className="exec-section exec-backups" aria-labelledby="exec-backup-title">
          <div className="exec-section__head">
            <h2 id="exec-backup-title">附近备用</h2>
            <span>不切换主计划</span>
          </div>
          <div className="m-backup-list">
            {backups.map(({ place, distanceMeters }) => (
              <button key={place.id} type="button" className="m-backup" onClick={() => onOpenPlace(place.id)}>
                <span className="m-backup__thumb" aria-hidden>
                  {place.photo ? <img src={assetUrl(place.photo.src)} alt="" /> : <MapPin size={18} strokeWidth={1.6} />}
                </span>
                <span className="m-backup__copy">
                  <strong>{place.name}</strong>
                  <small>约 {formatDistance(distanceMeters)} · {place.cost.status === "free" ? "免费" : place.cost.text}</small>
                </span>
                <ChevronRight size={16} strokeWidth={1.8} aria-hidden />
              </button>
            ))}
          </div>
        </section>
      )}

      <button type="button" className="btn btn--secondary btn--full exec-adjust" onClick={onOpenAdjust}>
        <SlidersHorizontal size={16} strokeWidth={1.8} aria-hidden />
        临时调整行程
      </button>

      {clock.isPreview && (
        <p className="exec-preview-note">
          <Info size={13} strokeWidth={1.7} aria-hidden /> 这是执行界面的演示预览；时钟、日期与状态都来自 URL 中的预览参数，不是实时状态。
        </p>
      )}
    </div>
  );
}

function PlanningOverviewView({
  trip,
  bundle,
  onOpenItinerary,
  onOpenMap,
}: {
  trip: TripSummary;
  bundle: TripBundle;
  onOpenItinerary: () => void;
  onOpenMap: () => void;
}) {
  const overview = bundle.overview;
  return (
    <div className="m-overview">
      <p className="eyebrow">TRIP OVERVIEW · 规划草案</p>
      <h1>{overview.subtitle}</h1>
      <p className="m-overview__intro">{overview.intro}</p>

      <div className="m-overview__facts">
        <div>
          <span className="eyebrow">日期 · 拟定</span>
          <strong>{formatDateRange(trip.startDate, trip.endDate)}</strong>
        </div>
        <div>
          <span className="eyebrow">同行</span>
          <strong>{trip.travelers.label}</strong>
        </div>
        <div>
          <span className="eyebrow">预算</span>
          <strong>{trip.budget.label}</strong>
        </div>
        <div>
          <span className="eyebrow">规划进度</span>
          <strong>{trip.progress.percent}% · {trip.progress.label}</strong>
        </div>
      </div>

      <section className="m-overview__section">
        <span className="eyebrow">THE PURPOSE</span>
        <h2>为什么是这趟旅行</h2>
        <p>{overview.purpose}</p>
      </section>

      <section className="m-overview__section">
        <span className="eyebrow">CORE EXPERIENCES</span>
        <h2>这趟旅行真正想要的三件事</h2>
        <ol className="m-experiences">
          {overview.coreExperiences.map((experience, index) => (
            <li key={experience.id}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <strong>{experience.title}</strong>
                <p>{experience.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="m-overview__section">
        <span className="eyebrow">OPEN DECISIONS</span>
        <h2>还在等你们拍板</h2>
        <ul className="m-decisions">
          {overview.decisions.slice(0, 3).map((decision) => (
            <li key={decision.id}>
              <StatusBadge tone="warning">待确认</StatusBadge>
              <strong>{decision.title}</strong>
              {decision.detail && <p>{decision.detail}</p>}
            </li>
          ))}
        </ul>
      </section>

      <div className="m-overview__actions">
        <button type="button" className="btn btn--primary" onClick={onOpenItinerary}>
          看每日行程 <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
        </button>
        <button type="button" className="btn btn--secondary" onClick={onOpenMap}>
          <MapIcon size={16} strokeWidth={1.8} aria-hidden /> 打开地图
        </button>
      </div>
    </div>
  );
}

function PreTripExecution({
  trip,
  bundle,
  onOpenItinerary,
}: {
  trip: TripSummary;
  bundle: TripBundle;
  onOpenItinerary: () => void;
}) {
  const nowDate = zonedClock(new Date()).date;
  const start = overviewStartDate(bundle);
  const days = daysFromToday(start);
  const past = nowDate > bundle.overview.dates.end;
  const previewHref = `/trips/${trip.slug}/execution?preview=1&at=${encodeURIComponent(`${start}T17:20:00+08:00`)}`;
  return (
    <div className="m-pretrip">
      <p className="eyebrow">EXECUTION MODE · 旅行未开始</p>
      <h1>执行模式，<br />还没到时间。</h1>
      <p className="m-pretrip__lede">
        旅行开始后，这里会自动切换到“此刻 / 下一站 / 一键导航”。现在仍在规划阶段，先把草案看清楚。
      </p>
      <div className="m-pretrip__count">
        <strong>{past ? "—" : Math.max(0, days)}</strong>
        <span>{past ? "计划日期已经过去" : "天后出发（按拟定日期）"}</span>
      </div>
      <div className="m-pretrip__notice">
        <StatusBadge tone="warning">日期、住宿与路线仍为草案</StatusBadge>
        <p>执行界面只展示已经写进结构化数据的内容；未核实的活动不会出现在“接下来”。</p>
      </div>
      <div className="m-pretrip__actions">
        <Link to={previewHref} className="btn btn--primary">
          用演示时钟预览
          <ArrowUpRight size={16} strokeWidth={1.8} aria-hidden />
        </Link>
        <button type="button" className="btn btn--secondary" onClick={onOpenItinerary}>
          查看每日行程
        </button>
        <Link to={`/trips/${trip.slug}`} className="btn btn--secondary">
          打开规划工作台
        </Link>
      </div>
      <p className="m-pretrip__note">
        “演示时钟”只用于确认界面，不是实际时间。它不会把草案标成已确认。
      </p>
    </div>
  );
}

function overviewStartDate(bundle: TripBundle): string {
  return bundle.overview.dates.start || bundle.itinerary.days[0]?.date || "2026-12-31";
}

function MobileItinerary({
  bundle,
  date,
  onDateChange,
  onOpenPlace,
}: {
  bundle: TripBundle;
  date: string;
  onDateChange: (date: string) => void;
  onOpenPlace: (id: string) => void;
}) {
  const day = bundle.itinerary.days.find((entry) => entry.date === date) ?? bundle.itinerary.days[0];
  const places = bundle.places.places;
  const placeMap = new Map(places.map((place) => [place.id, place]));
  const routeMap = buildRouteMap(bundle.routes.segments);
  const stats = getDayStats(day, bundle.routes.segments, bundle.overview.travelers.count);

  return (
    <div className="m-itinerary">
      <div className="m-day-pills" role="tablist" aria-label="选择行程日">
        {bundle.itinerary.days.map((entry) => (
          <button
            key={entry.date}
            type="button"
            role="tab"
            aria-selected={entry.date === day.date}
            className={cx("m-day-pill", entry.date === day.date && "is-active")}
            onClick={() => onDateChange(entry.date)}
            style={{ "--pill-color": entry.color } as CSSProperties}
          >
            <span>{entry.label}</span>
            <strong>{formatDateCN(entry.date, false)}</strong>
            <small>{weekdayOf(entry.date)}</small>
          </button>
        ))}
      </div>
      <header className="m-itinerary__head">
        <span className="eyebrow">{day.label} · {formatDateCN(day.date, true)}</span>
        <h1>{day.theme}</h1>
        <p>{day.summary}</p>
        <div className="m-itinerary__stats">
          <span>交通 <strong>{formatMinutes(stats.transportMinutes)}</strong></span>
          <span>停留 <strong>{formatMinutes(stats.stayMinutes)}</strong></span>
          <span>留白 <strong>{formatMinutes(stats.slackMinutes)}</strong></span>
        </div>
      </header>
      <div className="m-timeline">
        {day.items.map((item, index) => {
          const place = placeMap.get(item.placeId);
          if (!place) return null;
          const incoming = item.incomingRouteId ? routeMap.get(item.incomingRouteId) ?? null : null;
          return (
            <div key={item.id} className="m-timeline__entry">
              {index > 0 && <NextRouteLine route={incoming} color={day.color} />}
              <button
                type="button"
                className="m-stop"
                onClick={() => onOpenPlace(item.placeId)}
                aria-label={`${item.start} ${item.title}，查看地点详情`}
              >
                <span className="m-stop__time">
                  <strong>{item.start}</strong>
                  <span>{item.end}</span>
                </span>
                <span className="m-stop__rail" style={{ "--rail-color": day.color } as CSSProperties} aria-hidden>
                  <span style={{ background: day.color }} />
                </span>
                <span className="m-stop__card">
                  <span className="m-stop__media" aria-hidden>
                    {place.photo ? (
                      <img src={assetUrl(place.photo.src)} alt="" />
                    ) : (
                      <span className="m-stop__media-fallback"><MapPin size={18} strokeWidth={1.6} /></span>
                    )}
                    <span className="m-stop__num">{String(index + 1).padStart(2, "0")}</span>
                  </span>
                  <span className="m-stop__copy">
                    <small>{place.name}</small>
                    <strong>{item.title}</strong>
                    <span>{item.activity}</span>
                    <span className="m-stop__foot">
                      <span>{item.bookingLabel}</span>
                      <span>{formatMinutes(toMinutes(item.end) - toMinutes(item.start))}</span>
                    </span>
                  </span>
                </span>
                <ChevronRight className="m-stop__chevron" size={16} strokeWidth={1.8} aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
      <aside className="m-reminders">
        <span className="eyebrow">TAKE NOTE</span>
        <ul>
          {day.reminders.map((reminder) => <li key={reminder}>{reminder}</li>)}
        </ul>
      </aside>
      <p className="m-itinerary__source">
        路线来自 FOSSGIS / OSRM 路网服务，已静态保存。点线表示这是草案。
      </p>
    </div>
  );
}

function SavedView({
  bundle,
  favoriteIds,
  onToggleFavorite,
  onOpenPlace,
}: {
  bundle: TripBundle;
  favoriteIds: Set<string>;
  onToggleFavorite: (id: string) => void;
  onOpenPlace: (id: string) => void;
}) {
  const saved = bundle.places.places.filter((place) => favoriteIds.has(place.id));
  return (
    <div className="m-saved">
      <p className="eyebrow">SAVED PLACES</p>
      <h1>收藏的地点</h1>
      <p className="m-saved__lead">
        {saved.length > 0
          ? `${saved.length} 个地点 · 收藏只保存在这台设备，不会写回仓库。`
          : "还没有收藏。打开任意地点详情，点书本图标就能留在这里。"}
      </p>
      {saved.length === 0 ? (
        <div className="m-empty">
          <span className="m-empty__icon"><Bookmark size={22} strokeWidth={1.5} aria-hidden /></span>
          <strong>先把想再去一次的地方留下。</strong>
          <p>地图与每日行程里的地点详情都可以收藏。</p>
        </div>
      ) : (
        <div className="m-saved-list">
          {saved.map((place) => (
            <article key={place.id} className="m-saved-card">
              <button type="button" className="m-saved-card__main" onClick={() => onOpenPlace(place.id)}>
                <span className="m-saved-card__media" aria-hidden>
                  {place.photo ? <img src={assetUrl(place.photo.src)} alt="" /> : <MapPin size={20} />}
                </span>
                <span className="m-saved-card__copy">
                  <small>{place.layer === "food" ? "餐饮" : place.layer === "beaches" ? "沙滩" : place.layer === "transport" ? "交通" : "景点"}</small>
                  <strong>{place.name}</strong>
                  <span>{place.why}</span>
                </span>
                <ChevronRight size={17} strokeWidth={1.8} aria-hidden />
              </button>
              <button
                type="button"
                className="m-saved-card__remove"
                aria-label={`取消收藏 ${place.name}`}
                onClick={() => onToggleFavorite(place.id)}
              >
                <BookmarkCheck size={18} strokeWidth={1.8} aria-hidden />
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function MoreView({
  trip,
  bundle,
  onOpenSources,
  onEditItinerary,
}: {
  trip: TripSummary;
  bundle: TripBundle;
  onOpenSources: () => void;
  onEditItinerary?: () => void;
}) {
  return (
    <div className="m-more">
      <p className="eyebrow">MORE</p>
      <h1>更多</h1>
      <p className="m-more__lead">这是 Atlas 的第一阶段设计预览。当前只围绕“行程、地图、执行”三段体验。</p>

      <div className="m-more__group">
        <span className="eyebrow">PLAN DEEPER</span>
        <Link to={`/trips/${trip.slug}/alternatives`} className="m-more-row">
          <span className="m-more-row__icon"><Columns3 size={18} strokeWidth={1.7} aria-hidden /></span>
          <span><strong>候选方案对比</strong><small>三套路线 · 可调权重 · 地图切换</small></span>
          <ChevronRight size={16} strokeWidth={1.7} aria-hidden />
        </Link>
        <Link to={`/trips/${trip.slug}/hotels`} className="m-more-row">
          <span className="m-more-row__icon"><BedDouble size={18} strokeWidth={1.7} aria-hidden /></span>
          <span><strong>住宿对比</strong><small>三家真实候选 · 海岸线位置</small></span>
          <ChevronRight size={16} strokeWidth={1.7} aria-hidden />
        </Link>
        <Link to={`/trips/${trip.slug}/budget`} className="m-more-row">
          <span className="m-more-row__icon"><WalletCards size={18} strokeWidth={1.7} aria-hidden /></span>
          <span><strong>预算管理</strong><small>预计 / 已预订 / 实际，分类与试算</small></span>
          <ChevronRight size={16} strokeWidth={1.7} aria-hidden />
        </Link>
        <Link to={`/trips/${trip.slug}/checklist`} className="m-more-row">
          <span className="m-more-row__icon"><ListChecks size={18} strokeWidth={1.7} aria-hidden /></span>
          <span><strong>行前准备清单</strong><small>10 类待办 · 截止日 · 进度</small></span>
          <ChevronRight size={16} strokeWidth={1.7} aria-hidden />
        </Link>
        {onEditItinerary && (
          <button type="button" className="m-more-row" onClick={onEditItinerary}>
            <span className="m-more-row__icon"><SlidersHorizontal size={18} strokeWidth={1.7} aria-hidden /></span>
            <span><strong>本机调整行程时间</strong><small>改时间并自动检查路线缓冲 · 不改仓库</small></span>
            <ChevronRight size={16} strokeWidth={1.7} aria-hidden />
          </button>
        )}
      </div>

      <div className="m-more__group">
        <span className="eyebrow">TRIP</span>
        <Link to={`/trips/${trip.slug}`} className="m-more-row">
          <span className="m-more-row__icon"><Route size={18} strokeWidth={1.7} aria-hidden /></span>
          <span><strong>打开完整规划工作台</strong><small>在桌面宽度下查看三栏地图与时间轴</small></span>
          <ArrowUpRight size={16} strokeWidth={1.7} aria-hidden />
        </Link>
        <Link to="/" className="m-more-row">
          <span className="m-more-row__icon"><House size={18} strokeWidth={1.7} aria-hidden /></span>
          <span><strong>全部旅行</strong><small>旅行档案首页</small></span>
          <ChevronRight size={16} strokeWidth={1.7} aria-hidden />
        </Link>
      </div>

      <div className="m-more__group">
        <span className="eyebrow">DATA & DESIGN</span>
        <button type="button" className="m-more-row" onClick={onOpenSources}>
          <span className="m-more-row__icon"><Database size={18} strokeWidth={1.7} aria-hidden /></span>
          <span><strong>数据状态与来源</strong><small>官网、OSM 与图片授权</small></span>
          <ChevronRight size={16} strokeWidth={1.7} aria-hidden />
        </button>
        <Link to="/design" className="m-more-row">
          <span className="m-more-row__icon"><Sparkles size={18} strokeWidth={1.7} aria-hidden /></span>
          <span><strong>Design System</strong><small>Editorial Atlas 的颜色、字体与组件</small></span>
          <ChevronRight size={16} strokeWidth={1.7} aria-hidden />
        </Link>
        <div className="m-more-row m-more-row--static">
          <span className="m-more-row__icon"><SunMoon size={18} strokeWidth={1.7} aria-hidden /></span>
          <span><strong>外观</strong><small>浅色更适合白天路上的地图；深色适合夜间查看。</small></span>
          <ThemeToggle />
        </div>
      </div>

      <div className="m-more__foot">
        <span>{bundle.overview.updatedAt} · 数据版本</span>
        <span>{tripStatusLabels[trip.status]} · 草案</span>
      </div>
    </div>
  );
}

export function MobileTripApp({
  trip,
  bundle,
  mode,
  initialTab = "overview",
  initialDate,
  executionClock = null,
  onEditItinerary,
}: MobileTripAppProps) {
  const [tab, setTab] = useState<MobileTab>(initialTab);
  const initialDayDate =
    mode === "execution" && executionClock && bundle.itinerary.days.some((day) => day.date === executionClock.date)
      ? executionClock.date
      : initialDate ?? bundle.itinerary.days[0].date;
  const [activeDate, setActiveDate] = useState(initialDayDate);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const favorites = useFavorites(trip.slug, bundle.places.places);
  const places = bundle.places.places;
  const selectedPlace = selectedPlaceId ? places.find((place) => place.id === selectedPlaceId) ?? null : null;
  const clockDay =
    mode === "execution" && executionClock
      ? bundle.itinerary.days.find((day) => day.date === executionClock.date) ?? null
      : null;
  const currentDay =
    bundle.itinerary.days.find((day) => day.date === activeDate) ?? bundle.itinerary.days[0];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [tab]);

  const switchTab = (next: MobileTab) => {
    setSelectedPlaceId(null);
    setTab(next);
  };

  const openPlace = (id: string) => setSelectedPlaceId(id);

  let body: ReactNode = null;
  if (tab === "overview") {
    if (mode === "execution") {
      body = executionClock && clockDay ? (
        <ExecutionView
          key={`${trip.slug}-${clockDay.date}`}
          trip={trip}
          bundle={bundle}
          day={clockDay}
          clock={executionClock}
          onOpenPlace={openPlace}
          onOpenAdjust={() => setAdjustOpen(true)}
        />
      ) : (
        <PreTripExecution
          trip={trip}
          bundle={bundle}
          onOpenItinerary={() => switchTab("itinerary")}
        />
      );
    } else {
      body = (
        <PlanningOverviewView
          trip={trip}
          bundle={bundle}
          onOpenItinerary={() => switchTab("itinerary")}
          onOpenMap={() => switchTab("map")}
        />
      );
    }
  } else if (tab === "itinerary") {
    body = (
      <MobileItinerary
        bundle={bundle}
        date={activeDate}
        onDateChange={setActiveDate}
        onOpenPlace={openPlace}
      />
    );
  } else if (tab === "map") {
    body = (
      <MapSurface
        bundle={bundle}
        activeDate={activeDate}
        selectedPlaceId={selectedPlaceId}
        onSelectPlace={setSelectedPlaceId}
        favoriteIds={favorites.favoriteIds}
        onToggleFavorite={favorites.toggleFavorite}
        variant="mobile"
        fitKeySuffix="mobile"
      />
    );
  } else if (tab === "saved") {
    body = (
      <SavedView
        bundle={bundle}
        favoriteIds={favorites.favoriteIds}
        onToggleFavorite={favorites.toggleFavorite}
        onOpenPlace={openPlace}
      />
    );
  } else {
    body = (
      <MoreView
        trip={trip}
        bundle={bundle}
        onOpenSources={() => setSourcesOpen(true)}
        onEditItinerary={onEditItinerary}
      />
    );
  }

  return (
    <div className={cx("mobile-app", `mobile-app--${mode}`)} data-mode={mode} data-tab={tab}>
      <header className="mobile-topbar">
        <Brand compact />
        <ModeTag mode={mode} executionClock={executionClock} />
      </header>
      <div ref={scrollRef} className={cx("mobile-app__body", tab === "map" && "is-map")}>
        {body}
      </div>

      {selectedPlace && tab !== "map" && (
        <div
          className="mobile-detail-layer"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedPlaceId(null);
          }}
        >
          <PlaceDetailCard
            place={selectedPlace}
            favorite={favorites.favoriteIds.has(selectedPlace.id)}
            onToggleFavorite={() => favorites.toggleFavorite(selectedPlace.id)}
            onClose={() => setSelectedPlaceId(null)}
            variant="sheet"
          />
        </div>
      )}

      <nav className="mobile-tabbar" aria-label="旅行导航">
        {DAY_TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={cx("mobile-tabbar__item", active && "is-active")}
              onClick={() => switchTab(item.id)}
              aria-current={active ? "page" : undefined}
            >
              <span className="mobile-tabbar__icon"><Icon size={20} strokeWidth={active ? 2 : 1.65} aria-hidden /></span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <SourcesDialog open={sourcesOpen} onClose={() => setSourcesOpen(false)} slug={trip.slug} />

      <Modal
        open={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        eyebrow="PLAN, NOT LOCKED"
        title="此刻还是草案预览"
        size="sm"
      >
        <div className="m-adjust-dialog">
          <p>
            执行模式按设计先只读：当前草案里的时间、顺序、住宿和跨年活动都还没有经过你们确认。临时调整入口不假装能改动已锁定的计划。
          </p>
          <Link to={`/trips/${trip.slug}`} className="btn btn--primary" onClick={() => setAdjustOpen(false)}>
            打开规划工作台
            <ArrowUpRight size={16} strokeWidth={1.8} aria-hidden />
          </Link>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => {
              setAdjustOpen(false);
              switchTab("itinerary");
            }}
          >
            查看今日完整时间轴
          </button>
          <p className="form-hint">等你确认正式方案后，行程编辑、顺序调整与冲突计算再接入这里。</p>
        </div>
      </Modal>
    </div>
  );
}
