import { useCallback, useEffect, useState } from 'react';

type Stamped = { checkedAt: string };
type Origin = 'saved' | 'api';
interface Entry<T> {
  key: string;
  data: T;
  origin: Origin;
}
interface Options<T> {
  path: string;
  snapshot?: string;
  interval: (data?: T) => number;
  timeout?: number;
  accepts?: (data: T) => boolean;
}
const memory = new Map<string, Stamped>();

async function json<T extends Stamped>(path: string, signal: AbortSignal) {
  const r = await fetch(path, { signal });
  if (!r.ok) throw Error('Feed unavailable');
  const data: T = await r.json();
  if (!Number.isFinite(Date.parse(data?.checkedAt))) throw Error('Bad timestamp');
  return data;
}

function storageKey(key: string) {
  return key.startsWith('/api/scores?') ? 'hh3:current-scores' : 'hh3:' + key;
}
function remember(key: string, data: Stamped, persist: boolean) {
  memory.set(key, data);
  if (memory.size > 40) memory.delete(memory.keys().next().value!);
  if (persist) {
    try {
      localStorage.setItem(storageKey(key), JSON.stringify({ key, data }));
    } catch {
      /* Privacy mode and quotas are fine. */
    }
  }
}
function read<T extends Stamped>(key: string, persist: boolean): Entry<T> | null {
  try {
    const saved = persist ? JSON.parse(localStorage.getItem(storageKey(key)) ?? 'null') : null;
    const data = memory.get(key) ?? (saved?.key === key ? saved.data : null);
    if (Number.isFinite(Date.parse(data?.checkedAt))) return { key, data, origin: 'saved' };
  } catch {
    /* The packaged snapshot can still load. */
  }
  return null;
}

// Static snapshots, current data and the last successful read race independently.
// A slower response may never roll a page back or populate the wrong date/player.
export function useFeed<T extends Stamped>({
  path,
  snapshot,
  interval,
  timeout = 12000,
  accepts,
}: Options<T>) {
  const [value, setValue] = useState<Entry<T> | null>(() => read(path, !!snapshot));
  const [errorKey, setErrorKey] = useState('');
  const [version, setVersion] = useState(0);
  const retry = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let latest = read<T>(path, !!snapshot);
    let disposed = false;
    let busy = false;
    let timer: number | undefined;
    let active: AbortController | undefined;
    let failures = 0;
    const seed = new AbortController();
    function commit(data: T, origin: Origin) {
      if (disposed || (accepts && !accepts(data))) return;
      if (
        latest &&
        (data.checkedAt < latest.data.checkedAt || (origin === 'saved' && latest.origin === 'api'))
      )
        return;
      if (origin === 'api') remember(path, data, !!snapshot);
      latest = { key: path, data, origin };
      setValue(latest);
    }
    async function refresh() {
      if (disposed || busy) return;
      clearTimeout(timer);
      busy = true;
      active = new AbortController();
      const abort = window.setTimeout(() => active?.abort(), timeout);
      try {
        const data = await json<T>(path, active.signal);
        if (accepts && !accepts(data)) throw Error('Unexpected feed');
        commit(data, 'api');
        if (!disposed) setErrorKey('');
        failures = 0;
      } catch {
        if (!disposed) setErrorKey(path);
        failures++;
      } finally {
        busy = false;
        clearTimeout(abort);
        if (!disposed && !document.hidden) {
          const delay = failures
            ? Math.min(60000, 3000 * 2 ** (failures - 1))
            : interval(latest?.data);
          if (delay > 0) timer = window.setTimeout(refresh, delay);
        }
      }
    }
    function resume() {
      if (document.hidden) clearTimeout(timer);
      else void refresh();
    }
    setValue(latest);
    if (snapshot)
      void json<T>(snapshot, seed.signal)
        .then((data) => commit(data, 'saved'))
        .catch(() => {});
    void refresh();
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('online', resume);
    return () => {
      disposed = true;
      clearTimeout(timer);
      active?.abort();
      seed.abort();
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('online', resume);
    };
  }, [path, version, snapshot, interval, timeout, accepts]);
  const visible = value?.key === path ? value : null;
  return {
    data: visible?.data,
    verified: visible?.origin === 'api' && errorKey !== path,
    error: errorKey === path,
    retry,
  };
}
