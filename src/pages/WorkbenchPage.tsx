import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import {
  CarFront,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  Database,
  Footprints,
  House,
  Map as MapIcon,
  MapPin,
  ListChecks,
  PanelLeftClose,
  PanelLeftOpen,
  Route,
  Smartphone,
  Sparkles,
  WalletCards,
  Columns3,
  SlidersHorizontal,
} from "lucide-react";
import { Brand } from "../components/Brand";
import { ThemeToggle } from "../components/ThemeToggle";
import { StatusBadge, badgeToneForTripStatus } from "../components/StatusBadge";
import { SourcesDialog } from "../components/SourcesDialog";
import { ItineraryEditorDialog } from "../components/ItineraryEditorDialog";
import { MapSurface } from "../map/MapSurface";
import { MobileTripApp } from "../mobile/MobileTripApp";
import { assetUrl, getTripBundle } from "../lib/data";
import { cx } from "../lib/cx";
import { useFavorites, useTrips } from "../lib/store";
import { useLocalItinerary } from "../lib/useLocalItinerary";
import { useMediaQuery } from "../lib/useStoredState";
import {
  bookingStatusLabels,
  formatDateCN,
  formatDateRange,
  formatDistance,
  formatMinutes,
  formatStay,
  tripStatusLabels,
  weekdayOf,
} from "../lib/format";
import {
  buildRouteMap,
  getDayStats,
  getRouteGuidance,
  itemDuration,
  routeForItem,
  type DayStats,
} from "../lib/time";
import type {
  ItineraryDay,
  ItineraryItem,
  Place,
  RouteSegment,
  TripBundle,
  TripSummary,
} from "../types/travel";

const COLLAPSED_NAV_WIDTH = 76;
const RESIZER_TOTAL = 16;
const MIN_MAP_WIDTH = 360;
const MIN_CENTER_WIDTH = 380;
const MIN_NAV_WIDTH = 220;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function bookingTone(status: ItineraryItem["bookingStatus"]): "muted" | "warning" | "forest" {
  if (status === "not_required") return "muted";
  if (status === "pending") return "warning";
  return "forest";
}

function RouteConnector({ route, color }: { route: RouteSegment | null; color: string }) {
  if (!route) {
    return (
      <div className="tl-route" role="listitem" aria-label="前往下一站的交通待核实">
        <span aria-hidden />
        <div className="tl-route__rail" aria-hidden>
          <span className="tl-route__rail-line" style={{ background: color }} />
          <span className="tl-route__icon tl-route__icon--pending">?</span>
        </div>
        <div className="tl-route__body">
          <span className="tl-route__main">交通方式待核实</span>
          <span className="tl-route__sub">不绘制未核实的路线</span>
        </div>
      </div>
    );
  }
  const isWalk = route.mode === "walk";
  const ModeIcon = isWalk ? Footprints : CarFront;
  return (
    <div
      className="tl-route"
      role="listitem"
      aria-label={`${route.modeLabel} ${route.durationMinutes ?? "待核实"} 分钟，${formatDistance(route.distanceMeters)}`}
    >
      <span aria-hidden />
      <div className="tl-route__rail" aria-hidden>
        <span className="tl-route__rail-line" style={{ background: color }} />
        <span className="tl-route__icon">
          <ModeIcon size={14} strokeWidth={1.9} />
        </span>
      </div>
      <div className="tl-route__body">
        <span className="tl-route__main">
          {getRouteGuidance(route)}
          <span aria-hidden> · </span>
          {formatDistance(route.distanceMeters)}
        </span>
        <span className="tl-route__sub">
          {route.transfers === 0 ? "直达" : `${route.transfers} 次换乘`}
          {route.viaSummary ? ` · ${route.viaSummary}` : ""} ·{" "}
          {route.status === "calculated" ? "OSRM 已计算" : "待核实"}
        </span>
      </div>
    </div>
  );
}

interface TimelineStopProps {
  item: ItineraryItem;
  index: number;
  place: Place;
  color: string;
  selected: boolean;
  onSelect: () => void;
  setRef: (node: HTMLButtonElement | null) => void;
}

