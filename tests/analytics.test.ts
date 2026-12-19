import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measureForm, relativeIndex, scoringConsistency } from '../shared/form.ts';
import { rotationLedger, together } from '../shared/rotation.ts';
import { readSeed } from '../server/storage.ts';
import { buildSeason } from '../server/season.ts';
import { Challenger } from '../server/challenger.ts';
import { cluster } from '../shared/clusters.ts';
import { capture, pregame } from '../shared/picks.ts';
import { summarizeRuns } from '../server/runs.ts';
import { initialRating } from '../shared/model.ts';
import type { Board, Game, Line, Season } from '../shared/types.ts';

const row = (pts: number, min = 20): Line => ({
  id: 'p',
  teamId: '1',
  starter: false,
  min,
  pts,
  reb: 4,
  ast: 2,
  stl: 1,
  blk: 0,
  tov: 1,
  fgm: pts / 2,
  fga: 10,
  threes: 0,
  threeAtt: 0,
  ftm: 0,
  fta: 0,
});
const series = (n: number, points: number, minutes = 20) =>
  Array.from({ length: n }, () => row(points, minutes));

test('relative form counts half for ties, has exact endpoints and is independent of scoring level', () => {
  assert.equal(relativeIndex([11], [10, 11]), 75);
  assert.equal(relativeIndex([2], [3]), 0);
  assert.equal(relativeIndex([3], [2]), 100);
  assert.equal(relativeIndex([31], [31]), 50);
  assert.equal(relativeIndex([], [3]), null);
  assert.equal(measureForm(series(19, 15)), null);
  assert.equal(measureForm(series(20, 14))?.index, 50);
  assert.equal(measureForm([...series(15, 10), ...series(5, 12)])?.index, 100);
  assert.equal(measureForm([...series(15, 30), ...series(5, 32)])?.index, 100);
});

test('signals separate role change and shooting spike, and ignore games outside the window', () => {
  const rows = [...series(15, 8), ...series(5, 14, 30)];
  const form = measureForm(rows)!;
  assert.equal(form.minutes, 10);
  assert.equal(form.points, 6);
  assert.equal(form.efficiency, 30);
  assert.deepEqual(form.tags, ['breakout', 'spike', 'minutes']);
  assert.deepEqual(form, measureForm([...series(9, 40), ...rows]));
  assert.deepEqual(measureForm([...series(15, 14), ...series(5, 8)])?.tags, ['cooling']);
  const noAttempts = series(20, 0).map((p) => ({ ...p, fga: 0 }));
  assert.equal(measureForm(noAttempts)?.efficiency, null);
  assert.equal(scoringConsistency([1, 2, 3]), null);
  assert.equal(scoringConsistency([5, 5, 5, 5, 5, 15, 15, 15, 15, 15]), 100);
});

test('teammate comparisons respect team membership, sufficient observations and correlation limits', async () => {
  const { games } = await readSeed();
  const ledger = rotationLedger(games.slice(0, 1));
  const first = games[0].lines[0];
  const otherTeam = first.teamId === games[0].home ? games[0].away : games[0].home;
  assert.equal(ledger[otherTeam][0][first.id], undefined);
  const played = Array.from({ length: 8 }, (_, i) => ({ p: [30, i], q: [22, 14 - i] })) as Record<
    string,
    [number, number]
  >[];
  const missed: Record<string, [number, number]>[] = [
    { p: [37, 10] },
    { p: [36, 12] },
    { p: [35, 14] },
  ];
  assert.equal(together([...missed, ...played], 'p', 'q'), null);
  const sample = together([...missed, ...played, ...missed], 'p', 'q')!;
  assert.equal(sample.r, -1);
  assert.equal(sample.both.n, 8);
  assert.deepEqual(sample.apart, { n: 3, minutes: 36, points: 12 });
  assert.equal(together([...Array(8).fill(played[0]), ...missed], 'p', 'q')?.r, null);
});

test('K-means is stable under input ordering and handles constant columns', async () => {
  const profiles = buildSeason(await readSeed()).profiles;
  const groups = cluster(profiles);
  assert.ok(groups.length > 0);
  assert.deepEqual(groups, cluster(Object.fromEntries(Object.entries(profiles).reverse())));
  assert.ok(groups.every((p) => p.z.every(Number.isFinite)));
  const p = profiles[groups[0].id];
  assert.deepEqual(
    cluster({ a: p, b: p }).map((row) => row.group),
    [0, 0],
  );
  assert.deepEqual(cluster({}), []);
});

