import { readSeed } from '../server/storage.ts';
import { buildSeason } from '../server/season.ts';
import { seasonLabel } from '../shared/dates.ts';
const data = await readSeed();
const { evaluation, results } = buildSeason(data);
console.log(
  'Regular season',
  seasonLabel(data.year),
  results.length,
  'finals through',
  results.at(-1)?.day ?? '—',
);
console.log('Team pregame forecasts, compared to always home (accuracy) and 50/50 (Brier)');
console.table(evaluation.team);
console.log('Next appearance, expanding mean vs. blend and ridge adjustment');
console.table(evaluation.player);
