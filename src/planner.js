// Day planner: times down the side, one row per half hour, and a hard line when the office starts.
import { OPEN, CLOSE, STOP, STEP, clock, span, room, freeStarts } from './plan.js';
import { addDays, dateOf, weekOf } from './core.js';

const LENGTHS = [30, 60, 90, 120, 180, 240];
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>';

export function createPlanner({ $, esc, icon, fmt, short, today, sheet, openSheet, confirmed, store, redraw, say }) {
  let data = store.blank();
  let picked = null; // null means today
  let draft = null;  // id being edited

  const day = () => picked || today();
  const list = () => data.days[day()] || [];
  const nowMins = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  // Grid row for a time. The office line has a row of its own.
  const row = (t) => (t - OPEN) / STEP + 1 + (t >= STOP ? 1 : 0);

  async function setList(items) {
    if (items.length) data.days[day()] = [...items].sort((a, b) => a.start - b.start);
    else delete data.days[day()];
    if (!(await store.save(data))) say('Could not save that change. Check your phone storage.');
  }
  function lead() {
    const before = list().filter((a) => a.start < STOP).reduce((n, a) => n + a.mins, 0);
    const left = STOP - nowMins();
    if (day() === today() && left > 0) return `${span(left)} until office starts`;
    return before ? `${span(before)} planned before office` : 'Nothing planned before office';
  }
  const lastPlan = () => {
    const key = Object.keys(data.days).filter((k) => k < day()).sort().pop();
    return key && data.days[key];
  };

  function view() {
    const key = day(), week = weekOf(key), acts = list();
    let slots = '';
    for (let t = OPEN; t < CLOSE; t += STEP) {
      const half = t % 60;
      if (t !== STOP) slots += `<span class="time ${half ? 'half' : ''}" style="grid-row:${row(t)}">${clock(t)}</span>`;
      if (room(acts, t)) {
        slots += `<button class="slot" style="grid-row:${row(t)}" data-act="planAdd" data-t="${t}" aria-label="Add activity at ${clock(t)}">${PLUS}</button>`;
      }
    }
    return `<header><h1>${key === today() ? 'Planner' : fmt(key, { weekday: 'long' })}</h1></header>
      <div class="planhead"><div class="split"><h2 class="label">${week.includes(today()) ? 'This week' : `${short(week[0])} to ${short(week[6])}`}</h2>
        <span><button class="step" data-act="planDay" data-day="${addDays(key, -7)}" aria-label="Previous week">${icon.prev}</button>
        <button class="step" data-act="planDay" data-day="${addDays(key, 7)}" aria-label="Next week">${icon.next}</button></span></div>
      <div class="week">${week.map((k) => `<button data-act="planDay" data-day="${k}" class="${k === today() ? 'now' : ''}" aria-pressed="${k === key}"
        aria-label="${fmt(k, { weekday: 'long', day: 'numeric', month: 'long' })}, ${data.days[k] ? 'has a plan' : 'nothing planned'}">
        <span>${fmt(k, { weekday: 'short' })}</span><b>${dateOf(k).getDate()}</b><i class="${data.days[k] ? 'has' : ''}"></i></button>`).join('')}</div></div>
      <div class="split"><p class="lead" id="plan-lead">${lead()}</p>${!acts.length && lastPlan() ? '<button class="text" data-act="planCopy">Copy last plan</button>' : ''}</div>
      <div class="timeline">${slots}
        ${acts.map((a) => `<button class="act ${a.mins === STEP ? 'one' : ''}" style="grid-row:${row(a.start)} / span ${a.mins / STEP}" data-act="planEdit" data-id="${a.id}" aria-label="${esc(a.name)}, ${clock(a.start)} to ${clock(a.start + a.mins)}, edit">
          <b>${esc(a.name)}</b><small>${a.mins === STEP ? span(a.mins) : `${clock(a.start)} to ${clock(a.start + a.mins)}`}</small></button>`).join('')}
        <div class="stop" style="grid-row:${row(STOP) - 1}"><b>${clock(STOP)}</b><span>Office starts</span></div>
        ${key === today() ? '<div class="nowline" id="nowline" aria-hidden="true"></div>' : ''}</div>`;
  }
  /** Moves the current-time line and the countdown without redrawing the page. */
  function tick() {
    const p = $('#plan-lead'), line = $('#nowline'), t = nowMins();
    if (p) p.textContent = lead();
    if (!line) return;
    line.hidden = t < OPEN;
    if (t < OPEN) return;
    const slot = t - (t % STEP);
    line.style.gridRow = row(slot);
    line.style.marginTop = `${((t - slot) / STEP) * 48}px`;
  }
  /** Bring the current time into view when the planner opens. */
  function reveal() {
    tick();
    const line = $('#nowline');
    if (line && !line.hidden) scrollTo(0, Math.max(0, line.getBoundingClientRect().top + scrollY - innerHeight * 0.4));
  }

  const lengths = (start, chosen) => {
    const max = room(list(), start, draft);
    const options = LENGTHS.filter((m) => m <= max);
    if (chosen > 0 && chosen <= max && !options.includes(chosen)) options.push(chosen);
    const on = options.includes(chosen) ? chosen : options[0];
    const limit = start < STOP && start + max === STOP ? `Must finish by ${clock(STOP)}, when office starts.`
      : start + max < CLOSE ? `Free until ${clock(start + max)}.` : '';
    return `<div class="chips lengths">${options.map((m) =>
      `<label><input type="radio" name="mins" value="${m}" ${m === on ? 'checked' : ''}><span>${span(m)}</span></label>`).join('')}</div>${limit ? `<p class="hint">${limit}</p>` : ''}`;
  };
  function form(a, start) {
    draft = a ? a.id : null;
    openSheet(`<form data-form="plan" novalidate><h2 id="sheet-title">${a ? 'Edit activity' : 'Add activity'}</h2>
      <label for="name">Activity</label>
      <input id="name" name="name" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="Breakfast" value="${a ? esc(a.name) : ''}" ${a ? '' : 'autofocus'}>
      <label for="start" class="gap">Starts at</label>
      <select id="start" name="start">${freeStarts(list(), draft).map((t) => `<option value="${t}" ${t === start ? 'selected' : ''}>${clock(t)}</option>`).join('')}</select>
      <fieldset><legend>How long</legend><div id="lengths">${lengths(start, a ? a.mins : STEP)}</div></fieldset>
      <p class="error" role="alert"></p>
      <button class="primary wide">${a ? 'Save changes' : 'Add to plan'}</button>
      ${a ? '<button type="button" class="text danger" data-act="planDelete" data-confirm="Tap again to delete">Delete activity</button>' : ''}
      <button type="button" class="text" data-act="close">Cancel</button></form>`);
  }

  return {
    view, tick, reveal,
    async load() { data = await store.load(); },
    erase() { data = store.blank(); store.save(data); },
    reset() { picked = null; },
    actions: {
      planDay(b) { picked = b.dataset.day === today() ? null : b.dataset.day; redraw(); },
      planAdd: (b) => form(null, +b.dataset.t),
      planNext() {
        const free = freeStarts(list());
        const from = day() === today() ? nowMins() - (nowMins() % STEP) : 7 * 60;
        if (free.length) form(null, free.find((t) => t >= from) ?? free[0]);
      },
      planEdit(b) { const a = list().find((x) => x.id === b.dataset.id); form(a, a.start); },
      planCopy() { setList(lastPlan().map((a) => ({ ...a }))); redraw(); },
      planDelete(b) {
        if (!confirmed(b)) return;
        setList(list().filter((x) => x.id !== draft));
        sheet.close();
        redraw();
      },
    },
    /** Start time changed: only offer lengths that fit. Returns true when handled here. */
    change(el) {
      if (el.form?.dataset.form !== 'plan') return false;
      if (el.name === 'start') $('#lengths', sheet).innerHTML = lengths(+el.value, +new FormData(el.form).get('mins'));
      return true;
    },
    submit(f) {
      const name = f.get('name').trim(), start = +f.get('start'), mins = +f.get('mins');
      if (!name) return 'Give the activity a name.';
      if (!mins || mins > room(list(), start, draft)) return 'That time is already taken. Choose another.';
      const id = draft || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      setList([...list().filter((x) => x.id !== id), { id, name, start, mins }]);
      sheet.close();
      redraw();
      return '';
    },
  };
}
