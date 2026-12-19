import { useMemo } from 'react';
import { axes, cluster, distance } from '../../shared/clusters.ts';
import { Panel, Empty, More, PersonLink } from '../components/Common.tsx';
import { fmt, delta } from '../format.ts';
import type { League } from '../hooks/useLeague.ts';
export default function DNA({ league, id }: { league: League; id?: string }) {
  const points = useMemo(
    () => cluster(Object.fromEntries(league.ranked.map((p) => [p.id, p.stats]))),
    [league],
  );
  const options = league.ranked.filter((p) => points.some((x) => x.id === p.id));
  const subject =
    points.find((x) => x.id === (id ?? league.leaders[0]?.id)) ?? (!id ? points[0] : null);
  if (!points.length)
    return <Empty>Player DNA needs at least 10 appearances at 15+ minutes per game.</Empty>;
  const sameGroup = points.filter((x) => x.group === subject?.group);
  const pool = sameGroup.length === 1 ? points : sameGroup;
  const range = Math.max(3, ...(subject?.z ?? []).map(Math.abs));
  const peers = subject
    ? pool
        .filter((x) => x.id !== subject.id)
        .map((x) => ({ p: league.byPlayer.get(x.id)!, d: distance(x.z, subject.z) }))
        .sort((a, b) => a.d - b.d)
    : [];
  return (
    <>
      <div className="filters dna-select">
        <select
          aria-label="DNA player"
          value={subject?.id ?? ''}
          onChange={(e) => (location.hash = 'dna/' + e.target.value)}
        >
          {!subject && <option value="">Choose an eligible player</option>}
          {options.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.team.code}
            </option>
          ))}
        </select>
        <small>
          {points.length} eligible players · {new Set(points.map((p) => p.group)).size} groups
        </small>
      </div>
      {!subject ? (
        <Empty>This player needs 10 appearances and 15 minutes per game.</Empty>
      ) : (
        <div className="two-col">
          <Panel
            title="Player DNA"
            action={<More to={'player/' + subject.id} label="Full profile" />}
          >
            <div className="dna-profile">
              <PersonLink p={league.byPlayer.get(subject.id)!} />
            </div>
            {axes.map((name, i) => {
              const z = subject.z[i];
              return (
                <div className="dna-row" key={name}>
                  <span>{name}</span>
                  <div className="dna-chart">
                    <i style={{ left: 50 + (z * 48) / range + '%' }} />
                  </div>
                  <b>{delta(z)}σ</b>
                </div>
              );
            })}
            <p className="footnote">
              Each value shows standard deviations from the eligible league average per 36 minutes.
              The centre line is average.
            </p>
          </Panel>
          <Panel
            title="Closest statistical peers"
            action={<small>Group size · {sameGroup.length}</small>}
          >
            {peers.slice(0, 6).map(({ p, d }) => (
              <div className="list-row" key={p.id}>
                <PersonLink p={p} />
                <small>{fmt(d, 2)}</small>
                <More to={'compare/' + subject.id + '/' + p.id} label="Compare" />
              </div>
            ))}
            {!peers.length && <Empty>No other players in this cluster.</Empty>}
            <p className="footnote">
              Lower distance means more similar production.{' '}
              {sameGroup.length === 1
                ? 'This player forms a group of one. These are the nearest players across the league.'
                : 'Comparisons are limited to the same cluster.'}
            </p>
          </Panel>
        </div>
      )}
      <Panel title="How players are grouped">
        <p className="note">
          K-means groups players using six standardized per-36 rates, including three-point
          attempts. Only players with 10+ games and at least 15 minutes per game enter the analysis.
          Similar numbers can reflect different roles or playing styles.
        </p>
      </Panel>
    </>
  );
}
