import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/figtree/index.css';
import './style.css';
import { pageCss } from './pages.js';
import { App } from '@capacitor/app';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { habitStore, workoutStore, planStore, noteStore } from './store.js';
import { createWorkout } from './workout.js';
import { createPlanner } from './planner.js';
import { createNotes } from './notes.js';
import * as C from './core.js';

const $ = (s, el = document) => el.querySelector(s);
const view = $('#view'), nav = $('#nav'), sheet = $('#sheet'), fab = $('#fab');

let state = habitStore.blank();
let tab = 'home';
let picked = null; // a past day being viewed; null means today
let editing = false;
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
  home: svg('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-5a3 3 0 0 0-6 0v5H5a1 1 0 0 1-1-1z"/>'),
  notes: svg('<path d="M5 19l1-4L16.5 4.5a1.8 1.8 0 0 1 2.6 0l.4.4a1.8 1.8 0 0 1 0 2.6L9 18z"/><path d="M13 20h7"/>'),
  planner: svg('<path d="M12 7.5V12l3 2"/><circle cx="12" cy="12" r="8.5"/>'),
  workout: svg('<path d="M8 12h8M8 7v10M16 7v10M5 9v6M19 9v6M2.5 12H5M19 12h2.5"/>'),
  recipes: svg('<path d="M12 7c-2-1.6-4.5-2-8-2v13c3.5 0 6 .4 8 2 2-1.6 4.5-2 8-2V5c-3.5 0-6 .4-8 2zM12 7v13"/>'),
  grip: svg('<path d="M5 9h14M5 15h14"/>'),
  remove: svg('<path d="M7 7l10 10M17 7L7 17"/>'),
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
const empty = (title, text) => `<section class="card empty"><h2>${title}</h2><p>${text}</p></section>`;

const ring = ({ due, done, full }) => {
  const part = due ? done / due : 0;
  return `<svg class="ring ${full ? 'full' : ''}" viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="13"/>
    ${part ? `<circle class="arc" cx="16" cy="16" r="13" pathLength="100" stroke-dasharray="${part * 100} 100"/>` : ''}
    ${full ? '<path d="M10.5 16.5l4 4 7-8"/>' : ''}</svg>`;
};
const short = (k) => `${C.dateOf(k).getDate()} ${fmt(k, { month: 'short' }).slice(0, 3)}`;

/* ---------- Home ---------- */

function weekSection() {
  const now = today(), key = day(), week = C.weekOf(key), current = week.includes(now);
  const first = state.habits.reduce((a, h) => (h.start < a ? h.start : a), now);
  const full = week.filter((k) => k <= now && C.dayStat(state, k).full).length;
  return `<div class="split"><h2 class="label">${current ? 'This week' : `${short(week[0])} to ${short(week[6])}`}</h2>
      <span><button class="step" data-act="open" data-day="${C.addDays(week[0], -1)}" aria-label="Previous week" ${week[0] <= first ? 'disabled' : ''}>${icon.prev}</button>
      <button class="step" data-act="open" data-day="${C.addDays(week[6], 1) > now ? now : C.addDays(week[6], 1)}" aria-label="Next week" ${current ? 'disabled' : ''}>${icon.next}</button></span></div>
    <div class="week">${week.map((k) => {
      const s = C.dayStat(state, k);
      return `<button data-act="open" data-day="${k}" class="${k === now ? 'now' : ''}" aria-pressed="${k === key}" ${k > now ? 'disabled' : ''}
        aria-label="${fmt(k, { weekday: 'long', day: 'numeric', month: 'long' })}, ${s.done} of ${s.due} done">
        <span>${fmt(k, { weekday: 'short' })}</span><b>${C.dateOf(k).getDate()}</b><span class="mon">${short(k).slice(-3)}</span>${ring(s)}</button>`;
    }).join('')}</div>
    <p class="lead">${full >= state.goal ? `Weekly goal reached: ${plural(full, 'full day')}`
      : full ? `${full} of ${plural(state.goal, 'full day')} this week`
      : `Finish every habit on ${plural(state.goal, 'day')} to fill the bar`}</p>
    ${bar(state.goal, full)}`;
}
const dayLabel = (key) => {
  const s = C.dayStat(state, key);
  return !s.due ? 'Habits' : s.full ? 'All done' : `${s.done} of ${s.due} done`;
};
const habitNote = (h) => {
  const n = C.streak(h, state.log, today());
  return `${schedule(h.days)}${n > 1 ? `, ${n} in a row` : ''}`;
};

