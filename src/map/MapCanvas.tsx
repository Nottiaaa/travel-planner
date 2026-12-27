import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Supercluster from "supercluster";
import { useTheme } from "../lib/store";
import { cx } from "../lib/cx";
import { haversineMeters } from "../lib/geo";
import type { ItineraryItem, Place, RouteSegment } from "../types/travel";
import { clusterHtml, poiPinHtml, stopPinHtml } from "./mapIcons";

type PointProps = { placeId: string };
type PointFeature = GeoJSON.Feature<GeoJSON.Point, PointProps>;
type ClusterProperties = {
  cluster?: true;
  cluster_id?: number;
  point_count?: number;
  placeId?: string;
};

type MapPoint = Pick<Place, "id" | "name" | "layer" | "category" | "coordinates">;

interface MapCanvasProps {
  places: MapPoint[];
  activeDay: { items: Pick<ItineraryItem, "placeId">[] } | null;
  routes: RouteSegment[];
  routeColor: string;
  planStatus: "draft" | "confirmed" | "archived";
  selectedPlaceId: string | null;
  onSelectPlace: (id: string | null) => void;
  fitPlaces: MapPoint[];
  fitKey: string;
  className?: string;
  ariaLabel?: string;
  minZoom?: number;
  detailOverlay?: boolean;
}

