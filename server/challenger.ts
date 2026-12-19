import type { Line } from '../shared/types.ts';
import { average } from '../shared/model.ts';

const features = ['pts', 'min', 'fga'] as const;
const penalty = 100;
export const WARMUP = 200;

function changes(rows: Line[]) {
  const recent = rows.slice(-5);
  return features.map(
    (field) => average(recent.map((p) => p[field])) - average(rows.map((p) => p[field])),
  );
}
function dot(a: number[], b: number[]) {
  return a.reduce((s, x, i) => s + x * b[i], 0);
}

// Solve the three ridge normal equations. Adding the positive diagonal
// penalty makes the matrix positive definite, even for constant features.
function solve(gram: number[][], cross: number[]) {
  const rows = gram.map((row, i) => [...row, cross[i]]);
  for (const [i, pivot] of rows.entries()) {
    const scale = pivot[i];
    const unit = pivot.map((x) => x / scale);
    for (const [j, row] of rows.entries()) {
      if (i === j) continue;
      const weight = row[i];
      rows[j] = row.map((x, k) => x - weight * unit[k]);
    }
    rows[i] = unit;
  }
  return rows.map((row) => row[features.length]);
}

// Compare a pooled adjustment to the season mean. Today's observations
// accumulate immediately but the coefficients stay frozen until tomorrow.
export class Challenger {
  private gram: number[][] = features.map((_, i) =>
    features.map((_, j) => (i === j ? penalty : 0)),
  );
  private cross = features.map(() => 0);
  private weights = features.map(() => 0);
  score(prior: Line[], residual: number) {
    const x = changes(prior);
    const error = residual - dot(this.weights, x);
    for (const [i, value] of x.entries()) {
      this.cross[i] += value * residual;
      for (const [j, other] of x.entries()) this.gram[i][j] += value * other;
    }
    return Math.abs(error);
  }
  endDay(n: number) {
    if (n >= WARMUP) this.weights = solve(this.gram, this.cross);
  }
}