function TimelineStop({ item, index, place, color, selected, onSelect, setRef }: TimelineStopProps) {
  return (
    <div className="tl-stop" role="listitem" id={`stop-${item.id}`}>
      <div className="tl-stop__time" aria-label={`${item.start} 到 ${item.end}`}>
        <strong>{item.start}</strong>
        <span>— {item.end}</span>
      </div>
      <div className="tl-stop__rail" aria-hidden>
        <span className="tl-stop__rail-line" style={{ background: color }} />
        <span className="tl-stop__dot" style={{ background: selected ? "var(--terra)" : color }} />
      </div>
      <button
        ref={setRef}
        type="button"
        className={cx("tl-card", selected && "is-selected")}
        onClick={onSelect}
        aria-pressed={selected}
        aria-label={`第 ${index + 1} 站，${item.title}，${item.start} 到 ${item.end}，点击在地图上定位`}
      >
        <span className="tl-card__media" aria-hidden>
          {place.photo ? (
            <img src={assetUrl(place.photo.src)} alt="" />
          ) : (
            <span className="tl-card__media-fallback">
              <MapPin size={21} strokeWidth={1.5} />
            </span>
          )}
          <span className="tl-card__number">{String(index + 1).padStart(2, "0")}</span>
        </span>
        <span className="tl-card__content">
          <span className="tl-card__meta">
            <span>{place.name}</span>
            <span>{formatMinutes(itemDuration(item))}</span>
          </span>
          <strong className="tl-card__title">{item.title}</strong>
          <span className="tl-card__copy">{item.activity}</span>
          <span className="tl-card__footer">
            <StatusBadge tone={bookingTone(item.bookingStatus)} dot={false}>
              {bookingStatusLabels[item.bookingStatus] ?? item.bookingLabel}
            </StatusBadge>
            <span className="tl-card__locate">
              <MapPin size={12} strokeWidth={1.8} aria-hidden />
              地图定位
            </span>
          </span>
        </span>
      </button>
    </div>
  );
}

function DayStatsRow({ stats }: { stats: DayStats }) {
  const estimate = stats.estimateMax > 0 ? `¥${stats.estimateMin}–${stats.estimateMax}` : "未计";
  return (
    <div className="day-stats" aria-label="当日行程统计">
      <div>
        <span className="eyebrow">交通</span>
        <strong>{formatMinutes(stats.transportMinutes)}</strong>
      </div>
      <div>
        <span className="eyebrow">停留</span>
        <strong>{formatMinutes(stats.stayMinutes)}</strong>
      </div>
      <div>
        <span className="eyebrow">留白与缓冲</span>
        <strong>{formatMinutes(stats.slackMinutes)}</strong>
      </div>
      <div>
        <span className="eyebrow">{stats.estimateMax > 0 ? "餐饮预留 · 2 人" : "费用"}</span>
        <strong>{estimate}</strong>
      </div>
    </div>
  );
}

function EmptyLocalTrip({ trip }: { trip: TripSummary }) {
  return (
    <div className="empty-trip-page">
      <header className="empty-trip-page__header">
        <Brand />
        <Link to="/" className="btn btn--secondary btn--small">
          <House size={15} strokeWidth={1.7} aria-hidden /> 返回旅行首页
        </Link>
      </header>
      <main className="empty-trip-page__body">
        <p className="eyebrow">LOCAL DRAFT · NO STRUCTURED DATA YET</p>
        <h1>{trip.title}</h1>
        <p>
          这是你在本机新建的旅行。它目前只有项目摘要，还没有可用的地点、路线或每日行程数据。
        </p>
        <div className="empty-trip-page__note">
          <Sparkles size={18} strokeWidth={1.6} aria-hidden />
          <div>
            <strong>下一步：让 AI 建立结构化档案</strong>
            <p>
              按仓库 AGENTS.md 的流程，在 <code>data/trips/{trip.slug}/</code> 下创建 overview、places、routes、
              itinerary 和 checklist JSON，再校验并部署。浏览器里的本地新建不会自动写入仓库。
            </p>
          </div>
        </div>
        <Link to="/" className="btn btn--primary">
          回到旅行首页
        </Link>
      </main>
    </div>
  );
}

