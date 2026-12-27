import type { Place } from "../types/travel";

/**
 * WGS84 -> GCJ-02 (the coordinate system used by Amap on the Chinese mainland).
 * The out-of-China check means routes in Hong Kong / overseas remain WGS84, which
 * is what Amap expects there. The input data is never mutated.
 */
const PI = Math.PI;
const A = 6378245.0;
const EE = 0.00669342162296594323;

function outOfChina(lat: number, lng: number): boolean {
  return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
}

function transformLat(x: number, y: number): number {
  let ret = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  ret += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3;
  ret += ((20 * Math.sin(y * PI) + 40 * Math.sin((y / 3) * PI)) * 2) / 3;
  ret += ((160 * Math.sin((y / 12) * PI) + 320 * Math.sin((y * PI) / 30)) * 2) / 3;
  return ret;
}

function transformLng(x: number, y: number): number {
  let ret = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  ret += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3;
  ret += ((20 * Math.sin(x * PI) + 40 * Math.sin((x / 3) * PI)) * 2) / 3;
  ret += ((150 * Math.sin((x / 12) * PI) + 300 * Math.sin((x / 30) * PI)) * 2) / 3;
  return ret;
}

export function wgs84ToGcj02(lat: number, lng: number): { lat: number; lng: number } {
  if (outOfChina(lat, lng)) return { lat, lng };
  let dLat = transformLat(lng - 105, lat - 35);
  let dLng = transformLng(lng - 105, lat - 35);
  const radLat = (lat / 180) * PI;
  let magic = Math.sin(radLat);
  magic = 1 - EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  dLat = (dLat * 180) / (((A * (1 - EE)) / (magic * sqrtMagic)) * PI);
  dLng = (dLng * 180) / ((A / sqrtMagic) * Math.cos(radLat) * PI);
  return { lat: lat + dLat, lng: lng + dLng };
}

export function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

/**
 * Amap links are built from GCJ-02 while Google Maps keeps WGS84. The conversion
 * happens only at link generation. Clicking the link never changes the data.
 */
export function amapNavigationUrl(place: Place, mode: "walk" | "ride" | "drive" = "walk"): string {
  const gcj = wgs84ToGcj02(place.coordinates.lat, place.coordinates.lng);
  return `https://uri.amap.com/navigation?to=${gcj.lng.toFixed(6)},${gcj.lat.toFixed(6)},${encodeURIComponent(place.name)}&mode=${mode}&coordinate=gaode&callnative=0&src=atlas`;
}

export function amapMarkerUrl(place: Pick<Place, "name" | "coordinates">): string {
  const gcj = wgs84ToGcj02(place.coordinates.lat, place.coordinates.lng);
  return `https://uri.amap.com/marker?position=${gcj.lng.toFixed(6)},${gcj.lat.toFixed(6)}&name=${encodeURIComponent(place.name)}&coordinate=gaode&callnative=0&src=atlas`;
}

export function googleMapsUrl(place: Place, mode: "walking" | "transit" | "driving" = "walking"): string {
  const destination = encodeURIComponent(`${place.coordinates.lat.toFixed(6)},${place.coordinates.lng.toFixed(6)}`);
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=${mode}`;
}

export function googleMapsPlaceUrl(place: Place): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name)}&center=${place.coordinates.lat},${place.coordinates.lng}`;
}
