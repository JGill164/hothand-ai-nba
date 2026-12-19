import type { Board, Game, Season } from './types.ts';
import { TEAM_MIN, gamesPlayed, winProbability } from './model.ts';

export interface PickRecord {
  gameId: string;
  day: string;
  home: string;
  away: string;
  probability: number;
  recordedAt: string;
  start: string;
}
export type Journal = Record<string, PickRecord>;

export function pregame(game: Game, season: Season) {
  if (
    game.state !== 'scheduled' ||
    !game.counts ||
    game.year !== season.year ||
    season.remainingDays
  )
    return null;
  const home = season.ratings[game.home.id],
    away = season.ratings[game.away.id];
  if (!home || !away || Math.min(gamesPlayed(home), gamesPlayed(away)) < TEAM_MIN) return null;
  return winProbability(home.elo, away.elo, game.neutral);
}

// Keep the earliest observed same-day forecast. Exclude late, stale,
// non-regular and already completed games even if the schedule is lagging.
export function capture(
  journal: Journal,
  season: Season,
  board: Board,
  today: string,
  now: Date,
): Journal {
  if (board.day !== today || board.year !== season.year || season.remainingDays) return journal;
  const age = now.getTime() - Date.parse(board.checkedAt);
  if (!Number.isFinite(age) || age < -60000 || age > 120000) return journal;
  const completed = new Set(season.results.map((g) => g.id));
  let next = journal;
  for (const game of board.games) {
    if (next[game.id] || completed.has(game.id) || !(Date.parse(game.start) > now.getTime()))
      continue;
    const probability = pregame(game, season);
    if (probability === null) continue;
    if (next === journal) next = { ...journal };
    next[game.id] = {
      gameId: game.id,
      home: game.home.id,
      away: game.away.id,
      probability,
      day: today,
      start: game.start,
      recordedAt: now.toISOString(),
    };
  }
  return next;
}
