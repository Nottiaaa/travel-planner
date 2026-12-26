import type { ReactNode } from "react";
import type { TripSummary } from "../types/travel";
import { PlannerModuleHeader, type PlannerModuleKey } from "./PlannerModuleHeader";

interface PlannerPageShellProps {
  trip: TripSummary;
  active: PlannerModuleKey;
  children: ReactNode;
}

/** Shared header + page ground for the expanded planning modules. */
export function PlannerPageShell({ trip, active, children }: PlannerPageShellProps) {
  return (
    <div className="module-page">
      <PlannerModuleHeader trip={trip} active={active} />
      <main className="module-main">{children}</main>
    </div>
  );
}
