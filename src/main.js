import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/figtree/index.css';
import './style.css';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { load, save, blank } from './store.js';
import * as C from './core.js';

const $ = (s, el = document) => el.querySelector(s);
const view = $('#view'), nav = $('#nav'), sheet = $('#sheet');

let state = blank();
let tab = 'today';
let picked = null; // a past day being viewed on Today; null means today
let shownDay = null;

const today = () => C.keyOf(new Date());
const day = () => picked || today();
const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (key, o) => new Intl.DateTimeFormat('en-GB', o).format(C.dateOf(key));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const WEEK = [1, 2, 3, 4, 5, 6, 0]; // Monday first, as Date.getDay() values
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const icon = {
  menu: svg('<path d="M4 7h16M8 12h12M12 17h8"/>'),
  today: svg('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-5a3 3 0 0 0-6 0v5H5a1 1 0 0 1-1-1z"/>'),
  progress: svg('<path d="M5 19v-7M12 19V5M19 19v-9"/>'),
  habits: svg('<path d="M10 6h10M10 12h10M10 18h10M4 6h.01M4 12h.01M4 18h.01"/>'),
  check: svg('<path d="M6 12.5l4 4 8-9"/>'),
  prev: svg('<path d="M14.5 6l-6 6 6 6"/>'),
  next: svg('<path d="M9.5 6l6 6-6 6"/>'),
};

const schedule = (days) => {
  if (days.length === 7) return 'Every day';
  if (same(days, [1, 2, 3, 4, 5])) return 'Weekdays';
  if (same(days, [0, 6])) return 'Weekends';
  return WEEK.filter((d) => days.includes(d)).map((d) => DAY[d]).join(', ');
};

const header = (title) => `<header><h1>${title}</h1>
  <button class="round" data-act="menu" aria-label="Settings">${icon.menu}</button></header>`;
const bar = (total, filled) => `<div class="bar" aria-hidden="true">${
  Array.from({ length: total }, (_, i) => `<i class="${i < filled ? 'on' : ''}"></i>`).join('')}</div>`;
const empty = (title, text) => `<section class="card empty"><h2>${title}</h2><p>${text}</p>
  <button class="primary" data-act="add">Add a habit</button></section>`;

/* ---------- Screens ---------- */

const summary = (key) => {
  const s = C.dayStat(state, key);
  return `<p class="lead">${s.full ? 'All done' : `${s.done} of ${s.due} done`}</p>${bar(s.due, s.done)}`;
};
const habitNote = (h) => {
  const { current } = C.streaks(h, state.log, today());
  return `${schedule(h.days)}${current > 1 ? `, ${current} in a row` : ''}`;
};

function todayView() {
  const key = day(), now = today();
  const first = state.habits.reduce((a, h) => (h.start < a ? h.start : a), now);
  const due = state.habits.filter((h) => C.isDue(h, key));
  const head = header(key === now ? 'Today' : fmt(key, { weekday: 'long' }));
  if (!state.habits.length) {
    return head + empty('Start with one habit', 'Pick something small enough to do on a bad day. You can add more later.');
  }
  return `${head}
    <div class="daynav">
      <button class="round small" data-act="step" data-n="-1" aria-label="Previous day" ${key <= first ? 'disabled' : ''}>${icon.prev}</button>
      <span>${fmt(key, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
      <button class="round small" data-act="step" data-n="1" aria-label="Next day" ${key >= now ? 'disabled' : ''}>${icon.next}</button>
      ${key !== now ? '<button class="text" data-act="now">Back to today</button>' : ''}
    </div>
    ${due.length ? `<div id="summary">${summary(key)}</div>
    <ul class="card list">${due.map((h) => `<li>
      <button class="row" data-act="toggle" data-id="${h.id}" aria-pressed="${C.isDone(state.log, h.id, key)}">
        <span class="what"><b>${esc(h.name)}</b><small>${habitNote(h)}</small></span>
        <span class="tick">${icon.check}</span>
      </button></li>`).join('')}</ul>`
    : '<section class="card empty"><h2>Nothing scheduled</h2><p>None of your habits fall on this day.</p></section>'}`;
}

const ring = ({ due, done, full }) => {
  const part = due ? done / due : 0;
  return `<svg class="ring ${full ? 'full' : ''}" viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="13"/>
    ${part ? `<circle class="arc" cx="16" cy="16" r="13" pathLength="100" stroke-dasharray="${part * 100} 100"/>` : ''}
    ${full ? '<path d="M10.5 16.5l4 4 7-8"/>' : ''}</svg>`;
};

