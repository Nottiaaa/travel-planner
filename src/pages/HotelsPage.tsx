import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
  ArrowUpRight,
  BedDouble,
  Check,
  ExternalLink,
  Info,
  MapPin,
  X,
} from "lucide-react";
import { PlannerPageShell } from "../components/PlannerPageShell";
import { PlannerUnavailable } from "../components/PlannerUnavailable";
import { StatusBadge } from "../components/StatusBadge";
import { MapCanvas } from "../map/MapCanvas";
import { assetUrl, getTripBundle } from "../lib/data";
import { useTrips } from "../lib/store";
import { cx } from "../lib/cx";
import {
  factStatusLabels,
  formatDateRange,
  formatMinutes,
  weekdayOf,
} from "../lib/format";
import type { FactStatus, HotelCandidate, TripBundle } from "../types/travel";

const FACT_TONE: Record<FactStatus, string> = {
  verified: "verified",
  secondary: "secondary",
  pending: "pending",
};

const TIER_LABELS: Record<HotelCandidate["tier"], string> = {
  premium: "高端",
  upscale: "舒适型",
  midscale: "中档",
  budget: "经济",
};

const RESERVATION_LABELS: Record<HotelCandidate["reservationStatus"], string> = {
  not_booked: "未预订",
  considering: "考虑中",
  reserved: "已预订",
  confirmed: "已确认",
  cancelled: "已取消",
};

function FactState({ status }: { status: FactStatus }) {
  return <span className={cx("fact-state", `fact-state--${FACT_TONE[status]}`)}>{factStatusLabels[status]}</span>;
}

function HotelFacts({ hotel }: { hotel: HotelCandidate }) {
  return (
    <dl className="hotel-facts">
      <div>
        <dt>参考房型与面积</dt>
        <dd>
          {hotel.roomInfo.text} <FactState status={hotel.roomInfo.status} />
        </dd>
      </div>
      <div>
        <dt>景观</dt>
        <dd>
          {hotel.view.text} <FactState status={hotel.view.status} />
        </dd>
      </div>
      <div>
        <dt>设施</dt>
        <dd>
          <span className="hotel-facts__sub">{hotel.facilities.text}</span>
          <FactState status={hotel.facilities.status} />
        </dd>
      </div>
      <div>
        <dt>交通便利程度</dt>
        <dd>
          {hotel.transit.text} <FactState status={hotel.transit.status} />
        </dd>
      </div>
      <div>
        <dt>周边餐饮与夜间服务</dt>
        <dd>
          {hotel.nightlife.text} <FactState status={hotel.nightlife.status} />
        </dd>
      </div>
      <div>
        <dt>指定日期价格</dt>
        <dd>
          <strong className="hotel-facts__price">{hotel.price.text}</strong>
          <span className="hotel-facts__sub">{hotel.price.note}</span>
        </dd>
      </div>
      <div>
        <dt>退订政策</dt>
        <dd>
          {hotel.cancellation.text} <FactState status={hotel.cancellation.status} />
          {hotel.cancellation.note && <span className="hotel-facts__sub">{hotel.cancellation.note}</span>}
        </dd>
      </div>
      <div>
        <dt>预订状态</dt>
        <dd>
          <StatusBadge tone={hotel.reservationStatus === "not_booked" ? "muted" : "warning"}>
            {RESERVATION_LABELS[hotel.reservationStatus]}
          </StatusBadge>
          <span className="hotel-facts__sub">目前没有预订；价格为待核实。</span>
        </dd>
      </div>
    </dl>
  );
}

