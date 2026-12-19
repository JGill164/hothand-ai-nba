import { mkdir, writeFile, rename } from 'node:fs/promises';
import { encode } from '../server/storage.ts';
import { buildSeason } from '../server/season.ts';
import type { Board, History, Rosters } from '../shared/types.ts';

async function replace(path: string, content: Buffer | string) {
  const tmp = path + '.tmp';
  await writeFile(tmp, content);
  await rename(tmp, path);
}

export async function saveSnapshot(history: History, rosters: Rosters, board: Board) {
  if (board.year !== history.year) throw Error('Season mismatch');
  const season = buildSeason(history);
  await mkdir('data', { recursive: true });
  await mkdir('public/data', { recursive: true });
  await replace('data/history.json.gz', encode(history));
  await replace('public/data/rosters.json', JSON.stringify(rosters));
  await replace('public/data/season.json', JSON.stringify(season));
  await replace('public/data/scores.json', JSON.stringify(board));
  console.log(
    board.day,
    rosters.teams.length,
    'teams,',
    rosters.players.length,
    'players,',
    season.results.length,
    'regular-season finals',
  );
}
