import { Challenger, WARMUP } from './challenger.ts';
import type { Evaluation, Forecast, Line, Final } from '../shared/types.ts';
import { meanStat, round } from '../shared/model.ts';

function metric(total: number, n: number, digits = 3) {
  return n ? round(total / n, digits) : null;
}

// Both models and their baselines are scored on exactly the same eligible outcomes.
export class WalkForward {
  private teamN = 0;
  private correct = 0;
  private homeWins = 0;
  private brier = 0;
  private baseline = 0;
  private n = 0;
  private challenger = new Challenger();
  private regressionError = 0;
  private errors: number[] = [];
  private radius: number | null = null;
  private covered = 0;
  private intervalN = 0;
  endDay() {
    this.challenger.endDay(this.n);
    if (this.n < WARMUP) return;
    this.errors.sort((a, b) => a - b);
    this.radius = this.errors[Math.ceil(0.8 * this.n) - 1];
  }
  private absolute = 0;
  private squared = 0;
  private blendedError = 0;
  private reb = 0;
  private ast = 0;

  team(game: Final, probability: number) {
    const outcome = Number(game.homePts > game.awayPts);
    this.teamN++;
    this.correct += Number(probability >= 0.5 === !!outcome);
    this.homeWins += outcome;
    this.brier += (probability - outcome) ** 2;
    this.baseline += (0.5 - outcome) ** 2;
  }
  player(actual: Line, prediction: Forecast, prior: Line[]) {
    this.n++;
    const error = actual.pts - prediction.pts;
    this.regressionError += this.challenger.score(prior, error);
    this.errors.push(Math.abs(error));
    if (this.radius !== null) {
      this.intervalN++;
      this.covered += Number(Math.abs(error) <= this.radius + 1e-10);
    }
    this.absolute += Math.abs(error);
    this.squared += error ** 2;
    const blend = 0.7 * prediction.pts + 0.3 * meanStat(prior.slice(-5), 'pts');
    this.blendedError += Math.abs(actual.pts - blend);
    this.reb += Math.abs(actual.reb - prediction.reb);
    this.ast += Math.abs(actual.ast - prediction.ast);
  }
  report(): Evaluation {
    const n = this.n;
    return {
      team: {
        n: this.teamN,
        accuracy: metric(this.correct, this.teamN, 6),
        homeAccuracy: metric(this.homeWins, this.teamN, 5),
        brier: metric(this.brier, this.teamN, 4),
        baseline: metric(this.baseline, this.teamN, 4),
      },
      player: {
        n,
        regressionMae: metric(this.regressionError, n, 4),
        intervalCoverage: metric(this.covered, this.intervalN, 5),
        intervalN: this.intervalN,
        radius: this.radius === null ? null : round(this.radius, 3),
        mae: metric(this.absolute, n),
        rmse: n ? round(Math.sqrt(this.squared / n), 3) : null,
        blendedMae: metric(this.blendedError, n),
        rebMae: metric(this.reb, n),
        astMae: metric(this.ast, n),
      },
    };
  }
}
