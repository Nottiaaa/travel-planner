import type { ReactNode } from "react";
import { cx } from "../lib/cx";

export type BadgeTone = "neutral" | "forest" | "terra" | "sage" | "warning" | "muted" | "slate";

export function StatusBadge({
  children,
  tone = "neutral",
  dot = true,
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={cx("status-badge", `status-badge--${tone}`, className)}>
      {dot && <span className="status-badge__dot" aria-hidden />}
      {children}
    </span>
  );
}

export function badgeToneForTripStatus(status: string): BadgeTone {
  switch (status) {
    case "planning":
      return "forest";
    case "ready":
      return "terra";
    case "traveling":
      return "terra";
    case "completed":
      return "sage";
    case "archived":
    case "idea":
      return "muted";
    default:
      return "neutral";
  }
}
