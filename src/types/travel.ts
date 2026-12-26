export type TripStatus =
  | "idea"
  | "planning"
  | "ready"
  | "traveling"
  | "completed"
  | "archived";

export type FactStatus = "verified" | "secondary" | "pending";
export type LayerId = "sights" | "beaches" | "food" | "transport" | "stay";
export type LayerFilter = LayerId | "all";
export type CostStatus = "free" | "estimate" | "pending";
export type BookingStatus = "not_required" | "pending" | "reserved" | "confirmed";
export type RouteMode = "walk" | "taxi" | "drive" | "bus" | "metro" | "rail" | "ferry";
export type PlanningState = "proposed" | "confirmed" | "undecided";

export interface PhotoCredit {
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
}

export interface Photo {
  src: string;
  alt: string;
  credit: PhotoCredit;
}

export interface SourceItem {
  id: string;
  title: string;
  publisher: string;
  type: "official" | "osm" | "secondary" | "photo" | "other";
  url: string;
  accessedAt: string;
  publishedAt?: string;
}

export interface TripSummary {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  englishSubtitle: string;
  summary: string;
  coverImage: string;
  coverAlt: string;
  coverCredit: PhotoCredit | null;
  destination: string;
  destinationStatus: PlanningState;
  origins: string[];
  startDate: string;
  endDate: string;
  datesStatus: PlanningState;
  dateNote: string;
  travelers: { count: number; label: string; originLabels?: string[] };
  budget: { amount: number | null; currency: string; status: "undecided" | "estimated" | "confirmed"; label: string };
  progress: { percent: number; label: string; note?: string };
  status: TripStatus;
  updatedAt: string;
}

export interface TripsFile {
  schemaVersion: string;
  updatedAt: string;
  notes?: string;
  trips: TripSummary[];
}

export interface CoreExperience {
  id: string;
  title: string;
  detail: string;
}

export interface Decision {
  id: string;
  title: string;
  detail?: string;
  status: "open" | "decided" | "deferred";
  owner: string;
}

export interface Risk {
  id: string;
  level: "high" | "medium" | "low";
  title: string;
  detail: string;
}

export interface Overview {
  schemaVersion: string;
  tripId: string;
  updatedAt: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  englishSubtitle: string;
  intro: string;
  purpose: string;
  coreExperiences: CoreExperience[];
  requirements: { hard: string[]; flexible: string[] };
  origins: { id: string; label: string; detail: string; status: PlanningState | string }[];
  destination: {
    name: string;
    status: PlanningState;
    focus?: string;
    rationale: string;
    openQuestions?: string[];
  };
  dates: { start: string; end: string; nights: number; status: PlanningState; note?: string };
  travelers: { count: number; label: string; originLabels?: string[] };
  budget: { cap: number | null; currency: string; status: PlanningState | string; note: string };
  planning: {
    percent: number;
    stage: string;
    updatedAt: string;
    basedOn?: string;
    milestones: { id: string; label: string; state: "done" | "active" | "pending" }[];
  };
  decisions: Decision[];
  risks: Risk[];
  nextStep: { title: string; detail: string; cta: string };
  afterTrip: { destination: string; status: string; note: string };
  dataNote?: string;
}

export interface Hours {
  text: string;
  status: FactStatus;
  verifiedAt: string;
  note?: string;
  sourceIds: string[];
}

export interface Cost {
  text: string;
  status: CostStatus;
  amountMin?: number | null;
  amountMax?: number | null;
  currency: string;
  perPerson?: boolean;
  note?: string;
}

export interface Place {
  id: string;
  name: string;
  englishName?: string;
  layer: LayerId;
  category: string;
  coordinates: { lat: number; lng: number; crs: "WGS84" };
  address: string;
  addressStatus: "verified" | "secondary" | "pending";
  addressNote?: string;
  photo: Photo | null;
  photoNote?: string;
  why: string;
  watchouts: string[];
  hours: Hours;
  cost: Cost;
  suggestedStayMinutes: number;
  bookingRequired: "not_required" | "recommended" | "required" | "unknown";
  tags?: string[];
  favoriteDefault?: boolean;
  sources: SourceItem[];
  lastVerifiedAt: string;
}

export interface PlacesFile {
  schemaVersion: string;
  tripId: string;
  updatedAt: string;
  coordinateSystem: "WGS84";
  notes?: string;
  places: Place[];
}

export interface RouteGeometry {
  type: "LineString";
  coordinates: [number, number][];
}

export interface RouteSegment {
  id: string;
  day: string;
  fromPlaceId: string;
  toPlaceId: string;
  mode: RouteMode;
  modeLabel: string;
  profile: "foot" | "driving" | "public_transit" | "rail" | "ferry";
  status: "calculated" | "pending" | "confirmed" | "cancelled";
  distanceMeters: number | null;
  durationSeconds: number | null;
  durationMinutes: number | null;
  geometry: RouteGeometry | null;
  via: string[];
  transfers: number;
  viaSummary: string;
  provider: {
    name: string;
    url: string;
    attribution: string;
    profile?: string;
    queryUrl?: string;
    retrievedAt?: string;
  };
  note: string;
}

