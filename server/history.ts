import { setTimeout as delay } from 'node:timers/promises';
import type { Board, Box, Final, Game, History, Line } from '../shared/types.ts';
import { pool } from './cache.ts';

export interface Source {
  daily: (day: string) => Promise<{ board: Board; calendar: string[] }>;
  getBox: (id: string) => Promise<Box>;
}
export function emptyHistory(year: number): History {
  return { year, checkedAt: '', complete: [], games: [] };
}

export function makeFinal(game: Game, box: Box, day: string): Final {
  const { id, home, away, neutral } = game;
  const live = box.game;
  if (
    !game.counts ||
    game.state !== 'final' ||
    live.state !== 'final' ||
    live.id !== id ||
    live.year !== game.year ||
    home.score == null ||
    away.score == null ||
    home.score === away.score
  )
    throw Error('Unconfirmed final ' + id);
  const lines = box.players.map((p) => p.line).filter((line): line is Line => line !== null);
  const seen = new Set<string>();
  for (const line of lines) {
    if (!line.id || seen.has(line.id) || ![home.id, away.id].includes(line.teamId))
      throw Error('Invalid player in ' + id);
    seen.add(line.id);
  }
  for (const side of ['home', 'away'] as const) {
    const team = game[side];
    const rows = lines.filter((p) => p.teamId === team.id);
    const total = rows.reduce((s, l) => s + l.pts, 0);
    if (
      team.id !== live[side].id ||
      team.score !== live[side].score ||
      rows.length < 5 ||
      team.score !== total
    )
      throw Error('Box totals pending ' + id);
  }
  return {
    id,
    day,
    home: home.id,
    away: away.id,
    neutral,
    homePts: home.score,
    awayPts: away.score,
    lines,
  };
}

export function ordered(games: Final[]) {
  return [...games].sort((a, b) => a.day.localeCompare(b.day) || a.id.localeCompare(b.id));
}

interface Batch {
  source: Source;
  results: Map<string, Final>;
  warnings: string[];
  deadline: number;
}

async function fillDay(batch: Batch, slate: Board, today: string) {
  const games = slate.games.filter((g) => g.counts && g.year === slate.year);
  const needed = games.filter((game) => {
    if (game.state !== 'final') return false;
    const old = batch.results.get(game.id);
    return !old || old.homePts !== game.home.score || old.awayPts !== game.away.score;
  });
  const updates = await pool(needed, 4, async (game) => {
    if (Date.now() >= batch.deadline) return null;
    try {
      const box = await batch.source.getBox(game.id);
      return makeFinal(game, box, slate.day);
    } catch (error) {
      batch.warnings.push(game.id + ' ' + String(error));
      return null;
    }
  });
  for (const update of updates) if (update) batch.results.set(update.id, update);
  const playing = games.some((g) => g.state === 'live' || g.state === 'scheduled');
  return !updates.includes(null) && !(playing && slate.day < today);
}

// This first request supplies the season calendar. A timeout here would
// otherwise skip the entire scheduled update, including older missing dates.
async function currentSlate(source: Source, today: string, deadline: number) {
  try {
    return await source.daily(today);
  } catch (error) {
    if (!(error instanceof Error) || error.name !== 'TimeoutError') throw error;
    if (Date.now() + 300 >= deadline) throw error;
    await delay(300);
    if (Date.now() >= deadline) throw error;
    return source.daily(today);
  }
}

// Keep today's results moving during a backfill. Finished days are only
// checkpointed after all their final boxes reconcile. A partial day can retry.
export async function refreshHistory(
  source: Source,
  prior: History,
  today: string,
  maxDays = 3,
  deadline = Infinity,
) {
  const { board, calendar } = await currentSlate(source, today, deadline);
  if (!calendar.length) throw Error('Season calendar unavailable');
  if (board.year < prior.year) throw Error('Refusing to roll back an active season');
  const history = prior.year === board.year ? prior : emptyHistory(board.year);
  const complete = new Set(history.complete);
  const results = new Map(history.games.map((g) => [g.id, g]));
  const batch: Batch = { source, results, warnings: [], deadline };
  const past = [...new Set(calendar)].filter((day) => day < today && !complete.has(day)).sort();
  let remainingDays = past.length;
  if (!(await fillDay(batch, board, today))) remainingDays++;
  for (const day of past.slice(0, maxDays)) {
    if (Date.now() >= deadline) break;
    try {
      const { board: slate } = await source.daily(day);
      if (slate.year !== history.year || slate.day !== day)
        throw Error('Unexpected date or season for ' + day);
      if (!(await fillDay(batch, slate, today))) continue;
      complete.add(day);
      remainingDays--;
    } catch (error) {
      batch.warnings.push(String(error));
    }
  }
  const next: History = {
    year: history.year,
    checkedAt: new Date().toISOString(),
    complete: [...complete].sort(),
    games: ordered([...results.values()]),
  };
  const changed =
    next.year !== prior.year ||
    next.complete.length !== prior.complete.length ||
    next.games.length !== prior.games.length ||
    next.games.some((g, i) => g !== prior.games[i]);
  return { history: next, remainingDays, warnings: batch.warnings, changed };
}
