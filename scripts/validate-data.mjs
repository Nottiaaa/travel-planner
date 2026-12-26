#!/usr/bin/env node
/**
 * Validate every JSON file under data/ against its JSON Schema and run
 * cross-file semantic checks (coordinates, route continuity, schedule buffers).
 *
 * Run: npm run validate
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = async (rel) => JSON.parse(await fs.readFile(path.join(root, rel), "utf8"));
const exists = async (rel) => fs.access(path.join(root, rel)).then(() => true).catch(() => false);

const ajv = new Ajv2020({ allErrors: true, strict: false, allowUnionTypes: true });
addFormats(ajv);

const schemas = {};
for (const name of ["trips", "overview", "places", "routes", "itinerary", "checklist", "hotels", "budget", "alternatives"]) {
  schemas[name] = JSON.parse(await fs.readFile(path.join(root, `schemas/${name}.schema.json`), "utf8"));
  ajv.addSchema(schemas[name], name);
}
const validate = Object.fromEntries(
  Object.keys(schemas).map((name) => [name, ajv.getSchema(`https://atlas.local/schemas/${name}.schema.json`)])
);

const errors = [];
const warnings = [];
const err = (file, message) => errors.push(`${file}: ${message}`);
const warn = (file, message) => warnings.push(`${file}: ${message}`);

function schemaCheck(name, data, label) {
  const ok = validate[name](data);
  if (!ok) {
    for (const issue of validate[name].errors ?? []) {
      err(label, `${issue.instancePath || "/"} ${issue.message}`);
    }
  }
  return ok;
}

const toMinutes = (time) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
const distanceM = (a, b) => {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
};

const trips = await read("data/trips.json");
schemaCheck("trips", trips, "data/trips.json");
const slugs = new Set();
for (const trip of trips.trips ?? []) {
  if (slugs.has(trip.slug)) err("data/trips.json", `duplicate trip slug: ${trip.slug}`);
  slugs.add(trip.slug);
  if (trip.startDate > trip.endDate) err("data/trips.json", `${trip.slug}: startDate is after endDate`);
  if (trip.coverImage && !(await exists(`public/${trip.coverImage}`))) err("data/trips.json", `${trip.slug}: cover image missing: ${trip.coverImage}`);
  if (trip.status === "archived") warn("data/trips.json", `${trip.slug}: archived trip is present in the public index`);
}

const summaryRows = [];
for (const slug of slugs) {
  const dir = `data/trips/${slug}`;
  if (!(await exists(dir))) {
    warn("data/trips.json", `${slug}: no structured trip directory yet (browser-created local trips are expected to be empty)`);
    continue;
  }
  const prefix = `${dir}/`;
  const overview = await read(`${prefix}overview.json`);
  const places = await read(`${prefix}places.json`);
  const routes = await read(`${prefix}routes.json`);
  const itinerary = await read(`${prefix}itinerary.json`);
  const checklist = await read(`${prefix}checklist.json`);
  const hotels = await read(`${prefix}hotels.json`);
  const budget = await read(`${prefix}budget.json`);
  const alternatives = await read(`${prefix}alternatives.json`);
  schemaCheck("overview", overview, `${prefix}overview.json`);
  schemaCheck("places", places, `${prefix}places.json`);
  schemaCheck("routes", routes, `${prefix}routes.json`);
  schemaCheck("itinerary", itinerary, `${prefix}itinerary.json`);
  schemaCheck("checklist", checklist, `${prefix}checklist.json`);
  schemaCheck("hotels", hotels, `${prefix}hotels.json`);
  schemaCheck("budget", budget, `${prefix}budget.json`);
  schemaCheck("alternatives", alternatives, `${prefix}alternatives.json`);

  const placeById = new Map();
  if (places.tripId !== slug) err(`${prefix}places.json`, "tripId does not match directory slug");
  for (const p of places.places ?? []) {
    if (placeById.has(p.id)) err(`${prefix}places.json`, `duplicate place id: ${p.id}`);
    placeById.set(p.id, p);
    if (p.hours?.sourceIds) {
      const sourceIds = new Set((p.sources ?? []).map((s) => s.id));
      for (const sid of p.hours.sourceIds) if (!sourceIds.has(sid)) err(`${prefix}places.json`, `${p.id}: hours sourceId not found: ${sid}`);
    }
    if (p.photo?.src && !(await exists(`public/${p.photo.src}`))) err(`${prefix}places.json`, `${p.id}: photo missing: ${p.photo.src}`);
    if (p.photo?.src && !p.photo?.credit?.sourceUrl) err(`${prefix}places.json`, `${p.id}: photo has no credit source`);
    if (p.coordinates?.crs !== "WGS84") err(`${prefix}places.json`, `${p.id}: coordinate system must be WGS84`);
  }

  const routeById = new Map();
  if (routes.tripId !== slug) err(`${prefix}routes.json`, "tripId does not match directory slug");
  for (const s of routes.segments ?? []) {
    if (routeById.has(s.id)) err(`${prefix}routes.json`, `duplicate segment id: ${s.id}`);
    routeById.set(s.id, s);
    const from = placeById.get(s.fromPlaceId);
    const to = placeById.get(s.toPlaceId);
    if (!from) err(`${prefix}routes.json`, `${s.id}: fromPlaceId not found (${s.fromPlaceId})`);
    if (!to) err(`${prefix}routes.json`, `${s.id}: toPlaceId not found (${s.toPlaceId})`);
    if (s.status === "calculated") {
      if (!s.geometry?.coordinates?.length) err(`${prefix}routes.json`, `${s.id}: calculated route has no geometry`);
      if (!s.durationMinutes || s.durationMinutes < 1) err(`${prefix}routes.json`, `${s.id}: calculated route has no positive duration`);
      if (!s.provider?.queryUrl) err(`${prefix}routes.json`, `${s.id}: calculated route has no provider query URL`);
      if (from && to && s.geometry?.coordinates?.length) {
        const first = s.geometry.coordinates[0];
        const last = s.geometry.coordinates[s.geometry.coordinates.length - 1];
        const startGap = distanceM({ lng: first[0], lat: first[1] }, { lng: from.coordinates.lng, lat: from.coordinates.lat });
        const endGap = distanceM({ lng: last[0], lat: last[1] }, { lng: to.coordinates.lng, lat: to.coordinates.lat });
        if (startGap > 350) warn(`${prefix}routes.json`, `${s.id}: geometry starts ${Math.round(startGap)}m from ${from.id}`);
        if (endGap > 350) warn(`${prefix}routes.json`, `${s.id}: geometry ends ${Math.round(endGap)}m from ${to.id}`);
      }
    } else if (s.geometry) {
      err(`${prefix}routes.json`, `${s.id}: only a calculated/confirmed route may carry geometry`);
    }
  }

  if (itinerary.tripId !== slug) err(`${prefix}itinerary.json`, "tripId does not match directory slug");
  const usedSegments = new Set();
  const usedItems = new Set();
  const dayDates = new Set();
  let tripEstimateMin = 0;
  let tripEstimateMax = 0;
  let totalTransportMinutes = 0;
  let totalPlaceMinutes = 0;

  for (const day of itinerary.days ?? []) {
    if (dayDates.has(day.date)) err(`${prefix}itinerary.json`, `duplicate day date: ${day.date}`);
    dayDates.add(day.date);
    let prevEnd = -1;
    let prevPlaceId = null;
    let prevItemId = null;
    let dayEstimateMin = 0;
    let dayEstimateMax = 0;
    let dayTransport = 0;
    let dayPlace = 0;
    let dayStart = null;
    let dayEnd = null;

    for (const item of day.items ?? []) {
      if (usedItems.has(item.id)) err(`${prefix}itinerary.json`, `duplicate item id: ${item.id}`);
      usedItems.add(item.id);
      if (!placeById.has(item.placeId)) err(`${prefix}itinerary.json`, `${item.id}: unknown placeId ${item.placeId}`);
      if (item.backupPlaceId && !placeById.has(item.backupPlaceId)) err(`${prefix}itinerary.json`, `${item.id}: unknown backupPlaceId ${item.backupPlaceId}`);
      const start = toMinutes(item.start);
      const end = toMinutes(item.end);
      if (end <= start) err(`${prefix}itinerary.json`, `${item.id}: end time must be after start time`);
      if (dayStart === null) dayStart = start;
      dayEnd = end;
      if (prevEnd >= 0 && start < prevEnd) err(`${prefix}itinerary.json`, `${item.id}: overlaps previous item ${prevItemId}`);
      if (!item.incomingRouteId) {
        if (prevPlaceId) err(`${prefix}itinerary.json`, `${item.id}: missing incomingRouteId after a mapped stop`);
      } else {
        const seg = routeById.get(item.incomingRouteId);
        if (!seg) {
          err(`${prefix}itinerary.json`, `${item.id}: incomingRouteId not found (${item.incomingRouteId})`);
        } else {
          if (usedSegments.has(seg.id)) err(`${prefix}itinerary.json`, `${seg.id}: route used more than once`);
          usedSegments.add(seg.id);
          if (seg.day !== day.date) err(`${prefix}itinerary.json`, `${item.id}: route ${seg.id} belongs to ${seg.day}, not ${day.date}`);
          if (seg.toPlaceId !== item.placeId) err(`${prefix}itinerary.json`, `${item.id}: route ${seg.id} ends at ${seg.toPlaceId}, not ${item.placeId}`);
          if (prevPlaceId && seg.fromPlaceId !== prevPlaceId) {
            err(`${prefix}itinerary.json`, `${item.id}: route ${seg.id} starts at ${seg.fromPlaceId}, not previous stop ${prevPlaceId}`);
          }
          if (prevEnd >= 0 && seg.durationMinutes != null) {
            const gap = start - prevEnd;
            if (gap < seg.durationMinutes) err(`${prefix}itinerary.json`, `${item.id}: only ${gap} min between previous end and start, route ${seg.id} needs ${seg.durationMinutes} min`);
            dayTransport += seg.durationMinutes;
          }
        }
      }
      dayPlace += end - start;
      const c = item.cost;
      if (c?.status === "estimate") {
        const mult = c.perPerson ? overview.travelers?.count ?? 1 : 1;
        dayEstimateMin += (c.amountMin ?? 0) * mult;
        dayEstimateMax += (c.amountMax ?? 0) * mult;
      }
      prevEnd = end;
      prevPlaceId = item.placeId;
      prevItemId = item.id;
    }
    const daySpan = dayStart !== null ? dayEnd - dayStart : 0;
    const daySlack = daySpan - dayTransport - dayPlace;
    if (daySlack < 0) err(`${prefix}itinerary.json`, `${day.date}: negative slack (${daySlack} min)`);
    totalTransportMinutes += dayTransport;
    totalPlaceMinutes += dayPlace;
    tripEstimateMin += dayEstimateMin;
    tripEstimateMax += dayEstimateMax;
    summaryRows.push({ slug, date: day.date, items: day.items.length, transport: dayTransport, place: dayPlace, slack: daySlack, estimateMin: dayEstimateMin, estimateMax: dayEstimateMax });
  }
  for (const id of routeById.keys()) {
    if ((routeById.get(id).status === "calculated" || routeById.get(id).status === "confirmed") && !usedSegments.has(id)) {
      warn(`${prefix}routes.json`, `${id}: calculated route is not referenced by the itinerary`);
    }
  }
  for (const d of checklist.dayTasks ?? []) {
    if (!dayDates.has(d.date)) err(`${prefix}checklist.json`, `${d.id}: dayTask date ${d.date} not present in itinerary`);
  }
  if (overview.dates?.start && !dayDates.has(overview.dates.start)) warn(`${prefix}overview.json`, "overview.dates.start is not an itinerary day");
  if (overview.tripsId && overview.tripsId !== slug) err(`${prefix}overview.json`, "unexpected tripsId");

  // Hotels: real candidate places, linked sources, explicit unknown prices.
  if (hotels.tripId !== slug) err(`${prefix}hotels.json`, "tripId does not match directory slug");
  const hotelById = new Map();
  for (const hotel of hotels.hotels ?? []) {
    if (hotelById.has(hotel.id)) err(`${prefix}hotels.json`, `duplicate hotel id: ${hotel.id}`);
    hotelById.set(hotel.id, hotel);
    const place = placeById.get(hotel.placeId);
    if (!place) err(`${prefix}hotels.json`, `${hotel.id}: placeId not found (${hotel.placeId})`);
    else if (place.layer !== "stay") err(`${prefix}hotels.json`, `${hotel.id}: place ${hotel.placeId} must use layer "stay"`);
    const sourceIds = new Set((hotel.sources ?? []).map((source) => source.id));
    for (const [field, fact] of [
      ["roomInfo", hotel.roomInfo],
      ["view", hotel.view],
      ["facilities", hotel.facilities],
    ]) {
      for (const sourceId of fact?.sourceIds ?? []) {
        if (!sourceIds.has(sourceId)) err(`${prefix}hotels.json`, `${hotel.id}: ${field} sourceId not found: ${sourceId}`);
      }
    }
    if (hotel.areaPhoto?.src && !(await exists(`public/${hotel.areaPhoto.src}`))) {
      err(`${prefix}hotels.json`, `${hotel.id}: areaPhoto file missing: ${hotel.areaPhoto.src}`);
    }
    if (hotel.areaPhoto?.credit && !hotel.areaPhoto.credit.sourceUrl) {
      err(`${prefix}hotels.json`, `${hotel.id}: areaPhoto has no credit source`);
    }
    if (hotel.price?.status === "pending") {
      if (hotel.price.min != null || hotel.price.max != null) err(`${prefix}hotels.json`, `${hotel.id}: pending price must not carry amount`);
      if (hotel.price.checkedAt != null) warn(`${prefix}hotels.json`, `${hotel.id}: pending price has a checkedAt date`);
    } else {
      if (typeof hotel.price?.min !== "number" || typeof hotel.price?.max !== "number" || hotel.price.min > hotel.price.max) {
        err(`${prefix}hotels.json`, `${hotel.id}: priced hotel needs an ordered min/max`);
      }
      if (!hotel.price?.checkedAt) err(`${prefix}hotels.json`, `${hotel.id}: priced hotel needs checkedAt`);
    }
  }
  if (hotels.stayWindow?.checkIn !== overview.dates?.start || hotels.stayWindow?.checkOut !== overview.dates?.end) {
    err(`${prefix}hotels.json`, "stayWindow must match overview.dates start/end");
  }
  const hotelNights = Math.round(
    (new Date(`${hotels.stayWindow?.checkOut}T00:00:00Z`).getTime() - new Date(`${hotels.stayWindow?.checkIn}T00:00:00Z`).getTime()) / 86400000,
  );
  if (hotelNights !== hotels.stayWindow?.nights) err(`${prefix}hotels.json`, `stayWindow.nights is ${hotels.stayWindow?.nights}, expected ${hotelNights}`);

  // Budget: explicitly pending lines stay out of the sum; booked / actual need confirmed amounts.
  if (budget.tripId !== slug) err(`${prefix}budget.json`, "tripId does not match directory slug");
  const budgetCategoryIds = new Set((budget.categories ?? []).map((category) => category.id));
  if (budgetCategoryIds.size !== 7) err(`${prefix}budget.json`, "budget must define all seven categories exactly once");
  const budgetLineIds = new Set();
  let plannedMin = 0;
  let plannedMax = 0;
  let plannedPending = 0;
  let plannedLineCount = 0;
  for (const line of budget.lines ?? []) {
    if (budgetLineIds.has(line.id)) err(`${prefix}budget.json`, `duplicate budget line id: ${line.id}`);
    budgetLineIds.add(line.id);
    if (!budgetCategoryIds.has(line.category)) err(`${prefix}budget.json`, `${line.id}: unknown category ${line.category}`);
    const hasAmounts = typeof line.amountMin === "number" && typeof line.amountMax === "number";
    if (hasAmounts && line.amountMin > line.amountMax) err(`${prefix}budget.json`, `${line.id}: amountMin is greater than amountMax`);
    if (line.kind === "planned" && line.status === "estimate") {
      if (!hasAmounts) err(`${prefix}budget.json`, `${line.id}: planned estimate needs both amountMin and amountMax`);
      else {
        plannedMin += line.amountMin;
        plannedMax += line.amountMax;
      }
      plannedLineCount += 1;
    } else if (line.kind === "planned" && line.status === "pending") {
      if (line.amountMin != null || line.amountMax != null) err(`${prefix}budget.json`, `${line.id}: pending line must not carry amounts`);
      plannedPending += 1;
    } else if (line.kind === "booked" || line.kind === "actual") {
      if (line.status !== "confirmed" || !hasAmounts || line.amountMin !== line.amountMax) {
        err(`${prefix}budget.json`, `${line.id}: booked / actual line needs a confirmed single amount`);
      }
    } else {
      err(`${prefix}budget.json`, `${line.id}: inconsistent kind / status (${line.kind}/${line.status})`);
    }
  }
  if (budget.capStatus === "undecided" && budget.cap != null) err(`${prefix}budget.json`, "undecided cap must be null");
  if (budget.capStatus !== "undecided" && (typeof budget.cap !== "number" || budget.cap <= 0)) err(`${prefix}budget.json`, "confirmed / proposed cap needs a positive number");

  // Alternatives: all referenced items exist, keep base order, and any retained
  // non-first item is still connected by its real route from the previous item.
  if (alternatives.tripId !== slug) err(`${prefix}alternatives.json`, "tripId does not match directory slug");
  const baseItemById = new Map(itinerary.days.flatMap((day) => day.items.map((item) => [item.id, item])));
  const baseDayByDate = new Map(itinerary.days.map((day) => [day.date, day]));
  const criterionIds = new Set((alternatives.criteria ?? []).map((criterion) => criterion.id));
  if (criterionIds.size !== 6) err(`${prefix}alternatives.json`, "alternatives must define all six criteria exactly once");
  const weightTotal = Object.values(alternatives.defaultWeights ?? {}).reduce((sum, value) => sum + (typeof value === "number" ? value : 0), 0);
  if (weightTotal <= 0) err(`${prefix}alternatives.json`, "defaultWeights must have a positive total");
  const altIds = new Set();
  const altLetters = new Set();
  const altSummary = [];
  for (const alt of alternatives.alternatives ?? []) {
    if (altIds.has(alt.id)) err(`${prefix}alternatives.json`, `duplicate alternative id: ${alt.id}`);
    altIds.add(alt.id);
    if (altLetters.has(alt.letter)) err(`${prefix}alternatives.json`, `duplicate alternative letter: ${alt.letter}`);
    altLetters.add(alt.letter);
    for (const hotelId of alt.hotelIds ?? []) if (!hotelById.has(hotelId)) err(`${prefix}alternatives.json`, `${alt.id}: hotelId not found (${hotelId})`);
    const usedAlternativeItems = new Set();
    let altTransport = 0;
    let altStay = 0;
    let altSlack = 0;
    const altDates = new Set();
    for (const altDay of alt.days ?? []) {
      if (altDates.has(altDay.date)) err(`${prefix}alternatives.json`, `${alt.id}: duplicate day ${altDay.date}`);
      altDates.add(altDay.date);
      const baseDay = baseDayByDate.get(altDay.date);
      if (!baseDay) {
        err(`${prefix}alternatives.json`, `${alt.id}: day ${altDay.date} not present in base itinerary`);
        continue;
      }
      let previousItem = null;
      const starts = [];
      const ends = [];
      for (const itemId of altDay.itemIds ?? []) {
        const baseItem = baseItemById.get(itemId);
        if (!baseItem) {
          err(`${prefix}alternatives.json`, `${alt.id}/${altDay.date}: unknown itemId ${itemId}`);
          continue;
        }
        if (usedAlternativeItems.has(itemId)) err(`${prefix}alternatives.json`, `${alt.id}: item ${itemId} used more than once`);
        usedAlternativeItems.add(itemId);
        if (!baseDay.items.some((item) => item.id === itemId)) {
          err(`${prefix}alternatives.json`, `${alt.id}/${altDay.date}: item ${itemId} belongs to another base day`);
        }
        if (previousItem) {
          const route = baseItem.incomingRouteId ? routeById.get(baseItem.incomingRouteId) : null;
          if (!route || route.fromPlaceId !== previousItem.placeId || route.toPlaceId !== baseItem.placeId || route.day !== altDay.date) {
            err(`${prefix}alternatives.json`, `${alt.id}/${altDay.date}: ${itemId} is not connected by a real route from previous kept item`);
          } else {
            altTransport += route.durationMinutes ?? 0;
          }
        }
        starts.push(toMinutes(baseItem.start));
        ends.push(toMinutes(baseItem.end));
        altStay += toMinutes(baseItem.end) - toMinutes(baseItem.start);
        previousItem = baseItem;
      }
      if (starts.length) {
        const dayMin = Math.min(...starts);
        const dayMax = Math.max(...ends);
        const windowStart = 8 * 60;
        const windowEnd = 22 * 60;
        altSlack += Math.max(0, Math.min(dayMax, windowEnd) - Math.max(dayMin, windowStart));
      }
    }
    if (alt.status === "current" && altDates.size !== dayDates.size) err(`${prefix}alternatives.json`, `${alt.id}: current alternative must cover every itinerary day`);
    altSummary.push(`${alt.letter} ${alt.name}: ${(altStay / 60).toFixed(1)}h stay / ${altTransport}min transport`);
  }
  if (![...(alternatives.alternatives ?? [])].some((alt) => alt.status === "current")) {
    warn(`${prefix}alternatives.json`, "no alternative is marked as the current draft");
  }

  summaryRows.push({ slug, totals: { days: itinerary.days.length, places: places.places.length, routes: routes.segments.length, transportMinutes: totalTransportMinutes, placeMinutes: totalPlaceMinutes, estimateMin: tripEstimateMin, estimateMax: tripEstimateMax, hotels: hotels.hotels.length, plannedMin, plannedMax, plannedPending, plannedLineCount } });
  summaryRows.push({ slug, alternatives: altSummary });
}

for (const row of summaryRows) {
  if (row.totals) {
    console.log(`\n${row.slug}: ${row.totals.days} days · ${row.totals.places} places · ${row.totals.routes} routed segments`);
    console.log(`  on-site ${Math.round((row.totals.placeMinutes / 60) * 10) / 10}h · transport ${row.totals.transportMinutes}min · estimated meals ¥${row.totals.estimateMin}–${row.totals.estimateMax} for two · unverified/pending costs excluded`);
    console.log(`  ${row.totals.hotels} hotel candidates · planned budget ¥${row.totals.plannedMin}–${row.totals.plannedMax} across ${row.totals.plannedLineCount} estimate lines · ${row.totals.plannedPending} pending lines excluded`);
  }
  if (row.alternatives) {
    for (const line of row.alternatives) console.log(`  alternative ${line}`);
  }
}
if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`);
  for (const w of warnings) console.log(`  ! ${w}`);
}
if (errors.length) {
  console.error(`\nValidation failed with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log(`\nData validation passed — 9 schemas, ${slugs.size} trip(s), 0 errors, ${warnings.length} warning(s).`);
