// Bound process memory and coalesce identical requests, including concurrent cold reads.
export function memo<T>(load: (key: string) => Promise<T>, ttlMs: number, limit = 64) {
  const values = new Map<string, { until: number; value: T }>();
  const active = new Map<string, Promise<T>>();
  async function refresh(key: string) {
    try {
      const value = await load(key);
      values.delete(key);
      values.set(key, { until: Date.now() + ttlMs, value });
      if (values.size > limit) values.delete(values.keys().next().value!);
      return value;
    } finally {
      active.delete(key);
    }
  }
  return function get(key: string) {
    const found = values.get(key);
    if (found && found.until > Date.now()) return Promise.resolve(found.value);
    const pending = active.get(key);
    if (pending) return pending;
    const work = refresh(key);
    active.set(key, work);
    return work;
  };
}

export async function pool<T, U>(items: T[], concurrency: number, load: (item: T) => Promise<U>) {
  const output: U[] = [];
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const i = cursor++;
      output[i] = await load(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(items.length, concurrency) }, worker));
  return output;
}
