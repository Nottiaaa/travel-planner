#!/usr/bin/env node
/**
 * Re-fetch the real road/path geometry for every already-defined route segment.
 *
 *   npm run routes:fetch
 *
 * This is a maintainer tool, never called by the website at runtime.
 * FOSSGIS's public OSRM endpoints have no SLA and ask for gentle use: one
 * request per second, no bulk traffic. The fetched geometry is committed as
 * static JSON so the deployed site does not depend on the routing service.
 *
 * After refreshing, ALWAYS run `npm run validate` and manually re-check the
 * itinerary's schedule buffers; new road data may change durations.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const slug = process.argv[2] ?? "2027-new-year";
const dir = path.join(root, "data", "trips", slug);
const read = async (name) => JSON.parse(await fs.readFile(path.join(dir, name), "utf8"));

const [routeFile, placesFile] = await Promise.all([read("routes.json"), read("places.json")]);
const places = new Map(placesFile.places.map((place) => [place.id, place]));
const profileEndpoint = {
  foot: "routed-foot/route/v1/foot",
  driving: "routed-car/route/v1/driving",
};
const fetchedAt = new Date().toISOString().slice(0, 10);
let changed = 0;

for (const segment of routeFile.segments) {
  if (segment.status !== "calculated" && segment.status !== "confirmed") continue;
  const from = places.get(segment.fromPlaceId);
  const to = places.get(segment.toPlaceId);
  const endpoint = profileEndpoint[segment.profile];
  if (!from || !to || !endpoint) {
    console.warn(`skip ${segment.id}: missing place or unsupported profile`);
    continue;
  }
  const a = `${from.coordinates.lng},${from.coordinates.lat}`;
  const b = `${to.coordinates.lng},${to.coordinates.lat}`;
  const url = `https://routing.openstreetmap.de/${endpoint}/${a};${b}?overview=full&geometries=geojson&steps=true&annotations=false`;
  const response = await fetch(url, {
    headers: { "User-Agent": "AtlasTravelPlanner/0.1 (maintainer route refresh)" },
  });
  if (!response.ok) throw new Error(`${segment.id}: HTTP ${response.status}`);
  const data = await response.json();
  if (data.code !== "Ok" || !data.routes?.[0]) throw new Error(`${segment.id}: ${data.code ?? "no route"}`);
  const route = data.routes[0];
  const steps = route.legs.flatMap((leg) => leg.steps ?? []);
  const via = [...new Set(steps.map((step) => step.name).filter(Boolean))];
  segment.geometry = {
    type: "LineString",
    coordinates: route.geometry.coordinates.map(([lng, lat]) => [Number(lng.toFixed(6)), Number(lat.toFixed(6))]),
  };
  segment.distanceMeters = Math.round(route.distance);
  segment.durationSeconds = Math.round(route.duration);
  segment.durationMinutes = Math.round(route.duration / 60);
  segment.via = via.slice(0, 8);
  segment.viaSummary = via.slice(0, 3).join(" → ");
  segment.provider.queryUrl = url;
  segment.provider.retrievedAt = fetchedAt;
  changed += 1;
  console.log(`${segment.id}: ${segment.modeLabel} ${segment.distanceMeters}m / ${segment.durationMinutes}min`);
  await new Promise((resolve) => setTimeout(resolve, 1100));
}

routeFile.updatedAt = fetchedAt;
routeFile.provider.fetchedAt = fetchedAt;
await fs.writeFile(path.join(dir, "routes.json"), `${JSON.stringify(routeFile, null, 2)}\n`);
console.log(`Updated ${changed} route segment(s) in data/trips/${slug}/routes.json (${fetchedAt}).`);
console.log("Next: run npm run validate, then inspect itinerary time buffers for any changed durations.");
