import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { League, Person } from './useLeague.ts';
import { Star } from 'lucide-react';

const key = 'hh3:favourites';
type Preferences = { ids: string[]; threshold: number };
function read(): Preferences {
  const defaults = { ids: [], threshold: 75 };
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!Array.isArray(saved?.ids)) return defaults;
    const ids: string[] = saved.ids.filter((v: unknown) => typeof v === 'string');
    const threshold = Number(saved.threshold);
    return {
      ids: [...new Set(ids)],
      threshold: Number.isInteger(threshold) && threshold >= 1 && threshold <= 100 ? threshold : 75,
    };
  } catch {
    return defaults;
  }
}
function usePreferences() {
  const [preferences, set] = useState(read);
  const [saved, markSaved] = useState(true);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(preferences));
      markSaved(true);
    } catch {
      markSaved(false);
    }
  }, [preferences]);
  function toggle(id: string) {
    set((old) => ({
      ...old,
      ids: old.ids.includes(id) ? old.ids.filter((x) => x !== id) : [id, ...old.ids],
    }));
  }
  const changeThreshold = (threshold: number) => set((old) => ({ ...old, threshold }));
  return { ...preferences, toggle, changeThreshold, saved };
}
const Context = createContext<ReturnType<typeof usePreferences> | null>(null);
export function WatchProvider({ children }: { children: ReactNode }) {
  const value = usePreferences();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useWatch() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing WatchProvider');
  return value;
}
export function useAlerts(league: League | null) {
  const { ids, threshold } = useWatch();
  return league?.active.filter((p) => ids.includes(p.id) && p.stats.form.index >= threshold) ?? [];
}
export function StarButton({ p, label = false }: { p: Person; label?: boolean }) {
  const { ids, toggle } = useWatch();
  const watched = ids.includes(p.id);
  return (
    <button
      className={label ? 'ghost bookmark' : 'icon bookmark'}
      aria-pressed={watched}
      aria-label={(watched ? 'Remove ' : 'Watch ') + p.name}
      onClick={() => toggle(p.id)}
    >
      <Star size={16} fill={watched ? 'currentColor' : 'none'} />
      {label && (watched ? 'Watching' : 'Watch player')}
    </button>
  );
}
