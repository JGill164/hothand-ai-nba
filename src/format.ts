export function fmt(x?: number | null, digits = 1) {
  return x == null ? '—' : x.toFixed(digits);
}
export function delta(x?: number | null) {
  return x == null ? '—' : (x > 0 ? '+' : '') + fmt(x);
}
export function pct(value?: number | null) {
  return value == null ? '—' : fmt(value * 100) + '%';
}
export function dateLabel(day: string, weekday = false) {
  return new Date(day + 'T12:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    weekday: weekday ? 'short' : undefined,
  });
}
export function localTime(iso: string, seconds = false) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: seconds ? '2-digit' : undefined,
  });
}
export function stamp(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’.-]/g, '')
    .toLowerCase()
    .trim();
