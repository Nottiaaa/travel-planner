import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  BedDouble,
  Building2,
  Castle,
  Landmark,
  Palette,
  Ship,
  Store,
  TrainFront,
  Trees,
  UtensilsCrossed,
  Waves,
} from "lucide-react";
import type { LayerId, Place } from "../types/travel";
import { padIndex } from "../lib/format";

function iconForPlace(place: Pick<Place, "layer" | "category" | "id">, size = 14): ReactElement {
  const strokeWidth = 2.1;
  if (place.layer === "beaches") return <Waves size={size} strokeWidth={strokeWidth} />;
  if (place.layer === "food") return <UtensilsCrossed size={size} strokeWidth={strokeWidth} />;
  if (place.layer === "stay") return <BedDouble size={size} strokeWidth={strokeWidth} />;
  if (place.layer === "transport") {
    return place.category === "ferry_terminal" ? (
      <Ship size={size} strokeWidth={strokeWidth} />
    ) : (
      <TrainFront size={size} strokeWidth={strokeWidth} />
    );
  }
  switch (place.category) {
    case "museum":
      return <Landmark size={size} strokeWidth={strokeWidth} />;
    case "park":
    case "island":
      return <Trees size={size} strokeWidth={strokeWidth} />;
    case "theatre":
      return <Castle size={size} strokeWidth={strokeWidth} />;
    case "mall":
      return <Store size={size} strokeWidth={strokeWidth} />;
    case "landmark":
      return <Palette size={size} strokeWidth={strokeWidth} />;
    default:
      return <Building2 size={size} strokeWidth={strokeWidth} />;
  }
}

export function categoryGlyph(place: Pick<Place, "layer" | "category" | "id">, size = 14): string {
  return renderToStaticMarkup(iconForPlace(place, size));
}

export function stopPinHtml(
  place: Pick<Place, "layer" | "category" | "id">,
  stopIndex: number,
  selected: boolean,
  color: string,
): string {
  const className = ["atlas-pin", "atlas-pin--stop", selected ? "is-selected" : ""].filter(Boolean).join(" ");
  return `
    <div class="${className}" style="--pin-color:${color}">
      <div class="atlas-pin__body">
        <span class="atlas-pin__num">${padIndex(stopIndex)}</span>
        <span class="atlas-pin__glyph">${categoryGlyph(place, 11)}</span>
      </div>
      <span class="atlas-pin__tail"></span>
    </div>`;
}

export function poiPinHtml(place: Pick<Place, "layer" | "category" | "id">, selected: boolean): string {
  const className = ["atlas-pin", "atlas-pin--poi", selected ? "is-selected" : ""].filter(Boolean).join(" ");
  return `
    <div class="${className}">
      <div class="atlas-pin__body">
        <span class="atlas-pin__glyph">${categoryGlyph(place, 13)}</span>
      </div>
    </div>`;
}

export function clusterHtml(count: number): string {
  return `<div class="atlas-cluster" aria-hidden="true"><span class="atlas-cluster__count">${count}</span><span class="atlas-cluster__ring"></span></div>`;
}

export function layerGlyph(layer: LayerId | "all"): string {
  const fake: Pick<Place, "layer" | "category" | "id"> = {
    id: "glyph",
    layer: layer === "all" ? "sights" : layer,
    category: layer === "beaches" ? "beach" : layer === "transport" ? "rail_station" : layer === "food" ? "mall" : layer === "stay" ? "stay" : "landmark",
  };
  return categoryGlyph(fake, 13);
}
