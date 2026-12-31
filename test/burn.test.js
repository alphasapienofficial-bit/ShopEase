import test from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY, search, videoUrl, byId } from '../src/library.js';
import { kcal, burned, newItem, doneSets } from '../src/burn.js';

test('library has the 40 given exercises first, and no repeated ids', () => {
  assert.equal(LIBRARY.filter((x) => !x.dumbbell).length, 40);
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
