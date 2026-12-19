import { useState } from 'react';
import { ArrowUpRight, Info } from 'lucide-react';
import type { League, Indexed, Ranked } from '../hooks/useLeague.ts';
import { Empty, Portrait, Panel, PersonLink, Change, More, Notes } from '../components/Common.tsx';
import { Rankings } from '../components/Power.tsx';
import { IndexBadge, Sparkline } from '../components/Form.tsx';
import { Spotlight } from '../components/Spotlight.tsx';
import { SIGNALS, rules, type Signal } from '../../shared/form.ts';
import { fmt } from '../format.ts';
import { useAlerts, StarButton } from '../hooks/useWatch.tsx';

function IndexLeaders({ rows, pick }: { rows: Indexed[]; pick: (id: string) => void }) {
  const [cold, setCold] = useState(false);
  const top = (
    cold ? [...rows].sort((a, b) => a.stats.form.index - b.stats.form.index) : rows
  ).slice(0, 5);
  return (
    <Panel
      title={
        <>
          HotHand Index
          <a href="#method" className="info" aria-label="How the index works">
            <Info size={15} />
          </a>
        </>
      }
      action={
        <div className="segments">
          {['Hot', 'Cold'].map((label, i) => (
            <button
              key={label}
              className={cold === !!i ? 'selected' : ''}
              aria-pressed={cold === !!i}
              onClick={() => setCold(!!i)}
            >
              {label}
            </button>
          ))}
        </div>
      }
      className="top-index"
    >
      {top.length === 0 && <Empty>Rankings start after 20 appearances.</Empty>}
      {top.map((p, i) => (
        <div className="index-row" key={p.id}>
          <button
            onClick={() => pick(p.id)}
            aria-label={'Spotlight ' + p.name + ', index ' + p.stats.form.index}
            title={'Spotlight ' + p.name}
          >
            <span className="rank">{String(i + 1).padStart(2, '0')}</span>
            <Portrait p={p} />
            <span className="who">
              <b>{p.name}</b>
              <small>
                {p.team.code} · {p.position}
              </small>
            </span>
            <Sparkline stats={p.stats} />
            <IndexBadge value={p.stats.form.index} />
          </button>
          <a className="icon" aria-label={'Open ' + p.name + ' profile'} href={'#player/' + p.id}>
            <ArrowUpRight />
          </a>
        </div>
      ))}
      <div className="index-bottom">
        <small>Last 5 vs. previous 15</small>
        <More to={cold ? 'players/active/cold' : 'players/active'} label="Full rankings" />
      </div>
    </Panel>
  );
}

function signalValue(p: Indexed, signal: Signal) {
  const f = p.stats.form;
  switch (signal) {
    case 'breakout':
      return f.points;
    case 'cooling':
      return -f.points;
    case 'minutes':
      return f.minutes;
    case 'spike':
      return f.efficiency ?? 0;
  }
}
export function Movers({
  league,
  full = false,
  start,
}: {
  league: League;
  full?: boolean;
  start?: string;
}) {
  const [signal, set] = useState<Signal>(
    (Object.keys(SIGNALS).find((k) => k === start) as Signal) ?? 'breakout',
  );
  const rows = league.active
    .filter((p) => p.stats.form.tags.includes(signal))
    .sort((a, b) => signalValue(b, signal) - signalValue(a, signal));
  const list = full ? rows : rows.slice(0, 5);
  return (
    <Panel
      title="Form tracker"
      action={!full && <More to={'trends/' + signal} />}
      className="movers"
    >
      <div className="tabs">
        {(Object.keys(SIGNALS) as Signal[]).map((k) => (
          <button key={k} aria-pressed={signal === k} onClick={() => set(k)}>
            {SIGNALS[k]}
          </button>
        ))}
      </div>
      {list.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {['Player', 'Last 5 PPG', 'Δ PTS', 'Δ MIN', 'Δ TS', ''].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td>
                    <PersonLink p={p} />
                  </td>
                  <td>{fmt(p.stats.last5.pts)}</td>
                  <td>
                    <Change value={p.stats.form.points} />
                  </td>
                  <td>
                    <Change value={p.stats.form.minutes} />
                  </td>
                  <td>
                    <Change value={p.stats.form.efficiency} />
                  </td>
                  <td>
                    <StarButton p={p} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>No players meet this condition.</Empty>
      )}
      <Notes title="How we measure changes">
        {rules[signal]} Changes compare the last 5 to the previous 15. Δ TS is in percentage points.
      </Notes>
    </Panel>
  );
}

function spotlightPicks(league: League): Ranked[] {
  const featured = league.active
    .filter((p) => p.stats.form.index >= 70)
    .sort((a, b) => b.stats.hot! - a.stats.hot!);
  return (featured.length ? featured : league.leaders).slice(0, 8);
}
export default function Dashboard({ league }: { league: League }) {
  const [id, select] = useState('');
  const alerts = useAlerts(league);
  const picks = spotlightPicks(league);
  const current = league.active.find((p) => p.id === id) ?? picks[0];
  function step(direction: number) {
    const position = picks.findIndex((p) => p.id === current.id);
    const start = position < 0 && direction < 0 ? 0 : position;
    select(picks[(start + direction + picks.length) % picks.length].id);
  }
  return (
    <>
      {alerts.length > 0 && (
        <a className="alert-line" href="#watchlist">
          {alerts
            .map((p) => p.name)
            .slice(0, 3)
            .join(', ')}
          {alerts.length > 3 ? ' +' + (alerts.length - 3) : ''} · Watchlist threshold reached{' '}
          <ArrowUpRight size={16} />
        </a>
      )}
      <div className="feature-grid">
        {current ? (
          <Spotlight p={current} step={picks.length > 1 ? step : undefined} />
        ) : (
          <Empty>Player spotlights start after five appearances.</Empty>
        )}
        <IndexLeaders rows={league.active} pick={select} />
      </div>
      <div className="tracker-grid">
        <Movers league={league} />
        <Rankings league={league} />
      </div>
    </>
  );
}
