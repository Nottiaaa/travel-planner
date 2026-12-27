import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, NavLink, Outlet, useMatch, useNavigate, useOutletContext, useParams } from "react-router-dom";
import {
  BedDouble, Columns3, Database, House, ListChecks, PanelLeftClose, PanelLeftOpen,
  Route, Smartphone, WalletCards,
} from "lucide-react";
import { Brand } from "./Brand";
import { SourcesDialog } from "./SourcesDialog";
import { ThemeToggle } from "./ThemeToggle";
import { cx } from "../lib/cx";
import { getTripBundle } from "../lib/data";
import { formatDateRange } from "../lib/format";
import { useTrips } from "../lib/store";
import { useMediaQuery } from "../lib/useStoredState";
import { crossBorderSlug } from "../../data/trips/2027-new-year/zhuhai-hong-kong";

const MIN_NAV_WIDTH = 220;
const MAX_NAV_WIDTH = 320;
const COLLAPSED_NAV_WIDTH = 76;
const MIN_CENTER_WIDTH = 380;
const MIN_MAP_WIDTH = 360;
const DIVIDER_WIDTHS = 16;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const modules = [
  { path: "alternatives", label: "候选方案", icon: Columns3 },
  { path: "hotels", label: "住宿对比", icon: BedDouble },
  { path: "budget", label: "预算管理", icon: WalletCards },
  { path: "checklist", label: "行前清单", icon: ListChecks },
];

function Divider({ kind, label, width, min, max, onResize }: {
  kind: "nav" | "center";
  label: string;
  width: number;
  min: number;
  max: number;
  onResize: (width: number) => void;
}) {
  const drag = useRef<{ x: number; width: number } | null>(null);
  const resize = (value: number) => onResize(clamp(value, min, max));

  return (
    <div
      className={`resizer resizer--${kind}`}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      tabIndex={0}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, width };
      }}
      onPointerMove={(event) => {
        if (drag.current) resize(drag.current.width + event.clientX - drag.current.x);
      }}
      onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        resize(width + (event.key === "ArrowRight" ? 16 : -16));
      }}
    />
  );
}

type PlannerContext = {
  activeDate: string;
  setActiveDate: (date: string) => void;
  openSources: () => void;
  centerDivider: ReactNode;
};

export function usePlannerLayout() {
  return useOutletContext<PlannerContext>();
}

export function PlannerLayout() {
  const { slug = "" } = useParams();
  return <TripLayout key={slug} slug={slug} />;
}