function editView() {
  return `<header><h1>Edit habits</h1><button class="primary slim" data-act="done">Done</button></header>
    <p class="hint">Drag to reorder. Tap a habit to change its name or days. Removing one also deletes its history.</p>
    <ul class="card list" id="sortable">${state.habits.map((h) => `<li class="row" data-id="${h.id}">
      <button class="grip" aria-label="Move ${esc(h.name)}, use the up and down arrow keys">${icon.grip}</button>
      <button class="what" data-act="edit" data-id="${h.id}"><b>${esc(h.name)}</b><small>${schedule(h.days)}</small></button>
      <button class="remove" data-act="remove" data-id="${h.id}" data-confirm="Remove?" aria-label="Remove ${esc(h.name)}">${icon.remove}</button></li>`).join('')}</ul>`;
}
function homeView() {
  if (editing && state.habits.length) return editView();
  editing = false;
  const key = day();
  const due = state.habits.filter((h) => C.isDue(h, key));
  return `${header(key === today() ? 'Today' : fmt(key, { weekday: 'long' }))}
    <section id="week">${weekSection()}</section>
    ${!state.habits.length ? empty('Start with one habit', 'Pick something small enough to do on a bad day. Tap the plus button to add it.')
    : `<div class="split day"><h2 class="label" id="count">${dayLabel(key)}</h2><button class="text" data-act="arrange">Edit</button></div>
    ${due.length ? `<ul class="card list">${due.map((h) => `<li>
      <button class="row" data-act="toggle" data-id="${h.id}" aria-pressed="${C.isDone(state.log, h.id, key)}">
        <span class="what"><b>${esc(h.name)}</b><small>${habitNote(h)}</small></span>
        <span class="tick">${icon.check}</span>
      </button></li>`).join('')}</ul>` : empty('Nothing scheduled', 'None of your habits fall on this day.')}`}`;
}

/* ---------- Recipes: a self-contained page in public/ ---------- */

const frame = $('#recipes');
const pageDoc = () => (tab === 'recipes' ? frame.contentDocument : null);

function syncPage() {
  const doc = pageDoc();
  const dark = doc?.documentElement.dataset.theme === 'dark';
  document.body.classList.toggle('dark', dark);
  document.body.classList.toggle('covered', !!doc?.querySelector('dialog[open]'));
  if (Capacitor.isNativePlatform()) {
    SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
  }
}
frame.addEventListener('load', () => {
  const doc = frame.contentDocument;
  if (!doc?.querySelector('#list')) return;
  const css = doc.createElement('style');
  css.textContent = pageCss;
  doc.head.append(css);
  const watch = new MutationObserver(syncPage);
  watch.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  doc.querySelectorAll('dialog').forEach((d) => watch.observe(d, { attributes: true, attributeFilter: ['open'] }));
  frame.classList.add('ready');
  syncPage();
});

