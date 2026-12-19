import { average, round } from './model.ts';
import type { Line, Profile } from './types.ts';

export const FORM_GAMES = 20;
export const RECENT = 5;
export const INDEX_MINUTES = 15;
export const SIGNALS = {
  breakout: 'Breakouts',
  cooling: 'Cooling off',
  spike: 'Shooting spikes',
  minutes: 'More minutes',
} as const;
export type Signal = keyof typeof SIGNALS;
export const rules: Record<Signal, string> = {
  breakout: 'Index ≥ 70 and scoring up at least 4 points per game.',
  cooling: 'Index ≤ 30 and scoring down at least 3 points per game.',
  spike:
    'True shooting up 10+ percentage points on 40+ recent field goal attempts and 5+ per game before, with attempts per game up less than two. Check for possible regression.',
  minutes:
    'Playing time up at least 5 minutes per game. Check injuries and rotation changes for context.',
};

function production(p: Pick<Line, 'pts' | 'reb' | 'ast'>) {
  return p.pts + p.reb + p.ast;
}

// The common-language effect size (rank statistic), scaled to 100.
// Every pair is weighted equally. This is descriptive, not an independence test.
export function relativeIndex(recent: number[], reference: number[]) {
  if (!recent.length || !reference.length) return null;
  let wins = 0;
  for (const score of recent) {
    for (const past of reference) wins += score > past ? 1 : score === past ? 0.5 : 0;
  }
  return Math.round((100 * wins) / (recent.length * reference.length));
}

function windowStats(rows: Line[]) {
  const total = (field: 'pts' | 'reb' | 'ast' | 'min' | 'fga' | 'fta') =>
    rows.reduce((sum, p) => sum + p[field], 0);
  const attempts = total('fga') + 0.44 * total('fta');
  const n = rows.length;
  return {
    pts: round(total('pts') / n),
    reb: round(total('reb') / n),
    ast: round(total('ast') / n),
    min: round(total('min') / n),
    fga: round(total('fga') / n),
    ts: attempts ? round((50 * total('pts')) / attempts) : null,
    starts: rows.filter((r) => r.starter).length,
  };
}

export function measureForm(lines: Line[]) {
  if (lines.length < FORM_GAMES) return null;
  const current = lines.slice(-RECENT);
  const prior = lines.slice(-FORM_GAMES, -RECENT);
  const index = relativeIndex(current.map(production), prior.map(production))!;
  const now = windowStats(current);
  const then = windowStats(prior);
  const points = round(now.pts - then.pts);
  const minutes = round(now.min - then.min);
  const shots = round(now.fga - then.fga);
  const efficiency = now.ts === null || then.ts === null ? null : round(now.ts - then.ts);
  const tags: Signal[] = [];
  if (index >= 70 && points >= 4) tags.push('breakout');
  if (index <= 30 && points <= -3) tags.push('cooling');
  if (efficiency !== null && efficiency >= 10 && now.fga >= 8 && then.fga >= 5 && shots < 2)
    tags.push('spike');
  if (minutes >= 5) tags.push('minutes');
  return { index, now, then, points, minutes, shots, efficiency, tags };
}

export type Form = NonNullable<ReturnType<typeof measureForm>>;

export function scoringConsistency(values: number[]) {
  if (values.length < 10) return null;
  const mean = average(values);
  return Math.round((100 * values.filter((x) => Math.abs(x - mean) <= 5).length) / values.length);
}

export function recentProduction(profile: Profile) {
  return profile.log.map(production);
}
