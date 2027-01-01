// Pure date, streak and progress logic. No DOM, no storage.
// A day is a local "YYYY-MM-DD" key. log is { [dayKey]: [habitId, ...] }.

const pad = (n) => String(n).padStart(2, '0');
export const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dateOf = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // noon, so clock changes never shift the day
};
export const addDays = (key, n) => {
  const d = dateOf(key);
  d.setDate(d.getDate() + n);
  return keyOf(d);
};

/** The Monday-to-Sunday week containing `key`. */
export const weekOf = (key) => {
  const monday = addDays(key, -((dateOf(key).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
};

/** Every day of the month holding `key`, with nulls before the 1st so weeks start on Monday. */
export const monthOf = (key) => {
  const first = `${key.slice(0, 7)}-01`, d = dateOf(first);
  const length = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12).getDate();
  return [...Array((d.getDay() + 6) % 7).fill(null), ...Array.from({ length }, (_, i) => addDays(first, i))];
};

/** Habits are tagged 'daily' or 'self'. Ones made before tags existed count as daily. */
export const tagOf = (habit) => habit.tag || 'daily';
export const only = (state, tag) => ({ ...state, habits: state.habits.filter((h) => tagOf(h) === tag) });

export const isDone = (log, id, key) => (log[key] || []).includes(id);
export const isDue = (habit, key) => key >= habit.start && habit.days.includes(dateOf(key).getDay());

/** How many habits were due on a day, and how many of those were done. */
export const dayStat = ({ habits, log }, key) => {
  const due = habits.filter((h) => isDue(h, key));
  const done = due.filter((h) => isDone(log, h.id, key)).length;
  return { due: due.length, done, full: due.length > 0 && done === due.length };
};

/** Scheduled days done in a row. Today never breaks a streak until it is over. */
export const streak = (habit, log, today) => {
  let run = 0;
  for (let k = today; k >= habit.start; k = addDays(k, -1)) {
    if (!isDue(habit, k)) continue;
    if (isDone(log, habit.id, k)) run++;
    else if (k !== today) break;
  }
  return run;
};

export const toggle = (log, id, key) => {
  const ids = log[key] || [];
  const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
  const out = { ...log, [key]: next };
  if (!next.length) delete out[key];
  return out;
};

export const removeHabit = (state, id) => {
  const log = {};
  for (const [key, ids] of Object.entries(state.log)) {
    const rest = ids.filter((x) => x !== id);
    if (rest.length) log[key] = rest;
  }
  return { ...state, habits: state.habits.filter((h) => h.id !== id), log };
};

/** Reorder habits to match a list of ids. Any habit missing from the list goes last. */
export const reorder = (habits, ids) => {
  const at = (h) => (ids.includes(h.id) ? ids.indexOf(h.id) : ids.length);
  return [...habits].sort((a, b) => at(a) - at(b));
};
