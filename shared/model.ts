import type { Forecast, Line, Rating } from './types.ts';

export const PLAYER_MIN = 8;
export const TEAM_MIN = 5;
export const ELO_K = 20;
export const HOME_BONUS = 60;

export function round(value: number, digits = 1) {
  return Number(value.toFixed(digits));
}
export function average(xs: number[]) {
  return xs.reduce((s, x) => s + x, 0) / xs.length;
}
export function meanStat(lines: Line[], key: keyof Forecast) {
  return average(lines.map((p) => p[key]));
}

// Estimate a player's next appearance conditional on playing. Never insert a DNP as a zero.
export function forecast(lines: Line[]): Forecast | null {
  if (lines.length < PLAYER_MIN) return null;
  function predict(key: keyof Forecast) {
    return meanStat(lines, key);
  }
  return { pts: predict('pts'), reb: predict('reb'), ast: predict('ast') };
}

export function winProbability(home: number, away: number, neutral = false) {
  const difference = home - away + (neutral ? 0 : HOME_BONUS);
  return 1 / (1 + 10 ** (-difference / 400));
}

export function initialRating(id: string): Rating {
  return { id, elo: 1500, wins: 0, losses: 0, scored: 0, allowed: 0 };
}
export function gamesPlayed(r: Rating) {
  return r.wins + r.losses;
}
