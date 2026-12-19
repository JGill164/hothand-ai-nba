import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { League } from '../hooks/useLeague.ts';
import { average } from '../../shared/model.ts';
import { Panel, Empty, PersonLink } from '../components/Common.tsx';
import { delta, fmt } from '../format.ts';

export default function Age({ league }: { league: League }) {
  const eligible = league.ranked.filter((p) => p.age != null && p.stats.gp >= 8);
  const data = eligible.map((p) => {
    const peers = eligible.filter((q) => q.id !== p.id && Math.abs(q.age! - p.age!) <= 1);
    const mean = peers.length >= 5 ? average(peers.map((q) => q.stats.pts)) : null;
    return {
      p,
      name: p.name,
      age: p.age,
      ppg: p.stats.pts,
      mean,
      diff: mean === null ? null : p.stats.pts - mean,
    };
  });
  const above = data.filter((d) => d.diff !== null).sort((a, b) => b.diff! - a.diff!);
  return (
    <>
      <Panel title="Scoring by age" action={<small>{data.length} players</small>}>
        {data.length ? (
          <div className="chart age-plot">
            <small>Points per game</small>
            <ResponsiveContainer width="100%" height={335}>
              <ScatterChart margin={{ top: 12, right: 20, left: -20, bottom: 12 }}>
                <CartesianGrid stroke="#303239" vertical={false} />
                <XAxis
                  type="number"
                  axisLine={false}
                  stroke="#9a9da5"
                  dataKey="age"
                  name="Age"
                  domain={['dataMin - 1', 'dataMax + 1']}
                  allowDecimals={false}
                />
                <YAxis type="number" axisLine={false} stroke="#9a9da5" dataKey="ppg" name="PPG" />
                <Tooltip
                  cursor={false}
                  content={({ payload }) => {
                    const row = payload?.[0]?.payload;
                    return (
                      row && (
                        <div className="chart-tip">
                          <b>{row.name}</b>
                          <br />
                          Age {row.age} · {fmt(row.ppg)} PPG
                        </div>
                      )
                    );
                  }}
                />
                <Scatter
                  data={data}
                  name="Player"
                  fill="#ff753d"
                  fillOpacity={0.68}
                  isAnimationActive={false}
                  onClick={(dot) => {
                    const id = dot.payload?.p?.id;
                    if (id) location.hash = 'player/' + id;
                  }}
                  cursor="pointer"
                />
              </ScatterChart>
            </ResponsiveContainer>
            <small>Age in years</small>
          </div>
        ) : (
          <Empty>Waiting for more appearances.</Empty>
        )}
        <p className="footnote">
          Select a point to open a player profile. Ages come from current rosters. The chart
          compares players with at least eight appearances this season.
        </p>
      </Panel>
      <Panel title="Scoring above age peers">
        <p className="note">
          Each comparison uses at least five other players within one year of age. Minutes and
          position can affect these differences.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {['Player', 'Age', 'PPG', 'Peer mean', 'Difference'].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {above.slice(0, 12).map((row) => (
                <tr key={row.p.id}>
                  <td>
                    <PersonLink p={row.p} />
                  </td>
                  <td>{row.age}</td>
                  <td>{fmt(row.ppg)}</td>
                  <td>{fmt(row.mean)}</td>
                  <td className="green">{delta(row.diff)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
