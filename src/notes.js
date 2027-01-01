// Notes: a place for passing thoughts, and a list of things to do in life.
export function createNotes({ $, esc, icon, today, fmt, plural, sheet, openSheet, confirmed, store, redraw, say }) {
  let data = store.blank();
  let editing = null; // { list: 'thoughts' | 'life', id }

  const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  async function save() {
    if (!(await store.save(data))) say('Could not save that. Check your phone storage.');
  }
  const when = (at) => {
    const d = new Date(at), now = new Date();
    const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    if (d.toDateString() === now.toDateString()) return `Today, ${time}`;
    const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() !== now.getFullYear() && { year: 'numeric' }) });
    return `${date}, ${time}`;
  };

  function thoughtsView() {
    return `<form class="card jot" data-form="thought">
        <textarea id="jot" name="text" rows="4" placeholder="What's on your mind?" aria-label="New thought">${esc(data.draft)}</textarea>
        <button class="primary slim">Save thought</button></form>
      ${data.thoughts.length ? `<ul class="thoughts">${data.thoughts.map((t) => `<li><button class="card thought" data-act="noteEdit" data-list="thoughts" data-id="${t.id}">
        <span>${esc(t.text)}</span><small>${when(t.at)}</small></button></li>`).join('')}</ul>`
      : '<p class="hint">Your saved thoughts will appear here, newest first. They stay on this phone.</p>'}`;
  }
  function lifeView() {
    const todo = data.life.filter((x) => !x.done), done = data.life.filter((x) => x.done).sort((a, b) => (a.done < b.done ? 1 : -1));
    const rows = (list) => `<ul class="card list flush">${list.map((x) => `<li class="row wish ${x.done ? 'did' : ''}">
      <button class="box" data-act="lifeTick" data-id="${x.id}" aria-pressed="${!!x.done}" aria-label="Done: ${esc(x.text)}"><span class="tick">${icon.check}</span></button>
      <button class="what" data-act="noteEdit" data-list="life" data-id="${x.id}"><b>${esc(x.text)}</b>${x.done ? `<small>Done on ${fmt(x.done, { day: 'numeric', month: 'short', year: 'numeric' })}</small>` : ''}</button></li>`).join('')}</ul>`;
    return `<form class="adder" data-form="life">
        <input id="wish" name="text" maxlength="120" autocomplete="off" enterkeyhint="done" placeholder="See the northern lights" aria-label="Something you want to do in life">
        <button class="primary slim">Add</button></form>
      ${data.life.length ? '' : '<p class="hint">List the things you want to do in life, big or small. Tick each one off when you have done it.</p>'}
      ${todo.length ? `<h2 class="label">${plural(todo.length, 'thing')} to do</h2>${rows(todo)}` : ''}
      ${done.length ? `<h2 class="label">Done</h2>${rows(done)}` : ''}`;
  }
  const view = () => `<header><h1>Notes</h1></header>
    <div class="tabs two" role="group" aria-label="Notes">${[['thoughts', 'Thoughts'], ['life', 'Life list']].map(([id, name]) =>
      `<button data-act="noteMode" data-id="${id}" aria-pressed="${data.mode === id}">${name}</button>`).join('')}</div>
    ${data.mode === 'life' ? lifeView() : thoughtsView()}`;

  return {
    view,
    async load() { data = await store.load(); },
    erase() { data = store.blank(); save(); },
    actions: {
      noteMode(b) { data.mode = b.dataset.id; save(); redraw(); },
      noteEdit(b) {
        const list = b.dataset.list, item = data[list].find((x) => x.id === b.dataset.id), life = list === 'life';
        editing = { list, id: item.id };
        openSheet(`<form data-form="note" novalidate><h2 id="sheet-title">${life ? 'Edit life goal' : 'Edit thought'}</h2>
          <textarea class="long" name="text" rows="${life ? 3 : 9}" ${life ? 'maxlength="120"' : ''} aria-label="${life ? 'Life goal' : 'Thought'}">${esc(item.text)}</textarea>
          <p class="error" role="alert"></p>
          <button class="primary wide">Save changes</button>
          <button type="button" class="text danger" data-act="noteDelete" data-confirm="Tap again to delete">Delete</button>
          <button type="button" class="text" data-act="close">Cancel</button></form>`);
      },
      noteDelete(b) {
        if (!confirmed(b)) return;
        data[editing.list] = data[editing.list].filter((x) => x.id !== editing.id);
        save();
        sheet.close();
        redraw();
      },
      lifeTick(b) {
        const x = data.life.find((i) => i.id === b.dataset.id);
        x.done = x.done ? null : today();
        save();
        redraw();
      },
    },
    /** Keep a half-written thought, even if the app is closed. */
    typed(el) {
      if (el.id !== 'jot') return;
      data.draft = el.value;
      save();
    },
    /** Returns an error message, or '' when saved. */
    submit(kind, f) {
      const text = f.get('text').trim();
      if (kind === 'note') {
        if (!text) return 'Write something, or delete it instead.';
        data[editing.list].find((x) => x.id === editing.id).text = text;
        sheet.close();
      } else if (!text) {
        $(kind === 'life' ? '#wish' : '#jot').focus();
        return '';
      } else if (kind === 'life') data.life.push({ id: newId(), text, done: null });
      else {
        data.thoughts.unshift({ id: newId(), text, at: Date.now() });
        data.draft = '';
      }
      save();
      redraw();
      if (kind === 'life') $('#wish').focus(); // ready for the next one
      if (kind !== 'note') say('Saved');
      return '';
    },
  };
}
