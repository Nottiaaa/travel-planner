import { NavLink, Link } from "react-router-dom";
import { House } from "lucide-react";
import type { TripSummary } from "../types/travel";
import { Brand } from "./Brand";
import { ThemeToggle } from "./ThemeToggle";
import { crossBorderSlug } from "../../data/trips/2027-new-year/zhuhai-hong-kong";

const NAV = [
  { key: "workbench", label: "工作台", suffix: "" },
  { key: "cross-border", label: "珠港跨年", suffix: "/cross-border" },
  { key: "alternatives", label: "候选方案", suffix: "/alternatives" },
  { key: "hotels", label: "住宿", suffix: "/hotels" },
  { key: "budget", label: "预算", suffix: "/budget" },
  { key: "checklist", label: "行前清单", suffix: "/checklist" },
] as const;

export type PlannerModuleKey = (typeof NAV)[number]["key"];

export function PlannerModuleHeader({ trip, active }: { trip: TripSummary; active: PlannerModuleKey }) {
  return (
    <header className="module-header">
      <div className="module-header__inner">
        <div className="module-header__brand">
          <Brand compact />
          <span className="module-header__trip">{trip.title}</span>
        </div>
        <nav className="module-nav" aria-label="旅行规划模块">
          {NAV.filter(item => trip.slug === crossBorderSlug
            ? item.key !== "workbench" && item.key !== "alternatives"
            : item.key !== "cross-border").map((item) => (
            <NavLink
              key={item.key}
              to={`/trips/${trip.slug}${item.suffix}`}
              end={item.suffix === ""}
              className={({ isActive }) => `module-nav__link${isActive || active === item.key ? " is-active" : ""}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="module-header__actions">
          <Link to="/" className="icon-button icon-button--quiet" aria-label="全部旅行">
            <House size={17} strokeWidth={1.7} aria-hidden />
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
