import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxscore, rosters, scoreboard } from '../server/normalize.ts';
import type { EventData, RosterData, StatSet } from '../server/espn-schema.ts';

const teams = [
  { id: '1', displayName: 'Home', abbreviation: 'SA' },
  { id: '2', displayName: 'Away', abbreviation: 'NY' },
];
const event: EventData = {
  id: '123456789',
  season: { year: 2027, type: 2 },
  competitions: [
    {
      id: '123456789',
      date: '2026-11-19T03:00Z',
      competitors: teams.map((team, i) => ({
        team,
        homeAway: i ? 'away' : 'home',
        score: i ? '80' : '82',
        linescores: [{ displayValue: '24' }],
      })),
      status: {
        type: {
          state: 'in',
          name: 'STATUS_IN_PROGRESS',
          shortDetail: '8:13 - 4th',
          completed: false,
        },
      },
    },
  ],
};
function board(g: EventData) {
  return scoreboard({ leagues: [{ season: { year: 2027 } }], events: [g] }, '2026-11-18');
}

test('scheduled, live, final and championship results have different meanings', () => {
  const g = structuredClone(event);
  const c = g.competitions[0];
  const live = board(g).games[0];
  assert.equal(live.state, 'live');
  assert.equal(live.detail, '8:13 - 4th');
  assert.equal(live.home.code, 'SAS');
  assert.equal(live.away.score, 80);
  assert.deepEqual(live.away.periods, [24]);
  c.status.type = { name: 'STATUS_SCHEDULED', state: 'pre', completed: false };
  assert.equal(board(g).games[0].home.score, null);
  c.status.type = { name: 'STATUS_FINAL', state: 'post', completed: true };
  assert.equal(board(g).games[0].state, 'final');
  c.type = { abbreviation: 'CC' };
  assert.equal(board(g).games[0].counts, false);
  c.type = { abbreviation: 'STD' };
  g.season.type = 3;
  assert.equal(board(g).games[0].counts, false);
});

test('box scores read keys by name, including reordered stats and placeholder DNPs', () => {
  const set: StatSet = {
    keys: [
      'points',
      'minutes',
      'assists',
      'blocks',
      'turnovers',
      'rebounds',
      'steals',
      'freeThrowsMade-freeThrowsAttempted',
      'threePointFieldGoalsMade-threePointFieldGoalsAttempted',
      'fieldGoalsMade-fieldGoalsAttempted',
    ],
    athletes: [
      {
        athlete: { id: 'a', displayName: 'Played' },
        starter: true,
        didNotPlay: false,
        stats: ['11', '30:30', '4', '2', '0', '7', '0', '2-2', '1-2', '4-8'],
      },
      {
        athlete: { id: 'b', displayName: 'Unavailable' },
        starter: false,
        didNotPlay: true,
        stats: [],
      },
      {
        athlete: { id: 'c', displayName: 'Placeholder' },
        starter: false,
        didNotPlay: false,
        stats: ['0', '--', '0', '0', '0', '0', '0', '0-0', '0-0', '0-0'],
      },
    ],
  };
  const b = boxscore({
    header: event,
    boxscore: { players: [{ team: teams[0], statistics: [set] }] },
  });
  assert.equal(b.game.state, 'live');
  assert.equal(b.players[0].line?.min, 30.5);
  assert.equal(b.players[0].line?.pts, 11);
  assert.equal(b.players[0].line?.ast, 4);
  assert.equal(b.players[0].line?.threeAtt, 2);
  assert.equal(b.players[1].line, null);
  assert.equal(b.players[2].line, null);
});

test('current membership follows roster IDs across transfers, with duplicate and missing feeds rejected', () => {
  const data: RosterData[] = Array.from({ length: 30 }, (_, i) => ({
    season: { year: 2027 },
    team: { id: String(i + 1), abbreviation: 'T' + i, displayName: 'Club ' + i },
    athletes: [{ id: 'p' + i, displayName: 'Player ' + i }],
  }));
  const moved = { id: '42', displayName: 'Transferred player' };
  data[0].athletes.push(moved);
  assert.equal(rosters(data).players.find((x) => x.id === '42')?.teamId, '1');
  data[1].athletes.push(moved);
  assert.throws(() => rosters(data));
  data[0].athletes.pop();
  assert.equal(rosters(data).players.find((x) => x.id === '42')?.teamId, '2');
  assert.throws(() => rosters(data.slice(0, -1)));
});
