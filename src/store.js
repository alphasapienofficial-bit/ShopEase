import { Preferences } from '@capacitor/preferences';

/** One saved object. Writes run in order; save() resolves false if it failed. */
function store(key, blank) {
  let queue = Promise.resolve();
  return {
    blank,
    async load() {
      let value = null;
      try {
        ({ value } = await Preferences.get({ key }));
        return value ? { ...blank(), ...JSON.parse(value) } : blank();
      } catch (e) {
        console.error('Could not read', key, e);
        // Keep unreadable data aside rather than overwriting it.
        if (value) await Preferences.set({ key: `${key}.unreadable`, value }).catch(() => {});
        return blank();
      }
    },
    save(state) {
      const value = JSON.stringify(state);
      queue = queue.then(() => Preferences.set({ key, value })).then(() => true, (e) => {
        console.error('Could not save', key, e);
        return false;
      });
      return queue;
    },
  };
}

export const habitStore = store('habits.v1', () => ({ goal: 4, habits: [], log: {} }));
// days: { [dayKey]: [{ id, sets: [seconds] }] }, last: when a set was last started and for which day
export const workoutStore = store('quick-workout.v1', () => ({ kg: 70, secs: 45, days: {}, last: null }));
// days: { [dayKey]: [{ id, name, start, mins }] }, times in minutes from midnight
export const planStore = store('planner.v1', () => ({ days: {} }));
