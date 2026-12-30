import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, weekOf, dayStat, streaks, totals, toggle, removeHabit } from '../src/core.js';

const all = [0, 1, 2, 3, 4, 5, 6];
const H = (id, start, days = all) => ({ id, name: id, start, days });
const logOf = (id, ...keys) => Object.fromEntries(keys.map((k) => [k, [id]]));

test('weeks run Monday to Sunday, across a year end', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  const w = weekOf('2026-12-30');
  assert.deepEqual([w[0], w[6]], ['2026-12-28', '2027-01-03']);
  assert.equal(weekOf('2027-01-03')[0], '2026-12-28');
});
test('an unfinished today does not break a streak, a missed day does', () => {
  const h = H('a', '2026-12-25');
  const log = logOf('a', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-29');
  assert.deepEqual(streaks(h, log, '2026-12-30'), { current: 1, best: 3, bestEnd: '2026-12-27' });
});
test('unscheduled days are skipped', () => {
  const h = H('a', '2026-12-25', [1, 2, 3, 4, 5]); // Fri, then Mon and Tue
  const log = logOf('a', '2026-12-25', '2026-12-28', '2026-12-29');
  assert.equal(streaks(h, log, '2026-12-29').current, 3);
});
test('a day counts only habits that had started and were due', () => {
  const s = { habits: [H('a', '2026-12-01'), H('b', '2026-12-30')], log: logOf('a', '2026-12-29', '2026-12-30') };
  assert.deepEqual(dayStat(s, '2026-12-29'), { due: 1, done: 1, full: true });
  assert.deepEqual(dayStat(s, '2026-12-30'), { due: 2, done: 1, full: false });
  assert.equal(dayStat(s, '2026-11-01').full, false);
  assert.deepEqual(totals(s, '2026-12-30'), { checkins: 2, fullDays: 1, best: 2 });
});
test('toggle is reversible and delete removes history', () => {
  const on = toggle({}, 'a', '2026-12-30');
  assert.deepEqual(on, { '2026-12-30': ['a'] });
  assert.deepEqual(toggle(on, 'a', '2026-12-30'), {});
  const s = removeHabit({ habits: [H('a', '2026-12-01')], log: on }, 'a');
  assert.deepEqual([s.habits, s.log], [[], {}]);
});
