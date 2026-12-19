import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { memo } from '../server/cache.ts';
import { basketballDay, validDay } from '../shared/dates.ts';
import { makeFinal, refreshHistory, emptyHistory } from '../server/history.ts';
import { buildSeason } from '../server/season.ts';
import { decode, encode, readSeed } from '../server/storage.ts';
import type { Board, Box, Final, Game, Season, Rosters } from '../shared/types.ts';

function fixture(g: Final, year: number) {
  function side(id: string, score: number) {
    return { id, score, periods: [], code: id, name: id, logo: '' };
  }
  const game: Game = {
    id: g.id,
    start: g.day + 'T22:00Z',
    year,
    phase: 2,
    counts: true,
    state: 'final',
    detail: 'Final',
    neutral: g.neutral,
    home: side(g.home, g.homePts),
    away: side(g.away, g.awayPts),
    venue: '',
  };
  const checkedAt = new Date().toISOString();
  const box: Box = {
    game,
    checkedAt,
    players: g.lines.map((line) => ({
      id: line.id,
      teamId: line.teamId,
      line,
      reason: '',
      starter: line.starter,
      name: line.id,
    })),
  };
  const board: Board = { checkedAt, games: [game], day: g.day, year };
  return { game, box, board };
}

test('basketball date rolls over at 4 am Eastern in both DST regimes', () => {
  assert.equal(basketballDay(new Date('2026-12-18T08:59Z')), '2026-12-17');
  assert.equal(basketballDay(new Date('2026-12-18T09:00Z')), '2026-12-18');
  assert.equal(basketballDay(new Date('2026-05-18T07:59Z')), '2026-05-17');
  assert.equal(basketballDay(new Date('2026-05-18T08:00Z')), '2026-05-18');
  assert.equal(validDay('2026-02-29'), false);
  assert.equal(validDay('2028-02-29'), true);
  assert.equal(validDay('2026-02-01/extra'), false);
});
test('same-key requests share a fetch and recover from failures', async () => {
  let calls = 0;
  const get = memo(async (key) => {
    calls++;
    if (calls === 1) throw Error('retry');
    return key;
  }, 10000);
  await assert.rejects(get('nba'));
  assert.deepEqual(await Promise.all([get('nba'), get('nba')]), ['nba', 'nba']);
  assert.equal(await get('nba'), 'nba');
  assert.equal(calls, 2);
});
test('all packaged games reconcile to both point totals and have unique players and event IDs', async () => {
  const seed = await readSeed();
  assert.ok(seed.year > 0);
  assert.equal(new Set(seed.games.map((g) => g.id)).size, seed.games.length);
  for (const g of seed.games) {
    const { game, box } = fixture(g, seed.year);
    assert.deepEqual(makeFinal(game, box, g.day), g);
  }
  assert.ok(encode(seed).toString('base64').length < 2_000_000);
  assert.equal(decode(encode(seed)).games.length, seed.games.length);
});
test('public snapshot, game ledger, and roster assignments agree', async () => {
  const data = await readSeed();
  const league: Season = JSON.parse(await readFile('public/data/season.json', 'utf8'));
  assert.deepEqual(buildSeason(data), league);
  const r: Rosters = JSON.parse(await readFile('public/data/rosters.json', 'utf8'));
  assert.equal(r.teams.length, 30);
  assert.equal(new Set(r.players.map((p) => p.id)).size, r.players.length);
  const teams = new Set(r.teams.map((t) => t.id));
  assert.ok(r.players.every((p) => teams.has(p.teamId)));
  for (const team of teams) assert.ok(r.players.some((p) => p.teamId === team));
  const ratings = Object.values(league.ratings);
  assert.equal(
    ratings.reduce((s, t) => s + t.wins, 0),
    data.games.length,
  );
  assert.equal(
    ratings.reduce((s, t) => s + t.losses, 0),
    data.games.length,
  );
});
test('duplicate, incomplete, in-progress and exhibition results stay out of the model', async () => {
  const { year, games } = await readSeed();
  const { game, box } = fixture(games[0], year);
  const day = games[0].day;
  assert.throws(() => makeFinal({ ...game, counts: false }, box, day));
  assert.throws(() => makeFinal({ ...game, state: 'live' }, box, day));
  assert.throws(() => makeFinal(game, { ...box, players: [...box.players, box.players[0]] }, day));
  assert.throws(() => makeFinal(game, { ...box, players: box.players.slice(0, 3) }, day));
});
test('failed summary is retried, repeated sync is idempotent and a season change resets data', async () => {
  const { year, games } = await readSeed();
  const { game, box, board } = fixture(games[0], year);
  let calls = 0;
  const source = {
    daily: async () => ({ board, calendar: [board.day] }),
    getBox: async () => {
      if (++calls === 1) throw Error('feed delay');
      return box;
    },
  };
  const failed = await refreshHistory(source, emptyHistory(year), board.day);
  assert.equal(failed.remainingDays, 1);
  assert.equal(failed.history.games.length, 0);
  const ok = await refreshHistory(source, failed.history, board.day);
  const again = await refreshHistory(source, ok.history, board.day);
  assert.equal(again.history.games.length, 1);
  assert.equal(again.history.games[0].id, game.id);
  assert.equal(calls, 2);
  board.year++;
  board.games = [];
  const next = await refreshHistory(source, again.history, board.day);
  assert.equal(next.history.games.length, 0);
  assert.equal(next.history.year, year + 1);
});
test('a scoreboard timeout can recover within the same scheduled season update', async () => {
  const { year, games } = await readSeed();
  const { board, box } = fixture(games[0], year);
  let calls = 0;
  const source = {
    daily: async () => {
      if (++calls === 1) throw new DOMException('Timed out', 'TimeoutError');
      return { board, calendar: [board.day] };
    },
    getBox: async () => box,
  };
  const result = await refreshHistory(source, emptyHistory(year), board.day);
  assert.equal(calls, 2);
  assert.equal(result.remainingDays, 0);
  assert.deepEqual(result.history.games, [games[0]]);
});
test('scoreboard retry stops after one retry and respects errors and the deadline', async () => {
  const { year, games } = await readSeed();
  const { board, box } = fixture(games[0], year);
  const timeout = new DOMException('Timed out', 'TimeoutError');
  async function attempts(error: Error, deadline: number) {
    let calls = 0;
    const source = {
      daily: async () => {
        calls++;
        throw error;
      },
      getBox: async () => box,
    };
    await assert.rejects(refreshHistory(source, emptyHistory(year), board.day, 3, deadline), error);
    return calls;
  }
  assert.equal(await attempts(timeout, Infinity), 2);
  assert.equal(await attempts(timeout, 0), 1);
  assert.equal(await attempts(new Error('Bad data'), Infinity), 1);
});
test('a short serverless budget keeps progress and resumes on the next sync', async () => {
  const { year, games } = await readSeed();
  const { board, box } = fixture(games[0], year);
  const source = { daily: async () => ({ board, calendar: [board.day] }), getBox: async () => box };
  const partial = await refreshHistory(source, emptyHistory(year), board.day, 3, 0);
  assert.equal(partial.remainingDays, 1);
  assert.equal(partial.history.games.length, 0);
  const resumed = await refreshHistory(source, partial.history, board.day);
  assert.equal(resumed.remainingDays, 0);
  assert.equal(resumed.history.games.length, 1);
  assert.equal(resumed.changed, true);
  const repeated = await refreshHistory(source, resumed.history, board.day);
  assert.equal(repeated.changed, false);
});
