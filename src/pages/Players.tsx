import { useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { League } from '../hooks/useLeague.ts';
import { normalize } from '../format.ts';
import { Empty, Logo, Panel, Notes } from '../components/Common.tsx';
import { PlayerTable } from '../components/PlayerTable.tsx';
import { nextOrder, sortPlayers, fields, type Field, type Order } from '../rankings.ts';

const pageSize = 25;
const defaultOrder: Order<Field> = { key: 'index', ascending: false };

type Props = { league: League; initialTeam?: string; leadersOnly?: boolean; cold?: boolean };
export default function Players({
  league,
  initialTeam = '',
  leadersOnly = false,
  cold = false,
}: Props) {
  const [active, showActive] = useState(leadersOnly);
  const [term, setTerm] = useState('');
  const [team, setTeam] = useState(initialTeam);
  const [order, setOrder] = useState<Order<Field>>({ ...defaultOrder, ascending: cold });
  const [page, setPage] = useState(0);
  const query = normalize(term);
  const activeIds = new Set(league.active.map((p) => p.id));
  const rows = league.players.filter(
    (p) =>
      (!active || activeIds.has(p.id)) &&
      (!team || p.teamId === team) &&
      normalize(p.name + ' ' + p.team.name + ' ' + p.team.code).includes(query),
  );
  const ordered = sortPlayers(rows, order);
  const lastPage = Math.max(0, Math.ceil(rows.length / pageSize) - 1);
  const currentPage = Math.min(lastPage, page);
  const first = currentPage * pageSize;
  const club = league.byTeam.get(team);
  const rating = league.ratings.find((t) => t.id === team)?.record;
  const filtered = !!(active || team || term);
  const sortValue = order.key === 'index' && order.ascending ? 'cold' : order.key;
  function sortBy(key: Field) {
    setOrder(nextOrder(order, key));
    setPage(0);
  }
  function selectOrder(value: string) {
    if (value === 'cold') setOrder({ key: 'index', ascending: true });
    else setOrder({ key: value as Field, ascending: value === 'name' });
    setPage(0);
  }
  function reset() {
    setTerm('');
    setTeam('');
    showActive(false);
    setPage(0);
    setOrder(defaultOrder);
  }
  return (
    <>
      <div className="filters directory-tools">
        <label className="search">
          <Search size={17} />
          <input
            type="search"
            placeholder="Search players or teams"
            aria-label="Search players"
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <select
          value={team}
          aria-label="Filter by team"
          onChange={(e) => {
            setTeam(e.target.value);
            setPage(0);
          }}
        >
          <option value="">All teams</option>
          {league.teams.map((t) => (
            <option value={t.id} key={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          value={sortValue}
          aria-label="Sort players"
          onChange={(e) => selectOrder(e.target.value)}
        >
          {fields.map(([key, , title]) => (
            <option value={key} key={key}>
              {title}
            </option>
          ))}
          <option value="cold">Coldest first</option>
        </select>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => {
              showActive(e.target.checked);
              setPage(0);
            }}
          />
          Active rankings
        </label>
      </div>
      <Panel
        className="directory"
        title={
          club ? (
            <>
              <Logo team={club} size={38} />
              {club.name}
              {rating && (
                <small>
                  {rating.wins}–{rating.losses}
                </small>
              )}
            </>
          ) : (
            'Player directory'
          )
        }
        action={
          <div className="row">
            {filtered && (
              <button className="text-btn" onClick={reset}>
                Clear filters
              </button>
            )}
            <small aria-live="polite">
              {rows.length} {rows.length === 1 ? 'player' : 'players'}
            </small>
          </div>
        }
      >
        {rows.length ? (
          <>
            <PlayerTable
              rows={ordered.slice(first, first + pageSize)}
              start={first + 1}
              order={order}
              onSort={sortBy}
            />
            {lastPage > 0 && (
              <div className="pager">
                <small aria-live="polite">
                  {first + 1}–{Math.min(first + pageSize, rows.length)} of {rows.length}
                </small>
                <button
                  className="icon"
                  disabled={!first}
                  aria-label="Previous players"
                  onClick={() => setPage(currentPage - 1)}
                >
                  <ChevronLeft />
                </button>
                <button
                  className="icon"
                  disabled={currentPage >= lastPage}
                  aria-label="Next players"
                  onClick={() => setPage(currentPage + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            )}
          </>
        ) : (
          <Empty>No players match these filters.</Empty>
        )}
        <Notes title="About these stats">
          Active rankings require 20 appearances, 15+ minutes per game over the last five and an
          appearance in the latest seven league days. The index and Δ PTS compare the latest five
          games with the prior 15. PRA combines points, rebounds and assists. Consistency is the
          share of games within five points of the player's season average (10+ games).
        </Notes>
      </Panel>
    </>
  );
}
