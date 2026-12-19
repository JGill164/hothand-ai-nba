import { average } from './model.ts';
import type { Profile } from './types.ts';

export const axes = ['Scoring', 'Rebounds', 'Assists', 'Steals', 'Blocks', 'Three-point volume'];
export const eligibleForDNA = (s: Profile) => s.min >= 15 && s.gp >= 10;

function rates(s: Profile) {
  return [s.pts, s.reb, s.ast, s.stl, s.blk, s.shooting.three[1] / s.gp].map(
    (x) => (36 * x) / s.min,
  );
}

function normalize(rows: number[][]) {
  const means = axes.map((_, i) => average(rows.map((row) => row[i])));
  const sd = means.map((m, i) => Math.sqrt(average(rows.map((row) => (row[i] - m) ** 2))) || 1);
  return rows.map((row) => row.map((x, i) => (x - means[i]) / sd[i]));
}

export function distance(a: number[], b: number[]) {
  return Math.sqrt(a.reduce((sum, x, i) => sum + (x - b[i]) ** 2, 0));
}
function closest(point: number[], centers: number[][]) {
  const distances = centers.map((c) => distance(point, c));
  return distances.indexOf(Math.min(...distances));
}

function seeds(rows: number[][], k: number) {
  // Farthest-first initialization keeps the groups reproducible.
  const centers = [rows[0]];
  while (centers.length < k) {
    const distances = rows.map((row) => distance(row, centers[closest(row, centers)]));
    const max = Math.max(...distances);
    if (max === 0) break;
    centers.push(rows[distances.indexOf(max)]);
  }
  return centers;
}

export function cluster(profiles: Record<string, Profile>, k = 6) {
  const ids = Object.keys(profiles)
    .filter((id) => eligibleForDNA(profiles[id]))
    .sort();
  if (!ids.length) return [];
  const rows = normalize(ids.map((id) => rates(profiles[id])));
  let centers = seeds(rows, k);
  let labels: number[] = [];
  for (let step = 0; step < 40; step++) {
    const next = rows.map((row) => closest(row, centers));
    if (next.every((value, i) => value === labels[i])) break;
    labels = next;
    centers = centers.map((prev, i) => {
      const members = rows.filter((_, j) => labels[j] === i);
      if (!members.length) return prev;
      return axes.map((_, d) => average(members.map((row) => row[d])));
    });
  }
  return ids.map((id, i) => ({ id, group: labels[i], z: rows[i], center: centers[labels[i]] }));
}
