import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CalendarCheck2,
  Clock3,
  ExternalLink,
  Hourglass,
  ImageOff,
  Info,
  MapPin,
  ShieldCheck,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";
import { assetUrl } from "../lib/data";
import { amapNavigationUrl, googleMapsUrl } from "../lib/geo";
import {
  bookingStatusLabels,
  categoryLabel,
  factStatusLabels,
  formatCoord,
  formatMinutes,
  layerLabels,
} from "../lib/format";
import type { Place } from "../types/travel";
import { cx } from "../lib/cx";

const costLabels: Record<string, string> = {
  free: "免费",
  estimate: "估算",
  pending: "待核实",
};

const factTone: Record<string, string> = {
  verified: "verified",
  secondary: "secondary",
  pending: "pending",
};

interface PlaceDetailCardProps {
  place: Place;
  favorite: boolean;
  onToggleFavorite: () => void;
  onClose: () => void;
  variant?: "drawer" | "sheet";
}

export function PlaceDetailCard({
  place,
  favorite,
  onToggleFavorite,
  onClose,
  variant = "drawer",
}: PlaceDetailCardProps) {
  const amapUrl = amapNavigationUrl(place);
  const googleUrl = googleMapsUrl(place);
  const bookingLabel =
    place.bookingRequired === "not_required"
      ? "通常无需预订"
      : place.bookingRequired === "recommended"
        ? "建议提前确认"
        : place.bookingRequired === "required"
          ? "需要预订 / 预约"
          : "预订要求待核实";

  return (
    <aside
      className={cx("place-detail", `place-detail--${variant}`)}
      aria-label={`${place.name} 地点详情`}
      data-place-detail={place.id}
    >
      <div className="place-detail__scroll">
        <div className="place-detail__photo">
          {place.photo ? (
            <img src={assetUrl(place.photo.src)} alt={place.photo.alt} />
          ) : (
            <div className="place-detail__photo-fallback">
              <ImageOff size={26} strokeWidth={1.5} aria-hidden />
              <span>{place.photoNote ?? "暂无可用实拍图"}</span>
            </div>
          )}
          <div className="place-detail__photo-shade" aria-hidden />
          <button type="button" className="place-detail__close" onClick={onClose} aria-label="关闭地点详情">
            <X size={18} strokeWidth={1.8} aria-hidden />
          </button>
          {place.photo && (
            <a
              className="place-detail__credit"
              href={place.photo.credit.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={`图片：${place.photo.credit.author} · ${place.photo.credit.license}`}
            >
              © {place.photo.credit.author} · {place.photo.credit.license}
            </a>
          )}
        </div>

        <div className="place-detail__content">
          <div className="place-detail__topline">
            <span>{layerLabels[place.layer]}</span>
            <span className="place-detail__topline-dot" aria-hidden>
              ·
            </span>
            <span>{categoryLabel(place.category)}</span>
          </div>

          <div className="place-detail__title-row">
            <div>
              <h3 className="place-detail__title">{place.name}</h3>
              {place.englishName && <p className="place-detail__english">{place.englishName}</p>}
            </div>
            <button
              type="button"
              className={cx("place-detail__favorite", favorite && "is-favorite")}
              onClick={onToggleFavorite}
              aria-pressed={favorite}
              aria-label={favorite ? `取消收藏 ${place.name}` : `收藏 ${place.name}`}
              title={favorite ? "取消收藏" : "收藏"}
            >
              {favorite ? (
                <BookmarkCheck size={19} strokeWidth={1.8} aria-hidden />
              ) : (
                <Bookmark size={19} strokeWidth={1.8} aria-hidden />
              )}
            </button>
          </div>

          <p className="place-detail__address">
            <MapPin size={14} strokeWidth={1.8} aria-hidden />
            <span>{place.address}</span>
          </p>

          <p className="place-detail__why">{place.why}</p>

          <section className="place-detail__section" aria-label="需要留意">
            <h4>
              <TriangleAlert size={14} strokeWidth={1.8} aria-hidden /> 需要留意
            </h4>
            <ul className="place-detail__watchouts">
              {place.watchouts.map((watchout) => (
                <li key={watchout}>{watchout}</li>
              ))}
            </ul>
          </section>

          <dl className="place-detail__facts">
            <div>
              <dt>
                <Clock3 size={14} strokeWidth={1.7} aria-hidden /> 开放 / 营业时间
              </dt>
              <dd>
                {place.hours.text}
                <span className={cx("fact-state", `fact-state--${factTone[place.hours.status]}`)}>
                  {factStatusLabels[place.hours.status]} · {place.hours.verifiedAt}
                </span>
              </dd>
            </div>
            <div>
              <dt>
                <Wallet size={14} strokeWidth={1.7} aria-hidden /> 预计消费
              </dt>
              <dd>
                {place.cost.text}
                <span className={cx("fact-state", `fact-state--${place.cost.status === "free" ? "verified" : place.cost.status === "estimate" ? "estimate" : "pending"}`)}>
                  {costLabels[place.cost.status] ?? place.cost.status}
                </span>
                {place.cost.note && <small>{place.cost.note}</small>}
              </dd>
            </div>
            <div>
              <dt>
                <Hourglass size={14} strokeWidth={1.7} aria-hidden /> 建议停留
              </dt>
              <dd>{formatMinutes(place.suggestedStayMinutes)}</dd>
            </div>
            <div>
              <dt>
                <CalendarCheck2 size={14} strokeWidth={1.7} aria-hidden /> 预约
              </dt>
              <dd>{bookingLabel}</dd>
            </div>
            <div className="place-detail__facts-wide">
              <dt>
                <MapPin size={14} strokeWidth={1.7} aria-hidden /> 坐标 · WGS84
              </dt>
              <dd>{formatCoord(place.coordinates.lat, place.coordinates.lng)}</dd>
            </div>
          </dl>

          {place.hours.note && (
            <p className="place-detail__small-note">
              <Info size={13} strokeWidth={1.7} aria-hidden /> {place.hours.note}
            </p>
          )}

          <div className="place-detail__actions">
            <a className="btn btn--primary" href={amapUrl} target="_blank" rel="noopener noreferrer">
              高德地图导航
              <ArrowUpRight size={15} strokeWidth={1.9} aria-hidden />
            </a>
            <a className="btn btn--secondary" href={googleUrl} target="_blank" rel="noopener noreferrer">
              Google Maps
              <ExternalLink size={14} strokeWidth={1.8} aria-hidden />
            </a>
          </div>
          <p className="place-detail__nav-note">
            高德链接已转换为 GCJ-02；Google Maps 使用 WGS84。链接会打开外部地图应用或网页。
          </p>

          <section className="place-detail__section place-detail__sources" aria-label="来源与核实时间">
            <h4>
              <ShieldCheck size={14} strokeWidth={1.8} aria-hidden /> 来源与核实
            </h4>
            <ul>
              {place.sources.map((source) => (
                <li key={source.id}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.title}
                    <ArrowUpRight size={12} strokeWidth={1.8} aria-hidden />
                  </a>
                  <span>
                    {source.publisher} · 查阅 {source.accessedAt}
                  </span>
                </li>
              ))}
            </ul>
            <p className="place-detail__verified">最后核实：{place.lastVerifiedAt}</p>
          </section>
        </div>
      </div>
    </aside>
  );
}