function progressView() {
  const now = today(), week = C.weekOf(now);
  const full = week.filter((k) => k <= now && C.dayStat(state, k).full).length;
  const t = C.totals(state, now);
  const best = state.habits.map((h) => ({ h, ...C.streaks(h, state.log, now) }))
    .filter((x) => x.best).sort((a, b) => b.best - a.best);
  return `${header('Progress')}
    <h2 class="label">This week</h2>
    <div class="week">${week.map((k) => {
      const s = C.dayStat(state, k);
      return `<button data-act="open" data-day="${k}" class="${k === now ? 'now' : ''}" ${k > now ? 'disabled' : ''}
        aria-label="${fmt(k, { weekday: 'long', day: 'numeric', month: 'long' })}, ${s.done} of ${s.due} done">
        <span>${fmt(k, { weekday: 'short' })}</span><b>${C.dateOf(k).getDate()}</b><span class="mon">${DAYMON(k)}</span>${ring(s)}</button>`;
    }).join('')}</div>
    <p class="lead">${full >= state.goal ? `Weekly goal reached: ${plural(full, 'full day')}`
      : full ? `${full} of ${plural(state.goal, 'full day')} this week`
      : `Finish every habit on ${plural(state.goal, 'day')} to fill the bar`}</p>
    ${bar(state.goal, full)}
    <h2 class="label">All time</h2>
    <dl class="stats">
      <div class="card"><dd>${t.checkins}</dd><dt>Check-ins</dt></div>
      <div class="card"><dd>${t.fullDays}</dd><dt>Full days</dt></div>
      <div class="card"><dd>${t.best}</dd><dt>Best streak</dt></div>
    </dl>
    <h2 class="label">Longest streaks</h2>
    ${best.length ? `<ol class="card list">${best.map((x, i) => `<li class="row">
      <span class="rank" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      <span class="what"><b>${esc(x.h.name)}</b><small>${x.current === x.best ? 'Still going' : `Ended ${fmt(x.bestEnd, { day: 'numeric', month: 'short' })}`}</small></span>
      <span class="pill">${plural(x.best, 'day')}</span></li>`).join('')}</ol>`
    : '<section class="card empty"><p>Tick off a habit and its streak will show up here.</p></section>'}`;
}
const DAYMON = (k) => fmt(k, { month: 'short' }).slice(0, 3);

function habitsView() {
  if (!state.habits.length) return header('Habits') + empty('No habits yet', 'Add one, then choose the days you want to do it.');
  return `${header('Habits')}
    <ul class="card list">${state.habits.map((h) => `<li>
      <button class="row" data-act="edit" data-id="${h.id}">
        <span class="what"><b>${esc(h.name)}</b><small>${schedule(h.days)}</small></span>
        <span class="go">${icon.next}</span></button></li>`).join('')}</ul>
    <button class="primary wide" data-act="add">Add a habit</button>`;
}

const views = { today: todayView, progress: progressView, habits: habitsView };
function render() {
  shownDay = today();
  view.innerHTML = views[tab]();
  nav.innerHTML = [['today', 'Today'], ['progress', 'Progress'], ['habits', 'Habits']].map(([id, name]) =>
    `<button data-act="tab" data-tab="${id}" ${id === tab ? 'aria-current="page"' : ''}>${icon[id]}<span>${name}</span></button>`).join('');
}
function go(next, date = null) {
  tab = next;
  picked = date === today() ? null : date;
  render();
  scrollTo(0, 0);
}
async function commit(next) {
  state = next;
  if (!(await save(state))) $('#say').textContent = 'Could not save that change. Check your phone storage.';
}

/* ---------- Sheets ---------- */

