import type { Final, Line, LogItem, Profile, Totals } from '../shared/types.ts';
import { average, forecast, round } from '../shared/model.ts';

import { measureForm, scoringConsistency } from '../shared/form.ts';

export interface Appearance {
  game: Final;
  line: Line;
}

function sum(rows: Line[], key: keyof Omit<Line, 'id' | 'teamId' | 'starter'>) {
  return rows.reduce((s, p) => s + p[key], 0);
}
function totals(rows: Line[]): Totals {
  const gp = rows.length;
  const perGame = (key: 'pts' | 'reb' | 'ast' | 'min' | 'stl' | 'blk') =>
    round(sum(rows, key) / gp);
  const attempts = sum(rows, 'fga') + 0.44 * sum(rows, 'fta');
  return {
    gp,
    pts: perGame('pts'),
    reb: perGame('reb'),
    ast: perGame('ast'),
    min: perGame('min'),
    stl: perGame('stl'),
    blk: perGame('blk'),
    ts: attempts ? round((50 * sum(rows, 'pts')) / attempts) : null,
  };
}
function logItem({ game, line: p }: Appearance): LogItem {
  const home = game.home === p.teamId;
  return {
    day: game.day,
    gameId: game.id,
    opponent: home ? game.away : game.home,
    home,
    teamId: p.teamId,
    pts: p.pts,
    ast: p.ast,
    reb: p.reb,
    min: p.min,
  };
}

export function profile(entries: Appearance[]): Profile {
  const rows = entries.map((x) => x.line);
  const last = rows.slice(-5);
  const prior = rows.slice(-10, -5);
  const prediction = forecast(rows);
  const points = rows.map((p) => p.pts);
  const mean = average(points);
  const ss = points.reduce((s, x) => s + (x - mean) ** 2, 0);
  const momentum = rows.length < 10 ? null : round(sum(last, 'pts') / 5 - sum(prior, 'pts') / 5);
  // The hot score is the average sum of points, rebounds and assists across five appearances.
  const hot = rows.length < 5 ? null : round(average(last.map((p) => p.pts + p.reb + p.ast)));
  const opponents: Profile['opponents'] = {};
  for (const { game, line } of entries) {
    const rival = line.teamId === game.home ? game.away : game.home;
    const stats = (opponents[rival] ??= [0, 0, 0, 0]);
    stats[0]++;
    stats[1] += line.pts;
    stats[2] += line.reb;
    stats[3] += line.ast;
  }
  return {
    ...totals(rows),
    form: measureForm(rows),
    consistency: scoringConsistency(points),
    opponents,
    hot,
    momentum,
    sd: rows.length > 1 ? round(Math.sqrt(ss / (rows.length - 1))) : null,
    last5: totals(last),
    last10: totals(rows.slice(-10)),
    last15: totals(rows.slice(-15)),
    starts: rows.filter((p) => p.starter).length,
    shooting: {
      two: [sum(rows, 'fgm') - sum(rows, 'threes'), sum(rows, 'fga') - sum(rows, 'threeAtt')],
      three: [sum(rows, 'threes'), sum(rows, 'threeAtt')],
      free: [sum(rows, 'ftm'), sum(rows, 'fta')],
    },
    prediction: prediction
      ? { pts: round(prediction.pts), ast: round(prediction.ast), reb: round(prediction.reb) }
      : null,
    log: entries.slice(-15).map(logItem),
  };
}
