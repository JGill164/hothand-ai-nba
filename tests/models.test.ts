import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forecast, winProbability } from '../shared/model.ts';
import { buildSeason } from '../server/season.ts';
import { emptyHistory } from '../server/history.ts';
import type { Final, Line } from '../shared/types.ts';

function line(pts: number): Line {
  return {
    id: 'p',
    teamId: '1',
    starter: false,
    min: 20,
    pts,
    reb: 3,
    ast: 2,
    stl: 1,
    blk: 0,
    tov: 1,
    fgm: 5,
    fga: 10,
    threes: 1,
    threeAtt: 4,
    ftm: 1,
    fta: 2,
  };
}
function sample(points: number[]): Final[] {
  return points.map((v, i) => ({
    id: String(i),
    day: '2026-11-' + String(i + 1).padStart(2, '0'),
    home: '1',
    away: '2',
    homePts: 101,
    awayPts: 98,
    neutral: false,
    lines: [line(v)],
  }));
}
function run(games: Final[]) {
  return buildSeason({ ...emptyHistory(2027), games });
}

test('neutral sites are symmetric and home advantage has the correct sign', () => {
  assert.equal(winProbability(1500, 1500, true), 0.5);
  assert.ok(winProbability(1500, 1500) > 0.5);
  assert.ok(
    Math.abs(winProbability(1480, 1590, true) + winProbability(1590, 1480, true) - 1) < 1e-12,
  );
});
test('player forecasts require eight actual appearances', () => {
  assert.equal(forecast(Array(7).fill(line(0))), null);
  assert.deepEqual(forecast(Array(8).fill(line(15))), { pts: 15, reb: 3, ast: 2 });
});
test('current outcome cannot enter its own forecast, even if input arrives out of order', () => {
  const season = run(sample([10, 10, 10, 10, 10, 10, 10, 10, 28]).reverse());
  assert.equal(season.evaluation.player.n, 1);
  assert.equal(season.evaluation.player.mae, 18);
  assert.equal(season.profiles.p.prediction?.pts, 12);
  assert.equal(season.evaluation.team.n, 4);
  const sum = Object.values(season.ratings).reduce((s, r) => s + r.elo, 0);
  assert.ok(Math.abs(sum - 3000) < 0.001);
});
test('same-day results remain hidden until every prediction is scored', () => {
  const games = sample([10, 10, 10, 10, 10, 10, 10, 10, 28, 10]);
  games[9].day = games[8].day;
  assert.equal(run(games).evaluation.player.mae, 9);
});
test('hot scores, momentum and true shooting use observed totals', () => {
  const s = run(sample([10, 10, 10, 10, 10, 14, 14, 14, 14, 14])).profiles.p;
  assert.equal(s.hot, 19);
  assert.equal(s.momentum, 4);
  assert.equal(s.last5.pts, 14);
  assert.equal(s.last10.pts, 12);
  assert.equal(s.ts, 55.1);
  assert.deepEqual(s.shooting.two, [40, 60]);
});
test('a player with no shooting attempts has no shooting percentage', () => {
  const games = sample([0]);
  games[0].lines[0].fga = games[0].lines[0].fta = 0;
  assert.equal(run(games).profiles.p.ts, null);
  assert.equal(run(games).evaluation.player.mae, null);
});
