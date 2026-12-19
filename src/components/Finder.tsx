import { useState, type KeyboardEvent } from 'react';
import { Search, X, CornerDownLeft } from 'lucide-react';
import type { League } from '../hooks/useLeague.ts';
import { normalize } from '../format.ts';
import { Empty, Logo, Portrait } from './Common.tsx';
import { Dialog } from './Dialog.tsx';

function findMatches(league: League, query: string) {
  const teams = query
    ? league.teams.filter((t) => normalize(t.name + ' ' + t.code).includes(query))
    : [];
  const players = query
    ? league.players.filter((p) =>
        normalize(p.name + ' ' + p.team.code + ' ' + p.team.name).includes(query),
      )
    : league.leaders;
  const clubs = teams.slice(0, 3).map((t) => ({
    href: '#team/' + t.id,
    name: t.name,
    caption: 'Team',
    image: <Logo team={t} size={34} />,
  }));
  const people = players.slice(0, 8).map((p) => ({
    href: '#player/' + p.id,
    name: p.name,
    caption: p.team.code + ' · ' + p.position,
    image: <Portrait p={p} />,
  }));
  return [...clubs, ...people];
}
export function Finder({ league, close }: { league: League; close: () => void }) {
  const [term, set] = useState('');
  const [cursor, choose] = useState(0);
  const results = findMatches(league, normalize(term));
  const selected = Math.min(cursor, results.length - 1);
  function keys(e: KeyboardEvent<HTMLInputElement>) {
    if (!results.length || e.nativeEvent.isComposing) return;
    if (e.key === 'Enter') {
      location.hash = results[selected].href;
      close();
      return;
    }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const next = (selected + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
    choose(next);
    document.getElementById('match-' + next)?.scrollIntoView({ block: 'nearest' });
  }
  return (
    <Dialog className="finder" label="Find a player or team" close={close}>
      <section>
        <div className="finder-input">
          <Search size={20} />
          <input
            data-initial-focus
            autoComplete="off"
            spellCheck={false}
            placeholder="Search players or teams"
            aria-label="Search the league"
            role="combobox"
            aria-expanded="true"
            aria-controls="match-list"
            aria-activedescendant={selected >= 0 ? 'match-' + selected : undefined}
            value={term}
            onChange={(e) => {
              set(e.target.value);
              choose(0);
            }}
            onKeyDown={keys}
          />
          <button aria-label="Close search" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        <small className="find-summary" aria-live="polite">
          {term ? 'Search results' : 'Top producers · Last five games'}
        </small>
        <div role="listbox" id="match-list" aria-label="Matching players and teams">
          {results.map((r, i) => (
            <a
              key={r.href}
              href={r.href}
              id={'match-' + i}
              tabIndex={-1}
              role="option"
              aria-selected={i === selected}
              onClick={close}
              onMouseMove={() => choose(i)}
            >
              {r.image}
              <b>{r.name}</b>
              <small>{r.caption}</small>
              {i === selected && <CornerDownLeft size={15} />}
            </a>
          ))}
        </div>
        {!results.length && <Empty>No matches. Try a surname or team abbreviation.</Empty>}
        <div className="key-guide">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> Move
          </span>
          <span>
            <kbd>Enter</kbd> Open
          </span>
          <span>
            <kbd>Esc</kbd> Close
          </span>
        </div>
      </section>
    </Dialog>
  );
}