export function WorkbenchPage() {
  const { slug = "" } = useParams();
  const { trips } = useTrips();
  const trip = trips.find((item) => item.slug === slug) ?? null;
  const baseBundle = getTripBundle(slug);
  const localItinerary = useLocalItinerary(
    slug,
    baseBundle?.itinerary ?? null,
    baseBundle?.routes.segments ?? [],
  );
  const bundle = useMemo(
    () =>
      baseBundle
        ? { ...baseBundle, itinerary: localItinerary.itinerary ?? baseBundle.itinerary }
        : null,
    [baseBundle, localItinerary.itinerary],
  );
  const isMobile = useMediaQuery("(max-width: 1099px)");
  const [activeDate, setActiveDate] = useState(() => bundle?.itinerary.days[0]?.date ?? "");
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [mapFullscreen, setMapFullscreen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [navWidth, setNavWidth] = useState(() =>
    typeof window === "undefined" ? 242 : clamp(Math.round(window.innerWidth * 0.168), 226, 270),
  );
  const [centerWidth, setCenterWidth] = useState(() =>
    typeof window === "undefined" ? 546 : clamp(Math.round(window.innerWidth * 0.38), 390, 590),
  );
  const workbenchRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stopRefs = useRef(new Map<string, HTMLButtonElement>());
  const favorites = useFavorites(slug, bundle?.places.places ?? []);

  const activeDay = useMemo(
    () => bundle?.itinerary.days.find((day) => day.date === activeDate) ?? bundle?.itinerary.days[0] ?? null,
    [bundle, activeDate],
  );

  useEffect(() => {
    if (!activeDay) return;
    if (bundle && !bundle.itinerary.days.some((day) => day.date === activeDate)) {
      setActiveDate(bundle.itinerary.days[0].date);
    }
  }, [activeDate, activeDay, bundle]);

  useEffect(() => {
    if (!mapFullscreen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMapFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mapFullscreen]);

  const navCol = navCollapsed ? COLLAPSED_NAV_WIDTH : navWidth;
  const maxCenter = Math.max(
    MIN_CENTER_WIDTH,
    (typeof window === "undefined" ? 1440 : window.innerWidth) - navCol - RESIZER_TOTAL - MIN_MAP_WIDTH,
  );
  const effectiveCenter = clamp(centerWidth, MIN_CENTER_WIDTH, maxCenter);

  const gridStyle = {
    "--nav-col": `${navCol}px`,
    "--center-col": `${effectiveCenter}px`,
  } as CSSProperties;

  const startResize = (target: "nav" | "center") => (event: ReactPointerEvent<HTMLDivElement>) => {
    if (target === "nav" && navCollapsed) return;
    event.preventDefault();
    const startX = event.clientX;
    const startNav = navWidth;
    const startCenter = effectiveCenter;
    document.body.classList.add("is-resizing");

    const width = window.innerWidth;
    const onMove = (moveEvent: PointerEvent) => {
      const delta = moveEvent.clientX - startX;
      if (target === "nav") {
        const maxNav = Math.max(MIN_NAV_WIDTH, width - effectiveCenter - RESIZER_TOTAL - MIN_MAP_WIDTH);
        setNavWidth(clamp(startNav + delta, MIN_NAV_WIDTH, Math.min(320, maxNav)));
      } else {
        const maxCenterAtDrag = Math.max(MIN_CENTER_WIDTH, width - navCol - RESIZER_TOTAL - MIN_MAP_WIDTH);
        setCenterWidth(clamp(startCenter + delta, MIN_CENTER_WIDTH, maxCenterAtDrag));
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.body.classList.remove("is-resizing");
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const resizeWithKeyboard = (target: "nav" | "center") => (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 16 : -16;
    if (target === "nav") {
      if (navCollapsed) return;
      const maxNav = Math.max(MIN_NAV_WIDTH, window.innerWidth - effectiveCenter - RESIZER_TOTAL - MIN_MAP_WIDTH);
      setNavWidth((value) => clamp(value + delta, MIN_NAV_WIDTH, Math.min(320, maxNav)));
    } else {
      const maxCenterNow = Math.max(MIN_CENTER_WIDTH, window.innerWidth - navCol - RESIZER_TOTAL - MIN_MAP_WIDTH);
      setCenterWidth((value) => clamp(value + delta, MIN_CENTER_WIDTH, maxCenterNow));
    }
  };

  if (!trip) {
    return (
      <div className="empty-trip-page">
        <header className="empty-trip-page__header">
          <Brand />
        </header>
        <main className="empty-trip-page__body">
          <p className="eyebrow">NOT FOUND</p>
          <h1>没有找到这趟旅行。</h1>
          <p>它可能尚未创建，或链接有误。</p>
          <Link to="/" className="btn btn--primary">
            返回旅行首页
          </Link>
        </main>
      </div>
    );
  }

  if (!bundle) return <EmptyLocalTrip trip={trip} />;

  const editorDialog = baseBundle ? (
    <ItineraryEditorDialog
      open={editOpen}
      onClose={() => setEditOpen(false)}
      slug={slug}
      base={baseBundle.itinerary}
      currentDays={localItinerary.days}
      routes={baseBundle.routes.segments}
      travelers={baseBundle.overview.travelers.count}
      isCustom={localItinerary.isCustom}
      defaultDate={activeDate}
      onApply={localItinerary.applyDays}
      onReset={localItinerary.clearLocalDays}
    />
  ) : null;

  if (isMobile) {
    return (
      <>
        <MobileTripApp
          trip={trip}
          bundle={bundle}
          mode="planning"
          initialTab="itinerary"
          initialDate={activeDate}
          onEditItinerary={() => setEditOpen(true)}
        />
        {editorDialog}
      </>
    );
  }

  const places = bundle.places.places;
  const placeMap = new Map(places.map((place) => [place.id, place]));
  const routeMap = buildRouteMap(bundle.routes.segments);
  const currentDay = activeDay ?? bundle.itinerary.days[0];
  const stats = getDayStats(currentDay, bundle.routes.segments, bundle.overview.travelers.count);
  const selectedPlace = selectedPlaceId ? placeMap.get(selectedPlaceId) ?? null : null;

  const changeDay = (date: string) => {
    if (date === activeDate) return;
    setActiveDate(date);
    setSelectedPlaceId(null);
    window.requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    });
  };

  const selectTimelineItem = (placeId: string) => {
    setSelectedPlaceId((previous) => (previous === placeId ? null : placeId));
    const node = stopRefs.current.get(placeId);
    if (node && selectedPlaceId !== placeId) {
      window.requestAnimationFrame(() => {
        node.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
      });
    }
  };

  return (
    <div
      ref={workbenchRef}
      className={cx("workbench", mapFullscreen && "is-map-fullscreen")}
      style={gridStyle}
      data-active-date={currentDay.date}
    >
      <aside className={cx("wb-sidebar", navCollapsed && "is-collapsed")} aria-label="旅行工作台导航">
        <div className="wb-sidebar__head">
          <Brand markOnly={navCollapsed} compact />
          <button
            type="button"
            className="icon-button icon-button--quiet wb-sidebar__collapse"
            onClick={() => setNavCollapsed((value) => !value)}
            aria-label={navCollapsed ? "展开侧栏" : "折叠侧栏"}
            title={navCollapsed ? "展开侧栏" : "折叠侧栏"}
          >
            {navCollapsed ? <PanelLeftOpen size={18} strokeWidth={1.8} aria-hidden /> : <PanelLeftClose size={18} strokeWidth={1.8} aria-hidden />}
          </button>
        </div>

        <nav className="wb-sidebar__nav" aria-label="工作台页面">
          <Link to="/" className="wb-nav-link" title="旅行首页">
            <House size={18} strokeWidth={1.7} aria-hidden />
            <span className="sidebar-label">旅行首页</span>
          </Link>
          <NavLink to={`/trips/${slug}`} end className={({ isActive }) => cx("wb-nav-link", isActive && "is-active")} title="草案工作台">
            <Route size={18} strokeWidth={1.7} aria-hidden />
            <span className="sidebar-label">草案工作台</span>
          </NavLink>
          <Link
            to={`/trips/${slug}/execution?preview=1&at=${encodeURIComponent(`${currentDay.date}T17:20:00+08:00`)}`}
            className="wb-nav-link"
            title="执行预览"
          >
            <Smartphone size={18} strokeWidth={1.7} aria-hidden />
            <span className="sidebar-label">执行预览</span>
          </Link>
        </nav>

        <nav className="wb-sidebar__nav wb-sidebar__modules" aria-label="旅行规划模块">
          <span className="eyebrow sidebar-label wb-sidebar__modules-label">深入规划</span>
          {slug === "2027-new-year" && (
            <Link to={`/trips/${slug}/cross-border`} className="wb-nav-link wb-nav-link--sub" title="珠港跨年">
              <Route size={16} strokeWidth={1.7} aria-hidden />
              <span className="sidebar-label">珠港跨年</span>
            </Link>
          )}
          <Link to={`/trips/${slug}/alternatives`} className="wb-nav-link wb-nav-link--sub" title="候选方案对比">
            <Columns3 size={16} strokeWidth={1.7} aria-hidden />
            <span className="sidebar-label">候选方案</span>
          </Link>
          <Link to={`/trips/${slug}/hotels`} className="wb-nav-link wb-nav-link--sub" title="住宿对比">
            <BedDouble size={16} strokeWidth={1.7} aria-hidden />
            <span className="sidebar-label">住宿对比</span>
          </Link>
          <Link to={`/trips/${slug}/budget`} className="wb-nav-link wb-nav-link--sub" title="预算管理">
            <WalletCards size={16} strokeWidth={1.7} aria-hidden />
            <span className="sidebar-label">预算管理</span>
          </Link>
          <Link to={`/trips/${slug}/checklist`} className="wb-nav-link wb-nav-link--sub" title="行前准备清单">
            <ListChecks size={16} strokeWidth={1.7} aria-hidden />
            <span className="sidebar-label">行前清单</span>
          </Link>
        </nav>

        <div className="wb-sidebar__trip sidebar-label">
          <span className="eyebrow">当前档案</span>
          <strong>{trip.title}</strong>
          <span>
            {trip.travelers.label} · {formatDateRange(trip.startDate, trip.endDate)}
          </span>
        </div>

        <div className="wb-sidebar__days">
          <div className="wb-sidebar__section-head sidebar-label">
            <span className="eyebrow">行程日</span>
            <span>{bundle.itinerary.days.length} 天</span>
          </div>
          <div className="wb-days" role="tablist" aria-label="选择行程日" aria-orientation="vertical">
            {bundle.itinerary.days.map((day) => {
              const active = day.date === currentDay.date;
              return (
                <button
                  key={day.date}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={cx("wb-day-link", active && "is-active")}
                  onClick={() => changeDay(day.date)}
                  title={`${day.label} · ${day.shortTheme}`}
                >
                  <span className="wb-day-link__color" style={{ background: day.color }} aria-hidden />
                  <span className="wb-day-link__num sidebar-label">{day.label.replace("DAY ", "0") === "01" ? "01" : day.label.replace("DAY ", "")}</span>
                  <span className="wb-day-link__copy sidebar-label">
                    <strong>{day.label}</strong>
                    <span>{day.shortTheme}</span>
                  </span>
                  <span className="wb-day-link__compact">{day.label.replace("DAY ", "")}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="wb-sidebar__foot">
          <div className="wb-sidebar__progress sidebar-label">
            <div>
              <span className="eyebrow">规划进度</span>
              <strong>{trip.progress.percent}%</strong>
            </div>
            <span className="progress-line" aria-hidden>
              <span style={{ width: `${trip.progress.percent}%` }} />
            </span>
            <small>{trip.progress.label}</small>
          </div>
          <button type="button" className="wb-sidebar__source" onClick={() => setSourcesOpen(true)} title="数据与来源">
            <Database size={17} strokeWidth={1.7} aria-hidden />
            <span className="sidebar-label">数据与来源</span>
          </button>
          <ThemeToggle label={!navCollapsed} className="wb-sidebar__theme" />
        </div>
      </aside>

      <div
        className="resizer resizer--nav"
        role="separator"
        aria-orientation="vertical"
        aria-label="调整左侧导航宽度"
        aria-valuemin={MIN_NAV_WIDTH}
        aria-valuemax={320}
        aria-valuenow={navWidth}
        tabIndex={0}
        onPointerDown={startResize("nav")}
        onKeyDown={resizeWithKeyboard("nav")}
      />

      <main className="wb-main" aria-label="每日行程工作台">
        <header className="wb-topbar">
          <div className="wb-topbar__left">
            <Link to="/" className="wb-topbar__back" aria-label="返回旅行首页">
              <ChevronLeft size={17} strokeWidth={1.8} aria-hidden />
            </Link>
            <span className="eyebrow">2027 跨年海岸</span>
            <span className="wb-topbar__slash" aria-hidden>/</span>
            <span className="wb-topbar__file">草案 A</span>
            <StatusBadge tone={badgeToneForTripStatus(trip.status)}>{tripStatusLabels[trip.status]}</StatusBadge>
            {localItinerary.isCustom && <StatusBadge tone="warning">本机时间调整</StatusBadge>}
          </div>
          <div className="wb-topbar__right">
            <button type="button" className="text-button wb-topbar__edit" onClick={() => setEditOpen(true)}>
              <SlidersHorizontal size={14} strokeWidth={1.7} aria-hidden />
              本机编辑
            </button>
            <button type="button" className="text-button wb-topbar__source" onClick={() => setSourcesOpen(true)}>
              <Database size={14} strokeWidth={1.7} aria-hidden />
              数据与来源
            </button>
          </div>
        </header>

        <div className="wb-scroll" ref={scrollRef} tabIndex={-1}>
          <div className="wb-content">
            <div className="day-tabs" role="tablist" aria-label="按日期查看行程">
              {bundle.itinerary.days.map((day) => {
                const active = day.date === currentDay.date;
                return (
                  <button
                    key={day.date}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={cx("day-tab", active && "is-active")}
                    onClick={() => changeDay(day.date)}
                    style={{ "--day-color": day.color } as CSSProperties}
                  >
                    <span className="day-tab__label">{day.label}</span>
                    <span className="day-tab__date">{formatDateCN(day.date)} · {weekdayOf(day.date)}</span>
                    <span className="day-tab__theme">{day.shortTheme}</span>
                  </button>
                );
              })}
            </div>

            <header className="day-header">
              <div className="day-header__top">
                <span className="eyebrow">
                  {currentDay.label} · {formatDateCN(currentDay.date, true)}
                </span>
                <span className="draft-label">
                  <span aria-hidden /> 草案 · 待确认
                </span>
              </div>
              <h1>{currentDay.theme}</h1>
              <p className="day-header__summary">{currentDay.summary}</p>
              <DayStatsRow stats={stats} />
            </header>

            {stats.warningCount > 0 && (
              <div className="draft-banner" role="status">
                <p>时间缓冲有 {stats.warningCount} 处待确认。</p>
              </div>
            )}

            <div className="timeline" role="list" aria-label={`${currentDay.label} 行程时间轴`}>
              {currentDay.items.map((item, index) => {
                const place = placeMap.get(item.placeId);
                if (!place) return null;
                const incoming = routeForItem(item, routeMap);
                return (
                  <Fragment key={item.id}>
                    {index > 0 && <RouteConnector route={incoming} color={currentDay.color} />}
                    <TimelineStop
                      item={item}
                      index={index}
                      place={place}
                      color={currentDay.color}
                      selected={selectedPlaceId === item.placeId}
                      onSelect={() => selectTimelineItem(item.placeId)}
                      setRef={(node) => {
                        if (node) stopRefs.current.set(item.placeId, node);
                        else stopRefs.current.delete(item.placeId);
                      }}
                    />
                  </Fragment>
                );
              })}
            </div>

            <aside className="day-reminders" aria-labelledby="day-reminders-title">
              <div className="day-reminders__intro">
                <span className="eyebrow">TAKE NOTE</span>
                <h2 id="day-reminders-title">提醒</h2>
              </div>
              <ul>
                {currentDay.reminders.map((reminder) => (
                  <li key={reminder}>{reminder}</li>
                ))}
              </ul>
            </aside>

            <footer className="wb-footnote">
              <span>
                <span className="wb-footnote__status" aria-hidden /> 核实于 {bundle.overview.updatedAt}
              </span>
              <span>地图 © OpenStreetMap contributors</span>
              <span>路线 FOSSGIS / OSRM</span>
            </footer>
          </div>
        </div>
      </main>

      <div
        className="resizer resizer--center"
        role="separator"
        aria-orientation="vertical"
        aria-label="调整行程与地图宽度"
        aria-valuemin={MIN_CENTER_WIDTH}
        aria-valuemax={Math.round(maxCenter)}
        aria-valuenow={Math.round(effectiveCenter)}
        tabIndex={0}
        onPointerDown={startResize("center")}
        onKeyDown={resizeWithKeyboard("center")}
      />

      <div className="wb-map" aria-label="当前行程地图区域">
        <MapSurface
          bundle={bundle}
          activeDate={currentDay.date}
          selectedPlaceId={selectedPlaceId}
          onSelectPlace={setSelectedPlaceId}
          favoriteIds={favorites.favoriteIds}
          onToggleFavorite={favorites.toggleFavorite}
          isFullscreen={mapFullscreen}
          onToggleFullscreen={() => setMapFullscreen((value) => !value)}
          variant="workbench"
        />
      </div>

      <SourcesDialog open={sourcesOpen} onClose={() => setSourcesOpen(false)} slug={slug} />
      {editorDialog}
    </div>
  );
}
