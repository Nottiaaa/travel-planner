import tripsJson from "../../data/trips.json";
import type { TripBundle, TripsFile } from "../types/travel";

export const REPO_URL = "https://github.com/Nottiaaa/travel-planner";
export const REPO_BLOB_URL = `${REPO_URL}/blob/main`;

export const baseTripsFile = tripsJson as unknown as TripsFile;

const tripModules = import.meta.glob("../../data/trips/*/*.json", {
  eager: true,
  import: "default",
});

const bundleMaps: Record<string, Partial<TripBundle>> = {};

for (const [modulePath, value] of Object.entries(tripModules)) {
  const match = /trips\/([^/]+)\/([^/]+)\.json$/.exec(modulePath);
  if (!match) continue;
  const [, slug, filename] = match;
  if (!["overview", "places", "routes", "itinerary", "checklist", "hotels", "budget", "alternatives"].includes(filename)) continue;
  bundleMaps[slug] ??= {};
  // The JSON files are validated by `npm run validate` before every build.
  (bundleMaps[slug] as Record<string, unknown>)[filename] = value;
}

export function getTripBundle(slug: string): TripBundle | null {
  const bundle = bundleMaps[slug];
  if (
    !bundle?.overview ||
    !bundle.places ||
    !bundle.routes ||
    !bundle.itinerary ||
    !bundle.checklist ||
    !bundle.hotels ||
    !bundle.budget ||
    !bundle.alternatives
  ) {
    return null;
  }
  return bundle as TripBundle;
}

export function hasTripBundle(slug: string): boolean {
  return Boolean(bundleMaps[slug]?.overview);
}

/** Base files in `data/trips.json` never change at runtime; local edits are an overlay. */
export function getBaseTrips() {
  return baseTripsFile.trips;
}

/**
 * Asset paths in data are relative ("images/foo.webp"). Hash routing does not
 * change the document path, so Vite's relative base resolves correctly on Pages.
 */
export function assetUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (/^(https?:)?\/\//.test(path) || path.startsWith("data:")) return path;
  const clean = path.replace(/^\/+/, "");
  const base = import.meta.env.BASE_URL;
  return `${base.endsWith("/") ? base : `${base}/`}${clean}`;
}

export function collectSources(bundle: TripBundle) {
  const byId = new Map<string, { source: TripBundle["places"]["places"][number]["sources"][number]; places: string[] }>();
  for (const place of bundle.places.places) {
    for (const source of place.sources) {
      const existing = byId.get(source.id);
      if (existing) existing.places.push(place.name);
      else byId.set(source.id, { source, places: [place.name] });
    }
  }
  const images = new Map<string, { photo: NonNullable<TripBundle["places"]["places"][number]["photo"]>; places: string[] }>();
  for (const place of bundle.places.places) {
    if (!place.photo) continue;
    const key = place.photo.src;
    const existing = images.get(key);
    if (existing) existing.places.push(place.name);
    else images.set(key, { photo: place.photo, places: [place.name] });
  }
  return { sources: [...byId.values()], images: [...images.values()] };
}
