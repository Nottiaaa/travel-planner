import { useRef, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowUpRight, MapPin, X } from "lucide-react";
import { PlannerPageShell } from "../components/PlannerPageShell";
import { usePlannerLayout } from "../components/PlannerLayout";
import { MapCanvas } from "../map/MapCanvas";
import { getTripBundle } from "../lib/data";
import { amapMarkerUrl } from "../lib/geo";
import { useTrips } from "../lib/store";
import {
  checkedAt, crossBorderPlaces, crossBorderSlug, ctripUrl, holidaySources, mallDining,
  meituanUrl, quotes, stayNights, transportSources, travelDays, type CrossBorderPlace, type StayNight, type StayQuote,
} from "../../data/trips/2027-new-year/zhuhai-hong-kong";
import "../styles/cross-border.css";

const money = (value: number) => `¥${value.toLocaleString("zh-CN")}`;

function ExternalLink({ href, children }: { href: string; children: string }) {
  return <a href={href} target="_blank" rel="noreferrer">{children} <ArrowUpRight size={13} aria-hidden /></a>;
}

function QuotePrice({ quote }: { quote: StayQuote }) {
  return (
    <div className="cross-border__price">
      <strong>{quote.price === null ? "房价待核" : money(quote.price)}</strong>
      {quote.payAtHotel !== undefined && quote.price !== null && (
        <span>到店另付 {money(quote.payAtHotel)} · 合计约 {money(quote.price + quote.payAtHotel)}</span>
      )}
      {quote.checkedAt && <span>
        {quote.checkedAt} {quote.checkedAt === checkedAt ? "查询价" : "旧快照"}
      </span>}
    </div>
  );
}

function PlacePanel({ place, night, onClose }: { place: CrossBorderPlace; night: StayNight | null; onClose: () => void }) {
  const rates = quotes.filter(quote => quote.placeId === place.id && quote.night === night);
  const dining = mallDining[place.id];
  const directions = place.coordinates.lng < 113.9
    ? amapMarkerUrl(place)
    : `https://www.google.com/maps/search/?api=1&query=${place.coordinates.lat},${place.coordinates.lng}`;

  return (
    <aside className="cross-border__pin-detail" aria-label={`${place.name} 地点详情`} data-place-detail={place.id}>
      <button className="icon-button icon-button--quiet cross-border__close" type="button" onClick={onClose} aria-label="关闭地点详情">
        <X size={19} aria-hidden />
      </button>
      <h3>{rates[0]?.name ?? place.name}</h3>
      <p>{place.address}</p>
      {rates.length > 0 && night !== null && (
        <>
          <p>{stayNights[night].dates} · 2 成人 1 间</p>
          <ul className="cross-border__rates">
            {rates.map(quote => <li key={quote.room}><span>{quote.room}</span><QuotePrice quote={quote} /></li>)}
          </ul>
          <ExternalLink href={ctripUrl(rates[0])}>携程查当天房态</ExternalLink>
        </>
      )}
      {dining && (
        <div className="cross-border__dining">
          <p>{dining.detail}</p>
          <div className="cross-border__links">
            <a href={meituanUrl(dining.keyword)}>美团 App 搜索 <ArrowUpRight size={13} aria-hidden /></a>
            <ExternalLink href={dining.url}>{dining.label}</ExternalLink>
          </div>
          <p className="cross-border__muted">搜索词：{dining.keyword}</p>
        </div>
      )}
      <div className="cross-border__links">
        <ExternalLink href={directions}>{place.coordinates.lng < 113.9 ? "高德地图" : "Google Maps"}</ExternalLink>
        <ExternalLink href={place.sources[0].url}>点位来源</ExternalLink>
      </div>
    </aside>
  );
}

