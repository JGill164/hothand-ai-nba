import { ArrowLeft, ChartNoAxesColumn, GitCompare, List } from 'lucide-react';
import { StarButton } from '../hooks/useWatch.tsx';
import type { League, Person } from '../hooks/useLeague.ts';
import { fmt, stamp } from '../format.ts';
import { Logo, Portrait, Stat } from './Common.tsx';

export function PlayerHeader({ p, league }: { p: Person; league: League }) {
  const bio = [p.position, p.jersey && '#' + p.jersey, p.age && 'Age ' + p.age].filter(Boolean);
  function showLog() {
    const log = document.getElementById('game-log');
    log?.focus({ preventScroll: true });
    log?.scrollIntoView({ block: 'start' });
  }
  return (
    <section className="player-card panel" aria-label="Player overview">
      <div
        className="profile-banner"
        style={{ background: 'linear-gradient(105deg,#' + p.team.color + '80, transparent 58%)' }}
      >
        <Portrait p={p} hero />
        <div className="player-identity">
          <a href={'#team/' + p.teamId} className="team-name">
            <Logo team={p.team} size={29} />
            {p.team.name}
          </a>
          <h1>{p.name}</h1>
          <p>{bio.join(' · ')}</p>
          {p.injury && (
            <small className="orange">
              {p.injury} · Roster checked {stamp(league.rostersAt)}
            </small>
          )}
        </div>
        {p.stats && (
          <div className="season-stats" aria-label="Season averages">
            <Stat label="GP" value={p.stats.gp} />
            <Stat label="PPG" value={fmt(p.stats.pts)} />
            <Stat label="RPG" value={fmt(p.stats.reb)} />
            <Stat label="APG" value={fmt(p.stats.ast)} />
          </div>
        )}
      </div>
      <div className="profile-toolbar">
        <a href="#players" title="Player directory" aria-label="Player directory">
          <ArrowLeft size={17} />
          <span>Players</span>
        </a>
        <select
          aria-label="Select player"
          value={p.id}
          onChange={(e) => (location.hash = 'player/' + e.target.value)}
        >
          {league.players.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} · {a.team.code}
            </option>
          ))}
        </select>
        <div className="profile-links">
          {p.stats && (
            <button onClick={showLog}>
              <List size={16} />
              Game log
            </button>
          )}
          <a href={'#compare/' + p.id}>
            <GitCompare size={16} />
            Compare
          </a>
          <a href={'#dna/' + p.id}>
            <ChartNoAxesColumn size={16} />
            Player DNA
          </a>
          <StarButton p={p} />
        </div>
      </div>
    </section>
  );
}
