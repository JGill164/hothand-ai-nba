import { useLayoutEffect, useRef } from 'react';
import type { Person } from '../hooks/useLeague.ts';
import { StarButton } from '../hooks/useWatch.tsx';
import { IndexBadge } from './Form.tsx';
import { fmt } from '../format.ts';
import { Change, PersonLink } from './Common.tsx';
import { SortHeader } from './SortHeader.tsx';
import { fields, type Order, type Field } from '../rankings.ts';

type Props = { rows: Person[]; start: number; order: Order<Field>; onSort: (key: Field) => void };
export function PlayerTable({ rows, start, order, onSort }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (viewport.current) viewport.current.scrollTop = 0;
  }, [order, rows[0]?.id]);
  return (
    <div
      ref={viewport}
      className="scroll standings"
      role="region"
      aria-label="Player statistics"
      tabIndex={0}
    >
      <table className="player-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            {fields.map(([field, label, title]) => (
              <SortHeader key={field} {...{ field, label, title, order, onSort }} />
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((p, i) => (
            <tr key={p.id}>
              <td>{start + i}</td>
              <td>
                <div className="directory-name">
                  <PersonLink p={p} />
                  <StarButton p={p} />
                </div>
              </td>
              <td>
                <IndexBadge value={p.stats?.form?.index} />
              </td>
              <td>
                <b>{fmt(p.stats?.hot)}</b>
              </td>
              <td>{fmt(p.stats?.pts)}</td>
              <td>{fmt(p.stats?.reb)}</td>
              <td>{fmt(p.stats?.ast)}</td>
              <td>{p.stats?.gp ?? 0}</td>
              <td>{fmt(p.stats?.ts)}</td>
              <td>
                <Change value={p.stats?.form?.points ?? null} />
              </td>
              <td>{p.stats?.consistency != null ? p.stats.consistency + '%' : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
