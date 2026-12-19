import { basketballDay } from '../shared/dates.ts';
import { memo } from './cache.ts';
import * as espn from './espn.ts';
import { refreshHistory } from './history.ts';
import { buildSeason } from './season.ts';
import { loadHistory, saveHistory } from './storage.ts';

export const rosterFeed = memo(espn.getRosters, 30 * 60_000, 1);

export const seasonFeed = memo(
  async (day: string) => {
    // Stop scheduling upstream calls with room left for the final timeout and cache write.
    const deadline = Date.now() + 40_000;
    const previous = await loadHistory();
    const { history, remainingDays, warnings, changed } = await refreshHistory(
      espn,
      previous,
      day,
      3,
      deadline,
    );
    for (const problem of warnings) console.warn('Incomplete daily results', problem);
    if (changed) await saveHistory(history);
    return buildSeason(history, remainingDays);
  },
  60_000,
  1,
);

export function currentSeason() {
  return seasonFeed(basketballDay());
}
