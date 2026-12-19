import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import type { Game, Side } from '../../shared/types.ts';
import { shiftDay, validDay } from '../../shared/dates.ts';
import { type Scores } from '../hooks/useLeague.ts';
import { dateLabel, localTime, stamp } from '../format.ts';
import { Empty, Logo } from './Common.tsx';

function scoreStatus(game: Game) {
  return game.state === 'scheduled' ? localTime(game.start) : game.detail;
}
function ScoreRow({ team, won }: { team: Side; won: boolean }) {
  return (
    <div className={'score-row ' + (won ? 'winner' : '')}>
      <Logo team={team} size={23} />
      <b>{team.code}</b>
      <strong>{team.score ?? '—'}</strong>
    </div>
  );
}
function GameCard({
  game,
  select,
  verified,
}: {
  game: Game;
  select: () => void;
  verified: boolean;
}) {
  const done = game.state === 'final';
  const homeWins = (game.home.score ?? 0) > (game.away.score ?? 0);
  return (
    <button className="score-card" onClick={select}>
      <div className="pair">
        <ScoreRow team={game.away} won={done && !homeWins} />
        <ScoreRow team={game.home} won={done && homeWins} />
      </div>
      <div className="game-caption">
        <b className={verified && game.state === 'live' ? 'green' : ''}>
          {verified && game.state === 'live' ? 'Live · ' : ''}
          {scoreStatus(game)}
        </b>
        <span>
          {game.state === 'scheduled' ? 'Preview' : 'Box score'}
          <ChevronRight size={13} />
        </span>
      </div>
    </button>
  );
}

export function ScoreStrip({ feed, open }: { feed: Scores; open: (id: string) => void }) {
  const { data, verified, error, day, today, setDay, retry } = feed;
  const list = useRef<HTMLDivElement>(null);
  const count = data?.games.length ?? 0;
  const [arrows, setArrows] = useState([false, false]);
  function measure() {
    const el = list.current;
    if (el) setArrows([el.scrollLeft > 2, el.scrollLeft + el.clientWidth < el.scrollWidth - 2]);
  }
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    el.scrollLeft = 0;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, [day, count]);
  return (
    <section className="scores" aria-label="NBA games">
      <div className="date-group">
        <label className="date-label">
          <CalendarDays size={15} />
          {dateLabel(day, true)}
          <input
            type="date"
            aria-label="Game date"
            value={day}
            min="2000-01-01"
            max="2099-12-31"
            onChange={(e) => validDay(e.target.value) && setDay(e.target.value)}
          />
        </label>
        <div className="date-nav">
          <button
            className="icon"
            aria-label="Previous day"
            onClick={() => setDay(shiftDay(day, -1))}
          >
            <ChevronLeft />
          </button>
          {day !== today ? (
            <button className="text-btn" onClick={() => setDay(today)}>
              Today
            </button>
          ) : (
            <small>{data ? count + (count === 1 ? ' game' : ' games') : 'NBA'}</small>
          )}
          <button className="icon" aria-label="Next day" onClick={() => setDay(shiftDay(day, 1))}>
            <ChevronRight />
          </button>
        </div>
      </div>
      {data && error && (
        <p className="warning">
          Showing the last scores received {stamp(data.checkedAt)}. Retrying automatically.
        </p>
      )}
      {!data && error ? (
        <Empty retry={retry}>Game data unavailable for this date.</Empty>
      ) : !data ? (
        <div className="loading strip-loading">
          <i />
          <i />
          <i />
        </div>
      ) : !count ? (
        <Empty>No NBA games scheduled for {dateLabel(day)}.</Empty>
      ) : (
        <div className="score-strip" ref={list} onScroll={measure}>
          {data.games.map((game) => (
            <GameCard key={game.id} game={game} verified={verified} select={() => open(game.id)} />
          ))}
        </div>
      )}

      <div className="feed-status">
        {verified && data ? (
          <span className="check" title={'Scores updated ' + stamp(data.checkedAt)}>
            <i />
            <span>Updated</span> {localTime(data.checkedAt)}
          </span>
        ) : (
          <span>{error ? 'Scores delayed' : data ? 'Saved scores' : 'Checking scores…'}</span>
        )}
        <div className="row" style={{ gap: 0 }}>
          {count > 0 && (arrows[0] || arrows[1]) && (
            <div className="scroll-buttons">
              {[-1, 1].map((n, i) => (
                <button
                  key={n}
                  className="icon"
                  disabled={!arrows[i]}
                  aria-label={i ? 'More games' : 'Earlier games'}
                  onClick={() => {
                    const el = list.current;
                    if (el)
                      el.scrollBy({
                        left: n * el.clientWidth,
                        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                          ? 'instant'
                          : 'smooth',
                      });
                  }}
                >
                  {i ? <ChevronRight /> : <ChevronLeft />}
                </button>
              ))}
            </div>
          )}
          <button
            className="icon"
            aria-label="Refresh scoreboard"
            title="Refresh scores"
            onClick={retry}
          >
            <RefreshCw />
          </button>
        </div>
      </div>
    </section>
  );
}
