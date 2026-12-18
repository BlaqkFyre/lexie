/* Lexie app: start screen (welcome, Continue, saved words, add new, open file),
 * reading view (Clean / Original / Side by side, saved-words menu), and the Back button.
 *
 * History: the start screen is the page with no hash; an open word is "#<id>" (e.g. #G5055).
 * Opening a word pushes a history step, so Back returns to the start screen while you use
 * the tab. A fresh load (refresh, or coming back later) always starts on the start screen,
 * with a Continue card for the last word you had open.
 */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const app = $('#app');
  const paste = $('#paste');
  const start = $('#pastePanel');
  const result = $('#result');
  const clean = $('#clean');
  const original = $('#original');
  const status = $('#status');
  const msg = $('#savedMsg');
  const Store = window.LexieStore && window.LexieStore.list ? window.LexieStore : null;

  let currentId = null;

  /* ---------- Version and What's new ---------- */
  const VERSION = 'v' + (new URL(document.currentScript.src).searchParams.get('v') || '?');
  // Newest first. Short, plain words: what changed for the reader.
  const CHANGES = [
    ['18/12/26', 'v38', 'When a new version of Lexie arrives while it’s open, a small “Lexie was updated · Reload” note appears; one reload is now enough.'],
    ['17/12/26', 'v37', 'The transliteration beside the short meaning and At a glance; word cards link to the word’s Blue Letter Bible entry; write a note straight from At a glance (✎ on each line).'],
    ['17/12/26', 'v36', 'The green tick sits on the headword row, after the Strong’s number; tap it for the details underneath.'],
    ['17/12/26', 'v34', 'This version line and list; ↑ Top in long entries; Copy all on the Original view; a small green tick instead of the “every word is shown” sentence.'],
    ['17/12/26', 'v33', 'At a glance adds a quick read when a meaning is titled only by grammar (“Passive”); “deponent” is explained, with a side-by-side card.'],
    ['17/12/26', 'v31', 'Tidier punctuation around verses and folds, better rows, and edition notes after “ibid.” and “Rec.”.'],
    ['16/12/26', 'v30', 'Codex verse references as wax pills; verse-only chips show their chapter.'],
    ['16/12/26', '', 'Themes (Parchment, Lamplight, Codex, High contrast) and the ⚙ Settings panel.']
  ];
  document.querySelectorAll('.app-version').forEach(e => { e.textContent = VERSION; });
  const changelog = $('#changelog');
  for (const [date, v, text] of CHANGES) {
    const li = document.createElement('li');
    li.append(Object.assign(document.createElement('b'), { textContent: date + (v ? ' · ' + v : '') }), ': ' + text);
    changelog.append(li);
  }

  /* ---------- Update notice: "Lexie was updated · Reload" ---------- */
  // It never reloads by itself, and asks first if a note or a paste would be lost.
  const updateNote = $('#updateNote');
  let updateDismissed = false;
  function showUpdate() { if (!updateDismissed) updateNote.hidden = false; }
  function unsavedTyping() {
    const notes = [...document.querySelectorAll('.note-input')].some(t => t.value !== (t.dataset.saved || ''));
    return notes || (!start.hidden && paste.value.trim() !== '');
  }
  $('#updateReload').addEventListener('click', () => {
    if (unsavedTyping() && !confirm('Reload now? What you’ve typed and not saved will be lost.')) return;
    location.reload();
  });
  $('#updateClose').addEventListener('click', () => { updateDismissed = true; updateNote.hidden = true; });

  /* ---------- ↑ Top: shown in an entry once you've scrolled down ---------- */
  const toTop = $('#toTop');
  const topCheck = () => { toTop.hidden = result.hidden || scrollY < 600; };
  addEventListener('scroll', topCheck, { passive: true });
  toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));

  /* ---------- Reading view ---------- */
  function render(raw, saved, saveError) {
    const entry = LexieParse.parseEntry(raw);
    const art = LexieRender.renderEntry(entry, saved ? {
      record: saved,
      notes: saved.notes,
      onNote: (key, text) => {
        try { const r = Store.setNote(saved.id, key, text); return r && r.notes; }
        catch (e) { alert('Couldn’t save the note: this device’s storage is full.'); return null; }
      },
      onPick: pick => {
        try { return Store.setPick(saved.id, pick); }
        catch (e) { alert('Couldn’t save your choice: this device’s storage is full.'); return null; }
      }
    } : null);
    clean.replaceChildren(art);
    original.replaceChildren(copyBar(raw));
    original.append(Object.assign(document.createElement('pre'), { className: 'original-text', textContent: raw }));

    const fid = LexieRender.checkFidelity(art, raw);
    const sameAsPaste = LexieParse.rebuild(entry) === raw;
    // All well: a small green tick on the headword row, after the Strong's number (hover or tap explains it).
    // A problem still shows in full above the entry.
    const ok = fid.ok && sameAsPaste;
    status.replaceChildren();
    status.className = 'status warn';
    if (!ok) {
      status.textContent = '⚠ Some of the pasted text may be missing or out of order. Check the Original view.';
      console.warn('Lexie fidelity check', { fid, sameAsPaste });
    }
    if (!saved && saveError) status.append((ok ? '' : ' ') + '(Couldn’t save: this device’s storage is full.)');
    status.hidden = !status.textContent;
    if (ok || saved) {
      const head = art.querySelector('.entry-title');
      const after = head && (head.querySelector(':scope > .badge') || head.querySelector(':scope > .lemma'));
      if (after) after.after(...statusTick(saved, !ok));
    }

    // The entry's "Source and copyright" sits at the bottom, beside About (the fidelity check above has already read it).
    const foot = $('#footSource');
    foot.replaceChildren();
    const source = art.querySelector(':scope > .source');
    if (source) foot.append(source);

    currentId = saved ? saved.id : null;
    if (saved) Store.setLast(saved.id);
    fillWordMenu();
    LexiePop.hide();
    start.hidden = true;
    result.hidden = false;
    document.title = (entry.lemma ? entry.lemma + ' · ' : '') + 'Lexie';
    window.scrollTo(0, 0);
    topCheck();
  }

  const TICK = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="9"/>' +
    '<path d="M5.6 10.4 L8.6 13.3 L14.6 6.8" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /** The status as a small green tick: hover or tap explains it (every word shown, saved on this device).
   *  Returns [tick, explanation]; the explanation opens on its own line under the headword row. */
  function statusTick(rec, savedOnly) {
    const parts = [];
    if (!savedOnly) parts.push('Every word of the paste is shown');
    if (rec) parts.push('Saved ' + LexieStore.shortDate(rec.updatedAt) + ' on this device');
    const text = parts.join(' · ');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'status-tick';
    b.setAttribute('data-ui', ''); // Lexie's own, not the paste
    b.title = text;
    b.setAttribute('aria-label', text);
    b.setAttribute('aria-expanded', 'false');
    b.innerHTML = TICK; // Lexie's own fixed SVG
    const why = document.createElement('p');
    why.className = 'status-why';
    why.setAttribute('data-ui', '');
    why.textContent = text;
    why.hidden = true;
    b.addEventListener('click', () => {
      why.hidden = !why.hidden;
      b.setAttribute('aria-expanded', String(!why.hidden));
    });
    return [b, why];
  }

  /** "Copy all" above the Original view: the whole paste, exactly as it was. */
  function copyBar(raw) {
    const bar = document.createElement('div');
    bar.className = 'original-bar';
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn small', textContent: 'Copy all' });
    b.title = 'Copy the whole original paste';
    const note = Object.assign(document.createElement('span'), { className: 'status ok' });
    note.setAttribute('role', 'status');
    b.addEventListener('click', async () => {
      let done = false;
      try { await navigator.clipboard.writeText(raw); done = true; } catch (e) {
        // Older browsers: select the text and copy it.
        const pre = original.querySelector('.original-text');
        const r = document.createRange();
        r.selectNodeContents(pre);
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
        try { done = document.execCommand('copy'); } catch (_) { done = false; }
        sel.removeAllRanges();
      }
      note.className = done ? 'status ok' : 'status warn';
      note.textContent = done ? '✓ Copied' : 'Couldn’t copy: select the text and copy it by hand.';
      clearTimeout(b._t);
      b._t = setTimeout(() => { note.textContent = ''; }, 2500);
    });
    bar.append(b, note);
    return bar;
  }

  /** Show pasted text: save it, then open it (with a history step). */
  function showPasted(raw) {
    if (!raw.trim()) { paste.focus(); return; }
    let saved = null, saveError = false;
    if (Store) { try { saved = Store.save(raw); } catch (e) { saveError = true; } }
    render(raw, saved, saveError);
    pushWord(saved && saved.id);
  }

  /** Open a saved word by id. push=false when the Back/Forward button brought us here. */
  function openSaved(id, push) {
    const e = Store && Store.get(id);
    if (!e) { showStart(false); return; }
    paste.value = '';
    render(e.raw, e, false);
    if (push) pushWord(id);
  }

  function pushWord(id) {
    const url = id ? '#' + encodeURIComponent(id) : '#entry';
    const prev = history.state || {};
    // fromStart: the step before this one is the start screen, so "Start" can simply go Back.
    const fromStart = prev.id ? !!prev.fromStart : true;
    if (location.hash === url) history.replaceState({ id, fromStart }, '', url);
    else history.pushState({ id, fromStart: prev.id ? false : true }, '', url);
  }

  /* ---------- Start screen ---------- */
  function showStart(push) {
    LexiePop.hide();
    $('#footSource').replaceChildren();
    result.hidden = true;
    topCheck();
    start.hidden = false;
    currentId = null;
    document.title = 'Lexie';
    renderStart();
    if (push && location.hash) history.pushState({}, '', location.pathname + location.search);
    window.scrollTo(0, 0);
  }

  const fmtDate = t => LexieStore.shortDate(t);

  const bare = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function matches(e, q) {
    if (!q.trim()) return true;
    const k = bare(q.trim());
    return [e.lemma || '', e.strongs || '', e.lemma ? LexieGreek.transliterate(e.lemma) : '', LexieMeaning.effective(e).text || '']
      .some(h => bare(h).includes(k));
  }

  function renderStart() {
    const all = Store ? Store.list() : [];
    $('#welcome').hidden = all.length > 0;
    $('#savedPanel').hidden = !Store || all.length === 0;
    $('#addTitle').textContent = all.length ? 'Add a new entry' : 'Paste your first entry';

    // Continue card: the last word you had open.
    const cont = $('#continueBtn');
    const last = Store && Store.last();
    cont.hidden = !last;
    if (last) {
      cont.querySelector('.continue-word').textContent = last.lemma || 'Untitled entry';
      const lm = LexieMeaning.effective(last);
      cont.querySelector('.continue-meaning').textContent = [last.strongs, lm.text].filter(Boolean).join(' · ');
      cont.onclick = () => openSaved(last.id, true);
    }

    // Saved words, newest first, each with its short meaning.
    const filter = $('#savedFilter');
    filter.hidden = all.length < 6;
    $('#savedEmpty').hidden = all.length > 0;
    const list = $('#savedList');
    list.replaceChildren();
    for (const e of all.filter(x => matches(x, filter.value))) {
      const li = document.createElement('li');
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'saved-open';
      const lemma = document.createElement('span');
      lemma.className = 'saved-lemma';
      lemma.textContent = e.lemma || 'Untitled entry';
      const meta = document.createElement('span');
      meta.className = 'saved-meta';
      meta.textContent = [e.lemma ? LexieGreek.transliterate(e.lemma) : '', e.strongs || '', 'saved ' + fmtDate(e.updatedAt)].filter(Boolean).join(' · ');
      open.append(lemma, meta);
      const em = LexieMeaning.effective(e);
      if (em.text) {
        const m = document.createElement('span');
        m.className = 'saved-meaning';
        m.textContent = em.text;
        // Say where it came from when it isn't plain Thayer: ☆ picked, ✎ your note, or STEP Bible.
        if (em.source && em.source !== 'thayer') {
          const src = document.createElement('small');
          src.className = 'saved-src';
          src.textContent = ' ' + LexieMeaning.LABELS[em.source];
          m.append(src);
        }
        open.append(m);
      }
      open.addEventListener('click', () => openSaved(e.id, true));
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'saved-del';
      del.textContent = '×';
      const name = (e.lemma || 'this entry') + (e.strongs ? ` (${e.strongs})` : '');
      del.setAttribute('aria-label', 'Remove ' + name);
      del.title = 'Remove from this device';
      del.addEventListener('click', () => {
        if (!confirm(`Remove ${name} from this device?\n\nExport first if you want to keep a copy.`)) return;
        Store.remove(e.id);
        renderStart();
      });
      li.append(open, del);
      list.append(li);
    }
  }

  /* ---------- Saved-words menu in the reading view ---------- */
  function fillWordMenu() {
    const menu = $('#wordMenu');
    const all = Store ? Store.list() : [];
    menu.hidden = all.length < 2;
    menu.replaceChildren(new Option('Saved words…', ''));
    for (const e of all) {
      const mt = LexieMeaning.effective(e).text;
      const label = [e.lemma || 'Untitled', mt ? '– ' + mt : ''].join(' ').slice(0, 70);
      const o = new Option(label, e.id);
      if (e.id === currentId) o.disabled = true;
      menu.append(o);
    }
    menu.value = '';
  }
  $('#wordMenu').addEventListener('change', ev => {
    const id = ev.target.value;
    if (id) openSaved(id, true);
  });

  /* ---------- Open from a file (button or drag-and-drop) ---------- */
  /** Did this text lose its Greek when it was saved (Notepad "ANSI")? */
  function lostGreek(text) {
    const greek = (text.match(/[Ͱ-Ͽἀ-῿]/g) || []).length;
    const broken = (text.match(/\?{2,}/g) || []).length + (text.match(/�/g) || []).length;
    return greek === 0 && broken > 0;
  }

  async function openFiles(files) {
    if (!files.length) return;
    if (dlg.open) dlg.close();
    const opened = [], problems = [];
    let imported = null;
    for (const f of [...files].slice(0, 50)) {
      try {
        if (f.size > 20e6) { problems.push(`${f.name}: too big`); continue; }
        const text = await f.text();
        if (/\.json$/i.test(f.name) || /^\s*\{/.test(text)) {
          if (!Store) throw new Error('saving isn’t available here');
          const r = Store.importJSON(text);
          imported = imported || { added: 0, updated: 0, skipped: 0 };
          for (const k in r) imported[k] += r[k];
          continue;
        }
        if (!text.trim()) { problems.push(`${f.name}: empty`); continue; }
        if (lostGreek(text)) {
          problems.push(`${f.name}: the Greek letters were lost when it was saved (they show as “?”). Copy the entry again and, in Notepad, use Save As → Encoding: UTF-8.`);
          continue;
        }
        const saved = Store ? Store.save(text) : null;
        opened.push({ text, saved, name: f.name });
      } catch (e) {
        problems.push(`${f.name}: ${e.name === 'QuotaExceededError' ? 'this device’s storage is full' : e.message}`);
      }
    }
    const lines = [];
    if (imported) lines.push(`Imported: ${imported.added} new, ${imported.updated} updated` + (imported.skipped ? `, ${imported.skipped} skipped.` : '.'));
    if (opened.length > 1) lines.push(`Saved ${opened.length} entries: ${opened.map(o => (o.saved && o.saved.lemma) || o.name).join(', ')}.`);
    lines.push(...problems);
    msg.className = problems.length ? 'status warn' : 'status ok';
    msg.textContent = lines.join(' ');
    if (opened.length === 1 && !problems.length && !imported) {
      const o = opened[0];
      render(o.text, o.saved, false);
      pushWord(o.saved && o.saved.id);
    } else {
      showStart(false);
      msg.className = problems.length ? 'status warn' : 'status ok';
      msg.textContent = lines.join(' ');
    }
  }

  $('#openBtn').addEventListener('click', () => $('#openFile').click());
  $('#openFile').addEventListener('change', ev => { const fs = [...ev.target.files]; ev.target.value = ''; openFiles(fs); });

  // Drag-and-drop anywhere on the page.
  const dropHint = $('#dropHint');
  let dragDepth = 0;
  const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  addEventListener('dragenter', e => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth++; dropHint.hidden = false; });
  addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
  addEventListener('dragleave', e => { if (!hasFiles(e)) return; if (--dragDepth <= 0) { dragDepth = 0; dropHint.hidden = true; } });
  addEventListener('drop', e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    dropHint.hidden = true;
    openFiles(e.dataTransfer.files);
  });

  /* ---------- Export ---------- */
  $('#exportBtn').addEventListener('click', () => {
    if (!Store) return;
    const n = Store.list().length;
    if (!n) { $('#settingsMsg').className = 'status'; $('#settingsMsg').textContent = 'Nothing saved yet.'; return; }
    const blob = new Blob([Store.exportJSON()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `lexie-saved-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    const out = $('#settingsMsg');
    out.className = 'status ok';
    out.textContent = `Exported ${n} saved word${n === 1 ? '' : 's'}. On another device, use Import (or Open file) to bring them in.`;
  });

  /* ---------- Theme menu (◐) ---------- */
  const P = window.LexiePrefs;
  const SWATCH = { auto: 'linear-gradient(135deg, #f6f1e4 50%, #1b1916 50%)', parchment: '#f6f1e4', lamplight: '#1b1916',
    codex: '#ecdcb8', contrast: 'linear-gradient(135deg, #fff 50%, #000 50%)' };
  const THEME_NOTE = { auto: 'Parchment by day, Lamplight in dark mode', codex: 'Parchment and ink' };
  const themeBtn = $('#themeBtn'), themeMenu = $('#themeMenu');
  function fillThemeMenu() {
    const now = P.get().theme;
    themeMenu.replaceChildren();
    for (const t of P.CHOICES.theme) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'menuitemradio');
      b.setAttribute('aria-checked', String(t === now));
      const sw = document.createElement('span');
      sw.className = 'swatch';
      sw.style.background = SWATCH[t];
      const name = document.createElement('span');
      name.textContent = P.LABELS.theme[t];
      if (THEME_NOTE[t]) { const n = document.createElement('small'); n.textContent = THEME_NOTE[t]; name.append(n); }
      b.append(sw, name);
      if (t === now) { const k = document.createElement('span'); k.className = 'tick'; k.textContent = '✓'; b.append(k); }
      b.addEventListener('click', () => { P.set('theme', t); closeThemeMenu(); themeBtn.focus(); });
      themeMenu.append(b);
    }
  }
  function closeThemeMenu() { themeMenu.hidden = true; themeBtn.setAttribute('aria-expanded', 'false'); }
  themeBtn.addEventListener('click', () => {
    if (!themeMenu.hidden) { closeThemeMenu(); return; }
    fillThemeMenu();
    themeMenu.hidden = false;
    themeBtn.setAttribute('aria-expanded', 'true');
    const on = themeMenu.querySelector('[aria-checked="true"]');
    if (on) on.focus();
  });
  document.addEventListener('click', e => { if (!themeMenu.hidden && !e.composedPath().some(n => n === themeMenu || n === themeBtn)) closeThemeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !themeMenu.hidden) { closeThemeMenu(); themeBtn.focus(); } });

  /* ---------- Settings (⚙) ---------- */
  const dlg = $('#settings');
  const SAMPLE = 'τελέω, ἐτελέσθη · to bring to a close';
  /** One row of choices: a label and a set of buttons, the current one pressed. */
  function choiceRow(label, options, current, onPick, note) {
    const row = document.createElement('div');
    row.className = 'set-row';
    const lab = document.createElement('span');
    lab.textContent = label;
    const seg = document.createElement('span');
    seg.className = 'seg';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', label);
    for (const [value, text] of options) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.className = value === current ? 'on' : '';
      b.setAttribute('aria-pressed', String(value === current));
      b.addEventListener('click', () => { onPick(value); fillSettings(); });
      seg.append(b);
    }
    row.append(lab, seg);
    if (note) { const n = document.createElement('p'); n.className = 'set-sample'; n.textContent = note; row.append(n); }
    return row;
  }
  const opts = key => P.CHOICES[key].map(v => [v, P.LABELS[key][v]]);
  function fillSettings() {
    const p = P.get();
    $('#setLook').replaceChildren(
      choiceRow('Theme', opts('theme'), p.theme, v => P.set('theme', v)),
      choiceRow('Font', opts('font'), p.font, v => P.set('font', v), SAMPLE),
      choiceRow('Text size', opts('size'), p.size, v => P.set('size', v)));
    $('#setReading').replaceChildren(
      choiceRow('Pronunciation', opts('say'), p.say, v => { P.set('say', v); redraw(); }),
      choiceRow('Bible for verse cards', Object.keys(LexieVerses.BIBLES).map(b => [b, LexieVerses.BIBLES[b].label]),
        LexieVerses.preferred(), v => LexieVerses.setPreferred(v)),
      choiceRow('Forms table on phones', opts('forms'), p.forms, v => P.set('forms', v)));
  }
  /** Redraw the open entry after a choice that changes what it shows (pronunciation). */
  function redraw() { if (currentId && Store) { const y = scrollY; openSaved(currentId, false); scrollTo(0, y); } }
  $('#settingsBtn').addEventListener('click', () => {
    closeThemeMenu();
    LexiePop.hide();
    fillSettings();
    $('#settingsMsg').textContent = '';
    dlg.showModal();
  });
  $('#settingsClose').addEventListener('click', () => dlg.close());
  // "What's new" in Settings: close Settings and open About at the version list.
  $('#whatsNewBtn').addEventListener('click', () => {
    dlg.close();
    $('#about').open = true;
    $('#whatsNew').scrollIntoView({ block: 'start' });
  });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); // a tap on the dimmed backdrop
  $('#importBtn').addEventListener('click', () => $('#openFile').click());

  /* ---------- Buttons, keys, history ---------- */
  $('#showBtn').addEventListener('click', () => showPasted(paste.value));
  paste.addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) showPasted(paste.value);
  });
  // The Lexie logo and name in the top bar go home too.
  $('#homeLink').addEventListener('click', e => {
    e.preventDefault();
    if (!result.hidden) $('#newBtn').click();
    else window.scrollTo(0, 0);
  });
  $('#newBtn').addEventListener('click', () => {
    // Back to the start screen: use the browser's own Back if we came from there.
    if (history.state && history.state.fromStart) history.back();
    else showStart(true);
  });
  $('#savedFilter').addEventListener('input', renderStart);
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
    app.dataset.view = b.dataset.view;
    document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  }));
  document.querySelector('.tabs button[data-view="clean"]').setAttribute('aria-selected', 'true');

  // "Open τελέω →" in a word card.
  document.addEventListener('lexie-open', ev => { if (ev.detail && ev.detail.id) openSaved(ev.detail.id, true); });

  // STEP Bible's short glosses fill in Default meanings Lexie couldn't read from Thayer.
  LexieForms.load().then(() => { if (!start.hidden) renderStart(); }).catch(() => {});

  addEventListener('popstate', ev => {
    const id = ev.state && ev.state.id;
    if (id) openSaved(id, false);
    else showStart(false);
  });

  // A fresh load always begins on the start screen (with Continue), and clears any old hash.
  if (location.hash) history.replaceState({}, '', location.pathname + location.search);
  showStart(false);

  /* ---------- Installable app ---------- */
  // The offline helper (sw.js) only runs on https or this PC's own test server.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
    const sw = navigator.serviceWorker;
    // Ask the helper its version; if it's newer than this page, offer a reload.
    const vnum = v => parseInt(String(v).replace(/\D/g, ''), 10) || 0;
    sw.addEventListener('message', e => {
      const v = e.data && e.data.version;
      if (v && vnum(v) > vnum(VERSION)) showUpdate();
    });
    sw.startMessages();
    sw.addEventListener('controllerchange', () => { if (sw.controller) sw.controller.postMessage('version'); });
    if (sw.controller) sw.controller.postMessage('version');   // e.g. a newer helper took over before this page loaded its scripts
    sw.register('sw.js').then(reg => {
      // Phones keep the app open for days: look for a new version when it comes back on screen.
      let checked = Date.now();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible' || Date.now() - checked < 10 * 60 * 1000) return;
        checked = Date.now();
        reg.update().catch(() => {});
      });
    }).catch(e => console.warn('Lexie offline helper not installed', e));
  }
  // Browsers that support it (Chrome, Edge, Android) let us offer our own Install button.
  const installBtn = $('#installBtn');
  let installPrompt = null;
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installPrompt = e;
    installBtn.hidden = false;
    $('#installHint').hidden = true;
  });
  installBtn.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    installBtn.hidden = true;
  });
  addEventListener('appinstalled', () => { installBtn.hidden = true; $('#installHint').textContent = 'Lexie is installed on this device.'; $('#installHint').hidden = false; });
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('#installHint').textContent = 'You’re using the installed Lexie app.';

  // Local testing only: samples/ is gitignored, so the live site doesn't even look for it.
  const sampleBtn = $('#sampleBtn');
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) fetch('samples/G5055.txt', { cache: 'no-store' })
    .then(r => (r.ok ? r.text() : null))
    .then(t => {
      if (!t) return;
      sampleBtn.hidden = false;
      sampleBtn.addEventListener('click', () => { paste.value = t; showPasted(t); });
    })
    .catch(() => {});
})();
