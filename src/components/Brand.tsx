import { Link } from "react-router-dom";
import { assetUrl } from "../lib/data";
import { cx } from "../lib/cx";

interface BrandProps {
  markOnly?: boolean;
  compact?: boolean;
  inverted?: boolean;
  to?: string;
  className?: string;
}

export function Brand({ markOnly = false, compact = false, inverted = false, to = "/", className }: BrandProps) {
  return (
    <Link
      to={to}
      aria-label="Atlas — 返回旅行首页"
      className={cx("brand", compact && "brand--compact", inverted && "brand--inverted", markOnly && "brand--mark-only", className)}
    >
      <img src={assetUrl("favicon.svg")} alt="" className="brand__mark" width="30" height="30" />
      {!markOnly && (
        <span className="brand__type">
          <span className="brand__word">Atlas</span>
          {!compact && <span className="brand__sub">PRIVATE TRAVEL OFFICE</span>}
        </span>
      )}
    </Link>
  );
}
