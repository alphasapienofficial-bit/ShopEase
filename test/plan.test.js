import test from 'node:test';
import assert from 'node:assert/strict';
import { clock, span, room, freeStarts, STOP } from '../src/plan.js';

const A = (id, start, mins) => ({ id, start, mins });
test('times and lengths read naturally', () => {
  assert.deepEqual([clock(240), clock(690), clock(720), clock(1410)], ['4:00 AM', '11:30 AM', '12:00 PM', '11:30 PM']);
  assert.deepEqual([span(30), span(60), span(90)], ['30 min', '1 h', '1 h 30 min']);
});
test('nothing can cross 11:30 AM', () => {
  assert.equal(room([], STOP - 30), 30);
  assert.equal(room([], STOP - 90), 90);
  assert.ok(room([], STOP) > 600);
});
test('activities cannot overlap, but can be edited in place', () => {
  const list = [A('a', 420, 60)];
  assert.equal(room(list, 390), 30);
  assert.equal(room(list, 450), 0);
  assert.equal(room(list, 420), 0);
  assert.equal(room(list, 420, 'a'), 270);
  assert.ok(!freeStarts(list).includes(450) && freeStarts(list).includes(480));
});
