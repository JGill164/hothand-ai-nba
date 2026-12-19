import { useState, type ReactNode } from 'react';
import { ArrowRight, ChevronDown, RefreshCw } from 'lucide-react';
import type { Club } from '../../shared/types.ts';
import type { Person } from '../hooks/useLeague.ts';
import { delta } from '../format.ts';

function thumbnail(src: string, width: number) {
  if (!src.startsWith('https://a.espncdn.com/i/')) return src;
  return 'https://a.espncdn.com/combiner/i?img=' + new URL(src).pathname + '&w=' + width;
}

function Photo({
  src,
  width,
  priority = false,
}: {
  src: string;
  width?: number;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState('');
  const small = width ? thumbnail(src, width) : src;
  const url = failed === small ? src : small;
  if (!url || failed === src) return null;
  return (
    <img
      alt=""
      src={url}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      onError={() => setFailed(url)}
    />
  );
}

export function Logo({ team, size = 32 }: { team: Club; size?: number }) {
  return (
    <span className="logo" style={{ width: size, height: size }} aria-hidden="true">
      <Photo src={team.logo} width={size > 48 ? 160 : 96} />
      <small>{team.code}</small>
    </span>
  );
}
export function Portrait({ p, hero = false }: { p: Person; hero?: boolean }) {
  return (
    <span aria-hidden="true" className={hero ? 'portrait hero-photo' : 'portrait'}>
      <Photo key={p.id} src={p.photo} width={hero ? undefined : 96} priority={hero} />
      <span>
        {p.name
          .split(' ')
          .slice(0, 2)
          .map((w) => w[0])
          .join('')}
      </span>
    </span>
  );
}
export function PersonLink({ p, extra }: { p: Person; extra?: ReactNode }) {
  return (
    <a className="person" href={'#player/' + p.id}>
      <Portrait p={p} />
      <span>
        <b>{p.name}</b>
        <small>{extra ?? [p.team.code, p.position].filter(Boolean).join(' · ')}</small>
      </span>
    </a>
  );
}
export function Panel({
  title,
  action,
  children,
  className = '',
}: {
  title: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={'panel ' + className}>
      <div className="panel-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
export function More({ to, label = 'View all' }: { to: string; label?: string }) {
  return (
    <a className="more" href={'#' + to}>
      {label}
      <ArrowRight size={15} />
    </a>
  );
}
export function Empty({ children, retry }: { children: ReactNode; retry?: () => void }) {
  return (
    <div className="empty">
      {children}
      {retry && (
        <button className="ghost" onClick={retry}>
          <RefreshCw size={15} />
          Retry
        </button>
      )}
    </div>
  );
}
export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="stat">
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );
}
export function Change({ value }: { value: number | null }) {
  return (
    <span className={value == null || !value ? 'muted' : value > 0 ? 'green' : 'red'}>
      {delta(value)}
    </span>
  );
}
export function Notes({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="notes">
      <summary>
        {title}
        <ChevronDown size={15} />
      </summary>
      <div>{children}</div>
    </details>
  );
}

export function Loading() {
  return (
    <div role="status" className="loading" aria-label="Loading NBA data">
      <i />
      <i />
      <i />
    </div>
  );
}
