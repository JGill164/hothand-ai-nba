import { ArrowUpRight } from 'lucide-react';
import type { Game } from '../../shared/types.ts';
import { pct, localTime } from '../format.ts';
import { Logo } from './Common.tsx';

type Props = { game: Game; probability: number | null; status: string; compact?: boolean };
export function MatchOdds({ game, probability, status, compact = false }: Props) {
  const { home, away, neutral } = game;
  const odds = [probability == null ? null : 1 - probability, probability];
  return (
    <a
      className="match-row odds"
      href={'#matchup/' + home.id + '/' + away.id + (neutral ? '/neutral' : '')}
    >
      <div className="odds-meta">
        <span>{status}</span>
        {!compact && <time dateTime={game.start}>{localTime(game.start)}</time>}
        <ArrowUpRight size={15} />
      </div>
      <div className="odds-pair">
        {[away, home].map((t, i) => (
          <div key={t.id}>
            {!compact && <Logo team={t} size={27} />}
            <b>{t.code}</b>
            <strong>{pct(odds[i])}</strong>
          </div>
        ))}
      </div>
      {probability == null ? (
        <small>Awaiting data</small>
      ) : (
        <div className="odds-line" aria-hidden>
          <i style={{ width: pct(1 - probability) }} />
        </div>
      )}
    </a>
  );
}
