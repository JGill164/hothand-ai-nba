import { average, round } from './model.ts';
import type { Final } from './types.ts';

type GameMinutes = Record<string, [minutes: number, points: number]>;
export type Rotations = Record<string, GameMinutes[]>;

// Preserve the team that actually played each game, including after trades.
export function rotationLedger(games: Final[]): Rotations {
  const teams: Rotations = {};
  for (const game of games) {
    const home: GameMinutes = {},
      away: GameMinutes = {};
    for (const line of game.lines) {
      const side = line.teamId === game.home ? home : away;
      side[line.id] = [round(line.min, 2), line.pts];
    }
    (teams[game.home] ??= []).push(home);
    (teams[game.away] ??= []).push(away);
  }
  return teams;
}

function correlation(rows: GameMinutes[], a: string, b: string) {
  if (rows.length < 8) return null;
  const left = rows.map((g) => g[a][1]),
    right = rows.map((g) => g[b][1]);
  const xbar = average(left),
    ybar = average(right);
  let xy = 0,
    xx = 0,
    yy = 0;
  for (const [i, x] of left.entries()) {
    const dx = x - xbar,
      dy = right[i] - ybar;
    xy += dx * dy;
    xx += dx * dx;
    yy += dy * dy;
  }
  return xx && yy ? round(xy / Math.sqrt(xx * yy), 2) : null;
}

function summary(games: GameMinutes[], id: string) {
  return {
    n: games.length,
    minutes: round(average(games.map((g) => g[id][0]))),
    points: round(average(games.map((g) => g[id][1]))),
  };
}

export function together(rows: GameMinutes[], player: string, teammate: string) {
  const start = rows.findIndex((g) => g[teammate]);
  if (start < 0 || player === teammate) return null;
  const played = rows.slice(start).filter((g) => g[player]);
  const both = played.filter((g) => g[teammate]);
  const apart = played.filter((g) => !g[teammate]);
  if (both.length < 3 || apart.length < 3) return null;
  return {
    both: summary(both, player),
    apart: summary(apart, player),
    r: correlation(both, player, teammate),
  };
}
