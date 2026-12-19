import type {
  Board,
  Box,
  BoxRow,
  Club,
  Game,
  Line,
  Player,
  Rosters,
  Side,
  Team,
} from '../shared/types.ts';
import type {
  Competition,
  EventData,
  RosterData,
  ScoreboardData,
  StatSet,
  SummaryData,
  TeamData,
} from './espn-schema.ts';

import { summarizeRuns } from './runs.ts';
const aliases: Record<string, string> = {
  GS: 'GSW',
  NO: 'NOP',
  NY: 'NYK',
  SA: 'SAS',
  UTAH: 'UTA',
  WSH: 'WAS',
};

function club(t: TeamData): Club {
  if (!t?.id || !t.abbreviation || !t.displayName) throw Error('Invalid ESPN team');
  const dark = t.logos?.find((l) => l.rel.includes('dark'));
  return {
    id: t.id,
    code: aliases[t.abbreviation] ?? t.abbreviation,
    name: t.displayName,
    logo: t.logoDark ?? dark?.href ?? t.logo ?? t.logos?.[0]?.href ?? '',
  };
}

export function rosters(rows: RosterData[]): Rosters {
  const teams: Team[] = [];
  const players: Player[] = [];
  const seen = new Set<string>();
  const year = rows[0]?.season?.year;
  if (!year || rows.length !== 30 || new Set(rows.map((r) => r.team.id)).size !== 30)
    throw Error('Incomplete NBA team list');
  for (const { team, season, athletes } of rows) {
    if (season.year !== year || !athletes?.length) throw Error('Incomplete roster update');
    teams.push({ ...club(team), color: team.color ?? '59677c' });
    for (const a of athletes) {
      if (!a.id || !a.displayName || seen.has(a.id))
        throw Error('Missing or conflicting player identity');
      seen.add(a.id);
      players.push({
        id: a.id,
        teamId: team.id,
        name: a.displayName,
        position: a.position?.abbreviation ?? '',
        jersey: a.jersey ?? '',
        age: a.age ?? null,
        years: a.experience?.years ?? null,
        photo: a.headshot?.href ?? '',
        injury: a.injuries?.[0]?.status ?? null,
      });
    }
  }
  teams.sort((a, b) => a.code.localeCompare(b.code));
  players.sort((a, b) => a.name.localeCompare(b.name));
  return { year, players, teams, checkedAt: new Date().toISOString() };
}

function side(c: Competition, role: string, scheduled: boolean): Side {
  const row = c.competitors.find((t) => t.homeAway === role);
  if (!row) throw Error('Missing ' + role + ' team');
  const score = scheduled || row.score == null || row.score === '' ? null : Number(row.score);
  if (score !== null && (!Number.isInteger(score) || score < 0)) throw Error('Invalid score');
  const periods = (row.linescores ?? [])
    .map((x) => Number(x.value ?? x.displayValue))
    .filter(Number.isFinite);
  return { ...club(row.team), score, periods };
}

function game(event: EventData): Game {
  const c = event.competitions[0];
  const status = c.status.type;
  const state =
    status.completed && status.name.startsWith('STATUS_FINAL')
      ? 'final'
      : status.name === 'STATUS_SCHEDULED'
        ? 'scheduled'
        : status.state === 'in'
          ? 'live'
          : 'other';
  const home = side(c, 'home', state === 'scheduled');
  const away = side(c, 'away', state === 'scheduled');
  if (!event.id || home.id === away.id || !Number.isFinite(Date.parse(c.date)))
    throw Error('Malformed game');
  // The Cup final is listed under season type 2 but excluded from season totals.
  const cup =
    c.type?.abbreviation === 'CC' ||
    c.notes?.some((n) => /cup (championship|final$)/i.test(n.headline ?? ''));
  return {
    id: event.id,
    start: c.date,
    year: event.season.year,
    phase: event.season.type,
    counts: event.season.type === 2 && !cup,
    state,
    detail: status.shortDetail ?? status.detail ?? state,
    neutral: !!c.neutralSite,
    home,
    away,
    venue: c.venue?.fullName ?? '',
  };
}

export function scoreboard(raw: ScoreboardData, day: string): Board {
  const year = raw.leagues?.[0]?.season?.year;
  if (!year || !Array.isArray(raw.events)) throw Error('Missing scoreboard');
  const games = raw.events.map(game).sort((a, b) => a.start.localeCompare(b.start));
  return { day, year, games, checkedAt: new Date().toISOString() };
}

function number(s: string): number {
  if (s == null || !/^\d+$/.test(s)) throw Error('Missing numeric box score field');
  return Number(s);
}
function splitShot(s: string) {
  const [made, tried] = s.split('-').map(number);
  if (tried === undefined || made > tried) throw Error('Invalid shots');
  return [made, tried];
}
function parseLine(set: StatSet, row: StatSet['athletes'][number], teamId: string): Line {
  const fields = Object.fromEntries(set.keys.map((key, i) => [key, row.stats[i]]));
  const [fgm, fga] = splitShot(fields['fieldGoalsMade-fieldGoalsAttempted']);
  const [threes, threeAtt] = splitShot(
    fields['threePointFieldGoalsMade-threePointFieldGoalsAttempted'],
  );
  const [ftm, fta] = splitShot(fields['freeThrowsMade-freeThrowsAttempted']);
  const [min, sec = 0] = fields.minutes.split(':').map(number);
  return {
    id: row.athlete.id,
    teamId,
    starter: row.starter,
    min: min + sec / 60,
    pts: number(fields.points),
    reb: number(fields.rebounds),
    ast: number(fields.assists),
    stl: number(fields.steals),
    blk: number(fields.blocks),
    tov: number(fields.turnovers),
    fgm,
    fga,
    threes,
    threeAtt,
    ftm,
    fta,
  };
}

export function boxscore(raw: SummaryData): Box {
  const match = game(raw.header);
  match.venue = raw.gameInfo?.venue?.fullName ?? match.venue;
  const players: BoxRow[] = [];
  for (const group of raw.boxscore?.players ?? []) {
    const set = group.statistics?.[0];
    if (!set?.athletes) continue;
    for (const row of set.athletes) {
      // A few DNP rows arrive with a full zero line and '--' minutes.
      const blankMinutes = row.stats?.[set.keys.indexOf('minutes')] === '--';
      const placeholder =
        blankMinutes && row.stats.every((v) => ['--', '0', '0-0', '+0'].includes(v));
      const played = !row.didNotPlay && !!row.stats?.length && !placeholder;
      players.push({
        id: row.athlete.id,
        name: row.athlete.displayName,
        teamId: group.team.id,
        starter: row.starter,
        line: played ? parseLine(set, row, group.team.id) : null,
        reason: played ? '' : (row.reason ?? ''),
      });
    }
  }
  return {
    game: match,
    players,
    runs: summarizeRuns(match, raw.plays),
    checkedAt: new Date().toISOString(),
  };
}
