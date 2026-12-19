import { useState } from 'react';
import type { League, Ranked } from '../hooks/useLeague.ts';
import { Panel, Empty, Change, More, Stat } from './Common.tsx';
import { FormReason, TagList, IndexBadge } from './Form.tsx';
import { fmt, dateLabel } from '../format.ts';

const fields = [
  ['pts', 'Points'],
  ['reb', 'Rebounds'],
  ['ast', 'Assists'],
  ['min', 'Minutes'],
  ['fga', 'FG attempts'],
  ['ts', 'True shooting %'],
] as const;
export function PlayerForm({ person: p }: { person: Ranked }) {
  const { form } = p.stats;
  return (
    <Panel
      title={
        <>
          HotHand Index <IndexBadge value={form?.index} />
        </>
      }
      action={<More to="method" label="How it works" />}
    >
      {form ? (
        <>
          <FormReason form={form} />
          <TagList form={form} />
          <div className="scroll">
            <table className="form-splits">
              <thead>
                <tr>
                  <th>Per game</th>
                  <th>Prior 15</th>
                  <th>Last 5</th>
                  <th>Change</th>
                </tr>
              </thead>
              <tbody>
                {fields.map(([key, label]) => {
                  const before = form.then[key],
                    now = form.now[key];
                  return (
                    <tr key={key}>
                      <td>{label}</td>
                      <td>{fmt(before)}</td>
                      <td>{fmt(now)}</td>
                      <td>
                        <Change
                          value={
                            before === null || now === null
                              ? null
                              : Number((now - before).toFixed(1))
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="footnote">
            Through {dateLabel(p.stats.log.at(-1)!.day)}. Shooting changes use percentage points.
            Starts moved from {form.then.starts} of 15 to {form.now.starts} of 5.
          </p>
        </>
      ) : (
        <Empty>{20 - p.stats.gp} more appearances needed to calculate this index.</Empty>
      )}
    </Panel>
  );
}

export function OpponentSplits({ person: p, league }: { person: Ranked; league: League }) {
  const { opponents, consistency } = p.stats;
  const rivals = league.teams.filter((t) => opponents[t.id]);
  const [id, pick] = useState(p.stats.log.at(-1)?.opponent ?? '');
  const oid = opponents[id] ? id : rivals[0]?.id;
  const totals = opponents[oid];
  const injuries = league.players.filter(
    (mate) => mate.teamId === p.teamId && mate.id !== p.id && mate.injury,
  );
  return (
    <Panel title="Opponent splits" action={<More to={'compare/' + p.id} label="Compare" />}>
      {totals ? (
        <>
          <div className="opponent">
            <select aria-label="Opponent" value={oid} onChange={(e) => pick(e.target.value)}>
              {rivals.map((t) => (
                <option key={t.id} value={t.id}>
                  vs. {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="stat-line trio">
            <Stat label="Points" value={fmt(totals[1] / totals[0])} />
            <Stat label="Rebounds" value={fmt(totals[2] / totals[0])} />
            <Stat label="Assists" value={fmt(totals[3] / totals[0])} />
          </div>
          <p className="note">
            Based on {totals[0]} {totals[0] === 1 ? 'meeting' : 'meetings'} this season. A small
            sample can give a misleading picture of a matchup.
          </p>
        </>
      ) : (
        <Empty>No meetings yet.</Empty>
      )}
      <h3 className="minor">Scoring consistency</h3>
      <p className="note">
        {consistency === null
          ? 'Available after ten appearances.'
          : consistency +
            '% of appearances finished within five points of the season mean (' +
            fmt(p.stats.pts) +
            ').'}{' '}
      </p>
      <h3 className="minor">Team availability</h3>
      <p className="note">
        {injuries.length
          ? injuries.map((m) => m.name + ' (' + m.injury + ')').join(' · ')
          : 'No teammate injuries listed in the current roster feed.'}
      </p>
    </Panel>
  );
}
