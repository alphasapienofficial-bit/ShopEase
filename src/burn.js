// Pure calorie and set logic for the quick workout.
import { byId } from './library.js';

export const GOAL = 500;
export const MIN_SETS = 3;

/** Standard estimate: MET x 3.5 x body weight in kg / 200 = kcal per minute. */
export const kcal = (met, kg, secs) => (met * 3.5 * kg * secs) / 12000;

/** A workout is [{ id, sets: [seconds done, 0 when not done] }]. */
export const newItem = (id) => ({ id, sets: Array(MIN_SETS).fill(0) });
export const doneSets = (item) => item.sets.filter(Boolean).length;
export const burned = (items, kg) =>
  items.reduce((sum, it) => sum + kcal(byId(it.id)?.met || 0, kg, it.sets.reduce((a, b) => a + b, 0)), 0);
