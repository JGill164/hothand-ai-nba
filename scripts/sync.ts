import { basketballDay } from '../shared/dates.ts';
import * as espn from '../server/espn.ts';
import { emptyHistory, refreshHistory } from '../server/history.ts';
import { readSeed } from '../server/storage.ts';
import { saveSnapshot } from './snapshot.ts';

const today = basketballDay();
const previous = await readSeed();
const full = process.argv.includes('--full');
const seed = full ? emptyHistory(0) : previous;
console.log('Refreshing NBA rosters and missing regular-season games through', today);
const rosters = await espn.getRosters();
const { history, remainingDays, warnings } = await refreshHistory(espn, seed, today, 400);
if (remainingDays || warnings.length) {
  console.error(warnings.slice(0, 15));
  throw Error('Incomplete sync. Kept the previous snapshot. Retry to include all finals.');
}
if (
  history.year < previous.year ||
  (history.year === previous.year && history.games.length < previous.games.length)
)
  throw Error('Refusing to replace the snapshot with fewer results');
const { board } = await espn.daily(today);
await saveSnapshot(history, rosters, board);
