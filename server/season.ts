import { rotationLedger } from '../shared/rotation.ts';
import type { History, Profile, Rating, Result, Season } from '../shared/types.ts';
import {
  ELO_K,
  forecast,
  gamesPlayed,
  initialRating,
  round,
  TEAM_MIN,
  winProbability,
} from '../shared/model.ts';
import { WalkForward } from './evaluate.ts';
import { ordered } from './history.ts';
import { profile, type Appearance } from './players.ts';

function update(record: Rating, forPts: number, against: number, change: number) {
  record.elo += change;
  record.scored += forPts;
  record.allowed += against;
  if (forPts > against) record.wins++;
  else record.losses++;
}

export function buildSeason(history: History, remainingDays = 0): Season {
  const ratings: Record<string, Rating> = {};
  const logs = new Map<string, Appearance[]>();
  const results: Result[] = [];
  const replay: Record<string, number> = {};
  const evaluation = new WalkForward();
  const games = ordered(history.games);
  const days = Map.groupBy(games, (g) => g.day);
  for (const slate of days.values()) {
    // All forecasts for a date are scored before any result for that date updates the model.
    const changes = new Map<string, number>();
    for (const game of slate) {
      const home = (ratings[game.home] ??= initialRating(game.home));
      const away = (ratings[game.away] ??= initialRating(game.away));
      const p = winProbability(home.elo, away.elo, game.neutral);
      const eligible = Math.min(gamesPlayed(home), gamesPlayed(away)) >= TEAM_MIN;
      if (eligible) {
        evaluation.team(game, p);
        replay[game.id] = p;
      }
      changes.set(game.id, ELO_K * (Number(game.homePts > game.awayPts) - p));
      for (const line of game.lines) {
        const prior = logs.get(line.id)?.map((entry) => entry.line) ?? [];
        const estimate = forecast(prior);
        if (estimate) evaluation.player(line, estimate, prior);
      }
    }
    evaluation.endDay();
    for (const game of slate) {
      const { lines, ...result } = game;
      results.push(result);
      const change = changes.get(game.id)!;
      update(ratings[game.home], game.homePts, game.awayPts, change);
      update(ratings[game.away], game.awayPts, game.homePts, -change);
      for (const line of lines) {
        const entries = logs.get(line.id) ?? [];
        entries.push({ line, game });
        logs.set(line.id, entries);
      }
    }
  }
  for (const rating of Object.values(ratings)) rating.elo = round(rating.elo, 3);
  const profiles: Record<string, Profile> = {};
  for (const [id, entries] of logs) profiles[id] = profile(entries);
  return {
    edition: 3,
    rotations: rotationLedger(games),
    replay,
    year: history.year,
    checkedAt: history.checkedAt,
    results,
    remainingDays,
    profiles,
    ratings,
    evaluation: evaluation.report(),
  };
}