function HotelDetail({ hotel, bundle }: { hotel: HotelCandidate; bundle: TripBundle }) {
  const photo = hotel.areaPhoto;
  const coveredSourceIds = new Set([...hotel.roomInfo.sourceIds, ...hotel.view.sourceIds, ...hotel.facilities.sourceIds]);
  const displayedSources = hotel.sources.filter((source) => coveredSourceIds.has(source.id)).slice(0, 4);
  const fallbackSources = displayedSources.length ? displayedSources : hotel.sources.slice(0, 3);

  return (
    <article className="hotel-detail" data-hotel-detail={hotel.id}>
      <div className="hotel-detail__photo">
        {photo ? (
          <img src={assetUrl(photo.src)} alt={photo.alt} />
        ) : (
          <div className="hotel-detail__photo-fallback">
            <BedDouble size={28} strokeWidth={1.4} aria-hidden />
            <span>酒店实拍图待补</span>
          </div>
        )}
        <span className="hotel-detail__photo-label">{photo?.label ?? "酒店及房型实拍图待官方授权补充"}</span>
      </div>
      {photo && (
        <p className="hotel-detail__photo-credit">
          周边 / 建筑照片：{photo.credit.author} ·{" "}
          <a href={photo.credit.sourceUrl} target="_blank" rel="noopener noreferrer">
            {photo.credit.license}
          </a>
        </p>
      )}

      <div className="hotel-detail__body">
        <div className="hotel-detail__top">
          <div>
            <span className="eyebrow">
              {hotel.brand} · {TIER_LABELS[hotel.tier]}
            </span>
            <h3>{hotel.name}</h3>
            <p className="hotel-detail__english">{hotel.englishName}</p>
          </div>
          <StatusBadge tone="warning">房价待核实</StatusBadge>
        </div>
        <p className="hotel-detail__address">
          <MapPin size={14} strokeWidth={1.7} aria-hidden /> {hotel.area}
        </p>
        <p className="hotel-detail__best">{hotel.bestFor}</p>

        <HotelFacts hotel={hotel} />

        <div className="hotel-proscons">
          <div>
            <h4>
              <Check size={14} strokeWidth={2} aria-hidden /> 优点
            </h4>
            <ul>
              {hotel.pros.map((pro) => <li key={pro}>{pro}</li>)}
            </ul>
          </div>
          <div>
            <h4>
              <X size={14} strokeWidth={2} aria-hidden /> 缺点 / 待核实
            </h4>
            <ul>
              {hotel.cons.map((con) => <li key={con}>{con}</li>)}
            </ul>
          </div>
        </div>

        <div className="hotel-detail__actions">
          <a className="btn btn--primary" href={hotel.booking.url} target="_blank" rel="noopener noreferrer">
            {hotel.booking.label}
            <ArrowUpRight size={15} strokeWidth={1.8} aria-hidden />
          </a>
          <span className="hotel-detail__action-note">
            {hotel.booking.type === "official"
              ? "官方链接，不代表已预订或当前有房。"
              : "OTA 参考链接（非官方），不代表已预订或当前有房。"}
          </span>
        </div>

        <div className="hotel-detail__sources">
          <span className="eyebrow">来源与核实</span>
          {fallbackSources.map((source) => (
            <a key={source.id} href={source.url} target="_blank" rel="noopener noreferrer">
              {source.title} <ExternalLink size={11} strokeWidth={1.7} aria-hidden />
            </a>
          ))}
          <span>最后核实：{hotel.lastVerifiedAt}</span>
        </div>
      </div>
    </article>
  );
}

