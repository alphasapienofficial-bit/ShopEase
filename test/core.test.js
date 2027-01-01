import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, weekOf, dayStat, streak, toggle, removeHabit, reorder, monthOf, only, tagOf } from '../src/core.js';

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
  assert.equal(streak(h, log, '2026-12-30'), 1);
  assert.equal(streak(h, log, '2026-12-28'), 3);
  assert.equal(streak(h, log, '2026-12-31'), 0);
});
test('unscheduled days are skipped', () => {
  const h = H('a', '2026-12-25', [1, 2, 3, 4, 5]); // Fri, then Mon and Tue
  const log = logOf('a', '2026-12-25', '2026-12-28', '2026-12-29');
  assert.equal(streak(h, log, '2026-12-29'), 3);
});
test('a day counts only habits that had started and were due', () => {
  const s = { habits: [H('a', '2026-12-01'), H('b', '2026-12-30')], log: logOf('a', '2026-12-29', '2026-12-30') };
  assert.deepEqual(dayStat(s, '2026-12-29'), { due: 1, done: 1, full: true });
  assert.deepEqual(dayStat(s, '2026-12-30'), { due: 2, done: 1, full: false });
  assert.equal(dayStat(s, '2026-11-01').full, false);
});
test('toggle is reversible and delete removes history', () => {
  const on = toggle({}, 'a', '2026-12-30');
  assert.deepEqual(on, { '2026-12-30': ['a'] });
  assert.deepEqual(toggle(on, 'a', '2026-12-30'), {});
  const s = removeHabit({ habits: [H('a', '2026-12-01')], log: on }, 'a');
  assert.deepEqual([s.habits, s.log], [[], {}]);
});
test('reorder follows the given ids', () => {
  const hs = ['a', 'b', 'c'].map((id) => H(id, '2026-12-01'));
  assert.deepEqual(reorder(hs, ['c', 'a', 'b']).map((h) => h.id), ['c', 'a', 'b']);
});
test('months are padded to start on Monday', () => {
  const jan = monthOf('2027-01-02'); // 1 Jan 2027 is a Friday
  assert.deepEqual([jan.filter((k) => !k).length, jan[4], jan.at(-1)], [4, '2027-01-01', '2027-01-31']);
  assert.equal(monthOf('2028-02-10').filter(Boolean).length, 29);
  assert.equal(monthOf('2027-02-01')[0], '2027-02-01');
});
test('a day can be judged on self improvement habits alone', () => {
  const s = { habits: [{ ...H('a', '2026-12-01'), tag: 'self' }, H('b', '2026-12-01')], log: logOf('a', '2026-12-30') };
  assert.equal(tagOf(s.habits[1]), 'daily');
  assert.equal(dayStat(s, '2026-12-30').full, false);
  assert.equal(dayStat(only(s, 'self'), '2026-12-30').full, true);
});