export interface RoutesFile {
  schemaVersion: string;
  tripId: string;
  updatedAt: string;
  coordinateSystem: "WGS84";
  disclaimer: string;
  provider: { name: string; url: string; attribution: string; fetchedAt?: string };
  segments: RouteSegment[];
}

export interface ItineraryItem {
  id: string;
  placeId: string;
  start: string;
  end: string;
  title: string;
  activity: string;
  cost: Cost;
  bookingStatus: BookingStatus;
  bookingLabel: string;
  flexibility: "fixed" | "flexible";
  incomingRouteId: string | null;
  backup: string;
  backupPlaceId?: string;
}

export interface ItineraryDay {
  date: string;
  label: string;
  color: string;
  theme: string;
  shortTheme: string;
  summary: string;
  reminders: string[];
  items: ItineraryItem[];
}

export interface Itinerary {
  schemaVersion: string;
  tripId: string;
  updatedAt: string;
  status: "draft" | "confirmed" | "archived";
  name: string;
  planNote: string;
  timezone: string;
  days: ItineraryDay[];
}

export interface ChecklistItem {
  id: string;
  category: string;
  title: string;
  due: string;
  priority: "high" | "medium" | "low";
  status: "open" | "done";
  note: string;
}

export interface DayTask {
  id: string;
  date: string;
  title: string;
  detail: string;
}

export interface ChecklistFile {
  schemaVersion: string;
  tripId: string;
  updatedAt: string;
  note?: string;
  items: ChecklistItem[];
  dayTasks: DayTask[];
}

export interface HotelsFile {
  schemaVersion: string;
  tripId: string;
  updatedAt: string;
  stayWindow: {
    checkIn: string;
    checkOut: string;
    nights: number;
    status: PlanningState;
    note?: string;
  };
  disclaimer: string;
  hotels: HotelCandidate[];
}

export interface HotelCandidate {
  id: string;
  placeId: string;
  name: string;
  englishName: string;
  brand: string;
  tier: "premium" | "upscale" | "midscale" | "budget";
  area: string;
  roomInfo: { text: string; status: FactStatus; sourceIds: string[] };
  view: { text: string; status: FactStatus; sourceIds: string[] };
  facilities: { text: string; status: FactStatus; sourceIds: string[] };
  transit: { text: string; status: FactStatus };
  nightlife: { text: string; status: FactStatus };
  price: {
    text: string;
    min: number | null;
    max: number | null;
    currency: string;
    status: "pending" | "estimate" | "confirmed";
    checkedAt: string | null;
    note?: string;
  };
  cancellation: { text: string; status: FactStatus; note?: string };
  booking: { url: string; label: string; type: "official" | "ota" };
  reservationStatus: "not_booked" | "considering" | "reserved" | "confirmed" | "cancelled";
  pros: string[];
  cons: string[];
  bestFor: string;
  areaPhoto: (Photo & { label: string }) | null;
  sources: SourceItem[];
  lastVerifiedAt: string;
}

export type BudgetCategoryId = "transport" | "stay" | "food" | "tickets" | "entertainment" | "shopping" | "other";
export type BudgetKind = "planned" | "booked" | "actual";

export interface BudgetLine {
  id: string;
  category: BudgetCategoryId;
  title: string;
  kind: BudgetKind;
  status: "estimate" | "pending" | "confirmed";
  amountMin: number | null;
  amountMax: number | null;
  currency: string;
  note: string;
}

export interface BudgetFile {
  schemaVersion: string;
  tripId: string;
  updatedAt: string;
  currency: string;
  cap: number | null;
  capStatus: PlanningState | string;
  capNote?: string;
  note: string;
  categories: { id: BudgetCategoryId; label: string }[];
  lines: BudgetLine[];
}

export type AlternativeCriterionId = "scenery" | "lodging" | "transit" | "night" | "value" | "reliability";
export type AlternativeWeights = Record<AlternativeCriterionId, number>;

export interface AlternativeDaySpec {
  date: string;
  title: string;
  summary: string;
  itemIds: string[];
  reminders?: string[];
}

export interface Alternative {
  id: string;
  letter: "A" | "B" | "C";
  name: string;
  tagline: string;
  status: "current" | "candidate";
  description: string;
  bestFor: string;
  stayArea: string;
  hotelIds: string[];
  budgetRef: string;
  days: AlternativeDaySpec[];
  scores: Record<AlternativeCriterionId, number>;
  pros: string[];
  cons: string[];
  risks: string[];
  pending: string[];
}

export interface AlternativesFile {
  schemaVersion: string;
  tripId: string;
  updatedAt: string;
  scoreNote: string;
  freeTimeDefinition: string;
  defaultWeights: AlternativeWeights;
  criteria: { id: AlternativeCriterionId; label: string; description: string }[];
  alternatives: Alternative[];
}

export interface TripBundle {
  overview: Overview;
  places: PlacesFile;
  routes: RoutesFile;
  itinerary: Itinerary;
  checklist: ChecklistFile;
  hotels: HotelsFile;
  budget: BudgetFile;
  alternatives: AlternativesFile;
}

export interface TripDraftInput {
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  status: TripStatus;
  summary: string;
}
