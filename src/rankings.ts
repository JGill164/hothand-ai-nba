import type { Person } from './hooks/useLeague.ts';

export type Order<K extends string> = { key: K; ascending: boolean };
export function nextOrder<K extends string>(current: Order<K>, key: K): Order<K> {
  return { key, ascending: key === current.key ? !current.ascending : key === 'name' };
}

// Keep unavailable statistics at the bottom, whichever direction is selected.
export function compareValues(a: number | string | null | undefined, b: typeof a, asc: boolean) {
  if (a == null || b == null) return Number(a == null) - Number(b == null);
  const difference = typeof a === 'string' ? a.localeCompare(String(b)) : a - Number(b);
  return asc ? difference : -difference;
}

export const fields = [
  ['name', 'Player', 'Player name'],
  ['index', 'HH Index', 'HotHand Index'],
  ['hot', '5G PRA', 'Last 5 PRA'],
  ['pts', 'PPG', 'Points per game'],
  ['reb', 'RPG', 'Rebounds per game'],
  ['ast', 'APG', 'Assists per game'],
  ['gp', 'GP', 'Games played'],
  ['ts', 'TS%', 'True shooting %'],
  ['change', 'Δ PTS', 'Scoring change'],
  ['consistency', 'Consistency', 'Consistency'],
] as const;
export type Field = (typeof fields)[number][0];
function value(p: Person, key: Field) {
  switch (key) {
    case 'name':
      return p.name;
    case 'index':
      return p.stats?.form?.index;
    case 'change':
      return p.stats?.form?.points;
    case 'gp':
      return p.stats?.gp ?? 0;
    default:
      return p.stats?.[key];
  }
}
export function sortPlayers(rows: Person[], { key, ascending }: Order<Field>) {
  return [...rows].sort((a, b) => {
    const diff = compareValues(value(a, key), value(b, key), ascending);
    if (diff || key !== 'index') return diff;
    return compareValues(a.stats?.hot, b.stats?.hot, false);
  });
}
