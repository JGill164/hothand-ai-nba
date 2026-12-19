import type { ScoreboardData, SummaryData, TeamsData, RosterData } from './espn-schema.ts';
import { boxscore, rosters, scoreboard } from './normalize.ts';
import { memo, pool } from './cache.ts';
import { validDay } from '../shared/dates.ts';

const ROOT = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/';

async function read<T>(path: string): Promise<T> {
  const response = await fetch(ROOT + path, {
    signal: AbortSignal.timeout(8500),
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw Error('ESPN ' + path.split('?')[0] + ' HTTP ' + response.status);
  return response.json() as Promise<T>;
}

export const daily = memo(
  async (day: string) => {
    const raw = await read<ScoreboardData>('scoreboard?dates=' + day.replaceAll('-', ''));
    const board = scoreboard(raw, day);
    const dates = raw.leagues[0].calendar ?? [];
    const calendar = dates.map((d) => d.slice(0, 10)).filter(validDay);
    return { board, calendar };
  },
  7000,
  24,
);

export const getBox = memo(async (id: string) => {
  const raw = await read<SummaryData>('summary?event=' + id);
  const box = boxscore(raw);
  if (box.game.id !== id) throw Error('Unexpected game ID');
  return box;
}, 7000);

export async function getRosters() {
  const data = await read<TeamsData>('teams');
  const teams = data.sports[0].leagues[0].teams;
  if (teams.length !== 30) throw Error('Incomplete NBA directory');
  const rows = await pool(teams, 6, ({ team }) => read<RosterData>('teams/' + team.id + '/roster'));
  return rosters(rows);
}
