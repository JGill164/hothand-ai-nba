import type { Navigation } from '../hooks/useNavigation.ts';
import { Dialog } from './Dialog.tsx';
import {
  Pin,
  PanelLeftClose,
  SquareActivity,
  ChartNoAxesCombined,
  ChevronRight,
  LayoutGrid,
  ListOrdered,
  FlaskConical,
  Radio,
  Star,
  Users,
  X,
  ScanSearch,
} from 'lucide-react';
import { seasonLabel } from '../../shared/dates.ts';
import type { League } from '../hooks/useLeague.ts';
import { useWatch } from '../hooks/useWatch.tsx';

export const primary = [
  ['dashboard', 'Overview', LayoutGrid],
  ['games', 'Live Games', Radio],
  ['players', 'Players', Users],
  ['teams', 'Teams', ListOrdered],
  ['predictions', 'Predictions', SquareActivity],
  ['compare', 'Research Lab', FlaskConical],
  ['model', 'Model Performance', ChartNoAxesCombined],
  ['watchlist', 'Watchlist', Star],
] as const;
export const research = [
  ['compare', 'Player comparison'],
  ['matchup', 'Team matchup'],
  ['trends', 'Trends'],
  ['dna', 'Player DNA'],
  ['age', 'Age analysis'],
  ['lab', 'Stat lines'],
] as const;
const details = { player: 'Player profile', team: 'Team roster' };
export function route() {
  const parts = location.hash.slice(1).split('/');
  const key = parts[0];
  if (key === 'method') return ['model', 'method'];
  if (
    key === 'team' ||
    key === 'player' ||
    primary.some((p) => p[0] === key) ||
    research.some((p) => p[0] === key)
  )
    return parts;
  return ['dashboard'];
}
export function section(page: string) {
  if (page === 'team') return 'teams';
  if (page === 'player') return 'players';
  if (research.some((p) => p[0] === page)) return 'compare';
  return page;
}
export function pageTitle(page: string) {
  if (page === 'team' || page === 'player') return details[page];
  return primary.find((p) => p[0] === section(page))?.[1] ?? 'Overview';
}
export function ResearchNav({ page }: { page: string }) {
  return (
    <nav className="research-nav" aria-label="Research tools">
      <select
        value={page}
        onChange={(e) => (location.hash = e.target.value)}
        aria-label="Choose a research tool"
      >
        {research.map(([slug, label]) => (
          <option key={slug} value={slug}>
            {label}
          </option>
        ))}
      </select>
      {research.map(([slug, label]) => (
        <a key={slug} href={'#' + slug} aria-current={page === slug ? 'page' : undefined}>
          {label}
        </a>
      ))}
    </nav>
  );
}

export function Brand({ close }: { close?: () => void }) {
  return (
    <a className="brand" href="#dashboard" aria-label="HotHand Analytics home" onClick={close}>
      <img alt="" src="/hh.svg" width="46" height="32" />
      <div>
        HotHand<small>Analytics</small>
      </div>
    </a>
  );
}

type Props = { active: string; navigation: Navigation; league: League | null };
export function Sidebar({ active, navigation, league }: Props) {
  const { ids } = useWatch();
  const { desktop, docked, drawer, close, pin } = navigation;
  if (!docked && !drawer) return null;
  const links = (
    <div className="menu-body">
      <div className="menu-heading">
        {docked ? <b>Navigation</b> : <Brand close={close} />}
        {docked ? (
          <button
            className="icon"
            aria-label="Collapse navigation"
            title="Hide sidebar"
            onClick={() => pin(false)}
          >
            <PanelLeftClose />
          </button>
        ) : (
          <button data-initial-focus className="icon" aria-label="Close navigation" onClick={close}>
            <X />
          </button>
        )}
      </div>
      <nav aria-label="Sections">
        {primary.map(([slug, label, Icon], i) => (
          <div key={slug}>
            {i === 0 && <div className="nav-label">League</div>}
            {i === 4 && <div className="nav-label">Analysis</div>}
            {i === 7 && <div className="nav-label">Personal</div>}
            <a
              className={active === slug ? 'active' : ''}
              href={'#' + slug}
              aria-current={active === slug ? 'page' : undefined}
              onClick={close}
            >
              <Icon size={17} strokeWidth={1.8} />
              {label}
              {slug === 'watchlist' && <small>{ids.length}</small>}
            </a>
          </div>
        ))}
      </nav>
      <div className="nav-bottom">
        {desktop && !docked && (
          <button className="ghost pin" onClick={() => pin(true)}>
            <Pin size={15} /> Pin sidebar
          </button>
        )}
        <a href="#method" onClick={close}>
          <ScanSearch size={16} />
          How the index works <ChevronRight size={14} />
        </a>
        {league && (
          <small>
            NBA {seasonLabel(league.season.year)} · {league.teams.length} teams
          </small>
        )}
      </div>
    </div>
  );
  if (docked)
    return (
      <aside id="navigation" className="docked">
        {links}
      </aside>
    );
  return (
    <Dialog className="drawer" id="navigation" label="Navigation" close={close}>
      {links}
    </Dialog>
  );
}
