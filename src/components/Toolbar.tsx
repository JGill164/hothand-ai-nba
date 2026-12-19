import { useEffect, useState } from 'react';
import { Bell, Menu, PanelLeftClose, Search, Star } from 'lucide-react';
import { useAlerts, useWatch } from '../hooks/useWatch.tsx';
import type { League } from '../hooks/useLeague.ts';
import type { Navigation } from '../hooks/useNavigation.ts';
import { Brand, primary, section, pageTitle } from './Sidebar.tsx';
import { Finder } from './Finder.tsx';
import { seasonLabel } from '../../shared/dates.ts';
import { dateLabel } from '../format.ts';

type Props = { page: string; league: League | null; navigation: Navigation };
export function Toolbar({ page, league, navigation }: Props) {
  const [search, set] = useState(false);
  const alerts = useAlerts(league);
  const { ids } = useWatch();
  const { docked, drawer, toggle } = navigation;
  const active = section(page);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (document.querySelector('dialog[open]') || e.altKey) return;
      const editing = (e.target as Element)?.closest('input,select,textarea,[contenteditable]');
      const hotkey = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      if (!hotkey && (e.key !== '/' || editing)) return;
      e.preventDefault();
      set(true);
    }
    function dismiss() {
      set(false);
    }
    window.addEventListener('keydown', shortcut);
    window.addEventListener('hashchange', dismiss);
    return () => {
      window.removeEventListener('keydown', shortcut);
      window.removeEventListener('hashchange', dismiss);
    };
  }, []);
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('content')?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="mast">
        <div className="mast-inner">
          <button
            className="icon menu-trigger"
            aria-keyshortcuts="["
            aria-label={docked ? 'Hide sidebar' : 'Open navigation'}
            aria-expanded={docked || drawer}
            aria-controls={drawer || docked ? 'navigation' : undefined}
            onClick={toggle}
            title={docked ? 'Hide sidebar' : 'Open menu'}
          >
            {docked ? <PanelLeftClose /> : <Menu />}
          </button>
          <Brand />
          {docked ? (
            <span className="current-section">{pageTitle(page)}</span>
          ) : (
            <nav className="topnav" aria-label="Main">
              {primary.slice(0, -1).map(([key, label]) => (
                <a
                  className={key === active ? 'active' : ''}
                  aria-current={key === active ? 'page' : undefined}
                  href={'#' + key}
                  key={key}
                >
                  {key === 'games' ? 'Games' : key === 'model' ? 'Models' : label}
                </a>
              ))}
            </nav>
          )}
          <div className="utilities">
            <button
              disabled={!league}
              className="finder-trigger"
              onClick={() => set(true)}
              aria-label="Open search"
              title="Search players or teams"
              aria-keyshortcuts="Meta+k Control+k /"
            >
              <Search size={17} />
              <span>Search</span>
              <kbd>/</kbd>
            </button>
            <a
              className="alerts"
              href="#watchlist"
              aria-label={'Watchlist, ' + ids.length + ' saved, ' + alerts.length + ' alerts'}
              title="Watchlist"
              aria-current={page === 'watchlist' ? 'page' : undefined}
            >
              {alerts.length ? (
                <Bell size={18} />
              ) : (
                <Star size={18} fill={ids.length ? 'currentColor' : 'none'} />
              )}
              <span>Watchlist</span>
              {alerts.length > 0 && <b>{alerts.length}</b>}
            </a>
          </div>
        </div>
      </header>
      {search && league && <Finder league={league} close={() => set(false)} />}
    </>
  );
}
export function PageHeading({ page, league }: { page: string; league: League | null }) {
  const last = league?.season.results.at(-1);
  const heading = pageTitle(page);
  if (page === 'player') return null;
  if (page === 'dashboard' || page === 'team')
    return <h1 className="visually-hidden">{heading}</h1>;
  return (
    <div className="section-heading">
      <h1>{heading}</h1>
      {league && (
        <small>
          NBA {seasonLabel(league.season.year)}
          {last && <span> · Through {dateLabel(last.day)}</span>}
        </small>
      )}
    </div>
  );
}
