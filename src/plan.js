// Pure day-planner logic. Times are minutes from midnight, in half-hour steps.
export const OPEN = 4 * 60;        // first slot, 4:00 AM
export const CLOSE = 24 * 60;      // midnight
export const STOP = 11 * 60 + 30;  // office starts: nothing may cross this
export const STEP = 30;

export const clock = (m) => {
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
export const span = (m) => [Math.floor(m / 60) && `${Math.floor(m / 60)} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ') || '0 min';

/** Minutes free from `start` until the next activity, the office line or the end of the day. 0 if taken. */
export const room = (list, start, ignoreId = null) => {
  const others = list.filter((a) => a.id !== ignoreId);
  if (start < OPEN || start >= CLOSE || others.some((a) => a.start <= start && start < a.start + a.mins)) return 0;
  const limits = others.filter((a) => a.start > start).map((a) => a.start);
  return Math.min(start < STOP ? STOP : CLOSE, ...limits) - start;
};
export const freeStarts = (list, ignoreId) => {
  const out = [];
  for (let t = OPEN; t < CLOSE; t += STEP) if (room(list, t, ignoreId)) out.push(t);
  return out;
};
