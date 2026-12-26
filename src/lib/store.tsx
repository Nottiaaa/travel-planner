import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getBaseTrips } from "./data";
import { todayISO } from "./format";
import type { TripDraftInput, TripSummary, TripStatus } from "../types/travel";

interface LocalTripEdits {
  created: TripSummary[];
  patches: Record<string, Partial<TripSummary>>;
  archived: string[];
}

const EMPTY_EDITS: LocalTripEdits = { created: [], patches: {}, archived: [] };
const TRIPS_STORAGE_KEY = "atlas.trips.edits.v1";

function readEdits(): LocalTripEdits {
  try {
    const raw = window.localStorage.getItem(TRIPS_STORAGE_KEY);
    if (!raw) return EMPTY_EDITS;
    const value = JSON.parse(raw) as Partial<LocalTripEdits>;
    return {
      created: Array.isArray(value.created) ? value.created : [],
      patches: value.patches && typeof value.patches === "object" ? value.patches : {},
      archived: Array.isArray(value.archived) ? value.archived : [],
    };
  } catch {
    return EMPTY_EDITS;
  }
}

function mergeTrips(base: TripSummary[], edits: LocalTripEdits): TripSummary[] {
  const baseSlugs = new Set(base.map((trip) => trip.slug));
  const created = edits.created.filter((trip) => !baseSlugs.has(trip.slug));
  return [...base, ...created].map((trip) => {
    const patched = { ...trip, ...(edits.patches[trip.id] ?? {}) };
    return edits.archived.includes(trip.id) ? { ...patched, status: "archived" as TripStatus } : patched;
  });
}

function slugForLocalTrip(): string {
  return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface TripStoreValue {
  trips: TripSummary[];
  hasLocalEdits: boolean;
  createTrip: (input: TripDraftInput) => TripSummary;
  updateTrip: (tripId: string, input: TripDraftInput) => void;
  setArchived: (tripId: string, archived: boolean) => void;
  resetLocalTrips: () => void;
}

const TripStoreContext = createContext<TripStoreValue | null>(null);

export function TripStoreProvider({ children }: { children: ReactNode }) {
  const baseTrips = useMemo(() => getBaseTrips(), []);
  const [edits, setEdits] = useState<LocalTripEdits>(() => (typeof window === "undefined" ? EMPTY_EDITS : readEdits()));

  useEffect(() => {
    try {
      window.localStorage.setItem(TRIPS_STORAGE_KEY, JSON.stringify(edits));
    } catch {
      // Local editing is a progressive enhancement; static data still renders.
    }
  }, [edits]);

  const trips = useMemo(() => mergeTrips(baseTrips, edits), [baseTrips, edits]);

  const createTrip = useCallback((input: TripDraftInput) => {
    const now = todayISO();
    const slug = slugForLocalTrip();
    const trip: TripSummary = {
      id: slug,
      slug,
      title: input.title.trim(),
      shortTitle: input.title.trim(),
      subtitle: "下一段旅程，还在构思。",
      englishSubtitle: "A new journey, in progress.",
      summary: input.summary.trim() || "尚未补充旅行摘要。",
      coverImage: "",
      coverAlt: "",
      coverCredit: null,
      destination: input.destination.trim() || "目的地待定",
      destinationStatus: "undecided",
      origins: [],
      startDate: input.startDate,
      endDate: input.endDate,
      datesStatus: "proposed",
      dateNote: "本地新建；日期待确认",
      travelers: { count: 2, label: "同行人数待定" },
      budget: { amount: null, currency: "CNY", status: "undecided", label: "预算待定" },
      progress: { percent: 0, label: "构思中", note: "本地新建项目" },
      status: input.status,
      updatedAt: now,
    };
    setEdits((prev) => ({ ...prev, created: [...prev.created, trip] }));
    return trip;
  }, []);

  const updateTrip = useCallback((tripId: string, input: TripDraftInput) => {
    const patch: Partial<TripSummary> = {
      title: input.title.trim(),
      shortTitle: input.title.trim(),
      destination: input.destination.trim() || "目的地待定",
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.status === "archived" ? "planning" : input.status,
      summary: input.summary.trim() || "尚未补充旅行摘要。",
      updatedAt: todayISO(),
    };
    setEdits((prev) => {
      if (prev.created.some((trip) => trip.id === tripId)) {
        return {
          ...prev,
          created: prev.created.map((trip) => (trip.id === tripId ? { ...trip, ...patch } : trip)),
        };
      }
      return { ...prev, patches: { ...prev.patches, [tripId]: { ...(prev.patches[tripId] ?? {}), ...patch } } };
    });
  }, []);

  const setArchived = useCallback((tripId: string, archived: boolean) => {
    setEdits((prev) => ({
      ...prev,
      archived: archived
        ? Array.from(new Set([...prev.archived, tripId]))
        : prev.archived.filter((id) => id !== tripId),
    }));
  }, []);

  const resetLocalTrips = useCallback(() => setEdits(EMPTY_EDITS), []);

  const hasLocalEdits =
    edits.created.length > 0 || edits.archived.length > 0 || Object.keys(edits.patches).length > 0;

  const value = useMemo(
    () => ({ trips, hasLocalEdits, createTrip, updateTrip, setArchived, resetLocalTrips }),
    [trips, hasLocalEdits, createTrip, updateTrip, setArchived, resetLocalTrips],
  );

  return <TripStoreContext.Provider value={value}>{children}</TripStoreContext.Provider>;
}

export function useTrips(): TripStoreValue {
  const value = useContext(TripStoreContext);
  if (!value) throw new Error("useTrips must be used inside TripStoreProvider");
  return value;
}

export type Theme = "light" | "dark";

interface ThemeValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);
const THEME_STORAGE_KEY = "atlas.theme.v1";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      return stored === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#111713" : "#F7F6F2";
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage restrictions
    }
  }, [theme]);

  const setTheme = useCallback((next: Theme) => setThemeState(next), []);
  const toggleTheme = useCallback(() => setThemeState((prev) => (prev === "light" ? "dark" : "light")), []);
  const value = useMemo(() => ({ theme, toggleTheme, setTheme }), [theme, toggleTheme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider");
  return value;
}

export function useFavorites(tripId: string, places: { id: string; favoriteDefault?: boolean }[]) {
  const storageKey = `atlas.favorites.v1.${tripId}`;
  const defaults = useMemo(
    () => places.filter((place) => place.favoriteDefault).map((place) => place.id),
    [places],
  );
  const [ids, setIds] = useState<string[]>(() => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) return JSON.parse(stored) as string[];
    } catch {
      // fall through to defaults
    }
    return defaults;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(ids));
    } catch {
      // ignore storage restrictions
    }
  }, [ids, storageKey]);

  const toggle = useCallback((id: string) => {
    setIds((prev) => (prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]));
  }, []);

  return { favoriteIds: new Set(ids), toggleFavorite: toggle, favoriteList: ids };
}
