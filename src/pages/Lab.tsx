import { useState } from 'react';
import type { League, Ranked } from '../hooks/useLeague.ts';
import type { Forecast } from '../../shared/types.ts';
import { PLAYER_MIN } from '../../shared/model.ts';
import { Empty, More, Panel, PersonLink } from '../components/Common.tsx';
import { fmt } from '../format.ts';
type Metric = keyof Forecast;
type Leg = { id: string; metric: Metric; line: number };
function LegResult({ leg, person: p, remove }: { leg: Leg; person: Ranked; remove?: () => void }) {
  const games = p.stats.log;
  const above = games.filter((g) => g[leg.metric] > leg.line).length;
  const tied = games.filter((g) => g[leg.metric] === leg.line).length;
  return (
    <div className="leg-row">
      <PersonLink p={p} extra={p.injury ?? p.team.name} />
      <span>
        <small>Line</small>
        <b>
          {leg.line} {leg.metric.toUpperCase()}
        </b>
      </span>
      <span>
        <small>Forecast</small>
        <b>{fmt(p.stats.prediction?.[leg.metric])}</b>
      </span>
      <span>
        <small>Above</small>
        <b>
          {above} / {games.length}
          {tied ? ' · ' + tied + ' tied' : ''}
        </b>
      </span>
      {remove && (
        <button className="text-btn" onClick={remove}>
          Remove
        </button>
      )}
    </div>
  );
}
export function Lab({ league }: { league: League }) {
  const players = league.ranked.filter((p) => p.stats.prediction);
  const [id, setId] = useState(league.leaders.find((p) => p.stats.prediction)?.id ?? '');
  const [metric, setMetric] = useState<Metric>('pts');
  const [input, setInput] = useState('');
  const [legs, setLegs] = useState<Leg[]>([]);
  const p = players.find((p) => p.id === id) ?? players[0];
  if (!p) return <Empty>Available after players make {PLAYER_MIN} appearances.</Empty>;
  const leg = { id: p.id, metric, line: Number(input) };
  const valid =
    input.trim().length > 0 && Number.isFinite(leg.line) && leg.line >= 0 && leg.line <= 200;
  const listed = legs.some((l) => l.id === p.id && l.metric === metric && l.line === leg.line);
  return (
    <>
      <Panel title="Compare player lines" action={<More to="model" label="Method" />}>
        <form
          className="filters in-panel"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid && !listed) setLegs([...legs, leg]);
          }}
        >
          <label>
            Player
            <select value={p.id} onChange={(e) => setId(e.target.value)}>
              {players.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name} · {x.team.code}
                </option>
              ))}
            </select>
          </label>
          <label>
            Stat
            <select value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
              <option value="pts">Points</option>
              <option value="reb">Rebounds</option>
              <option value="ast">Assists</option>
            </select>
          </label>
          <label>
            Your line
            <input
              type="number"
              min="0"
              max="200"
              step="any"
              placeholder="Enter value"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </label>
          <button className="primary" disabled={!valid || listed} type="submit">
            {listed ? 'Added' : 'Add to list'}
          </button>
        </form>
        <div className="stat-history">
          <small>
            {p.name} · Last {p.stats.log.length} appearances · {metric.toUpperCase()}
          </small>
          <div>
            {p.stats.log.map((g) => {
              const result =
                !valid || g[metric] === leg.line ? '' : g[metric] > leg.line ? 'picked' : 'missed';
              return (
                <span
                  key={g.gameId}
                  className={result}
                  title={g.day + ' · ' + g[metric] + ' ' + metric.toUpperCase()}
                >
                  {g[metric]}
                </span>
              );
            })}
          </div>
          {valid && <small>Green above the line · Red below · Grey tied</small>}
        </div>
        {valid && <LegResult leg={leg} person={p} />}
        <p className="footnote">
          Enter your own line. Counts use up to 15 previous appearances. The forecast assumes the
          player plays. These historical counts do not estimate joint probabilities.
        </p>
      </Panel>
      <Panel
        title="Comparison list"
        action={
          legs.length > 0 ? (
            <button className="text-btn" onClick={() => setLegs([])}>
              Clear
            </button>
          ) : null
        }
      >
        {!legs.length && <p className="note">Add a stat line to compare players here.</p>}
        {legs.map((item, i) => {
          const player = players.find((person) => person.id === item.id);
          if (!player) return null;
          return (
            <LegResult
              key={i}
              person={player}
              leg={item}
              remove={() => setLegs(legs.filter((x) => x !== item))}
            />
          );
        })}
      </Panel>
    </>
  );
}
