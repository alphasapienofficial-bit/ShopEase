import test from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY, search, videoUrl, byId } from '../src/library.js';
import { kcal, burned, newItem, doneSets, nextSet, estimate } from '../src/burn.js';
import { PLANS } from '../src/plans.js';

test('library has the 40 given exercises and no repeated ids', () => {
  assert.equal(LIBRARY.filter((x) => x.group === 'Bodyweight').length, 40);
  assert.equal(new Set(LIBRARY.map((x) => x.id)).size, LIBRARY.length);
  assert.ok(LIBRARY.every((x) => x.met >= 3 && x.met <= 9));
  console.log('dumbbell exercises:', LIBRARY.filter((x) => x.dumbbell).length);
});
test('search matches words in any order, with or without hyphens', () => {
  assert.ok(search('press dumbbell floor').some((x) => x.name === 'Floor Press'));
  assert.ok(search('step ups').some((x) => x.name === 'Step-Ups'));
  assert.ok(search('', 'Back').every((x) => x.group === 'Back'));
});
test('video search names the equipment once', () => {
  assert.match(videoUrl(byId('db-bench-press')), /dumbbell%20Bench%20Press/);
  assert.equal(videoUrl(byId('db-dumbbell-swing')).match(/dumbbell/gi).length, 1);
});
test('calories follow effort, weight and time', () => {
  assert.equal(Math.round(kcal(8, 70, 60) * 10) / 10, 9.8);
  const it = newItem('jumping-jacks');
  assert.deepEqual([it.sets.length, doneSets(it), burned([it], 70)], [3, 0, 0]);
  it.sets[0] = 60;
  assert.equal(burned([it], 70), kcal(8, 70, 60));
});
test('plan days match the routine', () => {
  assert.deepEqual(PLANS.map((p) => p.items.length), [10, 9, 9]);
  assert.deepEqual(PLANS.map((p) => p.items.reduce((n, x) => n + x.sets, 0)), [30, 27, 24]);
  assert.ok(PLANS.every((p) => p.items.every((x) => byId(x.id) && x.rest && x.goal)));
  console.log('estimates at 90 kg', PLANS.map((p) => estimate(p, 90)));
});
test('next set stays on the current exercise, then wraps to skipped ones', () => {
  const a = newItem('burpees', 2), b = newItem('plank', 1);
  assert.equal(nextSet([a, b], 1).item, b);
  b.sets[0] = 30;
  assert.equal(nextSet([a, b], 1).item, a);
  a.sets = [30, 30];
  assert.equal(nextSet([a, b]), null);
});
