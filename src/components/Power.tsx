import type { League } from '../hooks/useLeague.ts';
import { gamesPlayed } from '../../shared/model.ts';
import { Panel, Empty, Logo, More } from './Common.tsx';
export function Rankings({ league }: { league: League }) {
  return (
    <Panel title="Power rankings" action={<More to="teams" />} className="power">
      {!league.ratings.length && <Empty>Waiting for results.</Empty>}
      <div className="power-head">
        <span>Team</span>
        <span>W–L</span>
        <span>Elo</span>
      </div>
      {league.ratings.slice(0, 6).map((t, i) => (
        <a className="power-row" href={'#team/' + t.id} key={t.id}>
          <span className="rank">{i + 1}</span>
          <Logo team={t} size={33} />
          <b>{t.name}</b>
          <small>
            {t.record.wins}–{gamesPlayed(t.record) - t.record.wins}
          </small>
          <strong title="Elo">{Math.round(t.record.elo)}</strong>
        </a>
      ))}
    </Panel>
  );
}