function TripLayout({ slug }: { slug: string }) {
  const { trips } = useTrips();
  const trip = trips.find((item) => item.slug === slug);
  const bundle = getTripBundle(slug);
  const tripPath = `/trips/${slug}`;
  const isCrossBorder = slug === crossBorderSlug;
  const workbenchPath = isCrossBorder ? `${tripPath}/coast-draft` : tripPath;
  const isTripIndex = Boolean(useMatch({ path: tripPath, end: true }));
  const isWorkbench = Boolean(useMatch({ path: workbenchPath, end: true }));
  const isHistorical = Boolean(useMatch({ path: `${tripPath}/:module`, end: true })?.params.module?.match(/^(coast-draft|coast-hotels|alternatives)$/));
  const showOldNavigation = !isCrossBorder || isHistorical;
  const isCompact = useMediaQuery("(max-width: 1099px)");
  const navigate = useNavigate();
  const days = bundle?.itinerary.days ?? [];
  const [activeDate, setActiveDate] = useState(() => days[0]?.date ?? "");
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth);
  const [navWidth, setNavWidth] = useState(() => clamp(Math.round(window.innerWidth * 0.168), 226, 270));
  const [centerWidth, setCenterWidth] = useState(() => clamp(Math.round(window.innerWidth * 0.38), 390, 590));

  useEffect(() => {
    const updateWidth = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  const navColumn = collapsed ? COLLAPSED_NAV_WIDTH : navWidth;
  const maxCenter = Math.max(MIN_CENTER_WIDTH, viewportWidth - navColumn - DIVIDER_WIDTHS - MIN_MAP_WIDTH);
  const centerColumn = Math.min(centerWidth, maxCenter);
  const maxNav = isWorkbench
    ? clamp(viewportWidth - centerColumn - DIVIDER_WIDTHS - MIN_MAP_WIDTH, MIN_NAV_WIDTH, MAX_NAV_WIDTH)
    : MAX_NAV_WIDTH;

  const openSources = () => setSourcesOpen(true);
  const centerDivider = (
    <Divider kind="center" label="调整行程与地图宽度" min={MIN_CENTER_WIDTH}
      max={maxCenter} width={centerColumn} onResize={setCenterWidth} />
  );
  const outlet = <Outlet context={{ activeDate, setActiveDate, openSources, centerDivider } satisfies PlannerContext} />;
  if (!trip || !bundle || isCompact) return outlet;

  return (
    <div className="planner-layout" style={{
      "--nav-col": `${navColumn}px`,
      "--center-col": `${centerColumn}px`,
    } as CSSProperties}>
      <aside className={cx("wb-sidebar", collapsed && "is-collapsed")} aria-label="旅行工作台导航">
        <div className="wb-sidebar__head">
          <Brand markOnly={collapsed} compact />
          <button
            type="button"
            className="icon-button icon-button--quiet wb-sidebar__collapse"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "展开侧栏" : "折叠侧栏"}
            aria-expanded={!collapsed}
          >
            {collapsed ? <PanelLeftOpen size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}
          </button>
        </div>

        <div className="wb-sidebar__body">
          <nav className="wb-sidebar__nav" aria-label="工作台页面">
            <Link to="/" className="wb-nav-link" title="旅行首页">
              <House size={18} strokeWidth={1.7} aria-hidden />
              <span className="sidebar-label">旅行首页</span>
            </Link>
            {isCrossBorder && (
              <NavLink to={`${tripPath}/cross-border`} className={({ isActive }) =>
                cx("wb-nav-link", (isActive || isTripIndex) && "active")} aria-current={isTripIndex ? "page" : undefined} title="珠港跨年">
                <Route size={18} strokeWidth={1.7} aria-hidden />
                <span className="sidebar-label">珠港跨年</span>
              </NavLink>
            )}
            {showOldNavigation && <NavLink to={workbenchPath} end className="wb-nav-link" title="草案工作台">
              <Route size={18} strokeWidth={1.7} aria-hidden />
              <span className="sidebar-label">草案工作台</span>
            </NavLink>}
            {showOldNavigation && <Link
              to={`${tripPath}/execution?preview=1&at=${encodeURIComponent(`${activeDate}T17:20:00+08:00`)}`}
              className="wb-nav-link"
              title="执行预览"
            >
              <Smartphone size={18} strokeWidth={1.7} aria-hidden />
              <span className="sidebar-label">执行预览</span>
            </Link>}
          </nav>

          <nav className="wb-sidebar__nav wb-sidebar__modules" aria-label="旅行规划模块">
            <span className="eyebrow sidebar-label wb-sidebar__modules-label">深入规划</span>
            {modules.filter(({ path }) => path !== "alternatives" || showOldNavigation)
              .map(({ path, label, icon: Icon }) => (
                <NavLink key={path} to={`${tripPath}/${path === "hotels" && isCrossBorder && isHistorical ? "coast-hotels" : path}`} end className="wb-nav-link wb-nav-link--sub" title={label}>
                  <Icon size={16} strokeWidth={1.7} aria-hidden />
                  <span className="sidebar-label">{label}</span>
                </NavLink>
              ))}
          </nav>

          <div className="wb-sidebar__trip sidebar-label">
            <span className="eyebrow">当前档案</span>
            <strong>{trip.title}</strong>
            <span>{trip.travelers.label} · {formatDateRange(trip.startDate, trip.endDate)}</span>
          </div>

          {showOldNavigation && <div className="wb-sidebar__days">
            <div className="wb-sidebar__section-head sidebar-label">
              <span className="eyebrow">草案 A · 行程日</span>
              <span>{days.length} 天</span>
            </div>
            <div className="wb-days" role="group" aria-label="草案 A 行程日">
              {days.map((day) => {
                const active = isWorkbench && day.date === activeDate;
                return (
                  <button
                    key={day.date}
                    type="button"
                    aria-pressed={active}
                    className={cx("wb-day-link", active && "is-active")}
                    onClick={() => {
                      setActiveDate(day.date);
                      if (!isWorkbench) navigate(workbenchPath);
                    }}
                    title={`${day.label} · ${day.shortTheme}`}
                    aria-label={`${day.label} · ${day.shortTheme}`}
                  >
                    <span className="wb-day-link__color" style={{ background: day.color }} aria-hidden />
                    <span className="wb-day-link__num sidebar-label">{day.label.replace("DAY ", "")}</span>
                    <span className="wb-day-link__theme sidebar-label">{day.shortTheme}</span>
                    <span className="wb-day-link__compact">{day.label.replace("DAY ", "")}</span>
                  </button>
                );
              })}
            </div>
          </div>}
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
          <button type="button" className="wb-sidebar__source" onClick={openSources} title="数据与来源">
            <Database size={17} strokeWidth={1.7} aria-hidden />
            <span className="sidebar-label">数据与来源</span>
          </button>
          <ThemeToggle label={!collapsed} className="wb-sidebar__theme" />
        </div>
      </aside>

      {collapsed ? <div className="planner-layout__divider-gap" aria-hidden /> : (
        <Divider kind="nav" label="调整左侧导航宽度" min={MIN_NAV_WIDTH}
          max={maxNav} width={navWidth} onResize={setNavWidth} />
      )}
      {outlet}
      <SourcesDialog open={sourcesOpen} onClose={() => setSourcesOpen(false)} slug={slug} />
    </div>
  );
}