let draft = null;
function openSheet(html) {
  sheet.innerHTML = html;
  if (!sheet.open) sheet.showModal();
}
function editSheet(habit) {
  draft = habit ? habit.id : null;
  const days = habit ? habit.days : [0, 1, 2, 3, 4, 5, 6];
  openSheet(`<form data-form="habit" novalidate>
    <h2 id="sheet-title">${habit ? 'Edit habit' : 'New habit'}</h2>
    <label for="name">Name</label>
    <input id="name" name="name" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="Read 10 pages" value="${habit ? esc(habit.name) : ''}" ${habit ? '' : 'autofocus'}>
    <fieldset><legend>Days</legend><div class="chips">${WEEK.map((d) =>
      `<label><input type="checkbox" name="day" value="${d}" ${days.includes(d) ? 'checked' : ''}><span>${DAY[d]}</span></label>`).join('')}</div></fieldset>
    <p class="error" role="alert"></p>
    <button class="primary wide">${habit ? 'Save changes' : 'Add habit'}</button>
    ${habit ? '<button type="button" class="text danger" data-act="delete" data-confirm="Tap again to delete it and its history">Delete habit</button>' : ''}
    <button type="button" class="text" data-act="close">Cancel</button></form>`);
}
function menuSheet() {
  openSheet(`<form method="dialog"><h2 id="sheet-title">Settings</h2>
    <fieldset><legend>Weekly goal, in full days</legend><div class="chips">${[1, 2, 3, 4, 5, 6, 7].map((n) =>
      `<label><input type="radio" name="goal" value="${n}" ${n === state.goal ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>
    <p class="hint">A full day is one where you finish every habit you had scheduled. Your habits are saved on this phone, with no account.</p>
    <button class="primary wide">Done</button>
    <button type="button" class="text danger" data-act="erase" data-confirm="Tap again to erase everything">Erase all data</button></form>`);
}
/** First tap arms a destructive button, second tap runs it. */
function confirmed(btn) {
  if (btn.dataset.armed) return true;
  btn.dataset.armed = '1';
  btn.textContent = btn.dataset.confirm;
  return false;
}

/* ---------- Actions ---------- */

const actions = {
  tab: (b) => go(b.dataset.tab),
  open: (b) => go('today', b.dataset.day),
  now: () => go('today'),
  step: (b) => go('today', C.addDays(day(), Number(b.dataset.n))),
  menu: menuSheet,
  add: () => editSheet(null),
  edit: (b) => editSheet(state.habits.find((h) => h.id === b.dataset.id)),
  close: () => sheet.close(),
  toggle(b) {
    const id = b.dataset.id, key = day();
    commit({ ...state, log: C.toggle(state.log, id, key) });
    const done = C.isDone(state.log, id, key);
    // Update in place so the tick can animate and focus stays put.
    b.setAttribute('aria-pressed', done);
    $('small', b).textContent = habitNote(state.habits.find((h) => h.id === id));
    $('#summary').innerHTML = summary(key);
    if (Capacitor.isNativePlatform()) {
      Haptics.impact({ style: done ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
    }
  },
  delete(b) {
    if (!confirmed(b)) return;
    commit(C.removeHabit(state, draft));
    sheet.close();
    render();
  },
  erase(b) {
    if (!confirmed(b)) return;
    commit(blank());
    sheet.close();
    go('today');
  },
};

document.addEventListener('click', (e) => {
  if (e.target === sheet) return sheet.close(); // tap outside
  const b = e.target.closest('[data-act]');
  if (!b) return;
  // If midnight passed while the screen was open, refresh instead of logging to the wrong day.
  if (shownDay !== today() && b.dataset.act === 'toggle') return render();
  actions[b.dataset.act](b);
});
sheet.addEventListener('submit', (e) => {
  if (e.target.dataset.form !== 'habit') return;
  e.preventDefault();
  const f = new FormData(e.target);
  const name = f.get('name').trim(), days = f.getAll('day').map(Number);
  const problem = !name ? 'Give the habit a name.' : !days.length ? 'Choose at least one day.' : '';
  $('.error', sheet).textContent = problem;
  if (problem) return;
  commit({ ...state, habits: draft
    ? state.habits.map((h) => (h.id === draft ? { ...h, name, days } : h))
    : [...state.habits, { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name, days, start: today() }] });
  sheet.close();
  render();
});
sheet.addEventListener('change', (e) => {
  if (e.target.name !== 'goal') return;
  commit({ ...state, goal: Number(e.target.value) });
  render();
});

sheet.addEventListener('input', () => { const e = $('.error', sheet); if (e) e.textContent = ''; });

const refresh = () => { if (shownDay !== today()) { picked = null; render(); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
setInterval(refresh, 30000);

if (Capacitor.isNativePlatform()) {
  App.addListener('backButton', () => {
    if (sheet.open) sheet.close();
    else if (tab !== 'today' || picked) go('today');
    else App.minimizeApp();
  });
}

state = await load();
render();