export function HotelsPage() {
  const { slug = "" } = useParams();
  const { trips } = useTrips();
  const trip = trips.find((item) => item.slug === slug) ?? null;
  const bundle = getTripBundle(slug);
  const [selectedHotelId, setSelectedHotelId] = useState<string>(() => bundle?.hotels.hotels[0]?.id ?? "");

  const hotelPlaces = useMemo(
    () => bundle ? bundle.places.places.filter((place) => bundle.hotels.hotels.some((hotel) => hotel.placeId === place.id)) : [],
    [bundle],
  );
  const selectedHotel = bundle?.hotels.hotels.find((hotel) => hotel.id === selectedHotelId) ?? bundle?.hotels.hotels[0] ?? null;
  const selectedHotelPlaceId = selectedHotel?.placeId ?? null;

  if (!trip) return <PlannerUnavailable title="没有找到这趟旅行。" message="它可能尚未创建，或链接有误。" />;
  if (!bundle) return <PlannerUnavailable title="还没有住宿数据。" message="这趟旅行尚未建立结构化的 hotels.json。请按 AGENTS.md 补齐数据后再比较酒店。" />;

  const { hotels } = bundle.hotels;
  const stayWindow = bundle.hotels.stayWindow;

  return (
    <PlannerPageShell trip={trip} active="hotels">
      <div className="module-container">
        <header className="module-hero hotel-hero">
          <div>
            <p className="eyebrow">STAY / 3 CANDIDATES · 未预订</p>
            <h1>住哪里，先看它和海岸线的关系。</h1>
          </div>
          <div className="module-hero__side">
            <p>
              三家真实候选酒店，三种住法：贴近海滨泳场、住进吉大中心，或靠近拱北 / 珠海站的赴港动线。
              这里不替你们选，也不编房价。
            </p>
            <div className="hotel-window">
              <span>{formatDateRange(stayWindow.checkIn, stayWindow.checkOut)}</span>
              <span>{stayWindow.nights} 晚 · {weekdayOf(stayWindow.checkIn)}入住 · {weekdayOf(stayWindow.checkOut)}退房</span>
              <StatusBadge tone="warning">日期与房价未确认</StatusBadge>
            </div>
          </div>
        </header>

        <div className="module-note">
          <Info size={16} strokeWidth={1.7} aria-hidden />
          <p>
            {bundle.hotels.disclaimer} 点击表格里的酒店名或地图钉，可以切换下方详情与地图高亮。
          </p>
        </div>

        <section aria-labelledby="hotel-compare-title">
          <div className="module-section-head">
            <div>
              <p className="eyebrow">SIDE BY SIDE</p>
              <h2 id="hotel-compare-title">横向比较</h2>
            </div>
            <p>同一套标准：位置、房型、价格状态、退订与交通。价格未核实时不排名。</p>
          </div>
          <div className="hotel-table-wrap">
            <table className="hotel-table">
              <thead>
                <tr>
                  <th scope="col">比较项</th>
                  {hotels.map((hotel, index) => (
                    <th scope="col" key={hotel.id}>
                      <button
                        type="button"
                        className={cx("hotel-table__name", selectedHotel?.id === hotel.id && "is-active")}
                        onClick={() => setSelectedHotelId(hotel.id)}
                        aria-pressed={selectedHotel?.id === hotel.id}
                      >
                        <span>{String.fromCharCode(65 + index)}</span>
                        {hotel.name}
                      </button>
                      <small>{hotel.area}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">参考房型面积</th>
                  {hotels.map((hotel) => <td key={hotel.id}>{hotel.roomInfo.text}</td>)}
                </tr>
                <tr>
                  <th scope="row">景观</th>
                  {hotels.map((hotel) => <td key={hotel.id}>{hotel.view.text}</td>)}
                </tr>
                <tr>
                  <th scope="row">设施</th>
                  {hotels.map((hotel) => <td key={hotel.id}>{hotel.facilities.text}</td>)}
                </tr>
                <tr>
                  <th scope="row">交通便利</th>
                  {hotels.map((hotel) => <td key={hotel.id}>{hotel.transit.text}</td>)}
                </tr>
                <tr>
                  <th scope="row">夜间服务</th>
                  {hotels.map((hotel) => <td key={hotel.id}>{hotel.nightlife.text}</td>)}
                </tr>
                <tr>
                  <th scope="row">指定日期价格</th>
                  {hotels.map((hotel) => (
                    <td key={hotel.id}>
                      <span className="hotel-table__pending">{hotel.price.text}</span>
                      <small>未查价 · 不引用过期促销</small>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">退订政策</th>
                  {hotels.map((hotel) => <td key={hotel.id}>{hotel.cancellation.text}</td>)}
                </tr>
                <tr>
                  <th scope="row">预订状态</th>
                  {hotels.map((hotel) => <td key={hotel.id}>{RESERVATION_LABELS[hotel.reservationStatus]}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="hotel-detail-layout" aria-label="候选酒店详情与地图">
          <div className="hotel-detail-column">
            <div className="hotel-switcher" role="tablist" aria-label="选择要查看的候选人酒店">
              {hotels.map((hotel, index) => (
                <button
                  key={hotel.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedHotel?.id === hotel.id}
                  className={cx("hotel-switcher__item", selectedHotel?.id === hotel.id && "is-active")}
                  onClick={() => setSelectedHotelId(hotel.id)}
                >
                  <span className="hotel-switcher__letter">{String.fromCharCode(65 + index)}</span>
                  <span>
                    <strong>{hotel.name}</strong>
                    <small>{hotel.area}</small>
                  </span>
                </button>
              ))}
            </div>
            {selectedHotel && <HotelDetail hotel={selectedHotel} bundle={bundle} />}
          </div>

          <aside className="hotel-map-column" aria-label="候选酒店真实位置">
            <div className="hotel-map-head">
              <div>
                <p className="eyebrow">WHERE THEY ARE</p>
                <h2>和海岸线的位置关系</h2>
              </div>
              <span className="map-surface__status">真实坐标 · WGS84</span>
            </div>
            <div className="hotel-map">
              <MapCanvas
                places={hotelPlaces}
                activeDay={null}
                routes={[]}
                routeColor="#C98C6B"
                planStatus="draft"
                selectedPlaceId={selectedHotelPlaceId}
                onSelectPlace={(placeId) => {
                  const hotel = hotels.find((item) => item.placeId === placeId);
                  if (hotel) setSelectedHotelId(hotel.id);
                }}
                fitPlaces={hotelPlaces}
                fitKey="hotel-comparison"
                ariaLabel="候选酒店与海岸线位置交互地图"
              />
              <div className="hotel-map__legend">
                <span className="hotel-map__dot" aria-hidden /> 酒店候选（真实位置） · 点击高亮下方详情
              </div>
            </div>
            <p className="hotel-map-note">
              坐标来自 OpenStreetMap；直线位置不代表交通耗时。价格、房态尚未核实，未预订。
            </p>
          </aside>
        </section>
      </div>
    </PlannerPageShell>
  );
}