function render() {
  shownDay = today();
  const recipes = tab === 'recipes', training = tab === 'workout', working = training && workout.active(), planning = tab === 'planner', noting = tab === 'notes';
  document.body.classList.toggle('on-page', recipes);
  document.body.classList.toggle('working', working);
  view.hidden = recipes;
  fab.hidden = recipes || noting || (training && !working);
  frame.hidden = !recipes;
  nav.hidden = working;
  $('#dock').hidden = !working;
  fab.dataset.act = working ? 'library' : planning ? 'planNext' : 'add';
  fab.setAttribute('aria-label', working ? 'Add exercises' : planning ? 'Add an activity' : 'Add a habit');
  if (recipes && !frame.getAttribute('src')) frame.src = 'recipes.html';
  view.innerHTML = training ? workout.view() : planning ? planner.view() : noting ? notes.view() : homeView();
  if (working) workout.drawDock();
  if (planning) planner.tick();
  nav.innerHTML = [['home', 'Home'], ['notes', 'Notes'], ['planner', 'Planner'], ['workout', 'Workout'], ['recipes', 'Recipes']].map(([id, name]) =>
    `<button data-act="tab" data-tab="${id}" ${id === tab ? 'aria-current="page"' : ''}>${icon[id]}<span>${name}</span></button>`).join('');
  syncPage();
}
function go(next, date = null) {
  const moved = tab !== next;
  if (moved) scrollTo(0, 0);
  tab = next;
  editing = false;
  picked = date === today() ? null : date;
  if (moved) planner.reset();
  render();
  if (moved && tab === 'planner') planner.reveal();
}
async function commit(next) {
  state = next;
  if (!(await habitStore.save(state))) $('#say').textContent = 'Could not save that change. Check your phone storage.';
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

/* ---------- Workout ---------- */

const native = Capacitor.isNativePlatform();
const workout = createWorkout({
  $, esc, icon, today, plural, sheet, openSheet, confirmed,
  store: workoutStore,
  redraw: () => { if (tab === 'workout') render(); },
  visible: () => tab === 'workout',
  say: (text) => { $('#say').textContent = text; },
  buzz: (ms) => { if (native) Haptics.vibrate({ duration: ms }).catch(() => {}); },
});

/* ---------- Planner ---------- */

const planner = createPlanner({
  $, esc, icon, fmt, short, today, sheet, openSheet, confirmed,
  store: planStore,
  redraw: () => { if (tab === 'planner') render(); },
  say: (text) => { $('#say').textContent = text; },
});

/* ---------- Notes ---------- */

const notes = createNotes({
  $, esc, icon, today, fmt, plural, sheet, openSheet, confirmed,
  store: noteStore,
  redraw: () => { if (tab === 'notes') render(); },
  say: (text) => { $('#say').textContent = text; },
});
view.addEventListener('input', (e) => notes.typed(e.target));
view.addEventListener('submit', (e) => {
  e.preventDefault();
  notes.submit(e.target.dataset.form, new FormData(e.target));
});

/* ---------- Actions ---------- */

const actions = {
  ...workout.actions,
  ...planner.actions,
  ...notes.actions,
  tab: (b) => go(b.dataset.tab),
  open: (b) => go('home', b.dataset.day),
  arrange: () => { editing = true; render(); scrollTo(0, 0); },
  done: () => { editing = false; render(); },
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
    $('#count').textContent = dayLabel(key);
    $('#week').innerHTML = weekSection();
    if (Capacitor.isNativePlatform()) {
      Haptics.impact({ style: done ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
    }
  },
  remove(b) {
    if (!confirmed(b)) return;
    commit(C.removeHabit(state, b.dataset.id));
    render();
  },
  erase(b) {
    if (!confirmed(b)) return;
    commit(habitStore.blank());
    workout.erase();
    planner.erase();
    notes.erase();
    sheet.close();
    go('home');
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
  const kind = e.target.dataset.form;
  if (!kind) return;
  e.preventDefault();
  if (kind !== 'habit') {
    const f = new FormData(e.target);
    const error = kind === 'plan' ? planner.submit(f) : notes.submit(kind, f);
    if (error) $('.error', sheet).textContent = error;
    return;
  }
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
  if (workout.change(e.target) || planner.change(e.target) || e.target.name !== 'goal') return;
  commit({ ...state, goal: Number(e.target.value) });
  render();
});

sheet.addEventListener('input', (ev) => {
  const e = $('.error', sheet);
  if (e) e.textContent = '';
  workout.typed(ev.target);
});

/* ---------- Drag to reorder ---------- */

const saveOrder = () => commit({ ...state, habits: C.reorder(state.habits, [...$('#sortable').children].map((li) => li.dataset.id)) });
view.addEventListener('pointerdown', (e) => {
  const grip = e.target.closest('.grip');
  if (!grip || e.button) return;
  const li = grip.closest('li');
  let from = e.pageY;
  grip.setPointerCapture(e.pointerId);
  li.classList.add('dragging');
  const move = (ev) => {
    if (ev.clientY < 90) scrollBy(0, -10);
    else if (ev.clientY > innerHeight - 130) scrollBy(0, 10);
    const y = ev.clientY + scrollY;
    // Move the neighbours, not the dragged row, so it keeps the pointer.
    for (let n; (n = li.nextElementSibling) && y - from > n.offsetHeight / 2;) { from += n.offsetHeight; li.before(n); }
    for (let p; (p = li.previousElementSibling) && from - y > p.offsetHeight / 2;) { from -= p.offsetHeight; li.after(p); }
    li.style.transform = `translateY(${y - from}px)`;
  };
  const end = () => {
    grip.removeEventListener('pointermove', move);
    li.classList.remove('dragging');
    li.style.transform = '';
    saveOrder();
  };
  grip.addEventListener('pointermove', move);
  grip.addEventListener('lostpointercapture', end, { once: true });
});
view.addEventListener('keydown', (e) => {
  const grip = e.target.closest('.grip');
  if (!grip || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  const li = grip.closest('li');
  if (e.key === 'ArrowUp') li.previousElementSibling?.before(li);
  else li.nextElementSibling?.after(li);
  grip.focus();
  saveOrder();
});

// Hide the tab bar while the keyboard is open.
let tallest = innerHeight;
addEventListener('resize', () => {
  tallest = Math.max(tallest, innerHeight);
  document.body.classList.toggle('typing', innerHeight < tallest * 0.75);
});

const refresh = () => { 
  if (shownDay !== today()) { picked = null; render(); }
  if (tab === 'planner') planner.tick();
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
setInterval(refresh, 30000);

if (Capacitor.isNativePlatform()) {
  App.addListener('backButton', () => {
    const open = pageDoc()?.querySelector('dialog[open]');
    if (sheet.open) sheet.close();
    else if (open) open.close();
    else if (tab !== 'home' || picked || editing) go('home');
    else App.minimizeApp();
  });
}

state = await habitStore.load();
await workout.load();
await planner.load();
await notes.load();
render();
