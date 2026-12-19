import { useEffect, useState } from 'react';
import { capture, type Journal } from '../../shared/picks.ts';
import type { Season } from '../../shared/types.ts';
import type { Scores } from './useLeague.ts';

function key(year: number) {
  return 'hh3:pregame:' + year;
}
function read(year: number): Journal {
  try {
    const saved = JSON.parse(localStorage.getItem(key(year)) ?? '{}') as Journal;
    return Object.fromEntries(
      Object.entries(saved).filter(
        ([id, p]) =>
          p?.gameId === id &&
          Number.isFinite(p.probability) &&
          p.probability >= 0 &&
          p.probability <= 1 &&
          typeof p.day === 'string' &&
          Date.parse(p.recordedAt) < Date.parse(p.start),
      ),
    );
  } catch {
    return {};
  }
}

export function useJournal(season: Season | undefined, scores: Scores, ready: boolean) {
  const [state, set] = useState<{ year: number; journal: Journal; saved: boolean }>();
  const { today, verified, data } = scores;
  useEffect(() => {
    if (!season) return;
    const year = season.year;
    const current = state?.year === year ? state.journal : read(year);
    const journal =
      ready && verified && data ? capture(current, season, data, today, new Date()) : current;
    if (state?.year === year && journal === current) return;
    let saved = true;
    if (journal !== current) {
      try {
        localStorage.setItem(key(year), JSON.stringify(journal));
      } catch {
        saved = false;
      }
    }
    set({ year, journal, saved });
  }, [season, today, verified, data, ready, state]);
  return state?.year === season?.year ? state : undefined;
}
