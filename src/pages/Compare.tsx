import { useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  Tooltip,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import type { League, Ranked } from '../hooks/useLeague.ts';
import { Empty, Panel, PersonLink } from '../components/Common.tsx';
import { IndexBadge } from '../components/Form.tsx';
import { StarButton } from '../hooks/useWatch.tsx';
import { fmt } from '../format.ts';
import type { Forecast } from '../../shared/types.ts';

function Selector({
  roster,
  person,
  other,
  change,
}: {
  roster: Ranked[];
  person: Ranked;
  other: Ranked;
  change: (id: string) => void;
}) {
  return (
    <div className="compare-person">
      <select
        aria-label={'Replace ' + person.name}
        value={person.id}
        onChange={(e) => change(e.target.value)}
      >
        {roster.map((p) => (
          <option key={p.id} value={p.id} disabled={other.id === p.id}>
            {p.name} · {p.team.code}
          </option>
        ))}
      </select>
      <div className="row">
        <PersonLink p={person} />
        <IndexBadge value={person.stats.form?.index} />
        <StarButton p={person} />
      </div>
    </div>
  );
}
const windows = { last5: 'Last 5', last10: 'Last 10', last15: 'Last 15', season: 'Season' };
const metrics = {
  pts: 'Points',
  min: 'Minutes',
  reb: 'Rebounds',
  ast: 'Assists',
  stl: 'Steals',
  blk: 'Blocks',
  ts: 'True shooting %',
};
export default function Compare({ league, params }: { league: League; params: string[] }) {
  const [ids, set] = useState(params);
  const [period, pick] = useState<keyof typeof windows>('season');
  const [stat, metric] = useState<keyof Forecast>('pts');
  const roster = league.ranked;
  if (roster.length < 2)
    return <Empty>Waiting for at least two players with recorded minutes.</Empty>;
  const order = league.leaders.concat(roster);
  const a = roster.find((p) => p.id === ids[0]) ?? order[0];
  const b =
    roster.find((p) => p.id === ids[1] && p.id !== a.id) ?? order.find((p) => p.id !== a.id)!;
  const left = period === 'season' ? a.stats : a.stats[period];
  const right = period === 'season' ? b.stats : b.stats[period];
  const n = Math.min(
    a.stats.log.length,
    b.stats.log.length,
    period === 'season' ? 15 : left.gp,
    right.gp,
  );
  const data = Array.from({ length: n }, (_, i) => ({
    label: i === n - 1 ? 'Latest' : String(i + 1 - n),
    a: a.stats.log.at(i - n)![stat],
    b: b.stats.log.at(i - n)![stat],
  }));
  return (
    <>
      <div className="two-col">
        <Selector roster={roster} person={a} other={b} change={(id) => set([id, b.id])} />
        <Selector roster={roster} person={b} other={a} change={(id) => set([a.id, id])} />
      </div>
      <Panel
        title="Per-game comparison"
        action={
          <div className="segments">
            {(Object.keys(windows) as (keyof typeof windows)[]).map((k) => (
              <button
                key={k}
                aria-pressed={period === k}
                className={period === k ? 'selected' : ''}
                onClick={() => pick(k)}
              >
                {windows[k]}
              </button>
            ))}
          </div>
        }
      >
        <div className="comparison-row caption">
          <b>
            {a.name} · {left.gp} GP
          </b>
          <small>Average</small>
          <b>
            {b.name} · {right.gp} GP
          </b>
        </div>
        {(Object.keys(metrics) as (keyof typeof metrics)[]).map((k) => {
          const x = left[k],
            y = right[k];
          const scale = Math.max(x ?? 0, y ?? 0, 0.1);
          return (
            <div key={k} className="comparison-row">
              <b>{fmt(x)}</b>
              <i>
                <span style={{ width: (100 * (x ?? 0)) / scale + '%' }} />
              </i>
              <small>{metrics[k]}</small>
              <i>
                <span style={{ width: (100 * (y ?? 0)) / scale + '%' }} />
              </i>
              <b>{fmt(y)}</b>
            </div>
          );
        })}
        <p className="footnote">
          Each bar is scaled to the larger value in its row. True shooting uses all attempts in the
          selected window.
        </p>
      </Panel>
      <Panel
        title="Recent performance"
        action={
          <div className="segments">
            {(['pts', 'reb', 'ast'] as const).map((k) => (
              <button
                aria-pressed={stat === k}
                className={stat === k ? 'selected' : ''}
                key={k}
                onClick={() => metric(k)}
              >
                {k.toUpperCase()}
              </button>
            ))}
          </div>
        }
      >
        <div className="chart">
          <ResponsiveContainer width="100%" height={218}>
            <LineChart data={data} margin={{ left: -23, right: 24, top: 10 }}>
              <CartesianGrid vertical={false} stroke="#303034" />
              <XAxis dataKey="label" stroke="#9c9ca6" minTickGap={10} />
              <YAxis stroke="#9c9ca6" />
              <Tooltip
                contentStyle={{ background: '#111113', border: '1px solid #444' }}
                labelFormatter={(label) =>
                  label === 'Latest'
                    ? 'Latest game'
                    : Math.abs(+label) === 1
                      ? '1 game ago'
                      : Math.abs(+label) + ' games ago'
                }
              />
              <Line
                name={a.name}
                dataKey="a"
                stroke="#ff753d"
                strokeWidth={2.5}
                isAnimationActive={false}
              />
              <Line
                name={b.name}
                dataKey="b"
                stroke="#60d6bd"
                strokeWidth={2.5}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
          <small>
            <b className="orange">{a.name}</b> vs <b className="green">{b.name}</b> · Last {n}{' '}
            appearances each, aligned by games ago.
          </small>
        </div>
      </Panel>
    </>
  );
}
