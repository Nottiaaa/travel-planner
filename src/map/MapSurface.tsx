import { useEffect, useMemo, useState } from "react";
import {
  Layers3,
  LocateFixed,
  Maximize2,
  Minimize2,
  X,
} from "lucide-react";
import type { LayerFilter, Place, TripBundle } from "../types/travel";
import { cx } from "../lib/cx";
import { layerDescriptions, layerLabels } from "../lib/format";
import { layerGlyph } from "./mapIcons";
import { MapCanvas } from "./MapCanvas";
import { PlaceDetailCard } from "./PlaceDetailCard";

const LAYER_ORDER: LayerFilter[] = ["all", "sights", "beaches", "food", "transport", "stay"];

interface MapSurfaceProps {
  bundle: TripBundle;
  activeDate: string;
  selectedPlaceId: string | null;
  onSelectPlace: (id: string | null) => void;
  favoriteIds: Set<string>;
  onToggleFavorite: (id: string) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  variant?: "workbench" | "mobile";
  fitKeySuffix?: string;
}

export function MapSurface({
  bundle,
  activeDate,
  selectedPlaceId,
  onSelectPlace,
  favoriteIds,
  onToggleFavorite,
  isFullscreen = false,
  onToggleFullscreen,
  variant = "workbench",
  fitKeySuffix = "",
}: MapSurfaceProps) {
  const [layer, setLayer] = useState<LayerFilter>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [fitNonce, setFitNonce] = useState(0);
  const places = bundle.places.places;
  const activeDay = bundle.itinerary.days.find((day) => day.date === activeDate) ?? bundle.itinerary.days[0];

  const layerCounts = useMemo(() => {
    const counts: Record<LayerFilter, number> = { all: places.length, sights: 0, beaches: 0, food: 0, transport: 0, stay: 0 };
    for (const place of places) counts[place.layer] += 1;
    return counts;
  }, [places]);

  const filteredPlaces = useMemo(
    () => (layer === "all" ? places : places.filter((place) => place.layer === layer)),
    [layer, places],
  );
  const activePlaceIds = useMemo(() => new Set(activeDay.items.map((item) => item.placeId)), [activeDay]);
  const dayPlaces = useMemo(() => places.filter((place) => activePlaceIds.has(place.id)), [places, activePlaceIds]);
  const dayRoutes = useMemo(
    () => bundle.routes.segments.filter((route) => route.day === activeDate),
    [bundle.routes.segments, activeDate],
  );

  const visibleRoutes = layer === "all" ? dayRoutes : [];
  const fitPlaces = layer === "all" ? dayPlaces : filteredPlaces;
  const selectedPlace = selectedPlaceId ? places.find((place) => place.id === selectedPlaceId) ?? null : null;
  const selectedVisible = selectedPlace && filteredPlaces.some((place) => place.id === selectedPlace.id) ? selectedPlace : null;

  useEffect(() => {
    if (selectedPlaceId && !filteredPlaces.some((place) => place.id === selectedPlaceId)) {
      onSelectPlace(null);
    }
  }, [filteredPlaces, onSelectPlace, selectedPlaceId]);

  useEffect(() => {
    if (!filterOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setFilterOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [filterOpen]);

  const changeLayer = (next: LayerFilter) => {
    setLayer(next);
    setFilterOpen(false);
    onSelectPlace(null);
  };

  const fitKey = [activeDate, layer, isFullscreen ? "full" : "inline", fitNonce, fitKeySuffix].join("|");

  return (
    <section
      className={cx("map-surface", `map-surface--${variant}`, isFullscreen && "is-fullscreen")}
      aria-label="地图与路线"
    >
      <MapCanvas
        places={filteredPlaces}
        activeDay={layer === "all" ? activeDay : null}
        routes={visibleRoutes}
        routeColor={activeDay.color}
        planStatus={bundle.itinerary.status}
        selectedPlaceId={selectedPlaceId}
        onSelectPlace={onSelectPlace}
        fitPlaces={fitPlaces}
        fitKey={fitKey}
      />

      <div className="map-surface__bar">
        <div className="map-surface__context">
          <span className="eyebrow">
            {isFullscreen ? "FULL MAP" : "ATLAS MAP"} · {layerLabels[layer]}
          </span>
          <div className="map-surface__title">
            {bundle.overview.destination.name}
            <span aria-hidden>·</span>
            <span>{activeDay.label}</span>
            <span className="map-surface__status">
              {bundle.itinerary.status === "draft" ? "草案路线" : "正式路线"}
            </span>
          </div>
        </div>
        <div className="map-surface__tools">
          <button
            type="button"
            className="map-tool-button"
            onClick={() => setFitNonce((value) => value + 1)}
            aria-label="回到当前路线范围"
            title="回到当前路线范围"
          >
            <LocateFixed size={18} strokeWidth={1.7} aria-hidden />
          </button>
          <button
            type="button"
            className={cx("map-tool-button", filterOpen && "is-active")}
            onClick={() => {
              if (!filterOpen) onSelectPlace(null);
              setFilterOpen((value) => !value);
            }}
            aria-label="打开地点图层筛选"
            aria-haspopup="dialog"
            aria-expanded={filterOpen}
            title="地点图层"
          >
            <Layers3 size={18} strokeWidth={1.7} aria-hidden />
          </button>
          {onToggleFullscreen && (
            <button
              type="button"
              className="map-tool-button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? "退出地图全屏" : "地图全屏"}
              title={isFullscreen ? "退出全屏" : "地图全屏"}
            >
              {isFullscreen ? (
                <Minimize2 size={18} strokeWidth={1.7} aria-hidden />
              ) : (
                <Maximize2 size={18} strokeWidth={1.7} aria-hidden />
              )}
            </button>
          )}
        </div>
      </div>

      {filterOpen && (
        <div className="map-filter" role="dialog" aria-label="地点图层筛选">
          <div className="map-filter__head">
            <div>
              <p className="eyebrow">LAYERS</p>
              <h3>地点图层</h3>
            </div>
            <button type="button" className="icon-button icon-button--quiet" onClick={() => setFilterOpen(false)} aria-label="关闭图层筛选">
              <X size={17} strokeWidth={1.8} aria-hidden />
            </button>
          </div>
          <div className="map-filter__options" role="radiogroup" aria-label="选择地点图层">
            {LAYER_ORDER.map((item) => (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={layer === item}
                className={cx("map-filter__option", layer === item && "is-active")}
                onClick={() => changeLayer(item)}
              >
                <span className="map-filter__glyph" aria-hidden dangerouslySetInnerHTML={{ __html: layerGlyph(item) }} />
                <span className="map-filter__copy">
                  <span>
                    {layerLabels[item]}
                    <small>{layerDescriptions[item]}</small>
                  </span>
                  <span className="map-filter__count">{layerCounts[item]}</span>
                </span>
              </button>
            ))}
          </div>
          <p className="map-filter__note">切换图层时，路线会暂时收起，便于只看地点。</p>
        </div>
      )}

      {filteredPlaces.length === 0 && (
        <div className="map-empty-layer" role="status">
          <span className="eyebrow">NO PLACES YET</span>
          <strong>这个图层还是空的</strong>
          <p>{layer === "stay" ? "这个图层还没有住宿候选。没有核实过的酒店，不会用占位数据填满。" : "当前筛选没有地点，换一个图层看看。"}</p>
          <button type="button" className="btn btn--secondary btn--small" onClick={() => changeLayer("all")}>
            看全部地点
          </button>
        </div>
      )}

      {variant === "workbench" && !selectedVisible && (
        <div className="map-legend" aria-label="路线图例">
          <span className="map-legend__line" style={{ color: activeDay.color }} aria-hidden />
          <span>{activeDay.label} · {bundle.itinerary.status === "draft" ? "草案点线" : "实线路线"}</span>
          <span className="map-legend__sep" aria-hidden />
          <span>{activeDay.items.length} 站</span>
          <span className="map-legend__sep" aria-hidden />
          <span>{layer === "all" ? "路线已计算" : "路线已收起"}</span>
        </div>
      )}

      {variant === "mobile" && layer === "all" && !selectedVisible && (
        <div className="map-mobile-hint" aria-hidden>
          点击地图钉查看 · 地图可拖动、双指缩放
        </div>
      )}

      {selectedVisible && (
        <PlaceDetailCard
          place={selectedVisible}
          favorite={favoriteIds.has(selectedVisible.id)}
          onToggleFavorite={() => onToggleFavorite(selectedVisible.id)}
          onClose={() => onSelectPlace(null)}
          variant={variant === "mobile" ? "sheet" : "drawer"}
        />
      )}
    </section>
  );
}