// OpenStreetMap's standard tiles are keyless and legally usable with attribution.
// The low-saturation, warm "paper" look is produced locally with a CSS filter on
// the tile pane instead of depending on a commercial basemap API key.
const TILE_URLS = {
  light: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  dark: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
};
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function MapCanvas({
  places,
  activeDay,
  routes,
  routeColor,
  planStatus,
  selectedPlaceId,
  onSelectPlace,
  fitPlaces,
  fitKey,
  className,
  ariaLabel = "珠海地点与行程路线交互地图",
  minZoom = 10,
  detailOverlay = true,
}: MapCanvasProps) {
  const { theme } = useTheme();
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const contentLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const selectRef = useRef(onSelectPlace);
  const initialisedRef = useRef(false);
  const [tileWarning, setTileWarning] = useState(false);

  selectRef.current = onSelectPlace;

  // Initialise Leaflet once. All content is managed in separate, data-driven effects.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const map = L.map(host, {
      center: [22.268, 113.579],
      zoom: 13.4,
      minZoom,
      maxZoom: 18,
      zoomControl: false,
      // Leaflet's CSS zoom timer can outlive the map when users switch planning pages.
      zoomAnimation: false,
      attributionControl: false,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 110,
      preferCanvas: false,
    });
    L.control.zoom({ position: "bottomright", zoomInTitle: "放大地图", zoomOutTitle: "缩小地图" }).addTo(map);
    L.control.attribution({ position: "bottomright", prefix: false }).addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    contentLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    initialisedRef.current = true;

    const resize = new ResizeObserver(() => {
      map.invalidateSize({ animate: false, pan: false });
    });
    resize.observe(host);

    return () => {
      initialisedRef.current = false;
      resize.disconnect();
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      routeLayerRef.current = null;
      contentLayerRef.current = null;
    };
  }, [minZoom]);

  // Base tiles follow the theme. If tiles fail, location data still remains useful.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let errors = 0;
    setTileWarning(false);
    const tiles = L.tileLayer(TILE_URLS[theme], {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 19,
      crossOrigin: false,
    });
    tiles.on("tileerror", () => {
      errors += 1;
      if (errors >= 3) setTileWarning(true);
    });
    tiles.on("tileload", () => {
      if (tiles !== tileRef.current) return;
      errors = 0;
      setTileWarning(false);
    });
    tiles.addTo(map);
    tileRef.current = tiles;
    return () => {
      map.removeLayer(tiles);
      if (tileRef.current === tiles) tileRef.current = null;
    };
  }, [theme]);

  // Draw only routes that actually have route geometry from a routing service.
  // Draft plans use the route thread (dotted); confirmed plans use a solid line.
  useEffect(() => {
    const map = mapRef.current;
    const layer = routeLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    const haloColor = theme === "dark" ? "#111713" : "#F7F6F2";
    for (const route of routes) {
      if (!route.geometry?.coordinates?.length || (route.status !== "calculated" && route.status !== "confirmed")) continue;
      const latLngs = route.geometry.coordinates.map(([lng, lat]) => L.latLng(lat, lng));
      const halo = L.polyline(latLngs, {
        color: haloColor,
        weight: theme === "dark" ? 8 : 7,
        opacity: 0.85,
        lineCap: "round",
        lineJoin: "round",
        interactive: false,
        className: "atlas-route-halo",
      });
      const main = L.polyline(latLngs, {
        color: routeColor,
        weight: planStatus === "confirmed" ? 4.2 : 4,
        opacity: 0.97,
        lineCap: "round",
        lineJoin: "round",
        interactive: false,
        className: "atlas-route-main",
        ...(planStatus === "draft" ? { dashArray: "1 9" } : {}),
      });
      halo.addTo(layer);
      main.addTo(layer);
    }
  }, [routes, routeColor, planStatus, theme]);

  // Markers: numbered, unclustered stops for the active day; clustered exploration POIs for everything else.
  useEffect(() => {
    const map = mapRef.current;
    const layer = contentLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    const stopIndices = new Map<string, number>();
    if (activeDay) {
      activeDay.items.forEach((item, index) => {
        if (!stopIndices.has(item.placeId)) stopIndices.set(item.placeId, index);
      });
    }
    const placeLookup = new Map(places.map((place) => [place.id, place]));
    const explore: PointFeature[] = [];
    const markerOffsets = new Map<string, [number, number]>();
    // Stops that sit within ~160 m of each other (e.g. the mall and the theatre
    // on Yeli Island) would otherwise paint straight over one another at city zoom.
    // Nudge the icon anchors apart for legibility; the geographic coordinates and
    // route geometry stay untouched.
    const activeStopPlaces = activeDay
      ? activeDay.items
          .map((item) => placeLookup.get(item.placeId))
          .filter((place): place is MapPoint => Boolean(place))
      : [];
    const grouped = new Set<string>();
    for (const place of activeStopPlaces) {
      if (grouped.has(place.id)) continue;
      const nearby = activeStopPlaces
        .filter(
          (candidate) =>
            !grouped.has(candidate.id) &&
            (candidate.id === place.id || haversineMeters(place.coordinates, candidate.coordinates) < 170),
        )
        .sort((a, b) => a.coordinates.lng - b.coordinates.lng);
      if (nearby.length > 1) {
        nearby.forEach((candidate, index) => {
          markerOffsets.set(
            candidate.id,
            nearby.length === 2
              ? index === 0
                ? [-13, 6]
                : [13, -6]
              : [Math.round((index - (nearby.length - 1) / 2) * 17), index % 2 === 0 ? 7 : -6],
          );
        });
      }
      nearby.forEach((candidate) => grouped.add(candidate.id));
    }

    for (const place of places) {
      const stopIndex = stopIndices.get(place.id);
      if (activeDay && stopIndex !== undefined) {
        const [offsetX, offsetY] = markerOffsets.get(place.id) ?? [0, 0];
        const icon = L.divIcon({
          className: "atlas-marker-shell",
          html: stopPinHtml(place, stopIndex, selectedPlaceId === place.id, routeColor),
          iconSize: [40, 48],
          iconAnchor: [20 - offsetX, 46 - offsetY],
        });
        const marker = L.marker([place.coordinates.lat, place.coordinates.lng], {
          icon,
          title: place.name,
          alt: `${place.name}，今日第 ${stopIndex + 1} 站`,
          keyboard: true,
          riseOnHover: true,
          zIndexOffset: selectedPlaceId === place.id ? 1000 : 300,
        });
        marker.on("click", () => selectRef.current(selectedPlaceId === place.id ? null : place.id));
        marker.addTo(layer);
      } else {
        explore.push({
          type: "Feature",
          properties: { placeId: place.id },
          geometry: { type: "Point", coordinates: [place.coordinates.lng, place.coordinates.lat] },
        });
      }
    }

    if (explore.length === 0) return;

    const cluster = new Supercluster<PointProps, { placeId?: string }>({
      radius: 48,
      maxZoom: 15,
      minPoints: 2,
      map: (props) => ({ placeId: props.placeId }),
      reduce: (acc, props) => {
        void props;
        return acc;
      },
    });
    cluster.load(explore);

    const renderClusters = () => {
      // Remove previous exploration markers only; numbered stops stay unclustered.
      for (const child of layer.getLayers()) {
        const marker = child as L.Marker;
        if ((marker.options as { atlasExplore?: boolean }).atlasExplore) layer.removeLayer(marker);
      }
      const bounds = map.getBounds();
      const bbox: [number, number, number, number] = [
        bounds.getWest(),
        bounds.getSouth(),
        bounds.getEast(),
        bounds.getNorth(),
      ];
      const zoom = Math.max(0, Math.round(map.getZoom()));
      const features = cluster.getClusters(bbox, zoom);
      for (const feature of features) {
        const [lng, lat] = feature.geometry.coordinates;
        const props = feature.properties as ClusterProperties;
        if (props.cluster) {
          const count = props.point_count ?? 0;
          const icon = L.divIcon({
            className: "atlas-marker-shell",
            html: clusterHtml(count),
            iconSize: [40, 40],
            iconAnchor: [20, 20],
          });
          const marker = L.marker([lat, lng], {
            icon,
            title: `${count} 个地点 · 点击放大`,
            alt: `${count} 个地点聚集，点击放大`,
            keyboard: true,
            riseOnHover: true,
          });
          (marker.options as { atlasExplore?: boolean }).atlasExplore = true;
          marker.on("click", () => {
            const expansionZoom = Math.min(cluster.getClusterExpansionZoom(props.cluster_id ?? 0), 17);
            map.flyTo([lat, lng], expansionZoom, {
              animate: !prefersReducedMotion(),
              duration: prefersReducedMotion() ? 0 : 0.45,
            });
          });
          marker.addTo(layer);
        } else {
          const place = props.placeId ? placeLookup.get(props.placeId) : undefined;
          if (!place) continue;
          const icon = L.divIcon({
            className: "atlas-marker-shell",
            html: poiPinHtml(place, selectedPlaceId === place.id),
            iconSize: [32, 32],
            iconAnchor: [16, 16],
          });
          const marker = L.marker([place.coordinates.lat, place.coordinates.lng], {
            icon,
            title: place.name,
            alt: place.name,
            keyboard: true,
            riseOnHover: true,
            zIndexOffset: selectedPlaceId === place.id ? 900 : 100,
          });
          (marker.options as { atlasExplore?: boolean }).atlasExplore = true;
          marker.on("click", () => selectRef.current(selectedPlaceId === place.id ? null : place.id));
          marker.addTo(layer);
        }
      }
    };

    renderClusters();
    map.on("moveend", renderClusters);
    map.on("zoomend", renderClusters);
    return () => {
      map.off("moveend", renderClusters);
      map.off("zoomend", renderClusters);
    };
  }, [places, activeDay, selectedPlaceId, routeColor]);

  // Fit the map to whatever the parent asks us to show (active route, filtered layer or a new day).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const target = fitPlaces.length > 0 ? fitPlaces : places;
    if (target.length === 0) return;
    const bounds = L.latLngBounds(target.map((place) => [place.coordinates.lat, place.coordinates.lng]));
    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false, pan: false });
      map.fitBounds(bounds, {
        paddingTopLeft: [26, detailOverlay ? 92 : 38],
        paddingBottomRight: [26, detailOverlay ? 88 : 38],
        maxZoom: 15.5,
        animate: !prefersReducedMotion(),
        duration: prefersReducedMotion() ? 0 : 0.45,
      });
    }, 40);
    return () => window.clearTimeout(timer);
    // fitKey intentionally encapsulates all inputs that should trigger a refit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  // Selecting a place flies to it, with a comfortable offset for the detail panel.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPlaceId) return;
    const place = places.find((entry) => entry.id === selectedPlaceId);
    if (!place) return;
    const zoom = Math.max(map.getZoom(), 15);
    const size = map.getSize();
    const rightOffset = detailOverlay && size.x >= 560 ? 142 : 0;
    const topOffset = detailOverlay ? (size.x < 560 ? 120 : -24) : -18;
    const point = map.project([place.coordinates.lat, place.coordinates.lng], zoom);
    const center = map.unproject(point.add(L.point(rightOffset, topOffset)), zoom);
    map.flyTo(center, zoom, {
      animate: !prefersReducedMotion(),
      duration: prefersReducedMotion() ? 0 : 0.5,
    });
    // We deliberately only react to a changed selection / place list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPlaceId]);

  return (
    <div className={cx("map-canvas", className)}>
      <div ref={hostRef} className="map-canvas__leaflet" role="region" aria-label={ariaLabel} />
      {tileWarning && (
        <div className="map-tile-warning" role="status">
          底图暂时加载受限。地点地址、行程时间与高德 / Google Maps 导航链接仍然可用。
        </div>
      )}
    </div>
  );
}
