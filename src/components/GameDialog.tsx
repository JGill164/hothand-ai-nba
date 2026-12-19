import { Momentum } from './Momentum.tsx';
import { Dialog } from './Dialog.tsx';
import { useState } from 'react';
import { X } from 'lucide-react';
import type { Game, BoxRow } from '../../shared/types.ts';
import { useGame, type League } from '../hooks/useLeague.ts';
import { localTime } from '../format.ts';
import { Empty, Loading, Logo } from './Common.tsx';

function QuarterTable({ game }: { game: Game }) {
  const periods = Math.max(game.home.periods.length, game.away.periods.length);
  if (!periods) return null;
  const labels = Array.from({ length: periods }, (_, i) =>
    i < 4 ? 'Q' + (i + 1) : 'OT' + (i - 3),
  );
  return (
    <div className="scroll">
      <table className="quarters">
        <thead>
          <tr>
            <th>Team</th>
            {labels.map((l) => (
              <th key={l}>{l}</th>
            ))}
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {[game.away, game.home].map((team) => (
            <tr key={team.id}>
              <td>{team.code}</td>
              {labels.map((l, i) => (
                <td key={l}>{team.periods[i] ?? '—'}</td>
              ))}
              <td>
                <b>{team.score}</b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function BoxTable({
  rows,
  league,
  close,
}: {
  rows: BoxRow[];
  league: League | null;
  close: () => void;
}) {
  return (
    <div className="scroll box-scroll" tabIndex={0} role="region" aria-label="Player box score">
      <table className="box-table">
        <thead>
          <tr>
            {['Player', 'MIN', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'TO', 'FG', '3PT', 'FT'].map(
              (s) => (
                <th key={s}>{s}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const p = row.line;
            return (
              <tr key={row.id}>
                <td>
                  {league?.byPlayer.has(row.id) ? (
                    <a href={'#player/' + row.id} onClick={close}>
                      {row.name}
                    </a>
                  ) : (
                    row.name
                  )}
                  {row.starter && <sup> *</sup>}
                </td>
                {p ? (
                  <>
                    <td>{Math.round(p.min)}</td>
                    <td>
                      <b>{p.pts}</b>
                    </td>
                    <td>{p.reb}</td>
                    <td>{p.ast}</td>
                    <td>{p.stl}</td>
                    <td>{p.blk}</td>
                    <td>{p.tov}</td>
                    <td>
                      {p.fgm}–{p.fga}
                    </td>
                    <td>
                      {p.threes}–{p.threeAtt}
                    </td>
                    <td>
                      {p.ftm}–{p.fta}
                    </td>
                  </>
                ) : (
                  <td colSpan={10} className="muted">
                    DNP {row.reason.toLowerCase()}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function GameDialog({
  id,
  league,
  close,
}: {
  id: string;
  league: League | null;
  close: () => void;
}) {
  const { data, retry, error, verified } = useGame(id);
  const [tab, setTab] = useState<'home' | 'away'>('away');
  const game = data?.game;
  const rows = data?.players.filter((r) => r.teamId === game?.[tab].id) ?? [];
  return (
    <Dialog label="Game details" className="box-dialog" close={close}>
      <section className="game-detail">
        <div className="panel-head">
          <h2>{game?.state === 'scheduled' ? 'Game preview' : 'Box score'}</h2>
          <button className="icon" aria-label="Close game" data-initial-focus onClick={close}>
            <X />
          </button>
        </div>
        {error && (
          <Empty retry={retry}>
            {game ? 'Update delayed. Showing saved stats.' : 'Box score unavailable.'}
          </Empty>
        )}
        {!data && !error && <Loading />}
        {game && data && (
          <>
            <div className="match-hero">
              {[game.away, game.home].map((team, i) => (
                <div className="side-summary" key={team.id}>
                  <Logo team={team} size={64} />
                  <strong>
                    {team.code} {team.score}
                  </strong>
                  <small>{i ? 'Home' : 'Away'}</small>
                </div>
              ))}
              <div className="game-middle">
                <b>{game.state === 'scheduled' ? localTime(game.start) : game.detail}</b>
                <small>
                  {new Date(game.start).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </small>
                <small>{game.venue}</small>
              </div>
            </div>
            <QuarterTable game={game} />
            <Momentum box={data} />
            {game.state === 'scheduled' ? (
              <div className="empty">
                {league?.byTeam.has(game.home.id) && league.byTeam.has(game.away.id) && (
                  <a
                    className="primary"
                    onClick={close}
                    href={
                      '#matchup/' +
                      game.home.id +
                      '/' +
                      game.away.id +
                      (game.neutral ? '/neutral' : '')
                    }
                  >
                    Compare teams
                  </a>
                )}
                <p>Player stats appear after tip-off.</p>
              </div>
            ) : (
              <>
                <div className="panel-head">
                  <div className="segments">
                    {(['away', 'home'] as const).map((side) => (
                      <button
                        key={side}
                        aria-pressed={tab === side}
                        className={tab === side ? 'selected' : ''}
                        onClick={() => setTab(side)}
                      >
                        {game[side].code}
                      </button>
                    ))}
                  </div>
                  <small>
                    {verified ? 'Updated' : 'Saved'} {localTime(data.checkedAt, true)}
                  </small>
                </div>
                {rows.length ? (
                  <BoxTable key={tab} rows={rows} close={close} league={league} />
                ) : (
                  <Empty retry={retry}>Waiting for player statistics.</Empty>
                )}
                <small className="footnote">* Starter · ESPN box score</small>
              </>
            )}
          </>
        )}
      </section>
    </Dialog>
  );
}
