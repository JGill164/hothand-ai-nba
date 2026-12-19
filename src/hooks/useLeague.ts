import { useCallback, useEffect, useMemo, useState } from 'react';
import { INDEX_MINUTES } from '../../shared/form.ts';
import { basketballDay, shiftDay } from '../../shared/dates.ts';
import type {
  Board,
  Box,
  Player,
  Profile,
  Rating,
  Rosters,
  Season,
  Team,
} from '../../shared/types.ts';
import { useFeed } from './useFeed.ts';

const scoresDelay = (b?: Board) => (b?.games.some((g) => g.state === 'live') ? 15000 : 60000);
const seasonDelay = (s?: Season) => (s?.remainingDays ? 65000 : 180000);
const directoryDelay = () => 30 * 60000;
const boxDelay = (box?: Box) => {
  if (box?.game.state === 'final' && box.players.some((row) => row.line)) return 0;
  return box?.game.state === 'scheduled' ? 60000 : 15000;
};
const rosterOk = (r: Rosters) => r.teams?.length === 30 && r.players?.length > 0;
const seasonOk = (s: Season) =>
  s.edition === 3 &&
  !!s.rotations &&
  !!s.replay &&
  !!s.profiles &&
  Array.isArray(s.results) &&
  !!s.evaluation;

export function useGame(id: string) {
  const accepts = useCallback((b: Box) => b.game?.id === id, [id]);
  return useFeed<Box>({ path: '/api/game?id=' + id, interval: boxDelay, accepts });
}

export function useScoreboard() {
  const [today, setToday] = useState(() => basketballDay());
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    const rollover = () => setToday(basketballDay());
    const timer = window.setInterval(rollover, 30000);
    document.addEventListener('visibilitychange', rollover);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', rollover);
    };
  }, []);
  const day = picked ?? today;
  const accepts = useCallback((b: Board) => b.day === day && Array.isArray(b.games), [day]);
  const feed = useFeed<Board>({
    path: '/api/scores?date=' + day,
    snapshot: day === today ? '/data/scores.json' : undefined,
    interval: scoresDelay,
    accepts,
  });
  return {
    ...feed,
    day,
    today,
    setDay: (value: string) => setPicked(value === today ? null : value),
  };
}

export interface Person extends Player {
  team: Team;
  stats?: Profile;
}
export interface Ranked extends Person {
  stats: Profile;
}
export type Indexed = Ranked & { stats: Profile & { form: NonNullable<Profile['form']> } };
export interface Rated extends Team {
  record: Rating;
}

function merge(directory: Rosters, season: Season) {
  const teams = directory.teams;
  const byTeam = new Map(teams.map((t) => [t.id, t]));
  const players: Person[] = directory.players.map((p) => ({
    ...p,
    team: byTeam.get(p.teamId)!,
    stats: season.profiles[p.id],
  }));
  const byPlayer = new Map(players.map((p) => [p.id, p]));
  const ranked = players.filter((p): p is Ranked => !!p.stats);
  const leaders = ranked
    .filter((p) => p.stats.hot !== null)
    .sort((a, b) => b.stats.hot! - a.stats.hot!);
  const lastDay = season.results.at(-1)?.day;
  const since = lastDay ? shiftDay(lastDay, -6) : '';
  const indexed = ranked.filter((p): p is Indexed => !!p.stats.form);
  const active = indexed
    .filter(({ stats }) => stats.last5.min >= INDEX_MINUTES && stats.log.at(-1)!.day >= since)
    .sort((a, b) => b.stats.form.index - a.stats.form.index || b.stats.hot! - a.stats.hot!);
  const ratings: Rated[] = teams
    .filter((t) => season.ratings[t.id])
    .map((t) => ({ ...t, record: season.ratings[t.id] }))
    .sort((a, b) => b.record.elo - a.record.elo);
  return {
    teams,
    byTeam,
    players,
    byPlayer,
    ranked,
    leaders,
    indexed,
    active,
    ratings,
    season,
    rostersAt: directory.checkedAt,
    rosterYear: directory.year,
  };
}

export function useLeague() {
  const rosters = useFeed<Rosters>({
    path: '/api/rosters',
    snapshot: '/data/rosters.json',
    interval: directoryDelay,
    timeout: 55000,
    accepts: rosterOk,
  });
  const season = useFeed<Season>({
    path: '/api/season',
    snapshot: '/data/season.json',
    interval: seasonDelay,
    timeout: 58000,
    accepts: seasonOk,
  });
  const league = useMemo(
    () => (rosters.data && season.data ? merge(rosters.data, season.data) : null),
    [rosters.data, season.data],
  );
  const retry = () => {
    rosters.retry();
    season.retry();
  };
  return { league, retry, rosters, season };
}
export type League = ReturnType<typeof merge>;
export type Scores = ReturnType<typeof useScoreboard>;
