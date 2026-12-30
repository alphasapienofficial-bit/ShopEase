import { Preferences } from '@capacitor/preferences';

const KEY = 'habits.v1';
export const blank = () => ({ goal: 4, habits: [], log: {} });

export async function load() {
  let value = null;
  try {
    ({ value } = await Preferences.get({ key: KEY }));
    return value ? { ...blank(), ...JSON.parse(value) } : blank();
  } catch (e) {
    console.error('Could not read saved habits', e);
    // Keep unreadable data aside rather than overwriting it.
    if (value) await Preferences.set({ key: `${KEY}.unreadable`, value }).catch(() => {});
    return blank();
  }
}

let queue = Promise.resolve();
/** Writes run in order. Resolves false if the save failed. */
export function save(state) {
  const value = JSON.stringify(state);
  queue = queue.then(() => Preferences.set({ key: KEY, value })).then(() => true, (e) => {
    console.error('Could not save habits', e);
    return false;
  });
  return queue;
}
