// Workouts: start a planned day or a quick one, time each set and rest, burn towards 500 kcal.
import { GROUPS, LIBRARY, byId, search, videoUrl } from './library.js';
import { GOAL, MIN_SETS, kcal, newItem, doneSets, burned, nextSet, estimate } from './burn.js';
import { PLANS } from './plans.js';

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-2 6l6 4-6 4z"/></svg>';
const FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c.6 3.4 5.8 6 5.8 11.2A5.9 5.9 0 0 1 12 21a5.9 5.9 0 0 1-5.8-6c0-2.5 1.3-4 2.3-5.6.5 1 1 1.6 1.8 2C10.2 8.4 10.4 5 12 2z"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>';
const QUICK_REST = 30;
const REPS_CAP = 180; // a set of reps ends itself after 3 minutes, in case you forget
const RESUME = 2 * 3600e3; // a workout that runs past midnight stays on its own day

export function createWorkout({ $, esc, icon, today, plural, sheet, openSheet, confirmed, store, redraw, visible, say, buzz }) {
  let data = store.blank();
  let run = null; // what is being timed: { kind: 'work' | 'rest', item, set, from }
  let ticker = null, lock = null, group = 'All', chosen = null, recent = null;

  const day = () => (data.last && Date.now() - data.last.at < RESUME ? data.last.day : today());
  const active = () => !!data.open && data.open.day === day();
  const sessionItems = (key, n) => (data.days[key] || []).filter((it) => (it.n || 0) === n && byId(it.id));
  const items = () => (active() ? sessionItems(day(), data.open.n) : []);
  const plan = (id) => PLANS.find((p) => p.id === id);

  const limit = () => (run.kind === 'rest' ? run.item.rest ?? QUICK_REST : !run.item.goal ? data.secs : run.item.secs || REPS_CAP);
  const countsUp = () => run.kind === 'work' && run.item.goal && !run.item.secs;
  const elapsed = () => (run ? Math.min(limit(), Math.max(0, (Date.now() - run.from) / 1000)) : 0);
  const shown = () => (countsUp() ? Math.floor(elapsed()) : Math.ceil(limit() - elapsed()));
  const total = () => burned(items(), data.kg) + (run ? kcal(byId(run.item.id).met, data.kg, elapsed()) : 0);
  const mmss = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

  async function save() {
    if (!(await store.save(data))) say('Could not save that change. Check your phone storage.');
  }
  /** Replaces the exercises of the open workout, leaving that day's other workouts alone. */
  function setItems(list) {
    const key = day(), n = data.open.n;
    const all = [...(data.days[key] || []).filter((it) => (it.n || 0) !== n), ...list.map((it) => Object.assign(it, { n }))];
    if (all.length) data.days[key] = all;
    else delete data.days[key];
    save();
  }
  function open(planId) {
    const key = day(), n = Math.max(-1, ...(data.days[key] || []).map((it) => it.n || 0)) + 1;
    data.open = { day: key, n, plan: planId };
    setItems(planId ? plan(planId).items.map((p) => ({ ...newItem(p.id, p.sets), goal: p.goal, rest: p.rest, secs: p.secs, plan: planId })) : []);
    redraw();
    scrollTo(0, 0);
  }

  /* ---------- Timing sets and rests ---------- */

  function begin(kind, item, set) {
    data.last = { at: Date.now(), day: day() };
    run = { kind, item, set, from: Date.now() };
    clearInterval(ticker);
    ticker = setInterval(tick, 200);
    if (!lock) navigator.wakeLock?.request('screen').then((l) => { if (run) lock = l; else l.release(); }, () => {});
    save();
  }
  /** Ends whatever is being timed and counts the seconds. A finished set leads into its rest. */
  function stop({ keep = true, rest = false } = {}) {
    if (!run) return;
    const { kind, item, set } = run, secs = Math.round(elapsed()), before = burned(items(), data.kg);
    clearInterval(ticker);
    run = null;
    if (keep && secs >= 1) {
      if (kind === 'work') item.sets[set] = secs;
      else (item.rested ||= [])[set] = secs;
      data.last = { at: Date.now(), day: day() };
      save();
      const now = burned(items(), data.kg);
      if (before < GOAL && now >= GOAL) say(`${GOAL} calories burned. Goal reached.`);
      else if (kind === 'work') say(`${byId(item.id).name}, set ${set + 1} done. ${Math.round(now)} calories burned.`);
      else say('Rest over.');
      if (kind === 'work' && rest && nextSet(items())) begin('rest', item, set);
    }
    if (!run) { lock?.release().catch(() => {}); lock = null; }
  }
  function tick() {
    if (elapsed() >= limit()) {
      stop({ rest: true });
      buzz(500);
      redraw();
      return;
    }
    if (!visible()) return;
    const b = $('.set.running');
    if (b) {
      $('span', b).textContent = shown();
      $('.arc', b).setAttribute('stroke-dasharray', `${Math.min(1, elapsed() / (countsUp() ? 60 : limit())) * 100} 100`);
    }
    drawDock();
  }

  /* ---------- Drawing ---------- */

  const how = (x, note) => {
    const [, rest, last] = x.name.match(/^(.*?)(\S+)$/);
    return `<a class="how" href="${videoUrl(x)}" target="_blank" rel="noopener" aria-label="Watch how to do ${esc(x.name)} on YouTube">
      <b>${esc(rest)}<i>${esc(last)}${PLAY}</i></b><small>${note || (x.group === 'Your plan' ? (x.dumbbell ? 'Dumbbell' : 'Bodyweight') : x.dumbbell ? `Dumbbell, ${x.group.toLowerCase()}` : x.group)}</small></a>`;
  };
  function setButton(it, i, s) {
    const on = run?.kind === 'work' && run.item === it && run.set === s, done = it.sets[s] > 0;
    const label = on ? 'finish now' : done ? 'done, tap to undo' : 'start';
    return `<button class="set ${on ? 'running' : done ? 'done' : ''}" data-act="set" data-i="${i}" data-s="${s}" aria-label="Set ${s + 1}, ${label}">
      <svg class="dial" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/>${on ? '<circle class="arc" cx="24" cy="24" r="22" pathLength="100" stroke-dasharray="0 100"/>' : ''}</svg>
      ${done && !on ? icon.check : `<span>${on ? shown() : s + 1}</span>`}</button>`;
  }
  const settings = `<button class="round" data-act="workoutMenu" aria-label="Workout settings">${icon.menu}</button>`;

  /** The day after the last planned one you did. */
  function upNext() {
    for (const key of Object.keys(data.days).sort().reverse()) {
      const done = data.days[key].filter((it) => it.plan && doneSets(it)).pop();
      if (done) return PLANS[(PLANS.findIndex((p) => p.id === done.plan) + 1) % PLANS.length].id;
    }
    return PLANS[0].id;
  }
  function landing() {
    const p = plan(chosen || upNext()), e = estimate(p, data.kg), key = day();
    const past = [...new Set((data.days[key] || []).map((it) => it.n || 0))].map((n) => ({ n, list: sessionItems(key, n) })).filter((x) => x.list.some(doneSets));
    return `<header><h1>Workout</h1>${settings}</header>
      <section class="hero"><div class="tabs" role="group" aria-label="Workout day">${PLANS.map((x) =>
        `<button data-act="choosePlan" data-id="${x.id}" aria-pressed="${x === p}">${x.day}</button>`).join('')}</div>
        <h2>${p.title}</h2><p>${plural(p.items.length, 'exercise')}, about ${e.mins} min and ${e.kcal} kcal</p>
        <button class="primary start" data-act="startPlan" data-id="${p.id}">Start workout</button>
        <button class="quick" data-act="startQuick">Quick workout instead</button></section>
      ${past.length ? `<h2 class="label">Done today</h2><ul class="card list flush">${past.map(({ n, list }) => `<li class="row"><span class="what"><b>${plan(list[0].plan)?.day || 'Quick workout'}</b>
        <small>${plural(list.reduce((a, it) => a + doneSets(it), 0), 'set')}, ${Math.round(burned(list, data.kg))} kcal</small></span>
        <button class="text" data-act="continueWorkout" data-n="${n}">Continue</button></li>`).join('')}</ul>` : ''}
      <h2 class="label">${p.day} exercises</h2>
      <ol class="card list flush">${p.items.map((x, i) => `<li class="row"><span class="rank" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${how(byId(x.id), `${x.sets} × ${x.goal}, ${x.rest} s rest`)}</li>`).join('')}</ol>`;
  }
  function view() {
    if (!active()) return landing();
    const list = items(), sets = list.reduce((a, it) => a + doneSets(it), 0), all = list.reduce((a, it) => a + it.sets.length, 0);
    const p = plan(data.open.plan);
    const head = `<header><button class="round" data-act="tab" data-tab="home" aria-label="Back to Home">${icon.prev}</button>
      <h1>${p ? p.day : 'Quick workout'}</h1>${settings}</header>`;
    if (!list.length) {
      return `${head}<section class="card empty"><h2>Build a quick workout</h2>
        <p>Choose from ${LIBRARY.length} exercises, then do at least ${MIN_SETS} sets of each.</p>
        <button class="primary" data-act="library">Add exercises</button>
        ${lastQuick() ? '<button class="text" data-act="repeat">Repeat last one</button>' : ''}</section>
        <button class="text end" data-act="finishWorkout">Back to workout days</button>`;
    }
    return `${head}<h2 class="label">${p ? `${p.title}, ` : ''}${sets} of ${all} sets</h2>
      ${sets ? '' : `<p class="sets-hint">${p ? 'Start a set below or tap its number. For reps, tap Done when you finish.' : `Tap a set to start its ${data.secs} seconds. Tap it again to finish early.`}</p>`}
      <ul>${list.map((it, i) => `<li class="card ex"><div class="top">${how(byId(it.id), it.goal && `${it.goal}, ${it.rest} s rest`)}
        <button class="remove" data-act="dropExercise" data-i="${i}" data-confirm="Remove?" aria-label="Remove ${esc(byId(it.id).name)}">${icon.remove}</button></div>
        <div class="sets">${it.sets.map((_, s) => setButton(it, i, s)).join('')}
        <button class="set more" data-act="moreSets" data-i="${i}" aria-label="Add a set">${PLUS}</button></div></li>`).join('')}</ul>
      <button class="text end" data-act="finishWorkout">${sets ? 'Finish workout' : 'Cancel workout'}</button>`;
  }
  const upcoming = () => { const list = items(); return nextSet(list, Math.max(0, list.indexOf(recent))); };
  function drawDock() {
    const dock = $('#dock'), n = total(), width = Math.min(100, (n / GOAL) * 100);
    if (!dock.firstChild) {
      dock.innerHTML = `<p><b></b><small></small></p><div class="burn" role="progressbar" aria-label="Calories burned" aria-valuemin="0" aria-valuemax="${GOAL}"><i></i>${FLAME}</div><button class="primary" data-act="dockGo"></button>`;
    }
    $('b', dock).textContent = `${run ? n.toFixed(1) : Math.round(n)} kcal`;
    $('small', dock).textContent = n >= GOAL ? `${GOAL} kcal goal reached` : `${Math.ceil(GOAL - n)} to go of ${GOAL}`;
    $('.burn i', dock).style.width = `${width}%`;
    $('.burn svg', dock).style.left = `clamp(12px, ${width}%, calc(100% - 10px))`;
    $('.burn', dock).setAttribute('aria-valuenow', Math.round(Math.min(n, GOAL)));
    dock.classList.toggle('burning', !!run);
    const go = $('button', dock), next = run ? null : upcoming();
    go.hidden = !items().length;
    go.classList.toggle('calm', run?.kind === 'rest');
    go.textContent = run?.kind === 'rest' ? `Rest ${mmss(shown())}, tap to skip`
      : run ? `Done, ${mmss(shown())}${countsUp() ? '' : ' left'}`
      : next ? `Start ${byId(next.item.id).name}, set ${next.set + 1}` : 'Finish workout';
  }

  /* ---------- Library ---------- */

  function results(text = $('#find', sheet)?.value || '') {
    const found = search(text, group), mine = items();
    if (!found.length) return '<p class="hint">No exercise matches that. Try a shorter word, such as "row" or "squat".</p>';
    return GROUPS.map((g) => {
      const rows = found.filter((x) => x.group === g);
      return rows.length ? `<h3>${g === 'Bodyweight' || g === 'Your plan' ? g : `Dumbbell, ${g.toLowerCase()}`}</h3><ul>${rows.map((x) => {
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
      <fieldset><legend>Seconds per set in quick workouts</legend><div class="chips three">${[30, 45, 60].map((n) =>
        `<label><input type="radio" name="secs" value="${n}" ${n === data.secs ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>
      <p class="hint">Calories are an estimate from your weight, the exercise and the time you spend on each set. Rests between sets count too, up to the time set for them.</p>
      <button class="primary wide">Done</button></form>`);
  }
  /** The exercises of the most recent quick workout with a finished set. */
  function lastQuick() {
    for (const key of Object.keys(data.days).sort().reverse()) {
      const quick = data.days[key].filter((it) => !it.plan && byId(it.id));
      const done = quick.filter(doneSets).pop();
      if (done) return quick.filter((it) => (it.n || 0) === (done.n || 0));
    }
    return null;
  }
  function startSet(it, s) {
    stop();
    recent = it;
    buzz(30);
    begin('work', it, s);
  }

  const actions = {
    library: openLibrary,
    choosePlan(b) { chosen = b.dataset.id; redraw(); },
    startPlan: (b) => { chosen = null; open(b.dataset.id); },
    startQuick: () => open(null),
    continueWorkout(b) {
      const n = +b.dataset.n;
      data.open = { day: day(), n, plan: sessionItems(day(), n)[0].plan || null };
      save();
      redraw();
      scrollTo(0, 0);
    },
    finishWorkout() {
      stop();
      if (!items().some(doneSets)) setItems([]);
      data.open = null;
      recent = null;
      save();
      redraw();
      scrollTo(0, 0);
    },
    dockGo() {
      if (run) { stop({ rest: true }); redraw(); return; }
      const next = upcoming();
      if (!next) { actions.finishWorkout(); return; }
      startSet(next.item, next.set);
      redraw();
      $('.set.running')?.closest('.ex').scrollIntoView({ block: 'center', behavior: 'smooth' });
    },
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
      setItems(lastQuick().map((it) => newItem(it.id, it.sets.length)));
      redraw();
    },
    set(b) {
      const i = +b.dataset.i, s = +b.dataset.s, it = items()[i];
      const same = run?.kind === 'work' && run.item === it && run.set === s;
      if (same) stop({ rest: true });
      else if (it.sets[s]) {
        if (run?.item === it && run.set === s) stop({ keep: false });
        it.sets[s] = 0;
        if (it.rested) it.rested[s] = 0;
        save();
      } else startSet(it, s);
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
    view, drawDock, actions, active,
    async load() {
      data = await store.load();
      if (data.v) return;
      // Saved before version 1.6: move the old default weight to 90 kg, and keep today's workout open.
      data.v = 2;
      if (data.kg === 70) data.kg = 90;
      if (data.days[day()]) data.open = { day: day(), n: 0, plan: null };
      save();
    },
    erase() { stop({ keep: false }); data = { ...store.blank(), v: 2 }; save(); },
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
