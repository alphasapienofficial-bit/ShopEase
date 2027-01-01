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
// days: { [dayKey]: [item] }. Items of one workout share n, and plan is its day id or null for a quick one.
// open: { day, n, plan } while a workout is in progress. last: when a set was last started, and for which day.
export const workoutStore = store('quick-workout.v1', () => ({ kg: 90, secs: 45, days: {}, last: null, open: null }));
// days: { [dayKey]: [{ id, name, start, mins }] }, times in minutes from midnight
export const planStore = store('planner.v1', () => ({ days: {} }));
// thoughts: [{ id, text, at }], newest first. life: [{ id, text, done: dayKey or null }]. draft: an unsaved thought
export const noteStore = store('notes.v1', () => ({ mode: 'thoughts', draft: '', thoughts: [], life: [] }));
