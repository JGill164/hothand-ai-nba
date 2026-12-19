import { useId } from 'react';
import { recentProduction, SIGNALS, type Form } from '../../shared/form.ts';
import type { Profile } from '../../shared/types.ts';
import { fmt } from '../format.ts';

export function IndexBadge({ value }: { value?: number | null }) {
  if (value == null) return <span className="muted">—</span>;
  return (
    <b
      className={'index-badge ' + (value >= 70 ? 'high' : value <= 30 ? 'low' : '')}
      title="HotHand Index out of 100"
    >
      {value}
    </b>
  );
}

export function Sparkline({ stats }: { stats: Profile }) {
  const id = useId();
  const values = recentProduction(stats);
  const max = Math.max(...values),
    min = Math.min(...values);
  const color = stats.form && stats.form.index < 50 ? 'var(--red)' : 'var(--good)';
  const coords = values.map((x, i) => [
    2 + (92 * i) / Math.max(1, values.length - 1),
    max === min ? 15 : 27 - (23 * (x - min)) / (max - min),
  ]);
  const points = coords.map((pair) => pair.join(',')).join(' ');
  return (
    <svg
      className="sparkline"
      viewBox="0 0 98 33"
      role="img"
      aria-label={'Recent points plus rebounds plus assists: ' + values.join(', ')}
      style={{ color }}
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".23" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={'2,33 ' + points + ' 94,33'} fill={'url(#' + id + ')'} />
      <polyline
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.7"
        points={points}
      />
      <circle cx={coords.at(-1)?.[0]} cy={coords.at(-1)?.[1]} r="2.3" fill="currentColor" />
    </svg>
  );
}
export function FormReason({ form: f }: { form: Form }) {
  const change = (label: string, x: number, unit: string) =>
    label + (x > 0 ? ' rose by ' : ' fell by ') + fmt(Math.abs(x)) + ' ' + unit + '.';
  const reasons = [];
  if (Math.abs(f.minutes) >= 2) reasons.push(change('Playing time', f.minutes, 'minutes per game'));
  if (Math.abs(f.shots) >= 1) reasons.push(change('Shot attempts', f.shots, 'per game'));
  if (f.efficiency !== null && Math.abs(f.efficiency) >= 3)
    reasons.push(change('True shooting', f.efficiency, 'percentage points'));
  return (
    <>
      <p className="note">
        Scoring{' '}
        {f.points === 0
          ? 'held at'
          : (f.points > 0 ? 'rose' : 'fell') + ' from ' + fmt(f.then.pts) + ' to'}{' '}
        <b>{fmt(f.now.pts)} points per game</b>. {reasons.join(' ')}
      </p>
      {f.tags.includes('spike') && (
        <p className="note">
          The shooting jump came with little or no increase in attempts. Five games is a short
          sample. Efficiency could fall back toward the earlier rate.
        </p>
      )}
    </>
  );
}
export function TagList({ form }: { form?: Form | null }) {
  const tags: Record<keyof typeof SIGNALS, string> = {
    breakout: 'Breakout',
    cooling: 'Cooling off',
    spike: 'Shooting spike',
    minutes: 'More minutes',
  };
  return (
    <div className="signals">
      {form?.tags.map((tag) => (
        <span className={'tag ' + tag} key={tag}>
          {tags[tag]}
        </span>
      ))}
    </div>
  );
}
