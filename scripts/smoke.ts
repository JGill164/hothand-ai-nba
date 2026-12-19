import assert from 'node:assert/strict';
import { daily, getBox, getRosters } from '../server/espn.ts';
import { basketballDay, validDay } from '../shared/dates.ts';
const day = process.argv[2] ?? basketballDay();
assert.ok(validDay(day), 'Use YYYY-MM-DD');
const { board } = await daily(day);
console.log(day, '•', board.games.length, 'games');
for (const g of board.games) {
  console.log(g.away.code, g.away.score, 'at', g.home.code, g.home.score, g.detail);
  if (g.state === 'scheduled') continue;
  const box = await getBox(g.id);
  assert.equal(box.game.id, g.id);
  const played = box.players.filter((row) => row.line);
  if (g.state === 'final') assert.ok(played.length >= 10);
  console.log('  Box score players', played.length);
}
const roster = await getRosters();
assert.equal(roster.teams.length, 30);
console.log('Live directory', roster.teams.length, 'teams and', roster.players.length, 'players');
