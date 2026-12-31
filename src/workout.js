// Quick workout: pick exercises, time at least three sets of each, burn towards 500 kcal.
import { GROUPS, LIBRARY, byId, search, videoUrl } from './library.js';
import { GOAL, MIN_SETS, kcal, newItem, doneSets, burned } from './burn.js';

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-2 6l6 4-6 4z"/></svg>';
const FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c.6 3.4 5.8 6 5.8 11.2A5.9 5.9 0 0 1 12 21a5.9 5.9 0 0 1-5.8-6c0-2.5 1.3-4 2.3-5.6.5 1 1 1.6 1.8 2C10.2 8.4 10.4 5 12 2z"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>';
const RESUME = 2 * 3600e3; // a workout that runs past midnight stays on its own day

export function createWorkout({ $, esc, icon, today, plural, sheet, openSheet, confirmed, store, redraw, visible, say, buzz }) {
  let data = store.blank();
  let run = null; // the set being timed: { item, set, from }
  let ticker = null, lock = null, group = 'All';

  const day = () => (data.last && Date.now() - data.last.at < RESUME ? data.last.day : today());
  const items = () => (data.days[day()] || []).filter((it) => byId(it.id));
  const elapsed = () => (run ? Math.min(data.secs, Math.max(0, (Date.now() - run.from) / 1000)) : 0);
  const total = () => burned(items(), data.kg) + (run ? kcal(byId(run.item.id).met, data.kg, elapsed()) : 0);

  async function save() {
    if (!(await store.save(data))) say('Could not save that change. Check your phone storage.');
  }
  function setItems(list) {
    const key = day();
    if (list.length) data.days[key] = list;
    else delete data.days[key];
    save();
  }

  /* ---------- Timing a set ---------- */

  function start(item, set) {
    data.last = { at: Date.now(), day: day() };
    run = { item, set, from: Date.now() };
    ticker = setInterval(tick, 200);
    navigator.wakeLock?.request('screen').then((l) => { if (run) lock = l; else l.release(); }, () => {});
    buzz(30);
    save();
  }
  /** Ends the running set and counts the seconds actually done. */
  function stop({ keep = true } = {}) {
    if (!run) return;
    const { item, set } = run, secs = Math.round(elapsed()), before = burned(items(), data.kg);
    clearInterval(ticker);
    lock?.release().catch(() => {});
    lock = run = null;
    if (!keep || secs < 1) return;
    item.sets[set] = secs;
    data.last = { at: Date.now(), day: day() };
    save();
    const now = burned(items(), data.kg);
    say(before < GOAL && now >= GOAL ? `${GOAL} calories burned. Goal reached.`
      : `${byId(item.id).name}, set ${set + 1} done. ${Math.round(now)} calories burned.`);
  }
  function tick() {
    if (elapsed() >= data.secs) {
      stop();
      buzz(500);
      redraw();
      return;
    }
    if (!visible()) return;
    const b = $('.set.running');
    if (b) {
      $('span', b).textContent = Math.ceil(data.secs - elapsed());
      $('.arc', b).setAttribute('stroke-dasharray', `${(elapsed() / data.secs) * 100} 100`);
    }
    drawDock();
  }

  /* ---------- Drawing ---------- */

  const how = (x) => {
    const [, rest, last] = x.name.match(/^(.*?)(\S+)$/);
    return `<a class="how" href="${videoUrl(x)}" target="_blank" rel="noopener" aria-label="Watch how to do ${esc(x.name)} on YouTube">
      <b>${esc(rest)}<i>${esc(last)}${PLAY}</i></b><small>${x.dumbbell ? `Dumbbell, ${x.group.toLowerCase()}` : x.group}</small></a>`;
  };
  function setButton(it, i, s) {
    const on = run && run.item === it && run.set === s, done = it.sets[s] > 0;
    const label = on ? 'finish now' : done ? 'done, tap to undo' : 'start';
    return `<button class="set ${on ? 'running' : done ? 'done' : ''}" data-act="set" data-i="${i}" data-s="${s}" aria-label="Set ${s + 1}, ${label}">
      <svg class="dial" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/>${on ? '<circle class="arc" cx="24" cy="24" r="22" pathLength="100" stroke-dasharray="0 100"/>' : ''}</svg>
      ${done && !on ? icon.check : `<span>${on ? Math.ceil(data.secs - elapsed()) : s + 1}</span>`}</button>`;
  }
  function view() {
    const list = items(), sets = list.reduce((a, it) => a + doneSets(it), 0);
    const head = `<header><button class="round" data-act="tab" data-tab="home" aria-label="Back to Home">${icon.prev}</button>
      <h1>Quick workout</h1><button class="round" data-act="workoutMenu" aria-label="Workout settings">${icon.menu}</button></header>`;
    if (!list.length) {
      return `${head}<section class="card empty"><h2>Build today's workout</h2>
        <p>Choose from ${LIBRARY.length} exercises, then do at least ${MIN_SETS} sets of each.</p>
        <button class="primary" data-act="library">Add exercises</button>
        ${lastWorkout() ? '<button class="text" data-act="repeat">Repeat last workout</button>' : ''}</section>`;
    }
    return `${head}<h2 class="label">${plural(list.length, 'exercise')}, ${plural(sets, 'set')} done</h2>
      ${sets ? '' : `<p class="sets-hint">Tap a set to start its ${data.secs} seconds. Tap it again to finish early.</p>`}
      <ul>${list.map((it, i) => `<li class="card ex"><div class="top">${how(byId(it.id))}
        <button class="remove" data-act="dropExercise" data-i="${i}" data-confirm="Remove?" aria-label="Remove ${esc(byId(it.id).name)}">${icon.remove}</button></div>
        <div class="sets">${it.sets.map((_, s) => setButton(it, i, s)).join('')}
        <button class="set more" data-act="moreSets" data-i="${i}" aria-label="Add a set">${PLUS}</button></div></li>`).join('')}</ul>`;
  }
  function drawDock() {
    const dock = $('#dock'), n = total(), width = Math.min(100, (n / GOAL) * 100);
    if (!dock.firstChild) {
      dock.innerHTML = `<p><b></b><small></small></p><div class="burn" role="progressbar" aria-label="Calories burned" aria-valuemin="0" aria-valuemax="${GOAL}"><i></i>${FLAME}</div>`;
    }
    $('b', dock).textContent = `${run ? n.toFixed(1) : Math.round(n)} kcal`;
    $('small', dock).textContent = n >= GOAL ? `${GOAL} kcal goal reached` : `${Math.ceil(GOAL - n)} to go of ${GOAL}`;
    $('.burn i', dock).style.width = `${width}%`;
    $('.burn svg', dock).style.left = `clamp(12px, ${width}%, calc(100% - 10px))`;
    $('.burn', dock).setAttribute('aria-valuenow', Math.round(Math.min(n, GOAL)));
    dock.classList.toggle('burning', !!run);
  }

  /* ---------- Library ---------- */

  function results(text = $('#find', sheet)?.value || '') {
    const found = search(text, group), mine = items();
    if (!found.length) return '<p class="hint">No exercise matches that. Try a shorter word, such as "row" or "squat".</p>';
    return GROUPS.map((g) => {
      const rows = found.filter((x) => x.group === g);
      return rows.length ? `<h3>${g === 'Bodyweight' ? g : `Dumbbell, ${g.toLowerCase()}`}</h3><ul>${rows.map((x) => {
        const it = mine.find((m) => m.id === x.id);
        return `<li>${how(x)}<button type="button" class="plus" data-act="pick" data-id="${x.id}" aria-pressed="${!!it}" ${it && (doneSets(it) || run?.item === it) ? 'disabled' : ''}
          aria-label="${it ? 'Remove' : 'Add'} ${esc(x.name)}">${it ? icon.check : PLUS}</button></li>`;
      }).join('')}</ul>` : '';
    }).join('');
  }
  function openLibrary() {
    group = 'All';
    openSheet(`<div class="library"><div class="head"><div class="split"><h2 id="sheet-title">Exercises</h2><button class="primary slim" data-act="close">Done</button></div>
      <input id="find" type="search" autocomplete="off" enterkeyhint="search" placeholder="Search ${LIBRARY.length} exercises" aria-label="Search exercises"></div>
      <div class="filters">${['All', ...GROUPS].map((g) => `<button data-act="filter" data-g="${g}" aria-pressed="${g === group}">${g}</button>`).join('')}</div>
      <div class="found">${results('')}</div></div>`);
  }
  function openMenu() {
    openSheet(`<form method="dialog"><h2 id="sheet-title">Workout settings</h2>
      <label for="kg">Your weight</label><div class="kg"><input id="kg" name="kg" type="number" inputmode="decimal" min="30" max="250" step="0.5" value="${data.kg}"> kg</div>
      <fieldset><legend>Seconds per set</legend><div class="chips three">${[30, 45, 60].map((n) =>
        `<label><input type="radio" name="secs" value="${n}" ${n === data.secs ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>
      <p class="hint">Calories are an estimate from your weight, the exercise and the time you spend on each set. Rest is not counted.</p>
      <button class="primary wide">Done</button></form>`);
  }
  /** The most recent earlier day with at least one finished set. */
  function lastWorkout() {
    const key = Object.keys(data.days).filter((k) => k < day() && data.days[k].some(doneSets)).sort().pop();
    return key && data.days[key];
  }

  const actions = {
    library: openLibrary,
    workoutMenu: openMenu,
    filter(b) {
      group = b.dataset.g;
      sheet.querySelectorAll('.filters button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      $('.found', sheet).innerHTML = results();
      $('.found', sheet).scrollTop = 0;
    },
    pick(b) {
      const id = b.dataset.id, list = items(), has = list.some((it) => it.id === id);
      setItems(has ? list.filter((it) => it.id !== id) : [...list, newItem(id)]);
      b.setAttribute('aria-pressed', !has);
      b.setAttribute('aria-label', `${has ? 'Add' : 'Remove'} ${byId(id).name}`);
      b.innerHTML = has ? PLUS : icon.check;
      redraw();
    },
    repeat() {
      setItems(lastWorkout().map((it) => ({ id: it.id, sets: it.sets.map(() => 0) })));
      redraw();
    },
    set(b) {
      const i = +b.dataset.i, s = +b.dataset.s, it = items()[i];
      const same = run && run.item === it && run.set === s;
      stop();
      if (!same) {
        if (it.sets[s]) { it.sets[s] = 0; save(); } else start(it, s);
      }
      redraw();
      $(`.set[data-i="${i}"][data-s="${s}"]`)?.focus({ preventScroll: true });
    },
    moreSets(b) {
      items()[+b.dataset.i].sets.push(0);
      save();
      redraw();
    },
    dropExercise(b) {
      const it = items()[+b.dataset.i];
      if (!confirmed(b)) return;
      if (run?.item === it) stop({ keep: false });
      setItems(items().filter((x) => x !== it));
      redraw();
    },
  };

  return {
    view, drawDock, actions,
    async load() { data = await store.load(); },
    erase() { stop({ keep: false }); data = store.blank(); save(); },
    typed(el) {
      if (el.id !== 'find') return;
      $('.found', sheet).innerHTML = results();
      $('.found', sheet).scrollTop = 0;
    },
    /** Settings inputs. Returns true when the change was handled here. */
    change(el) {
      if (el.name === 'secs') data.secs = +el.value;
      else if (el.name === 'kg') {
        if (el.value) data.kg = Math.min(250, Math.max(30, +el.value));
        el.value = data.kg;
      } else return el.id === 'find';
      save();
      redraw();
      return true;
    },
  };
}
