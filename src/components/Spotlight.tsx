import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Ranked } from '../hooks/useLeague.ts';
import { StarButton } from '../hooks/useWatch.tsx';
import { Logo, Portrait, Stat } from './Common.tsx';
import { fmt } from '../format.ts';

export function Spotlight({ p, step }: { p: Ranked; step?: (direction: number) => void }) {
  const [first, ...rest] = p.name.split(' ');
  const last = rest.join(' ');
  const recent = p.stats.last5;
  const index = p.stats.form?.index;
  const longest = Math.max(first.length, last.length);
  const size = Math.min(11.4, 102 / longest);
  return (
    <section className="spotlight" aria-label="Player spotlight">
      <div className="court" aria-hidden="true">
        <div className="angle" />
        <div className="speed" />
        <svg viewBox="0 0 320 320">
          <circle cx="160" cy="160" r="157" />
          <path d="M3 160H317M160 3V317M44 54Q190 160 44 266M276 54Q130 160 276 266" />
        </svg>
      </div>
      <Portrait p={p} hero />
      <div className="hero-top">
        <span className="eyebrow">
          <i />
          Player spotlight
        </span>
        {step && (
          <div className="hero-arrows">
            <button className="icon" onClick={() => step(-1)} aria-label="Previous spotlight">
              <ChevronLeft />
            </button>
            <button className="icon" onClick={() => step(1)} aria-label="Next spotlight">
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      <div className="hero-copy" aria-live="polite">
        <a href={'#player/' + p.id}>
          <h2 style={{ fontSize: 'clamp(21px, ' + size + 'cqw, 73px)' }}>
            {first} <br />
            {last}
          </h2>
          <div className="team-name">
            <Logo team={p.team} size={25} />
            {p.team.name}{' '}
            <span>
              · {p.position}
              {p.jersey && ' · #' + p.jersey}
            </span>
          </div>
        </a>
        <div className="hero-actions">
          <a className="primary" href={'#player/' + p.id}>
            View profile <ArrowUpRight size={16} />
          </a>
          <StarButton p={p} />
        </div>
      </div>
      <div className="hero-line">
        <Stat
          label={index == null ? '5G PRA' : 'HH Index'}
          value={
            index == null ? (
              fmt(p.stats.hot)
            ) : (
              <>
                {index}
                <em>/100</em>
              </>
            )
          }
        />
        <Stat label="PTS" value={fmt(recent.pts)} />
        <Stat label="REB" value={fmt(recent.reb)} />
        <Stat label="AST" value={fmt(recent.ast)} />
        <small>
          Last 5<br />
          games
        </small>
      </div>
    </section>
  );
}
