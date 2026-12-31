// Pure calorie and set logic for workouts.
import { byId } from './library.js';

export const GOAL = 500;
export const MIN_SETS = 3;

/** Standard estimate: MET x 3.5 x body weight in kg / 200 = kcal per minute. */
export const kcal = (met, kg, secs) => (met * 3.5 * kg * secs) / 12000;

/** An item is { id, sets: [seconds worked, 0 when not done], rested: [seconds rested after each set] }. */
export const newItem = (id, sets = MIN_SETS) => ({ id, sets: Array(sets).fill(0), rested: [] });
export const doneSets = (item) => item.sets.filter(Boolean).length;
const sum = (list = []) => list.reduce((a, b) => a + (b || 0), 0);
// Published effort levels for training cover the short rests between sets, so those count too.
export const burned = (items, kg) =>
  items.reduce((n, it) => n + kcal(byId(it.id)?.met || 0, kg, sum(it.sets) + sum(it.rested)), 0);

/** Next unfinished set, staying on exercise `from` first. */
export const nextSet = (items, from = 0) => {
  for (let k = 0; k < items.length; k++) {
    const i = (from + k) % items.length, set = items[i].sets.findIndex((s) => !s);
    if (set >= 0) return { item: items[i], set };
  }
  return null;
};

/** Rough length and calories of a plan: 45 s for a set of reps, 75 s when it is done per side. */
export const estimate = (plan, kg) => {
  let secs = 0, cals = 0;
  for (const p of plan.items) {
    const t = p.sets * ((p.secs || (p.goal.includes('side') ? 75 : 45)) + p.rest);
    secs += t;
    cals += kcal(byId(p.id).met, kg, t);
  }
  return { mins: Math.round(secs / 60), kcal: Math.round(cals) };
};
