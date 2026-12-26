import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";

export function useStoredState<T>(key: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(key);
      if (stored != null) return JSON.parse(stored) as T;
    } catch {
      // private mode / unavailable storage: fall back to the initial value
    }
    return typeof initial === "function" ? (initial as () => T)() : initial;
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // a blocked localStorage should never break the planning UI
    }
  }, [key, value]);
  return [value, setValue];
}

export function useLocalStorageSet(key: string, initial: string[] = []): [Set<string>, (id: string) => void] {
  const [value, setValue] = useStoredState<string[]>(key, initial);
  const toggle = useCallback((id: string) => {
    setValue((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }, [setValue]);
  return [new Set(value), toggle];
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => (typeof window === "undefined" ? false : window.matchMedia(query).matches));
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}