function QuoteList({ night, selectedId, onSelect }: {
  night: StayNight; selectedId: string | null; onSelect: (id: string) => void;
}) {
  const grouped = new Map<string, StayQuote[]>();
  for (const quote of quotes) {
    if (quote.night !== night) continue;
    const rates = grouped.get(quote.placeId) ?? [];
    rates.push(quote);
    grouped.set(quote.placeId, rates);
  }
  return (
    <ul className="cross-border__hotels">
      {[...grouped].map(([placeId, rates]) => (
        <li key={placeId} className={selectedId === placeId ? "is-selected" : ""}>
          <div className="cross-border__hotel-name">
            <h3>{rates[0].name}</h3>
            <span>{rates[0].area}</span>
          </div>
          <ul className="cross-border__rates">
            {rates.map(quote => (
              <li key={quote.room}>
                <div><strong>{quote.room}</strong><p>{quote.note}</p></div>
                <QuotePrice quote={quote} />
              </li>
            ))}
          </ul>
          <div className="cross-border__links">
            <button type="button" className="cross-border__locate" aria-pressed={selectedId === placeId}
              onClick={() => onSelect(placeId)}><MapPin size={15} aria-hidden />地图上看</button>
            <ExternalLink href={ctripUrl(rates[0])}>携程查当天房态</ExternalLink>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CrossBorderPage({ hotelsOnly = false }: { hotelsOnly?: boolean }) {
  const { slug = "" } = useParams();
  const { trips } = useTrips();
  const { activeDate, setActiveDate } = usePlannerLayout();
  const [params, setParams] = useSearchParams();
  const trip = trips.find(item => item.slug === slug);
  const bundle = getTripBundle(slug);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [showWholeDay, setShowWholeDay] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);

  if (!trip || !bundle || slug !== crossBorderSlug) return <Navigate to="/" replace />;

  const day = travelDays.find(item => item.date === activeDate) ?? travelDays[0];
  const dayNight = stayNights.findIndex(item => item.start === day.date);
  const hotelNight: StayNight = params.get("night") === "2" ? 1 : 0;
  const night: StayNight | null = hotelsOnly ? hotelNight : dayNight === 0 || dayNight === 1 ? dayNight : null;
  const stops = hotelsOnly ? [] : day.stops;
  const optionalMalls: string[] = !hotelsOnly && day.date === travelDays[0].date ? ["haiyun-city"] : [];
  const hotelIds = quotes.filter(quote => quote.night === night).map(quote => quote.placeId);
  const stopIds = stops.map(stop => stop.id);
  const visibleIds = new Set<string>([...stopIds, ...optionalMalls, ...hotelIds]);
  const places = [...bundle.places.places, ...crossBorderPlaces].filter(place => visibleIds.has(place.id));
  const selectedPlace = places.find(place => place.id === selectedPlaceId);
  const hasCityView = !hotelsOnly && dayNight === 1;
  const fitPlaces = hasCityView && !showWholeDay
    ? places.filter(place => ["ifc", "central-star-ferry", "harbour-city"].includes(place.id))
    : places;
  const dates = hotelsOnly ? stayNights.map(item => item.start) : travelDays.map(item => item.date);

  function changeDate(date: string) {
    setSelectedPlaceId(null);
    setShowWholeDay(false);
    if (hotelsOnly) {
      setParams({ night: date === stayNights[1].start ? "2" : "1" }, { replace: true });
    } else {
      setActiveDate(date);
    }
  }

  function locate(id: string) {
    setSelectedPlaceId(id);
    if (window.matchMedia("(max-width: 760px)").matches) {
      mapRef.current?.scrollIntoView({ block: "start" });
    }
  }

  return (
    <PlannerPageShell trip={trip} active={hotelsOnly ? "hotels" : "cross-border"}>
      <div className="module-container cross-border">
        <header className="cross-border__header">
          <div>
            <h1>{hotelsOnly ? "住宿对比" : "珠港跨年"}</h1>
            <p>{hotelsOnly ? "携程 · 2 成人 · 1 间房 · 每次比 1 晚 · 人民币" : "2026.12.31 – 2027.01.02 · 三天两夜 · 行程草案"}</p>
          </div>
          {!hotelsOnly && <Link className="btn btn--secondary btn--small" to={`/trips/${slug}/hotels?night=${dayNight === 1 ? 2 : 1}`}>看携程住宿对比</Link>}
        </header>

        <div className="cross-border__choices" role="group" aria-label={hotelsOnly ? "选择入住日期" : "选择行程日期"}>
          {dates.map((date, index) => (
            <button type="button" key={date} aria-pressed={date === (hotelsOnly ? stayNights[hotelNight].start : day.date)}
              onClick={() => changeDate(date)}>
              {hotelsOnly ? stayNights[index].label : travelDays[index].label}
              {!hotelsOnly && <span>{travelDays[index].title}</span>}
            </button>
          ))}
        </div>

        {hotelsOnly ? (
          <div className="cross-border__day-info">
            <strong>{stayNights[hotelNight].dates}</strong>
            <p>{travelDays[hotelNight].holiday}。查询价会随账号、优惠和房态变化。</p>
          </div>
        ) : (
          <p className="cross-border__day-info">{day.holiday}</p>
        )}

        <div className="cross-border__layout">
          <div className="cross-border__map-column" ref={mapRef}>
            <div className="cross-border__map">
              <MapCanvas
                places={places}
                activeDay={hotelsOnly ? null : { items: stopIds.map(placeId => ({ placeId })) }}
                routes={[]}
                routeColor="#28574b"
                planStatus="draft"
                selectedPlaceId={selectedPlaceId}
                onSelectPlace={setSelectedPlaceId}
                fitPlaces={fitPlaces}
                fitKey={`${hotelsOnly ? "hotels" : "itinerary"}:${hotelsOnly ? hotelNight : day.date}:${showWholeDay}`}
                ariaLabel={hotelsOnly ? "携程候选酒店地图" : "珠港跨年行程地图"}
                minZoom={8}
                detailOverlay={false}
              />
              {hasCityView && (
                <button type="button" className="btn btn--secondary btn--small cross-border__map-fit" onClick={() => {
                  setSelectedPlaceId(null);
                  setShowWholeDay(value => !value);
                }}>{showWholeDay ? "看香港市区" : "看珠港全程"}</button>
              )}
            </div>
            {selectedPlace && <PlacePanel place={selectedPlace} night={night} onClose={() => setSelectedPlaceId(null)} />}
          </div>

          {hotelsOnly ? <QuoteList night={hotelNight} selectedId={selectedPlaceId} onSelect={locate} /> : (
            <section className="cross-border__day" aria-labelledby="cross-day-title">
              <h2 id="cross-day-title">{day.title}</h2>
              <ol className="cross-border__stops">
                {day.stops.map(stop => {
                  const place = places.find(item => item.id === stop.id);
                  return (
                    <li key={stop.id}>
                      <span>{stop.time}</span>
                      <div>
                        {place && <button type="button" className="cross-border__locate" onClick={() => locate(place.id)}
                          aria-pressed={selectedPlaceId === place.id}><MapPin size={15} aria-hidden />{place.name}</button>}
                        <p>{stop.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
              {"note" in day && <p>{day.note}</p>}
              {night !== null && (
                <div className="cross-border__extras">
                  <Link to={`/trips/${slug}/hotels?night=${night + 1}`}>{stayNights[night].label}住宿对比</Link>
                  {optionalMalls.map(id => <button key={id} type="button" className="cross-border__locate"
                    onClick={() => locate(id)} aria-pressed={selectedPlaceId === id}><MapPin size={15} aria-hidden />海韵城餐饮</button>)}
                </div>
              )}
            </section>
          )}
        </div>

        <footer className="cross-border__sources">
          {hotelsOnly && <p>携程房型区若没显示报价，可在携程日历重新选择上方的入住和退房日期。</p>}
          <div className="cross-border__links">
            {holidaySources.map(source => <ExternalLink key={source.url} href={source.url}>{source.label}</ExternalLink>)}
            {!hotelsOnly && transportSources.map(source => <ExternalLink key={source.url} href={source.url}>{source.label}</ExternalLink>)}
          </div>
          {!hotelsOnly && <Link to={`/trips/${slug}/coast-draft`}>查看旧珠海行程草案</Link>}
        </footer>
      </div>
    </PlannerPageShell>
  );
}
