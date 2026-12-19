import { Teammates } from '../components/Teammates.tsx';
import { PlayerHeader } from '../components/PlayerHeader.tsx';
import { PlayerForm, OpponentSplits } from '../components/PlayerForm.tsx';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { League, Ranked } from '../hooks/useLeague.ts';
import { dateLabel, fmt, pct } from '../format.ts';
import { Change, Empty, More, Panel, Stat } from '../components/Common.tsx';
import { PLAYER_MIN } from '../../shared/model.ts';

function Timeline({ person, league }: { person: Ranked; league: League }) {
  const [key, pick] = useState<'pts' | 'reb' | 'ast'>('pts');
  const { stats } = person;
  function gameLabel(day: string) {
    const g = stats.log.find((match) => match.day === day);
    if (!g) return dateLabel(day);
    const opponent = league.byTeam.get(g.opponent)?.code;
    return dateLabel(day) + (opponent ? (g.home ? ' vs. ' : ' @ ') + opponent : '');
  }
  return (
    <Panel
      className="timeline"
      title="Recent games"
      action={
        <div className="segments">
          {(['pts', 'reb', 'ast'] as const).map((k) => (
            <button
              key={k}
              aria-pressed={key === k}
              onClick={() => pick(k)}
              className={key === k ? 'selected' : ''}
            >
              {k.toUpperCase()}
            </button>
          ))}
        </div>
      }
    >
      <div className="chart-summary">
        <Stat label={'Last ' + stats.last5.gp} value={fmt(stats.last5[key])} />
        <Stat label={'Last ' + stats.last10.gp} value={fmt(stats.last10[key])} />
        <Stat label="Season" value={fmt(stats[key])} />
      </div>
      <div className="chart">
        <ResponsiveContainer width="100%" height={214}>
          <BarChart data={stats.log} margin={{ top: 10, right: 8, bottom: 0, left: -28 }}>
            <CartesianGrid vertical={false} stroke="#2c3036" />
            <XAxis
              tickMargin={9}
              dataKey="day"
              stroke="#8e97a4"
              axisLine={false}
              tickLine={false}
              tickFormatter={(d) => dateLabel(d)}
              minTickGap={16}
            />
            <YAxis stroke="#8e97a4" axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: '#101216', border: '1px solid #36393c' }}
              cursor={{ fill: '#292d33' }}
              labelFormatter={(d) => gameLabel(String(d))}
            />
            <Bar
              dataKey={key}
              name={key.toUpperCase()}
              fill="#ff5c22"
              maxBarSize={38}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
            <ReferenceLine y={stats[key]} stroke="#f6f7f8" strokeDasharray="5 4" />
          </BarChart>
        </ResponsiveContainer>
        <small>
          <i className="dash" /> Season average · {fmt(stats[key])} {key.toUpperCase()} per game
        </small>
      </div>
    </Panel>
  );
}
function ProfileStats({
  person,
  league,
  open,
}: {
  person: Ranked;
  league: League;
  open: (id: string) => void;
}) {
  const s = person.stats;
  const forecast = s.prediction;
  const radius = league.season.evaluation.player.radius;
  const windows = [s.last5, s.last10, s.last15, s];
  const shots = [
    ['Two-point', s.shooting.two],
    ['Three-point', s.shooting.three],
    ['Free throws', s.shooting.free],
  ] as const;
  return (
    <>
      <div className="two-col form-overview">
        <PlayerForm person={person} />
        <Timeline person={person} league={league} />
      </div>
      <div className="two-col">
        <Panel title="Next appearance" action={<More to="model" label="Method" />}>
          {forecast ? (
            <>
              <div className="stat-line trio">
                <Stat label="Points" value={fmt(forecast.pts)} />
                <Stat label="Rebounds" value={fmt(forecast.reb)} />
                <Stat label="Assists" value={fmt(forecast.ast)} />
              </div>
              {radius !== null && (
                <p className="note">
                  Approximate 80% scoring range · {fmt(Math.max(0, forecast.pts - radius))}–
                  {fmt(forecast.pts + radius)} points. Uses league-wide forecast errors.
                </p>
              )}
              <p className="note">
                Based on {s.gp} games played. Scoring standard deviation is {fmt(s.sd)} points. The
                forecast assumes the player takes the court.
              </p>
            </>
          ) : (
            <Empty>Available after {PLAYER_MIN} appearances.</Empty>
          )}
        </Panel>
        <Panel
          title="Shooting splits"
          action={<small>TS {s.ts === null ? '—' : fmt(s.ts) + '%'}</small>}
        >
          {shots.map(([label, [made, attempts]]) => (
            <div className="split-row" key={label}>
              <span>{label}</span>
              <small>
                {made}/{attempts}
              </small>
              <div className="track">
                <i style={{ width: attempts ? (100 * made) / attempts + '%' : 0 }} />
              </div>
              <b>{pct(attempts ? made / attempts : null)}</b>
            </div>
          ))}
        </Panel>
      </div>
      <div className="two-col">
        <OpponentSplits person={person} league={league} />
        <Teammates league={league} person={person} />
      </div>
      <Panel
        title="Rolling averages"
        action={
          <span>
            Δ PTS <Change value={s.momentum} />
          </span>
        }
      >
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {['Window', 'GP', 'MIN', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'TS%'].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {windows.map((w, i) => (
                <tr key={i}>
                  <td>{['Last 5', 'Last 10', 'Last 15', 'Season'][i]}</td>
                  <td>{w.gp}</td>
                  <td>{fmt(w.min)}</td>
                  <td>{fmt(w.pts)}</td>
                  <td>{fmt(w.reb)}</td>
                  <td>{fmt(w.ast)}</td>
                  <td>{fmt(w.stl)}</td>
                  <td>{fmt(w.blk)}</td>
                  <td>{fmt(w.ts)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel
        title={
          <span id="game-log" tabIndex={-1}>
            Game log
          </span>
        }
        action={<small>Last {s.log.length} appearances</small>}
      >
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {['Game', 'Matchup', 'MIN', 'PTS', 'REB', 'AST'].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.log
                .slice()
                .reverse()
                .map((g) => (
                  <tr key={g.gameId}>
                    <td>
                      <button className="text-btn" onClick={() => open(g.gameId)}>
                        {dateLabel(g.day)}
                      </button>
                    </td>
                    <td>
                      {league.byTeam.get(g.teamId)?.code} {g.home ? 'vs' : '@'}{' '}
                      {league.byTeam.get(g.opponent)?.code}
                    </td>
                    <td>{fmt(g.min, 0)}</td>
                    <td>{g.pts}</td>
                    <td>{g.reb}</td>
                    <td>{g.ast}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

export default function Player({
  league,
  id,
  open,
}: {
  league: League;
  id?: string;
  open: (id: string) => void;
}) {
  const p = id ? league.byPlayer.get(id) : (league.leaders[0] ?? league.players[0]);
  if (!p)
    return (
      <Empty>
        Player unavailable on current rosters. <More to="players" label="Browse players" />
      </Empty>
    );
  return (
    <>
      <PlayerHeader p={p} league={league} />
      {p.stats ? (
        <ProfileStats person={p as Ranked} league={league} open={open} />
      ) : (
        <Empty>No recorded regular-season appearances yet.</Empty>
      )}
    </>
  );
}
