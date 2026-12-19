import { gzipSync, gunzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getCache } from '@vercel/functions';
import type { History } from '../shared/types.ts';
import { emptyHistory } from './history.ts';

const KEY = 'hothand-nba-history-v2';
let current: History | undefined;

export function encode(history: History) {
  return gzipSync(JSON.stringify(history));
}
export function decode(bytes: Buffer): History {
  return JSON.parse(gunzipSync(bytes).toString());
}

export async function readSeed() {
  try {
    return decode(await readFile(join(process.cwd(), 'data/history.json.gz')));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return emptyHistory(0);
    throw error;
  }
}

function newest(a: History, b: History) {
  if (a.year !== b.year) return a.year > b.year ? a : b;
  if (a.games.length !== b.games.length) return a.games.length > b.games.length ? a : b;
  return a.checkedAt > b.checkedAt ? a : b;
}

export async function loadHistory() {
  current ??= await readSeed();
  if (process.env.VERCEL === '1') {
    try {
      const saved = await getCache().get(KEY);
      if (typeof saved === 'string')
        current = newest(current, decode(Buffer.from(saved, 'base64')));
    } catch (err) {
      console.warn('Could not read shared history cache', err);
    }
  }
  return current;
}

export async function saveHistory(history: History) {
  current = history;
  if (process.env.VERCEL !== '1') return;
  try {
    await getCache().set(KEY, encode(history).toString('base64'), { ttl: 60 * 60 * 24 * 45 });
  } catch (err) {
    console.warn('Using process cache only', err);
  }
}
