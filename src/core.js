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

export const isDone = (log, id, key) => (log[key] || []).includes(id);
export const isDue = (habit, key) => key >= habit.start && habit.days.includes(dateOf(key).getDay());

/** How many habits were due on a day, and how many of those were done. */
export const dayStat = ({ habits, log }, key) => {
  const due = habits.filter((h) => isDue(h, key));
  const done = due.filter((h) => isDone(log, h.id, key)).length;
  return { due: due.length, done, full: due.length > 0 && done === due.length };
};

/** Streaks count scheduled days only. Today never breaks a streak until it is over. */
export const streaks = (habit, log, today) => {
  let run = 0, best = 0, bestEnd = null;
  for (let k = habit.start; k <= today; k = addDays(k, 1)) {
    if (!isDue(habit, k)) continue;
    if (isDone(log, habit.id, k)) {
      run++;
      if (run >= best) { best = run; bestEnd = k; }
    } else if (k !== today) run = 0;
  }
  return { current: run, best, bestEnd };
};

export const totals = (state, today) => {
  let checkins = 0, fullDays = 0;
  for (const [key, ids] of Object.entries(state.log)) {
    checkins += ids.length;
    if (key <= today && dayStat(state, key).full) fullDays++;
  }
  const best = Math.max(0, ...state.habits.map((h) => streaks(h, state.log, today).best));
  return { checkins, fullDays, best };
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
