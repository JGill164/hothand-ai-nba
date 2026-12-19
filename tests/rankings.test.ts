import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareValues, nextOrder, sortPlayers, type Field } from '../src/rankings.ts';
import type { Person } from '../src/hooks/useLeague.ts';

test('headers default to highest stat or alphabetical name and toggle on a second click', () => {
  const byName = nextOrder<Field>({ key: 'index', ascending: false }, 'name');
  assert.equal(byName.ascending, true);
  assert.equal(nextOrder(byName, 'name').ascending, false);
  assert.equal(nextOrder(byName, 'pts').ascending, false);
});

test('sorting in either direction keeps missing stats after valid zeroes', () => {
  for (const ascending of [false, true]) {
    assert.ok(compareValues(0, undefined, ascending) < 0);
    assert.ok(compareValues(null, 0, ascending) > 0);
    assert.equal(compareValues(null, undefined, ascending), 0);
  }
  assert.ok(compareValues('Adams', 'Brown', true) < 0);
});

test('HotHand ties use recent production and sorting leaves the original roster intact', () => {
  // Only these fields are read when the directory is ordered by index.
  const rows = [
    { id: 'a', stats: { form: { index: 65 }, hot: 27 } },
    { id: 'b' },
    { id: 'c', stats: { form: { index: 65 }, hot: 31 } },
    { id: 'd', stats: { form: { index: 33 }, hot: 38 } },
  ] as Person[];
  const ids = (ascending: boolean) =>
    sortPlayers(rows, { key: 'index', ascending }).map((p) => p.id);
  assert.deepEqual(ids(false), ['c', 'a', 'd', 'b']);
  assert.deepEqual(ids(true), ['d', 'c', 'a', 'b']);
  assert.deepEqual(
    rows.map((p) => p.id),
    ['a', 'b', 'c', 'd'],
  );
});