function fixture() {
  const day = '2026-12-17';
  const now = new Date('2026-12-17T23:00:00Z');
  const team = (id: string) => ({ id, code: id, name: id, logo: '', score: null, periods: [] });
  const game: Game = {
    id: '111111111',
    state: 'scheduled',
    counts: true,
    detail: '',
    phase: 2,
    year: 2027,
    venue: '',
    start: '2026-12-18T01:00:00Z',
    home: team('1'),
    away: team('2'),
    neutral: false,
  };
  const board: Board = { day, checkedAt: now.toISOString(), games: [game], year: 2027 };
  const season = buildSeason({ games: [], year: 2027, complete: [], checkedAt: now.toISOString() });
  for (const id of ['1', '2']) season.ratings[id] = { ...initialRating(id), wins: 5 };
  return { game, board, season, day, now };
}

test('a same-day preview can be saved once and stays frozen when Elo changes', () => {
  const { game, season, board, day, now } = fixture();
  const journal = capture({}, season, board, day, now);
  const before = journal[game.id].probability;
  assert.ok(before > 0.5);
  season.ratings['1'].elo = 1200;
  assert.ok(pregame(game, season)! < 0.5);
  assert.equal(capture(journal, season, board, day, now), journal);
  assert.equal(journal[game.id].probability, before);
});

test('never save a late, stale, future-day, incomplete or non-season pick', () => {
  const { game, season, board, day, now } = fixture();
  function save(g: Game, s: Season = season, b: Board = board) {
    return capture({}, s, { ...b, games: [g] }, day, now);
  }
  assert.deepEqual(save({ ...game, start: now.toISOString() }), {});
  assert.deepEqual(save({ ...game, state: 'live' }), {});
  assert.deepEqual(save({ ...game, counts: false }), {});
  assert.deepEqual(save(game, { ...season, remainingDays: 1 }), {});
  assert.deepEqual(save(game, season, { ...board, day: '2026-12-18' }), {});
  assert.deepEqual(save(game, season, { ...board, checkedAt: '2026-12-17T22:57:00Z' }), {});
  season.ratings['1'].wins = 4;
  assert.equal(pregame(game, season), null);
});

test('play-by-play ignores duplicate IDs and only publishes runs that reconcile', () => {
  const { game } = fixture();
  const live: Game = {
    ...game,
    state: 'live',
    home: { ...game.home, score: 6 },
    away: { ...game.away, score: 1 },
  };
  const basket = (id: string, home = true) => ({
    id,
    team: { id: home ? '1' : '2' },
    scoreValue: home ? 2 : 1,
    pointsAttempted: home ? 2 : 1,
    scoringPlay: true,
    shootingPlay: true,
    participants: [{ athlete: { id: 'p' } }],
  });
  const plays = [basket('1'), basket('2'), basket('2'), basket('3', false), basket('4')];
  const runs = summarizeRuns(live, plays)!;
  assert.deepEqual(runs.best, { teamId: '1', points: 4 });
  assert.deepEqual(runs.run, { teamId: '1', points: 2 });
  assert.deepEqual(runs.margins, [0, 2, 4, 3, 5]);
  assert.deepEqual(runs.streaks, [['p', 3]]);
  assert.equal(summarizeRuns(live, plays.slice(0, -1)), null);
  assert.deepEqual(
    summarizeRuns(live, [...plays, { ...basket('5'), scoringPlay: false, scoreValue: 0 }])?.streaks,
    [],
  );
});

test('regression weights remain frozen within a date and work for collinear inputs', () => {
  const fit = new Challenger();
  const prior = [...series(5, 10, 10), ...series(5, 20, 20)];
  for (let i = 0; i < 200; i++) assert.equal(fit.score(prior, 5), 5);
  fit.endDay(200);
  assert.ok(fit.score(prior, 5) < 0.1);
});

test('every replay estimate is pregame and coverage uses a prior error distribution', async () => {
  const seed = await readSeed();
  const first = buildSeason(seed);
  const last = seed.games.at(-1)!;
  const replayId = Object.keys(first.replay).at(-1);
  if (replayId) {
    const changed = seed.games.map((g) =>
      g.id === replayId ? { ...g, homePts: g.awayPts, awayPts: g.homePts } : g,
    );
    assert.equal(buildSeason({ ...seed, games: changed }).replay[replayId], first.replay[replayId]);
    assert.equal(Object.keys(first.replay).length, first.evaluation.team.n);
  }
  const early = buildSeason({ ...seed, games: seed.games.filter((g) => g.day === last.day) });
  assert.equal(early.evaluation.player.radius, null);
  assert.equal(early.evaluation.player.intervalN, 0);
  const { n, intervalN, intervalCoverage } = first.evaluation.player;
  assert.ok(intervalN <= Math.max(0, n - 200));
  if (intervalN)
    assert.ok(intervalCoverage !== null && intervalCoverage >= 0 && intervalCoverage <= 1);
});
