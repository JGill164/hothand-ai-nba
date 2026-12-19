import { useState } from 'react';
import { together } from '../../shared/rotation.ts';
import type { League, Ranked } from '../hooks/useLeague.ts';
import { fmt } from '../format.ts';
import { Change, Empty, Panel } from './Common.tsx';

export function Teammates({ league, person }: { league: League; person: Ranked }) {
  const [id, select] = useState('');
  const games = league.season.rotations[person.teamId] ?? [];
  const choices = league.players
    .filter((p) => p.teamId === person.teamId)
    .flatMap((p) => {
      const split = together(games, person.id, p.id);
      return split ? [{ p, ...split }] : [];
    });
  const first = choices.find((x) => x.p.injury) ?? choices[0];
  const selected = choices.find((x) => x.p.id === id) ?? first;
  if (!selected)
    return (
      <Panel title="Teammate splits">
        <Empty>
          Waiting for at least three appearances together and three without a current teammate.
        </Empty>
      </Panel>
    );
  const { p, both, apart, r } = selected;
  return (
    <Panel
      title="Teammate splits"
      action={
        <select aria-label="Teammate" value={p.id} onChange={(e) => select(e.target.value)}>
          {choices.map(({ p }) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.injury ? ' · ' + p.injury : ''}
            </option>
          ))}
        </select>
      }
    >
      <p className="note">
        {person.name} on {person.team.name} since {p.name} first appeared for the team this season.
      </p>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Lineup</th>
              <th>GP</th>
              <th>MIN</th>
              <th>PTS</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>With {p.name}</td>
              <td>{both.n}</td>
              <td>{fmt(both.minutes)}</td>
              <td>{fmt(both.points)}</td>
            </tr>
            <tr>
              <td>Without {p.name}</td>
              <td>{apart.n}</td>
              <td>{fmt(apart.minutes)}</td>
              <td>{fmt(apart.points)}</td>
            </tr>
            <tr>
              <td>Difference</td>
              <td>—</td>
              <td>
                <Change value={apart.minutes - both.minutes} />
              </td>
              <td>
                <Change value={apart.points - both.points} />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="footnote">
        {r !== null ? 'Scoring correlation in shared games (Pearson r) = ' + fmt(r, 2) + '. ' : ''}
        Difference is without minus with. Both groups require three appearances. A missing box score
        line can have many causes. These splits do not establish the effect of an injury.
      </p>
    </Panel>
  );
}
