import { SortHeader } from '../components/SortHeader.tsx';
import { compareValues, nextOrder, type Order } from '../rankings.ts';
import { useRef, useState } from 'react';
import type { League, Rated } from '../hooks/useLeague.ts';
import { gamesPlayed, TEAM_MIN, winProbability } from '../../shared/model.ts';
import { dateLabel, fmt, pct, delta } from '../format.ts';
import { Change, Empty, Logo, More, Panel } from '../components/Common.tsx';

const perGame = (t: Rated) => t.record.scored / gamesPlayed(t.record);
const allowed = (t: Rated) => t.record.allowed / gamesPlayed(t.record);
const record = (t: Rated) => t.record.wins + '–' + t.record.losses;

const teamFields = [
  ['name', 'Team', (t: Rated) => t.name],
  ['wins', 'Record', (t: Rated) => t.record.wins],
  ['rate', 'Win %', (t: Rated) => t.record.wins / gamesPlayed(t.record)],
  ['scored', 'PTS', perGame],
  ['allowed', 'Opp. PTS', allowed],
  ['margin', 'Diff.', (t: Rated) => perGame(t) - allowed(t)],
  ['elo', 'Elo', (t: Rated) => t.record.elo],
] as const;
type TeamKey = (typeof teamFields)[number][0];

export function Rankings({ league }: { league: League }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [order, setOrder] = useState<Order<TeamKey>>({ key: 'elo', ascending: false });
  const metric = teamFields.find(([key]) => key === order.key)![2];
  const rows = [...league.ratings].sort((a, b) =>
    compareValues(metric(a), metric(b), order.ascending),
  );
  function onSort(key: TeamKey) {
    setOrder(nextOrder(order, key));
    if (viewport.current) viewport.current.scrollTop = 0;
  }
  return (
    <Panel title="Team strength" action={<More to="matchup" label="Compare" />}>
      <div
        className="scroll standings"
        ref={viewport}
        role="region"
        aria-label="Team rankings"
        tabIndex={0}
      >
        <table className="team-table">
          <thead>
            <tr>
              <th scope="col">#</th>
              {teamFields.map(([field, label]) => (
                <SortHeader key={field} {...{ field, label, order, onSort }} />
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((t, i) => (
              <tr key={t.id}>
                <td>{i + 1}</td>
                <td>
                  <a className="team-name" href={'#team/' + t.id}>
                    <Logo team={t} />
                    {t.name}
                  </a>
                </td>
                <td>{record(t)}</td>
                <td>
                  <div className="win-rate">
                    <span className="track">
                      <i style={{ width: pct(t.record.wins / gamesPlayed(t.record)) }} />
                    </span>
                    {pct(t.record.wins / gamesPlayed(t.record))}
                  </div>
                </td>
                <td>{fmt(perGame(t))}</td>
                <td>{fmt(allowed(t))}</td>
                <td>
                  <Change value={perGame(t) - allowed(t)} />
                </td>
                <td className="orange">{Math.round(t.record.elo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!league.ratings.length && <Empty>Waiting for the first results.</Empty>}
      <p className="footnote">
        Points scored and allowed are per game. Select a team to see its current roster.
      </p>
    </Panel>
  );
}

export function Matchup({
  league,
  params,
  open,
}: {
  league: League;
  params: string[];
  open: (id: string) => void;
}) {
  const { teams, byTeam, ratings, season } = league;
  const first = byTeam.get(params[0]) ?? ratings[0] ?? teams[0];
  const second =
    byTeam.get(params[1]) ??
    ratings.find((t) => t.id !== first.id) ??
    teams.find((t) => t.id !== first.id)!;
  const [home, setHome] = useState(first.id);
  const [away, setAway] = useState(
    second.id === first.id ? teams.find((t) => t.id !== first.id)!.id : second.id,
  );
  const [neutral, setNeutral] = useState(params[2] === 'neutral');
  const a = ratings.find((t) => t.id === home);
  const b = ratings.find((t) => t.id === away);
  const valid = a && b && Math.min(gamesPlayed(a.record), gamesPlayed(b.record)) >= TEAM_MIN;
  const p = valid ? winProbability(a.record.elo, b.record.elo, neutral) : null;
  const prior = season.results
    .filter((g) => (g.home === home && g.away === away) || (g.home === away && g.away === home))
    .reverse();
  const comparisons =
    a && b
      ? [
          ['Elo', fmt(a.record.elo, 0), fmt(b.record.elo, 0)],
          ['Record', record(a), record(b)],
          ['Points per game', fmt(perGame(a)), fmt(perGame(b))],
          ['Points allowed', fmt(allowed(a)), fmt(allowed(b))],
          ['Scoring margin', delta(perGame(a) - allowed(a)), delta(perGame(b) - allowed(b))],
        ]
      : [];
  return (
    <>
      <div className="filters matchup-filters">
        <label>
          {neutral ? 'Team A' : 'Home'}
          <select value={home} onChange={(e) => setHome(e.target.value)}>
            {teams.map((t) => (
              <option disabled={t.id === away} key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <button
          className="ghost"
          onClick={() => {
            setHome(away);
            setAway(home);
          }}
        >
          Swap
        </button>
        <label>
          {neutral ? 'Team B' : 'Away'}
          <select value={away} onChange={(e) => setAway(e.target.value)}>
            {teams.map((t) => (
              <option disabled={t.id === home} key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={neutral} onChange={(e) => setNeutral(e.target.checked)} />
          Neutral court
        </label>
      </div>
      <Panel title="Pregame win probability" action={<More to="model" label="Model details" />}>
        <div className="match-hero">
          {[home, away].map((id, i) => (
            <div className="side-summary" key={id}>
              <Logo team={byTeam.get(id)!} size={76} />
              <strong>{pct(p === null ? null : i ? 1 - p : p)}</strong>
              <a href={'#team/' + id}>{byTeam.get(id)!.name}</a>
            </div>
          ))}
          <div className="game-middle">
            <b>VS</b>
          </div>
        </div>
        {p === null ? (
          <Empty>Both teams need {TEAM_MIN} games for an estimate.</Empty>
        ) : (
          <>
            <div className="track matchup-track">
              <i style={{ width: p * 100 + '%' }} />
            </div>
            <p className="footnote">
              Based on current Elo and venue. Live scoring and injury status are excluded.
            </p>
          </>
        )}
      </Panel>
      <div className="two-col">
        <Panel title="Head to head">
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>{a?.code}</th>
                  <th>{b?.code}</th>
                </tr>
              </thead>
              <tbody>
                {comparisons.map(([metric, x, y]) => (
                  <tr key={metric}>
                    <td>{metric}</td>
                    <td>{x}</td>
                    <td>{y}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Season meetings">
          {prior.length ? (
            prior.map((g) => (
              <button className="match-row" key={g.id} onClick={() => open(g.id)}>
                <small>{dateLabel(g.day)}</small>
                <b>
                  {byTeam.get(g.away)?.code} {g.awayPts} · {byTeam.get(g.home)?.code} {g.homePts}
                </b>
                <span>Box score</span>
              </button>
            ))
          ) : (
            <Empty>No meetings this regular season.</Empty>
          )}
        </Panel>
      </div>
    </>
  );
}
