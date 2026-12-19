import { Star } from 'lucide-react';
import { StarButton, useAlerts, useWatch } from '../hooks/useWatch.tsx';
import type { League, Person } from '../hooks/useLeague.ts';
import { Panel, Empty, PersonLink, More } from '../components/Common.tsx';
import { IndexBadge, TagList, Sparkline } from '../components/Form.tsx';
import { dateLabel, fmt } from '../format.ts';
export function Watchlist({ league }: { league: League }) {
  const { ids, saved, toggle, threshold, changeThreshold } = useWatch();
  const alerts = useAlerts(league);
  const rows = ids.map((id) => league.byPlayer.get(id)).filter((p): p is Person => !!p);
  const missing = ids.filter((id) => !league.byPlayer.has(id));
  return (
    <>
      {!saved && (
        <p className="warning">
          Storage unavailable. Changes will last until this tab closes or reloads.
        </p>
      )}
      <div className="watch-layout">
        <div className="watch-main">
          <Panel title="Watched players" action={<More to="players" label="Browse players" />}>
            {!ids.length && (
              <div className="watch-empty">
                <Star size={30} strokeWidth={1.5} />
                <h3>Follow your first player</h3>
                <p>Star a player to see recent form and track changes in their HotHand Index.</p>
                <a href="#players" className="ghost">
                  Find a player
                </a>
              </div>
            )}
            {rows.map((p) => (
              <div key={p.id} className="list-row watch-row">
                <PersonLink
                  p={p}
                  extra={
                    p.team.code +
                    ' · ' +
                    (p.injury ||
                      (p.stats
                        ? 'Last played ' + dateLabel(p.stats.log.at(-1)!.day)
                        : 'No appearances'))
                  }
                />
                <IndexBadge value={p.stats?.form?.index} />
                <small>{fmt(p.stats?.last5.pts)} PPG · L5</small>
                <a className="text-btn" href={'#compare/' + p.id}>
                  Compare
                </a>
                <StarButton p={p} />
              </div>
            ))}
            {missing.map((id) => (
              <div className="list-row" key={id}>
                <small>Off current rosters · ID {id}</small>
                <button className="text-btn" onClick={() => toggle(id)}>
                  Remove
                </button>
              </div>
            ))}
          </Panel>
          <Panel title="Index alerts" action={<small>{alerts.length} active</small>}>
            <label className="threshold">
              Alert at or above{' '}
              <input
                aria-label="Alert threshold"
                type="range"
                min="1"
                max="100"
                value={threshold}
                onChange={(e) => changeThreshold(+e.target.value)}
              />
              <b>{threshold}</b>
            </label>
            {alerts.map((p) => (
              <div className="list-row" key={p.id}>
                <PersonLink p={p} />
                <TagList form={p.stats.form} />
                <IndexBadge value={p.stats.form.index} />
              </div>
            ))}
            <p className="footnote">
              The bell shows watched players who meet the threshold in the active rankings. Alerts
              refresh in this browser.
            </p>
          </Panel>
        </div>
        <Panel className="suggestions" title="Players to follow">
          {!league.active.some((p) => !ids.includes(p.id)) && (
            <Empty>No more active players to suggest.</Empty>
          )}
          {league.active
            .filter((p) => !ids.includes(p.id))
            .slice(0, 5)
            .map((p) => (
              <div className="list-row" key={p.id}>
                <PersonLink p={p} />
                <Sparkline stats={p.stats} />
                <IndexBadge value={p.stats.form.index} />
                <StarButton p={p} />
              </div>
            ))}
        </Panel>
      </div>
    </>
  );
}
