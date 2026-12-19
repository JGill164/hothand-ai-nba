import type { Rotations } from './rotation.ts';
import type { Form } from './form.ts';
export interface Club {
  id: string;
  code: string;
  name: string;
  logo: string;
}
export interface Team extends Club {
  color: string;
}
export interface Player {
  id: string;
  teamId: string;
  name: string;
  position: string;
  jersey: string;
  age: number | null;
  years: number | null;
  photo: string;
  injury: string | null;
}
export interface Rosters {
  checkedAt: string;
  year: number;
  teams: Team[];
  players: Player[];
}
export interface Side extends Club {
  score: number | null;
  periods: number[];
}
export interface Game {
  id: string;
  start: string;
  year: number;
  phase: number;
  counts: boolean;
  state: 'scheduled' | 'live' | 'final' | 'other';
  detail: string;
  neutral: boolean;
  home: Side;
  away: Side;
  venue: string;
}
export interface Board {
  day: string;
  year: number;
  checkedAt: string;
  games: Game[];
}
export interface Line {
  id: string;
  teamId: string;
  starter: boolean;
  min: number;
  pts: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  tov: number;
  fgm: number;
  fga: number;
  threes: number;
  threeAtt: number;
  ftm: number;
  fta: number;
}
export interface BoxRow {
  id: string;
  teamId: string;
  name: string;
  starter: boolean;
  line: Line | null;
  reason: string;
}
export interface RunSummary {
  run: { teamId: string; points: number };
  best: { teamId: string; points: number };
  margins: number[];
  streaks: [string, number][];
}
export interface Box {
  runs?: RunSummary | null;
  checkedAt: string;
  game: Game;
  players: BoxRow[];
}
export interface Result {
  id: string;
  day: string;
  home: string;
  away: string;
  homePts: number;
  awayPts: number;
  neutral: boolean;
}
export interface Final extends Result {
  lines: Line[];
}
export interface History {
  year: number;
  checkedAt: string;
  complete: string[];
  games: Final[];
}
export interface Totals {
  gp: number;
  pts: number;
  reb: number;
  ast: number;
  min: number;
  stl: number;
  blk: number;
  ts: number | null;
}
export interface Forecast {
  pts: number;
  reb: number;
  ast: number;
}
export interface LogItem extends Forecast {
  day: string;
  teamId: string;
  opponent: string;
  gameId: string;
  home: boolean;
  min: number;
}
export interface Profile extends Totals {
  form: Form | null;
  consistency: number | null;
  opponents: Record<string, [games: number, points: number, rebounds: number, assists: number]>;
  last5: Totals;
  last10: Totals;
  last15: Totals;
  prediction: Forecast | null;
  log: LogItem[];
  hot: number | null;
  momentum: number | null;
  sd: number | null;
  starts: number;
  shooting: { two: number[]; three: number[]; free: number[] };
}
export interface Rating {
  id: string;
  elo: number;
  wins: number;
  losses: number;
  scored: number;
  allowed: number;
}
export interface Evaluation {
  team: {
    n: number;
    accuracy: number | null;
    brier: number | null;
    baseline: number | null;
    homeAccuracy: number | null;
  };
  player: {
    n: number;
    regressionMae: number | null;
    intervalCoverage: number | null;
    intervalN: number;
    radius: number | null;
    mae: number | null;
    rmse: number | null;
    blendedMae: number | null;
    rebMae: number | null;
    astMae: number | null;
  };
}
export interface Season {
  edition: 3;
  rotations: Rotations;
  replay: Record<string, number>;
  year: number;
  checkedAt: string;
  remainingDays: number;
  results: Result[];
  profiles: Record<string, Profile>;
  ratings: Record<string, Rating>;
  evaluation: Evaluation;
}
