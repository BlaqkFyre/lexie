/* Lexie app: start screen (welcome, Continue, saved words, add new, open file),
 * reading view (Clean / Original / Side by side, saved-words menu), and the Back button.
 *
 * History: the start screen is the page with no hash; an open word is "#<id>" (e.g. #G5055);
 * the Library is "#library".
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
  const L = window.LexieLibrary;
  const libSec = $('#library');

  let currentId = null;

  /* ---------- Version and What's new ---------- */
  const VERSION = 'v' + (new URL(document.currentScript.src).searchParams.get('v') || '?');
  // Newest first. Short, plain words: what changed for the reader.
  const CHANGES = [
    ['22/12/26', 'v78', 'The short meaning now uses the definition at the top of an entry when there is one (ἔλεος: “mercy”, ζωή: “life”), and it’s larger in At a glance. Your own note or ☆ pick still comes first.'],
    ['22/12/26', 'v75', 'More entries read properly (ἔλεος, δόξα, λόγος, λέγω, δύναμις and others): “from Homer down” is always an In use row, a second paragraph gets its own dictionary form, whole sentences are no longer squeezed into the Type column, and words without numbered meanings show their definition.'],
    ['22/12/26', 'v72', 'Forms and origin reads noun entries better: “(from ζάω, ζῶ)” is a Comes from row, case forms, Hebrew and the article get their own rows, and the short definition at the end is labelled Meaning. Titles no longer stop inside a verse number, and “metaphorically” or “universally” alone gets a quick read.'],
    ['22/12/26', 'v69', 'Adding a word: Ctrl+V now works anywhere on the Add sheet and the start screen, without clicking in the box first. When the browser hasn’t allowed the Paste button to read the clipboard, Lexie says what to do.'],
    ['22/12/26', 'v67', 'The word comes first: At a glance now opens with the Greek word and its most used English word, large, then how to say it. One row under it has the Strong’s number (to Blue Letter Bible), the tick, a count icon (how often it’s used, its other English words and the verse count) and ⚑, with your tags below. The Start button is gone; the Lexie logo takes you home.'],
    ['22/12/26', 'v65', 'On phones, the Fleuron section headings (Parchment and both leathers) stay on one line and centred.'],
    ['20/12/26', 'v64', 'Scroll down an entry and the top bar shows the word you’re reading, its transliteration and its Strong’s number (to Blue Letter Bible), with a menu to switch words. In By meaning, each meaning’s row is lightly highlighted.'],
    ['20/12/26', 'v62', 'By meaning: a space after each meaning’s verses, and each meaning and sub-meaning folds (tap its heading row; its name still jumps to it).'],
    ['20/12/26', 'v61', 'By meaning lists each meaning’s verses like By book: book name, then its verses, in the Bible’s order; sub-meaning headings are lightly underlined.'],
    ['20/12/26', 'v60', 'Verses in this entry: two columns on a PC, By book and By meaning (each meaning’s Bible verses under its summary, with a link to it); a By book | By meaning switch on phones. Apocrypha references (no link or card) are plain, quieter text.'],
    ['20/12/26', 'v58', 'Related words sit inside At a glance, right under the “Now” short meaning.'],
    ['20/12/26', 'v57', 'Related words moved under At a glance (or where At a glance would be, for an entry with one meaning).'],
    ['19/12/26', 'v56', 'On a PC, Blue Letter Bible entry links open in a window beside Lexie, at Thayer’s section. “+ Add” on a word not saved yet (word cards, Related words) opens it there and then a sheet to paste it into Lexie, with a check that it’s the right word. Paste buttons read what you copied.'],
    ['19/12/26', 'v55', 'Related words: a short line under the headword names the words an entry comes from or compares (Show ▸ lists each with its meaning). Export the words under a tag as a study set to share (Library). A reminder to export a copy when your words are only on this device.'],
    ['19/12/26', 'v54', 'Entries whose meanings are lettered a., b. (like κηρύσσω) now show At a glance and Meanings; tidier Forms and origin; the page ends with one quiet line (Source and copyright · About); on a PC, a Sections bookmark above ↑ Top jumps to any part of the entry.'],
    ['19/12/26', 'v50', 'New themes: Paper, Parchment (was Codex), Scroll, Leather binding, Green leather, Book cloth, Clean and Modern, each with its own texture and section headings; a Background switch; the ⚙ quick panel replaces the old Settings and ◐ menu.'],
    ['19/12/26', 'v47', 'Forms and origin: rows named Septuagint, Vulgate, Old and New Testament, In use, with carry-on rows kept together; no more lone “and” rows. Word cards for dictionary forms (τελέω) show the meaning. New grammar cards: imperfect and infinitive.'],
    ['19/12/26', 'v44', 'Link devices: keep your saved words, notes and tags the same on your phone and PC (⚙ Settings → Link devices, with a QR code to scan).'],
    ['18/12/26', 'v40', 'Tags and the Library: tag your words (with suggested topics), filter and sort them on Home and in the new Library page, ⚑ mark an entry that reads wrongly. Saved words show a small tick instead of the date.'],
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
  const barWord = $('#barWord'), barEl = document.querySelector('header.bar');
  // Phones: tap the word for its transliteration and Strong's number (a small card under the bar); tap elsewhere to close.
  barWord.querySelector('.bar-lemma').addEventListener('click', () => {
    const on = barWord.classList.toggle('peek');
    barWord.querySelector('.bar-lemma').setAttribute('aria-expanded', String(on));
  });
  document.addEventListener('click', e => { if (barWord.classList.contains('peek') && !barWord.contains(e.target)) barWord.classList.remove('peek'); });
  const topCheck = () => {
    // The word you're reading sits in the top bar once its headword has scrolled away under the bar.
    const title = !result.hidden && clean.querySelector('.entry-title');
    const on = !!title && title.getBoundingClientRect().bottom < barEl.offsetHeight;
    if (barWord.hidden === on) { barWord.hidden = !on; document.documentElement.classList.toggle('bar-on', on); if (!on) barWord.classList.remove('peek'); }
    toTop.hidden = (result.hidden && libSec.hidden) || scrollY < 600;
    const secBtn = document.getElementById('sectionsBtn');
    if (secBtn) { secBtn.hidden = result.hidden; if (result.hidden) closeSections(); }
  };
  addEventListener('scroll', topCheck, { passive: true });
  toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));

  /* ---------- The page's last line and its sheets (step 19) ---------- */
  function setFootSource(source) {
    const box = $('#footSource');
    box.replaceChildren();
    if (source) { source.open = true; box.append(source); }
    $('#footSourceBtn').hidden = $('#footSep').hidden = !source;
  }
  function openSheet(d) { LexiePop.hide(); closeSections(); if (!d.open) d.showModal(); }
  for (const d of document.querySelectorAll('dialog.sheet')) {
    d.querySelector('.sheet-close').addEventListener('click', () => d.close());
    d.addEventListener('click', e => { if (e.target === d) d.close(); }); // a tap on the dimmed backdrop
  }
  $('#footSourceBtn').addEventListener('click', () => openSheet($('#sourceDlg')));
  $('#footAboutBtn').addEventListener('click', () => openSheet($('#aboutDlg')));

  /* ---------- Sections (PC): a bookmark above ↑ Top that jumps to any part of the entry ---------- */
  const secBtn = $('#sectionsBtn'), secMenu = $('#sectionsMenu');
  function closeSections() {
    if (!secMenu || secMenu.hidden) return;
    secMenu.hidden = true;
    secBtn.setAttribute('aria-expanded', 'false');
  }
  /** Every section of the open entry, with each meaning under Meanings. */
  function sectionItems() {
    const items = [];
    for (const c of clean.querySelectorAll('.entry > .card')) {
      const name = c.querySelector(':scope > .sec-head .sec-name');
      if (!name) continue;
      items.push({ label: name.firstChild ? name.firstChild.textContent.trim() : name.textContent.trim(), el: c });
      if (!c.classList.contains('senses')) continue;
      for (const s of c.querySelectorAll(':scope > .sense')) {
        const sum = s.querySelector(':scope > summary');
        const m = sum && sum.querySelector('.marker'), g = sum && sum.querySelector('.gloss');
        items.push({ sub: true, mark: m ? m.textContent.trim() : '', label: g ? g.textContent.replace(/\s+/g, ' ').trim() : '', el: s });
      }
    }
    if (!$('#footSourceBtn').hidden) items.push({ label: 'Source and copyright', sheet: $('#sourceDlg') });
    return items;
  }
  function jumpTo(el) {
    // Open the section (and any folded meaning around it) first.
    for (let d = el; d; d = d.parentElement && d.parentElement.closest('details')) if (d.tagName === 'DETAILS') d.open = true;
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
  secBtn.addEventListener('click', () => {
    if (!secMenu.hidden) { closeSections(); return; }
    secMenu.replaceChildren();
    for (const it of sectionItems()) {
      const b = ui('button', it.sub ? 'sub' : '');
      b.setAttribute('role', 'menuitem');
      if (it.mark) b.append(ui('span', 'sec-mark', it.mark));
      b.append(it.label);
      b.title = (it.mark ? it.mark + ' ' : '') + it.label;
      b.addEventListener('click', () => { closeSections(); if (it.sheet) openSheet(it.sheet); else jumpTo(it.el); });
      secMenu.append(b);
    }
    secMenu.hidden = false;
    secBtn.setAttribute('aria-expanded', 'true');
    const first = secMenu.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  });
  document.addEventListener('click', e => { if (!secMenu.hidden && !e.composedPath().some(n => n === secMenu || n === secBtn)) closeSections(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !secMenu.hidden) { closeSections(); secBtn.focus(); } });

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
    // All well: a small green tick after the Strong's number (hover or tap explains it).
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
    const head = art.querySelector('.entry-title');
    // The row under the word: G-number, tick, how often it's used, ⚑ last; your tags on the line below it (Luke, 22 Dec 2026).
    const row = head && head.querySelector(':scope > .entry-facts');
    if ((ok || saved) && row) {
      const [tick, why] = statusTick(saved, !ok), badge = row.querySelector(':scope > .badge');
      if (badge) badge.after(tick); else row.prepend(tick);
      row.after(why);
    }
    // Related words: inside At a glance, under the “Now” line (Luke, 20 Dec 2026); see LexieRender.placeRelated.
    // Lexie's own, added after the fidelity check; filled in once the word list loads.
    if (entry.lemma) LexieRender.placeRelated(art, relatedLine(raw, entry));
    if (saved && head) {
      // Remember it was opened (for "Recently opened"), and whether every word was shown (the tick on Home).
      try { Store.markOpened(saved.id, ok); } catch (_) {}
      if (row) row.append(flagButton(saved.id));
      head.append(entryTags(saved.id));
    }

    // The entry's "Source and copyright" sits at the bottom, beside About (the fidelity check above has already read it).
    // The entry's "Source and copyright" moves into its sheet (opened from the page's last line; the fidelity check has already read it).
    const source = art.querySelector(':scope > .source');
    setFootSource(source);

    // The top bar's word (shown once the headword scrolls away): the word, its transliteration, its Strong's number → BLB.
    const bLemma = barWord.querySelector('.bar-lemma');
    bLemma.textContent = entry.lemma || '';
    bLemma.title = [entry.lemma ? LexieGreek.info(entry.lemma).translit : '', entry.strongs || ''].filter(Boolean).join(' · ');
    barWord.classList.remove('peek');
    bLemma.setAttribute('aria-expanded', 'false');
    barWord.querySelector('.bar-translit').textContent = entry.lemma ? LexieGreek.info(entry.lemma).translit : '';
    const sLink = barWord.querySelector('.bar-strongs');
    const sUrl = entry.strongs ? LexieRender.blbLexiconUrl(entry.strongs) : null;
    sLink.textContent = entry.strongs || '';
    sLink.hidden = !entry.strongs;
    if (sUrl) { sLink.href = sUrl; sLink.title = 'Open ' + (entry.lemma || 'this word') + ' (' + entry.strongs + ') on Blue Letter Bible'; }
    else { sLink.removeAttribute('href'); sLink.title = ''; }
    currentId = saved ? saved.id : null;
    if (saved) Store.setLast(saved.id);
    fillWordMenu();
    LexiePop.hide();
    start.hidden = true;
    libSec.hidden = true;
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
    if (rec) parts.push('Saved ' + LexieStore.shortDate(rec.savedAt) + ' on this device');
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

  /* ---------- Related words (step 14b): one short line under the headword; Show ▸ opens the full list ---------- */
  function relatedLine(raw, entry) {
    const box = ui('div', 'related');
    box.setAttribute('data-ui', '');
    box.hidden = true;
    if (!window.LexieFamily) return box;
    LexieFamily.forEntry({ raw, strongs: entry.strongs }, Store ? Store.list() : []).then(items => {
      if (!items.length || !box.isConnected) return;
      const line = ui('p', 'related-line');
      line.append(ui('span', 'related-label', 'Related'), ' ');
      items.forEach((r, i) => {
        if (i) line.append(ui('span', 'related-sep', ' · '));
        if (r.how === 'from') line.append(ui('span', 'related-from', 'from'), ' ');
        line.append(greekPill(r.word));
        if (r.saved) {
          const s = ui('span', 'related-saved', '✓');
          s.title = 'Saved in Lexie';
          line.append(s);
        }
      });
      const list = relatedList(items);
      list.hidden = true;
      const t = ui('button', 'related-toggle', 'Show ▸');
      t.setAttribute('aria-expanded', 'false');
      t.title = 'Show each related word with its meaning';
      t.addEventListener('click', () => {
        list.hidden = !list.hidden;
        t.textContent = list.hidden ? 'Show ▸' : 'Hide ▾';
        t.setAttribute('aria-expanded', String(!list.hidden));
      });
      line.append(' ', t);
      box.append(line, list);
      box.hidden = false;
    }).catch(() => {});
    return box;
  }
  /** A Greek word that opens its word card (meaning, Open →, Blue Letter Bible). */
  function greekPill(word) {
    const b = ui('button', 'gk', word);
    b.dataset.pop = 'greek';
    return b;
  }
  /** The full list: each word with its transliteration, how it's related, its meaning, and Open → or BLB ↗. */
  function relatedList(items) {
    const ul = ui('ul', 'related-list');
    for (const r of items) {
      const li = ui('li');
      const w = ui('span', 'related-word');
      w.append(greekPill(r.word), ui('span', 'related-tr', translit(r.lemma || r.word)));
      const m = ui('span', 'related-mean');
      m.append(ui('span', 'related-how', LexieFamily.HOW[r.how] || r.how), ' ');
      const mine = r.saved ? LexieMeaning.effective(r.saved).text : '';
      m.append(mine || r.gloss || '');
      m.append(ui('small', 'related-src', mine ? ' · your meaning' : ' · STEP'));
      const act = ui('span', 'related-act');
      if (r.saved) {
        const b = ui('button', 'link-btn', 'Open →');
        b.title = 'Open ' + (r.saved.lemma || r.word);
        b.addEventListener('click', () => openSaved(r.saved.id, true));
        act.append(b);
      } else if (/^G\d+$/.test(r.strongs || '')) {
        // Not saved yet: open BLB's entry (a side window on a PC) and get the Add sheet ready.
        const b = ui('button', 'link-btn', '+ Add');
        b.title = `Add ${r.lemma} (${r.strongs}): opens it on Blue Letter Bible to copy Thayer's section`;
        b.addEventListener('click', () => startAdd({ strongs: r.strongs, lemma: r.lemma }));
        act.append(b);
      }
      li.append(w, m, act);
      ul.append(li);
    }
    return ul;
  }

  /* ---------- Add a word from Blue Letter Bible (step 21) ----------
   * "+ Add" opens the word's BLB entry (a side window on a PC, a tab on phones). When that window closes, or you come
   * back to Lexie, the Add sheet opens for that word: paste Thayer's section, then Show. ✕ forgets the word. */
  const addDlg = $('#addDlg'), addBox = $('#addPaste'), addMsg = $('#addMsg');
  let adding = null; // { strongs, lemma, away, confirmOther }
  function startAdd(w) {
    if (!w || !w.strongs) return;
    LexiePop.hide();
    adding = { strongs: w.strongs, lemma: w.lemma || null, away: false, confirmOther: false };
    addBox.value = '';
    setAddMsg('');
    openBlbFor(adding);
  }
  function openBlbFor(a) {
    const url = LexieBlb.entryUrl(a.strongs);
    if (!url) return;
    a.away = false;
    const inWindow = LexieBlb.open(url, { onClosed: () => { if (adding === a) showAddSheet(); } });
    if (!inWindow) window.open(url, '_blank', 'noopener');
  }
  function addName(a) { return (a.lemma ? a.lemma + ' · ' : '') + a.strongs; }
  function showAddSheet() {
    if (!adding || addDlg.open) return;
    $('#addDlgTitle').textContent = 'Add ' + addName(adding);
    openSheet(addDlg);
    setTimeout(() => addBox.focus({ preventScroll: true }), 0);
  }
  function setAddMsg(text, cls, actions) {
    addMsg.className = 'status' + (cls ? ' ' + cls : '');
    addMsg.replaceChildren();
    if (text) addMsg.append(text);
    for (const [label, fn, primary] of actions || []) {
      const b = ui('button', 'btn small' + (primary ? ' primary' : ''), label);
      b.addEventListener('click', fn);
      addMsg.append(' ', b);
    }
  }
  // Leaving Lexie (for BLB's window or tab) and coming back opens the sheet.
  addEventListener('blur', () => { if (adding) adding.away = true; });
  document.addEventListener('visibilitychange', () => {
    if (!adding) return;
    if (document.hidden) adding.away = true;
    else if (adding.away) showAddSheet();
  });
  addEventListener('focus', () => { if (adding && adding.away) showAddSheet(); });
  addDlg.addEventListener('close', () => { adding = null; addBox.value = ''; setAddMsg(''); });
  document.addEventListener('lexie-add', ev => startAdd(ev.detail));

  /** Read the clipboard into a box, only on a tap. The browser decides: it may ask first (a small bubble by the address
   *  bar, easy to miss), or be set to block it. Each case says what to do, and Ctrl+V works without clicking the box. */
  const byHand = matchMedia('(pointer: fine)').matches ? 'Press Ctrl+V now: it goes straight in.' : 'Hold the box, then tap Paste.';
  async function pasteInto(box, say) {
    let state = '';
    try { state = (await navigator.permissions.query({ name: 'clipboard-read' })).state; } catch (_) {} // not in every browser
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) throw new Error('no clipboard');
      if (state === 'prompt') say('Your browser is asking to share the clipboard, near the top of the window. Choose Allow.');
      const text = await navigator.clipboard.readText();
      if (!text.trim()) { say('The clipboard is empty. Copy Thayer’s section on Blue Letter Bible first.', 'warn'); return false; }
      box.value = text;
      box.dispatchEvent(new Event('input'));
      say('');
      return true;
    } catch (_) {
      say(state === 'denied'
        ? `Your browser is blocking this button. ${byHand} To unblock it, click the icon to the left of the address, then allow Clipboard.`
        : `Your browser didn’t share the clipboard. ${byHand}`, 'warn');
      box.focus();
      return false;
    }
  }
  const sayHome = (text, cls) => { msg.className = 'status' + (cls ? ' ' + cls : ''); msg.textContent = text; };
  // Ctrl+V anywhere on the Add sheet, or on the start screen, goes into its paste box (no need to click in it first).
  document.addEventListener('paste', ev => {
    if (ev.target.closest && ev.target.closest('input, textarea, select, [contenteditable]')) return;
    const box = addDlg.open ? addBox : !start.hidden && !document.querySelector('dialog[open]') ? paste : null;
    const text = box && ev.clipboardData ? ev.clipboardData.getData('text/plain') : '';
    if (!text.trim()) return;
    ev.preventDefault();
    box.value = text;
    box.dispatchEvent(new Event('input'));
    (box === addBox ? setAddMsg : sayHome)('');
    (box === addBox ? $('#addShowBtn') : $('#showBtn')).focus();
  });
  $('#addPasteBtn').addEventListener('click', () => pasteInto(addBox, setAddMsg));
  addBox.addEventListener('input', () => { if (adding) adding.confirmOther = false; setAddMsg(''); });
  paste.addEventListener('input', () => { if (msg.classList.contains('warn')) sayHome(''); });
  // Home's "Add a new entry" box has a Paste button too.
  $('#homePasteBtn').addEventListener('click', () => pasteInto(paste, sayHome));
  $('#addBlbBtn').addEventListener('click', () => { if (adding) openBlbFor(adding); });
  $('#addShowBtn').addEventListener('click', () => {
    const raw = addBox.value;
    if (!adding) return;
    if (!raw.trim()) { setAddMsg('Paste Thayer’s section first.', 'warn'); addBox.focus(); return; }
    const c = LexieBlb.checkStrongs(raw, adding.strongs);
    if (c.state === 'other' && !adding.confirmOther) {
      const named = (lemma, num) => (lemma ? `${lemma} (${num})` : num);
      setAddMsg(`This is ${named(c.lemma, c.got)}, not ${named(adding.lemma, adding.strongs)}.`, 'warn', [
        ['Add it anyway', () => { adding.confirmOther = true; $('#addShowBtn').click(); }, true],
        ['Paste again', () => { addBox.value = ''; setAddMsg(''); addBox.focus(); }]
      ]);
      return;
    }
    addDlg.close();
    showPasted(raw);
  });

  /* ---------- Tags, ⚑ and the sliding tag row ---------- */
  const ui = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (tag === 'button') e.type = 'button';
    return e;
  };
  const storageFull = () => alert('Couldn’t save: this device’s storage is full.');

  /** ⚑ Reads wrongly: mark an entry Lexie read wrongly, to add to samples/ later. Saved on this device only. */
  function flagButton(id) {
    const b = ui('button', 'flag-btn', '⚑');
    b.setAttribute('data-ui', '');
    const show = on => {
      b.setAttribute('aria-pressed', String(on));
      b.title = on ? 'Marked: Lexie reads this entry wrongly (tap to clear). Flagged words are listed in the Library.'
        : 'Mark: Lexie reads this entry wrongly (listed in the Library, to fix later)';
      b.setAttribute('aria-label', b.title);
    };
    const e = Store.get(id);
    show(!!(e && e.flag));
    b.addEventListener('click', () => {
      const now = Store.get(id);
      if (!now) return;
      try { show(!!Store.setFlag(id, !now.flag).flag); } catch (_) { storageFull(); }
    });
    return b;
  }

  /** Your tags under the headword: pills with ×, and + Tag. */
  function entryTags(id) {
    const wrap = ui('div', 'entry-tags');
    wrap.setAttribute('data-ui', '');
    wrap.append(tagRow(id, () => wrap.replaceWith(entryTags(id))));
    return wrap;
  }

  /** A word's tag pills (× takes one off) and "+ Tag", which opens the tag box under the row. */
  function tagRow(id, changed) {
    const row = ui('div', 'tags');
    const e = Store.get(id);
    for (const t of (e && e.tags) || []) {
      const pill = ui('span', 'tagpill', t);
      const x = ui('button', '', '×');
      x.title = 'Remove the tag ' + t;
      x.setAttribute('aria-label', x.title);
      x.addEventListener('click', ev => {
        ev.stopPropagation();
        try { Store.removeTag(id, t); } catch (_) { storageFull(); }
        changed();
      });
      pill.append(x);
      row.append(pill);
    }
    const add = ui('button', 'addtag', '+ Tag');
    add.setAttribute('aria-expanded', 'false');
    add.addEventListener('click', ev => {
      ev.stopPropagation();
      const open = row.nextElementSibling && row.nextElementSibling.classList.contains('tagbox') ? row.nextElementSibling : null;
      if (open) { open.remove(); add.setAttribute('aria-expanded', 'false'); return; }
      add.setAttribute('aria-expanded', 'true');
      row.after(tagBox(id, added => { if (added) changed(); else { const b = row.nextElementSibling; if (b && b.classList.contains('tagbox')) b.remove(); add.setAttribute('aria-expanded', 'false'); add.focus(); } }));
    });
    row.append(add);
    return row;
  }

  /** The tag box: type a new tag (Enter), or tap one of yours or a starter topic. close(true) after adding. */
  function tagBox(id, close) {
    const box = ui('div', 'tagbox');
    box.setAttribute('data-ui', '');
    const line = ui('div', 'tagbox-row');
    const inp = ui('input');
    inp.type = 'text';
    inp.maxLength = LexieStore.MAX_TAG;
    inp.setAttribute('aria-label', 'New tag');
    // The example in the box changes every few seconds, to show what a tag can be.
    let ex = 0;
    inp.placeholder = 'New tag, e.g. ' + L.EXAMPLES[0];
    const turn = setInterval(() => {
      if (!inp.isConnected) { clearInterval(turn); return; }
      ex = (ex + 1) % L.EXAMPLES.length;
      inp.placeholder = 'New tag, e.g. ' + L.EXAMPLES[ex];
    }, 2200);
    const done = ui('button', 'btn small', 'Done');
    line.append(inp, done);
    const sug = ui('div');
    const add = t => {
      try { Store.addTag(id, L.spelling(t, Store.tagCounts())); } catch (_) { storageFull(); return; }
      clearInterval(turn);
      close(true);
    };
    const fill = () => {
      sug.replaceChildren();
      const e = Store.get(id);
      if (!e) return;
      const s = L.suggest(e.tags, Store.recentTags(), Store.tagCounts(), inp.value);
      const pick = t => { const b = ui('button', 'sugg', t); b.addEventListener('click', () => add(t)); return b; };
      if (s.fresh) { const b = ui('button', 'sugg new', '+ New tag “' + s.fresh + '”'); b.addEventListener('click', () => add(s.fresh)); sug.append(b); }
      if (s.mine.length) { sug.append(ui('h4', '', 'Your tags')); s.mine.slice(0, 16).forEach(t => sug.append(pick(t))); }
      if (s.topics.length) { sug.append(ui('h4', '', 'Topics')); s.topics.forEach(t => sug.append(pick(t))); }
    };
    inp.addEventListener('input', fill);
    inp.addEventListener('keydown', ev => {
      if (ev.key === 'Enter') { ev.preventDefault(); if (inp.value.trim()) add(inp.value); }
      if (ev.key === 'Escape') { clearInterval(turn); close(false); }
    });
    done.addEventListener('click', () => { if (inp.value.trim()) add(inp.value); else { clearInterval(turn); close(false); } });
    box.append(line, sug);
    fill();
    setTimeout(() => inp.focus({ preventScroll: true }), 0);
    return box;
  }

  /** Tag chips for filtering: All, then each tag (most used first). selected = the chosen tag or null. */
  function tagChips(selected, onPick, withNone) {
    const row = ui('div', 'chips');
    const chip = (label, value, n) => {
      const c = ui('button', 'chip', label);
      c.append(ui('span', 'n', String(n)));
      c.setAttribute('aria-pressed', String(selected === value));
      c.addEventListener('click', () => onPick(selected === value ? null : value));
      return c;
    };
    const all = Store.list();
    row.append(chip('All', null, all.length));
    for (const [t, n] of Store.tagCounts()) row.append(chip(t, t, n));
    const untagged = all.filter(e => !(e.tags || []).length).length;
    if (withNone && untagged && untagged < all.length) row.append(chip('No tag yet', L.NONE, untagged));
    return row;
  }

  /** A row that slides sideways: ‹ › arrows appear on the side that has more (no scrollbar).
   *  Tap an arrow to move most of a row's width; on a PC, resting the mouse on it glides the row along. */
  function slider(row) {
    const wrap = ui('div', 'slider');
    const arrow = (cls, label, glyph, dir) => {
      const b = ui('button', 'slide-btn ' + cls);
      b.setAttribute('aria-label', label);
      b.tabIndex = -1;   // the chips themselves are reachable with Tab
      b.hidden = true;
      b.append(ui('span', '', glyph));
      let raf = 0, last = 0;
      // About 300px a second, measured by the clock, so it's the same speed on any screen.
      const glide = t => {
        row.style.scrollBehavior = 'auto';
        if (last) row.scrollLeft += dir * Math.min(t - last, 50) * 0.3;
        last = t;
        raf = requestAnimationFrame(glide);
      };
      const stop = () => { cancelAnimationFrame(raf); raf = 0; last = 0; row.style.scrollBehavior = ''; };
      if (matchMedia('(hover: hover)').matches) {
        b.addEventListener('mouseenter', () => { if (!raf) raf = requestAnimationFrame(glide); });
        b.addEventListener('mouseleave', stop);
      }
      b.addEventListener('click', () => { stop(); row.scrollBy({ left: dir * row.clientWidth * 0.7 }); });
      return b;
    };
    const prev = arrow('prev', 'Show earlier tags', '‹', -1), next = arrow('next', 'Show more tags', '›', 1);
    const check = () => {
      const max = row.scrollWidth - row.clientWidth;
      prev.hidden = row.scrollLeft <= 2;
      next.hidden = max <= 2 || row.scrollLeft >= max - 2;
    };
    row.addEventListener('scroll', check, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(check).observe(row);
    wrap.append(prev, row, next);
    requestAnimationFrame(check);
    return wrap;
  }

  /** On Home and in the Library: a small tick when the last check found every word of the paste shown
   *  (tap for the date), ⚠ when it didn't, nothing before the word has been opened since this was added. */
  function listTick(e) {
    if (e.whole === false) {
      const w = ui('span', 'saved-warn', '⚠');
      w.title = 'Some of the pasted text may be missing. Open it and check the Original view.';
      return [w, null];
    }
    if (e.whole !== true) return [null, null];
    const text = 'Every word of the paste is shown · Saved ' + LexieStore.shortDate(e.savedAt) + ' on this device';
    // A span, not a button: it sits inside the word's own button (tapping it shows the date instead of opening).
    const b = ui('span', 'saved-tick');
    b.title = text;
    b.setAttribute('role', 'img');
    b.setAttribute('aria-label', text);
    b.innerHTML = TICK; // Lexie's own fixed SVG
    const why = ui('span', 'saved-why', text);
    why.hidden = true;
    b.addEventListener('click', ev => {
      ev.stopPropagation();
      why.hidden = !why.hidden;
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
    const prevStart = !prev.id && !prev.lib;
    if (location.hash === url) history.replaceState({ id, fromStart: prev.id ? !!prev.fromStart : prevStart }, '', url);
    else history.pushState({ id, fromStart: prevStart }, '', url);
  }

  /** Back to the start screen: use the browser's own Back if we came from there. */
  function goStart() {
    if (history.state && history.state.fromStart) history.back();
    else showStart(true);
  }

  /* ---------- Start screen ---------- */
  function showStart(push) {
    LexiePop.hide();
    setFootSource(null);
    result.hidden = true;
    libSec.hidden = true;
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
  const meaningOf = e => LexieMeaning.effective(e).text || '';
  const translit = l => (l ? LexieGreek.transliterate(l) : '');
  const HOME_MAX = 8;
  let homeTag = null;   // the tag chosen on Home (this visit only)

  /** Fill a sort menu, set to the remembered choice. */
  function fillSort(sel) {
    if (!sel.options.length) for (const [k, v] of Object.entries(L.SORTS)) sel.append(new Option(v.label, k));
    sel.value = P.get().sort;
  }

  /** One saved word's main button: the word, transliteration and Strong's, the tick, and its short meaning. */
  function wordButton(e) {
    const open = ui('button', 'saved-open');
    const lemma = ui('span', 'saved-lemma', e.lemma || 'Untitled entry');
    const meta = ui('span', 'saved-meta', [translit(e.lemma), e.strongs || ''].filter(Boolean).join(' · '));
    open.append(lemma, meta);
    open.addEventListener('click', () => openSaved(e.id, true));
    return open;
  }
  function meaningLine(e) {
    const em = LexieMeaning.effective(e);
    if (!em.text) return null;
    const m = ui('span', 'saved-meaning', em.text);
    // Say where it came from when it isn't plain Thayer: ☆ picked, ✎ your note, or STEP Bible.
    if (em.source && em.source !== 'thayer') m.append(ui('small', 'saved-src', ' ' + LexieMeaning.LABELS[em.source]));
    return m;
  }
  /** Static tag pills (Home). */
  function tagPills(e) {
    if (!(e.tags || []).length) return null;
    const row = ui('span', 'tags');
    for (const t of e.tags) row.append(ui('span', 'tagpill', t));
    return row;
  }

  function renderStart() {
    const all = Store ? Store.list() : [];
    $('#welcome').hidden = all.length > 0;
    $('#savedPanel').hidden = !Store || all.length === 0;
    $('#addTitle').textContent = all.length ? 'Add a new entry' : 'Paste your first entry';
    fillBackupNote();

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

    // Saved words: sorted as you chose, filtered by a tag chip (and the search box from 6 words), first 8.
    const filter = $('#savedFilter');
    filter.hidden = all.length < 6;
    $('#savedEmpty').hidden = all.length > 0;
    fillSort($('#savedSort'));
    if (homeTag && !Store.tagCounts().some(x => x[0] === homeTag)) homeTag = null;
    const tagsBox = $('#homeTags');
    tagsBox.replaceChildren();
    if (all.some(e => (e.tags || []).length)) tagsBox.append(slider(tagChips(homeTag, t => { homeTag = t; renderStart(); })));
    const shown = L.sortWords(L.filterWords(all, { tag: homeTag, q: filter.value }, meaningOf, translit), P.get().sort);
    const list = $('#savedList');
    list.replaceChildren();
    for (const e of shown.slice(0, HOME_MAX)) {
      const li = document.createElement('li');
      const open = wordButton(e);
      const [tick, why] = listTick(e);
      if (tick) open.append(tick);
      if (why) open.append(why);
      const m = meaningLine(e);
      if (m) open.append(m);
      const tp = tagPills(e);
      if (tp) open.append(tp);
      const del = ui('button', 'saved-del', '×');
      const name = (e.lemma || 'this entry') + (e.strongs ? ` (${e.strongs})` : '');
      del.setAttribute('aria-label', 'Remove ' + name);
      del.title = 'Remove from this device';
      del.addEventListener('click', () => {
        if (!confirm(removeText(e))) return;
        Store.remove(e.id);
        renderStart();
      });
      li.append(open, del);
      list.append(li);
    }
    const more = $('#savedMore');
    more.hidden = shown.length <= HOME_MAX;
    $('#savedMoreBtn').textContent = `All ${shown.length} words${homeTag ? ' tagged “' + (homeTag === L.NONE ? 'no tag' : homeTag) + '”' : ''} in the Library →`;
  }

  /** The warning before removing a word: names it, and says it can't be undone. */
  function removeText(e) {
    const name = (e.lemma || 'this entry') + (e.strongs ? ` (${e.strongs})` : '');
    return `Remove ${name} from this device?\n\nIts notes and tags go too, and this can’t be undone. Export first if you want to keep a copy.`;
  }

  /* ---------- Library page (#library) ---------- */
  const lib = { tag: null, q: '', date: 'any', from: '', to: '', notes: false, flagged: false, confirm: null, manage: false };

  function showLibrary(push) {
    LexiePop.hide();
    setFootSource(null);
    result.hidden = true;
    start.hidden = true;
    libSec.hidden = false;
    currentId = null;
    document.title = 'Library · Lexie';
    lib.confirm = null;
    renderLibrary();
    if (push) {
      const prev = history.state || {};
      if (location.hash === '#library') history.replaceState(Object.assign({}, prev, { lib: true }), '', '#library');
      else history.pushState({ lib: true, fromStart: !prev.id && !prev.lib }, '', '#library');
    }
    window.scrollTo(0, 0);
    topCheck();
  }

  function renderLibrary() {
    if (!Store) return;
    const all = Store.list();
    const counts = Store.tagCounts();
    if (lib.tag && lib.tag !== L.NONE && !counts.some(x => x[0] === lib.tag)) lib.tag = null;
    $('#libCount').textContent = `${all.length} word${all.length === 1 ? '' : 's'}`;
    fillBackupLines();
    refreshFamily(all);
    $('#libSearch').value = lib.q;
    fillSort($('#libSort'));
    $('#libDate').value = lib.date;
    $('#libRange').hidden = lib.date !== 'range';
    $('#libFrom').value = lib.from;
    $('#libTo').value = lib.to;
    $('#libNotes').checked = lib.notes;
    $('#libFlagged').checked = lib.flagged;

    const side = $('#libTags');
    side.replaceChildren(slider(tagChips(lib.tag, t => { lib.tag = t; renderLibrary(); }, true)));
    const mb = $('#libManageBtn');
    mb.hidden = !counts.length;
    mb.textContent = lib.manage ? 'Done managing tags' : 'Manage tags';
    const panel = $('#libManage');
    panel.hidden = !lib.manage || !counts.length;
    if (!panel.hidden) fillManage(panel, counts);
    drawLibraryList(all);
  }

  function drawLibraryList(all) {
    all = all || Store.list();
    const shown = L.sortWords(L.filterWords(all, lib, meaningOf, translit), P.get().sort);
    const list = $('#libList');
    list.replaceChildren();
    fillLibExport(shown);
    $('#libEmpty').hidden = shown.length > 0;
    $('#libEmpty').textContent = all.length ? 'No saved words match.' : 'Nothing saved yet. Every entry you show is kept here, on this device.';
    for (const e of shown) {
      const li = ui('li', 'lib-item');
      const main = ui('div');
      const word = ui('div', 'lib-word');
      word.append(wordButton(e));
      const [tick, why] = listTick(e);
      if (tick) word.append(tick);
      main.append(word);
      if (why) main.append(why);
      const m = meaningLine(e);
      if (m) main.append(m);
      main.append(tagRow(e.id, () => { renderLibrary(); }));
      const facts = ui('div', 'lib-facts');
      facts.append(ui('span', '', 'saved ' + fmtDate(e.savedAt)));
      if (e.openedAt) facts.append(ui('span', '', 'opened ' + (fmtDate(e.openedAt) === fmtDate(Date.now()) ? 'today' : fmtDate(e.openedAt))));
      const n = L.noteCount(e);
      if (n) facts.append(ui('span', '', `✎ ${n} note${n === 1 ? '' : 's'}`));
      if (e.flag) facts.append(ui('span', '', '⚑ reads wrongly'));
      const fam = famCounts.get(e.id);
      if (fam) { const f = ui('span', '', `family: ${fam}`); f.title = `${fam} related word${fam === 1 ? '' : 's'} saved (from “Comes from” and “Compare”)`; facts.append(f); }
      main.append(facts);

      const acts = ui('div', 'lib-acts');
      const fb = ui('button', e.flag ? 'on' : '', '⚑');
      fb.title = e.flag ? 'Marked: reads wrongly (tap to clear)' : 'Mark: Lexie reads this entry wrongly';
      fb.setAttribute('aria-label', fb.title + ': ' + (e.lemma || e.id));
      fb.setAttribute('aria-pressed', String(!!e.flag));
      fb.addEventListener('click', () => { try { Store.setFlag(e.id, !e.flag); } catch (_) { storageFull(); } drawLibraryList(); });
      const rb = ui('button', '', '×');
      rb.title = 'Remove from this device';
      rb.setAttribute('aria-label', 'Remove ' + (e.lemma || e.id));
      rb.addEventListener('click', () => { lib.confirm = lib.confirm === e.id ? null : e.id; drawLibraryList(); });
      acts.append(fb, rb);
      li.append(main, acts);

      if (lib.confirm === e.id) {
        const box = ui('div', 'lib-confirm');
        const name = (e.lemma || 'this entry') + (e.strongs ? ` (${e.strongs})` : '');
        box.append(ui('div', '', `Remove ${name} from this device? Its notes and tags go too, and this can’t be undone. Export first if you want a copy.`));
        const row = ui('div', 'row');
        const yes = ui('button', 'btn primary small', 'Remove ' + (e.lemma || 'it'));
        const no = ui('button', 'btn small', 'Keep it');
        yes.addEventListener('click', () => { Store.remove(e.id); lib.confirm = null; renderLibrary(); });
        no.addEventListener('click', () => { lib.confirm = null; drawLibraryList(); });
        row.append(yes, no);
        box.append(row);
        li.append(box);
        setTimeout(() => no.focus({ preventScroll: true }), 0);
      }
      list.append(li);
    }
  }

  /** How many saved relatives each word has (Related words), worked out in the background; the list redraws when it changes. */
  let famCounts = new Map(), famKey = '';
  function refreshFamily(all) {
    if (!window.LexieFamily) return;
    const key = all.map(e => e.id + ':' + e.updatedAt).join('|');
    if (key === famKey) return;
    famKey = key;
    LexieFamily.counts(all).then(m => {
      if (famKey !== key) return;
      const same = m.size === famCounts.size && [...m].every(([k, v]) => famCounts.get(k) === v);
      famCounts = m;
      if (!same && !libSec.hidden) drawLibraryList();
    }).catch(() => { famKey = ''; });
  }

  /** Manage tags: rename (a name you already have merges the two) or delete (the words stay). */
  function fillManage(panel, counts) {
    const ul = ui('ul');
    for (const [t, n] of counts) {
      const li = ui('li');
      li.append(ui('span', 'name', `${t} (${n})`));
      const rn = ui('button', 'link-btn', 'Rename');
      rn.addEventListener('click', () => {
        const v = prompt(`Rename the tag “${t}” to:\n(A tag you already have merges the two.)`, t);
        if (v == null || !LexieStore.cleanTag(v)) return;
        try { Store.renameTag(t, v); } catch (_) { storageFull(); }
        if (lib.tag === t) lib.tag = null;
        if (homeTag === t) homeTag = null;
        renderLibrary();
      });
      const del = ui('button', 'link-btn', 'Delete');
      del.addEventListener('click', () => {
        if (!confirm(`Delete the tag “${t}”?\n\nThe ${n} word${n === 1 ? '' : 's'} stay; only the tag is taken off.`)) return;
        try { Store.deleteTag(t); } catch (_) { storageFull(); }
        if (lib.tag === t) lib.tag = null;
        if (homeTag === t) homeTag = null;
        renderLibrary();
      });
      li.append(rn, del);
      ul.append(li);
    }
    panel.replaceChildren(ul);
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
    menu.append(new Option('Library…', '#library'));
    menu.value = '';
    // The same menu in the top bar
    const bar = $('#barMenu');
    bar.replaceChildren(...[...menu.options].map(o => o.cloneNode(true)));
    bar.options[0].textContent = 'Words…';
    bar.hidden = menu.hidden;
    bar.value = '';
  }
  $('#barMenu').addEventListener('change', ev => {
    const id = ev.target.value;
    ev.target.value = '';
    if (id === '#library') showLibrary(true);
    else if (id) openSaved(id, true);
  });
  $('#wordMenu').addEventListener('change', ev => {
    const id = ev.target.value;
    if (id === '#library') showLibrary(true);
    else if (id) openSaved(id, true);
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
  function download(name, text) {
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  /** Export every word (a full backup); remembers when, for the backup reminder. Returns how many words. */
  function exportAll() {
    const n = Store.list().length;
    if (!n) return 0;
    download(`lexie-saved-${new Date().toISOString().slice(0, 10)}.json`, Store.exportJSON());
    Store.markExported();
    fillBackupLines();
    return n;
  }
  $('#exportBtn').addEventListener('click', () => {
    if (!Store) return;
    const n = exportAll();
    const out = $('#settingsMsg');
    if (!n) { out.className = 'status'; out.textContent = 'Nothing saved yet.'; return; }
    out.className = 'status ok';
    out.textContent = `Exported ${n} saved word${n === 1 ? '' : 's'}. On another device, use Import (or Open file) to bring them in.`;
  });

  /* ---------- Backup reminder (step 14b): only on a device that isn't linked ---------- */
  const isLinked = () => { try { return !!(window.LexieCloud && window.LexieCloud.info().linked); } catch (_) { return false; } };
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  document.querySelectorAll('.ios-only').forEach(e => { e.hidden = !IOS; });
  /** "Last export: 12 days ago (07/12/26)" or "Never exported"; on a linked device it says the words are on the others too. */
  function backupText() {
    if (!Store) return '';
    const t = Store.lastExport();
    const last = t ? `Last export: ${L.daysAgo(t)} (${LexieStore.shortDate(t)})` : 'Never exported';
    return isLinked() ? `Linked · your words are also on your other devices · ${last}` : last;
  }
  function fillBackupLines() {
    const text = backupText();
    $('#qpBackupLine').textContent = text;
    $('#libBackup').textContent = Store && Store.list().length ? text : '';
  }
  /** The note on Home: "Your words are only on this device. Export a copy ✕" (✕ hides it for 30 days). */
  function fillBackupNote() {
    const box = $('#backupNote');
    const due = !!Store && L.backupDue(Object.assign(Store.backupFacts(), { linked: isLinked() }));
    box.hidden = !due;
    if (!due) { box.replaceChildren(); return; }
    const text = ui('span', 'backup-text', 'Your words are only on this device.');
    if (IOS) text.append(' The installed app and Safari keep separate copies, and iOS can clear them.');
    const ex = ui('button', 'btn small primary', 'Export a copy');
    ex.addEventListener('click', () => {
      const n = exportAll();
      renderStart();
      if (n) { msg.className = 'status ok'; msg.textContent = `Exported ${n} saved word${n === 1 ? '' : 's'}. Keep the file somewhere safe.`; }
    });
    const x = ui('button', 'backup-close', '✕');
    x.title = 'Not now (hide this for 30 days)';
    x.setAttribute('aria-label', x.title);
    x.addEventListener('click', () => { Store.snoozeBackup(Date.now() + L.BACKUP_DAYS * 864e5); fillBackupNote(); });
    box.replaceChildren(text, ex, x);
  }

  /* ---------- Export a study set (Library): the words the list shows, under a chosen tag ---------- */
  let libShown = [], libExportTag = null;
  function fillLibExport(shown) {
    const box = $('#libExport');
    const tag = lib.tag && lib.tag !== L.NONE ? lib.tag : null;
    libShown = shown.map(e => e.id);
    if (tag !== libExportTag) { libExportTag = tag; $('#libExportNotes').checked = false; $('#libExportMsg').textContent = ''; }
    box.hidden = !tag || !shown.length;
    if (box.hidden) return;
    $('#libExportBtn').textContent = `Export “${tag}” · ${shown.length} word${shown.length === 1 ? '' : 's'}`;
    $('#libExportBtn').title = 'Download these words as a Lexie file to share; it opens with Import or Open file';
  }
  $('#libExportBtn').addEventListener('click', () => {
    if (!Store || !libExportTag || !libShown.length) return;
    const notes = $('#libExportNotes').checked;
    const name = L.setFileName(libExportTag);
    download(name, Store.exportJSON({ ids: libShown, notes, set: libExportTag }));
    const n = libShown.length;
    $('#libExportMsg').textContent = `Saved ${name}: ${n} word${n === 1 ? '' : 's'}, ${notes ? 'with' : 'without'} your notes.`;
  });

  /* ---------- Settings: the quick panel (⚙), step 18 ----------
   * What's changed most is up front (theme swatches, Background, text size, Say Greek, Bible); the rest is one tap deeper.
   * On a PC it opens under ⚙, on a phone as a sheet from the bottom. Every change shows at once. */
  const P = window.LexiePrefs;
  const dlg = $('#settings');
  // Each theme's swatch hints at its texture.
  const SWATCH = { auto: 'linear-gradient(135deg, #f4efe4 50%, #1b1916 50%)', paper: '#f3eee3',
    parchment: 'radial-gradient(circle at 30% 30%, #f1e3c2, #d9c193)', scroll: 'repeating-linear-gradient(0deg, #e6d3a3 0 3px, #dcc68f 3px 4px)',
    leather: 'radial-gradient(circle at 40% 35%, #6a432b, #2b1b12)', green: 'radial-gradient(circle at 40% 35%, #3b6a4b, #12251a)', linen: 'repeating-linear-gradient(90deg, #26333e 0 2px, #22303a 2px 4px)',
    clean: '#f6f4ef', modern: 'linear-gradient(135deg, #dfe8f5, #eef1f5 55%, #e2efec)', lamplight: '#1b1916',
    contrast: 'linear-gradient(135deg, #fff 50%, #000 50%)' };
  const VIEW_TITLE = { main: 'Settings', read: 'Reading and text', words: 'Library & backup', link: 'Link devices', about: 'About Lexie' };
  const SIZES = P.CHOICES.size;

  /** A toggle: its options share the width equally; the current one is pressed. */
  function seg(label, options, current, onPick) {
    const g = ui('span', 'seg');
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', label);
    for (const [value, text] of options) {
      const b = ui('button', '', text);
      b.setAttribute('aria-pressed', String(value === current));
      b.addEventListener('click', () => { onPick(value); fillSettings(); });
      g.append(b);
    }
    return g;
  }
  const opts = key => P.CHOICES[key].map(v => [v, P.LABELS[key][v]]);

  function fillSettings() {
    const p = P.get(), shown = P.shown();
    // Theme: ten swatches, the current one ringed.
    const sws = $('#qpSwatches');
    sws.replaceChildren();
    for (const t of P.CHOICES.theme) {
      const b = ui('button', 'qp-sw');
      b.style.background = SWATCH[t];
      b.title = P.LABELS.theme[t];
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', P.LABELS.theme[t]);
      b.setAttribute('aria-checked', String(t === p.theme));
      b.addEventListener('click', () => { P.set('theme', t); fillSettings(); });
      sws.append(b);
    }
    $('#qpThemeName').textContent = P.LABELS.theme[p.theme] + (p.theme === 'auto' ? ' · ' + P.LABELS.theme[shown] + ' now' : '');
    // Background: what's behind the page, in plain words.
    const can = P.TEXTURED.has(shown), tex = $('#qpTexture');
    tex.disabled = !can;
    tex.setAttribute('aria-checked', String(can && p.texture === 'on'));
    $('#qpTextureNote').textContent = !can ? 'None for this theme' : p.texture === 'on' ? P.MATERIAL[shown] + ' behind the page' : 'Plain colour behind the page';
    // Text size: A− Normal A+
    const k = SIZES.indexOf(p.size);
    const minus = ui('button', '', 'A−'), plus = ui('button', '', 'A+');
    minus.setAttribute('aria-label', 'Smaller text'); plus.setAttribute('aria-label', 'Larger text');
    minus.disabled = k <= 0; plus.disabled = k >= SIZES.length - 1;
    minus.addEventListener('click', () => { P.set('size', SIZES[Math.max(0, k - 1)]); fillSettings(); });
    plus.addEventListener('click', () => { P.set('size', SIZES[Math.min(SIZES.length - 1, k + 1)]); fillSettings(); });
    const sz = ui('span', '', P.LABELS.size[p.size]);
    sz.setAttribute('aria-live', 'polite');
    $('#qpSize').replaceChildren(minus, sz, plus);
    // Say Greek steps through its three choices, like Text size: ‹ Erasmian ›
    const SAYS = P.CHOICES.say, si = SAYS.indexOf(p.say);
    const setSay = d => { P.set('say', SAYS[(si + d + SAYS.length) % SAYS.length]); redraw(); fillSettings(); };
    const sPrev = ui('button', '', '‹'), sNext = ui('button', '', '›');
    sPrev.setAttribute('aria-label', 'Previous pronunciation'); sNext.setAttribute('aria-label', 'Next pronunciation');
    sPrev.addEventListener('click', () => setSay(-1)); sNext.addEventListener('click', () => setSay(1));
    const sv = ui('span', '', P.LABELS.say[p.say]);
    sv.setAttribute('aria-live', 'polite');
    $('#qpSay').replaceChildren(sPrev, sv, sNext);
    $('#qpBible').replaceChildren(seg('Bible for verses', Object.keys(LexieVerses.BIBLES).map(b => [b, b]), LexieVerses.preferred(), v => LexieVerses.setPreferred(v)));
    // Reading and text: font, section headings and forms table, each with a sample where it helps.
    $('#qpFont').replaceChildren(seg('Font', opts('font'), p.font, v => P.set('font', v)));
    $('#qpHeads').replaceChildren(seg('Section headings', opts('heads'), p.heads, v => P.set('heads', v)));
    $('#qpHeadsNote').textContent = p.heads === 'matched'
      ? 'Each theme’s own style (' + P.LABELS.theme[shown] + ': ' + P.LABELS.heads[P.headFor(shown, 'matched').head] + ')'
      : 'The same style in every theme';
    $('#qpForms').replaceChildren(seg('Forms table on phones', opts('forms'), p.forms, v => P.set('forms', v)));
    $('#qpAboutVal').textContent = VERSION;
    syncValue();
  }
  /** The Link devices row says whether this device is linked. */
  function syncValue(i) {
    i = i || (C ? C.info() : null);
    const v = $('#qpLinkVal');
    v.textContent = !i || !i.linked ? 'Not linked' : i.status === 'on' ? '✓ Linked' : 'Linked';
    v.classList.toggle('ok', !!(i && i.linked && i.status === 'on'));
  }
  $('#qpTexture').addEventListener('click', () => { P.set('texture', P.get().texture === 'on' ? 'off' : 'on'); fillSettings(); });

  /** Show the panel's main view or one of the deeper ones. */
  function showView(view) {
    dlg.dataset.view = view;
    dlg.querySelectorAll('.qp-view').forEach(v => { v.hidden = v.dataset.view !== view; });
    $('#settingsTitle').textContent = VIEW_TITLE[view] || 'Settings';
    $('#qpBack').hidden = view === 'main';
    dlg.querySelector('.qp-scroll').scrollTop = 0;
  }
  dlg.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    showView(b.dataset.go);
    if (b.dataset.go === 'link') fillSync();
    const first = dlg.querySelector(`.qp-view[data-view="${b.dataset.go}"] button`);
    if (first) first.focus({ preventScroll: true });
  }));
  $('#qpBack').addEventListener('click', () => {
    const from = dlg.dataset.view;
    showView('main');
    const back = dlg.querySelector(`[data-go="${from}"]`);
    if (back) back.focus({ preventScroll: true });
  });
  /** Redraw the open entry after a choice that changes what it shows (pronunciation). */
  function redraw() { if (currentId && Store) { const y = scrollY; openSaved(currentId, false); scrollTo(0, y); } }
  function openSettings(view) {
    LexiePop.hide();
    fillSettings();
    fillSync();
    fillBackupLines();
    $('#settingsMsg').textContent = '';
    showView(typeof view === 'string' ? view : 'main');
    if (!dlg.open) dlg.showModal();
    $('#settingsBtn').setAttribute('aria-expanded', 'true');
  }
  dlg.addEventListener('close', () => $('#settingsBtn').setAttribute('aria-expanded', 'false'));
  // ⚙ opens it, and closes it again if it's open.
  $('#settingsBtn').addEventListener('click', () => { if (dlg.open) dlg.close(); else openSettings(); });
  $('#aboutBtn').addEventListener('click', () => { dlg.close(); openSheet($('#aboutDlg')); });

  /* ---------- Link devices (sync through Firebase; see cloud.js) ---------- */
  const C = window.LexieCloud, SY = window.LexieSync;
  let syncShowLink = false, syncMsg = '';
  const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  /** A short, plain reason for a failed link step. */
  function syncError(e) {
    const code = (e && e.code) || '';
    if (/unavailable|network/i.test(code) || (e && /network|fetch|import/i.test(String(e.message)))) return 'Can’t reach the sync service. Check you’re online and try again.';
    if (/^auth\//.test(code)) return 'Couldn’t sign in to the sync service (' + code + ').';
    if (code === 'permission-denied') return 'The sync service refused this. Try again, or make a new link on the other device.';
    return (e && e.message) || String(e);
  }

  /** The link as a QR code (drawn as an SVG from js/qrcode.js). */
  function qrSvg(text) {
    const qr = window.qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount(), m = 4, size = n + 2 * m;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('class', 'sync-qr');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'QR code of the link for your other device');
    svg.setAttribute('shape-rendering', 'crispEdges');
    const bg = document.createElementNS(NS, 'rect');
    bg.setAttribute('width', size); bg.setAttribute('height', size); bg.setAttribute('fill', '#fff');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d); path.setAttribute('fill', '#000');
    svg.append(bg, path);
    return svg;
  }

  /** The QR code, the link (Copy, Share) and the code to type, for linking another device. */
  function linkPanel(code) {
    const url = SY.linkFor(location.origin + location.pathname, code);
    const box = ui('div', 'sync-link');
    try { box.append(qrSvg(url)); } catch (e) { console.warn('Lexie: no QR code', e); }
    const txt = ui('div', 'sync-link-text');
    txt.append(ui('p', '', 'On your other device, scan this with the camera, or open this link there:'));
    const inp = ui('input', 'sync-url');
    inp.readOnly = true;
    inp.value = url;
    inp.setAttribute('aria-label', 'Link for your other device');
    inp.addEventListener('focus', () => inp.select());
    const row = ui('div', 'set-actions');
    const copy = ui('button', 'btn small', 'Copy link');
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(url); copy.textContent = '✓ Copied'; } catch (_) { inp.focus(); inp.select(); copy.textContent = 'Press Ctrl+C'; }
      setTimeout(() => { copy.textContent = 'Copy link'; }, 2500);
    });
    row.append(copy);
    if (navigator.share) {
      const share = ui('button', 'btn small', 'Share…');
      share.addEventListener('click', () => navigator.share({ title: 'Lexie: link my devices', url }).catch(() => {}));
      row.append(share);
    }
    const typed = ui('p', '');
    typed.append('Or type this code in ⚙ Settings → Link devices there: ', ui('span', 'sync-code', SY.showCode(code)));
    txt.append(inp, row, typed,
      ui('p', 'sync-warn', 'Keep it private: anyone with this link or code can see and change your saved words.'),
      ui('p', 'hint', 'iPhone and iPad: if Lexie is on your Home Screen, type the code in the app’s own Settings. A scanned link opens Safari, which keeps separate words.'));
    box.append(txt);
    return box;
  }

  function fillSync(i) {
    const box = $('#syncBox');
    if (!box || !C) return;
    i = i || C.info();
    box.replaceChildren();
    if (!Store) { box.append(ui('p', 'hint', 'Saving isn’t available in this browser, so devices can’t be linked.')); return; }
    if (!i.linked) {
      box.append(ui('p', 'hint', 'Keep your saved words, notes and tags the same on your phone and PC. While linked, Lexie keeps a copy in its own online store (Google Firebase), readable only with your private link.'));
      const row = ui('div', 'set-actions');
      const mk = ui('button', 'btn small primary', 'Link this device…');
      mk.addEventListener('click', async () => {
        mk.disabled = true;
        mk.textContent = 'Making a link…';
        syncMsg = '';
        try { await C.create(); syncShowLink = true; } catch (e) { console.warn('Lexie sync', e); syncMsg = 'Couldn’t make a link: ' + syncError(e); }
        fillSync();
      });
      row.append(mk);
      box.append(row);
      const join = ui('div', 'sync-join');
      const inp = ui('input');
      inp.type = 'text';
      inp.autocomplete = 'off';
      inp.spellcheck = false;
      inp.placeholder = 'Have a code from your other device?';
      inp.setAttribute('aria-label', 'Link code from your other device');
      const go = ui('button', 'btn small', 'Link');
      const doJoin = () => { if (inp.value.trim()) joinCode(inp.value); };
      go.addEventListener('click', doJoin);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doJoin(); } });
      join.append(inp, go);
      box.append(join);
    } else {
      const st = ui('p', 'sync-status' + (i.status === 'on' ? ' on' : ''));
      st.textContent = i.status === 'on' ? `✓ Linked · ${i.words} word${i.words === 1 ? '' : 's'} in sync · checked ${hhmm(i.syncedAt)}`
        : i.status === 'connecting' ? 'Linked · connecting…'
        : i.status === 'offline' ? 'Linked · offline for now'
        : 'Linked · paused';
      box.append(st);
      if (syncShowLink) box.append(linkPanel(i.code));
      const row = ui('div', 'set-actions');
      const show = ui('button', 'btn small', syncShowLink ? 'Hide the link' : 'Link another device…');
      show.addEventListener('click', () => { syncShowLink = !syncShowLink; fillSync(); });
      const un = ui('button', 'btn small', 'Unlink this device');
      un.addEventListener('click', () => {
        if (!confirm('Stop syncing on this device?\n\nIts words stay here, and your other devices carry on.')) return;
        C.unlink(); syncShowLink = false; syncMsg = 'This device is unlinked. Its words are still here.'; fillSync();
      });
      row.append(show, un);
      if (i.owner) {
        const all = ui('button', 'btn small', 'Stop syncing everywhere');
        all.addEventListener('click', async () => {
          if (!confirm('Stop syncing on every device?\n\nThe online copy is deleted. Every device keeps the words it has now.')) return;
          all.disabled = true;
          try { await C.stopEverywhere(); syncShowLink = false; syncMsg = 'Syncing is stopped everywhere and the online copy is deleted. Your words are still here.'; }
          catch (e) { console.warn('Lexie sync', e); syncMsg = 'Couldn’t stop it: ' + syncError(e); }
          fillSync();
        });
        row.append(all);
      }
      box.append(row);
      if (!i.owner) box.append(ui('p', 'hint', 'To stop syncing on every device at once, use the device that started it.'));
    }
    if (i.error) box.append(ui('p', 'status warn', i.error));
    if (syncMsg) box.append(ui('p', 'status ok', syncMsg));
  }

  async function joinCode(text) {
    syncMsg = '';
    try { await C.join(text); syncShowLink = false; syncMsg = 'Linked. Words on both devices are being joined.'; }
    catch (e) { console.warn('Lexie sync', e); syncMsg = syncError(e); }
    fillSync();
  }

  /** A link from another device (…#link=CODE) opened this page. */
  function offerLink(code) {
    const i = C.info();
    if (i.linked && i.code === code) { openSettings('link'); return; }
    const q = i.linked
      ? 'This device is already linked to other words. Switch it to this link?\n\nIts words stay here and are joined with the new ones.'
      : 'Link this device to your saved words?\n\nWords on both devices are joined, and stay the same from now on. Only open Lexie links from your own devices.';
    if (!confirm(q)) return;
    if (i.linked) C.unlink();
    openSettings('link');
    joinCode(code);
  }

  if (C && Store) {
    C.onStatus(i => { if (dlg.open) { fillSync(i); syncValue(i); } });
    C.init(Store);
  }

  /* Words that changed on another device: show them (but never redraw over typing in progress). */
  let remoteT = 0;
  function refreshFromRemote() {
    if (!start.hidden) renderStart();
    else if (!libSec.hidden) renderLibrary();
    else if (currentId) {
      if (!Store.get(currentId)) { showStart(true); return; }   // removed on another device
      const typing = [...document.querySelectorAll('.note-input, .tagbox input')].some(t => t.value && t.value !== (t.dataset.saved || ''));
      if (!typing) { const y = scrollY; openSaved(currentId, false); scrollTo(0, y); }
    }
  }
  if (Store) Store.onChange(src => { if (src === 'remote') { clearTimeout(remoteT); remoteT = setTimeout(refreshFromRemote, 250); } });
  $('#settingsClose').addEventListener('click', () => dlg.close());
  // "What's new" in Settings: close Settings and open About at the version list.
  $('#whatsNewBtn').addEventListener('click', () => {
    dlg.close();
    openSheet($('#aboutDlg'));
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
    if (!result.hidden || !libSec.hidden) goStart();
    else window.scrollTo(0, 0);
  });
  $('#libStartBtn').addEventListener('click', goStart);
  $('#savedFilter').addEventListener('input', renderStart);
  $('#savedSort').addEventListener('change', ev => { P.set('sort', ev.target.value); renderStart(); });
  $('#libOpenBtn').addEventListener('click', () => showLibrary(true));
  $('#savedMoreBtn').addEventListener('click', () => { lib.tag = homeTag; lib.q = $('#savedFilter').value; showLibrary(true); });
  $('#libraryBtn').addEventListener('click', () => { dlg.close(); showLibrary(true); });
  $('#libSearch').addEventListener('input', ev => { lib.q = ev.target.value; lib.confirm = null; drawLibraryList(); });
  $('#libSort').addEventListener('change', ev => { P.set('sort', ev.target.value); drawLibraryList(); });
  $('#libDate').addEventListener('change', ev => { lib.date = ev.target.value; $('#libRange').hidden = lib.date !== 'range'; drawLibraryList(); });
  $('#libFrom').addEventListener('change', ev => { lib.from = ev.target.value; drawLibraryList(); });
  $('#libTo').addEventListener('change', ev => { lib.to = ev.target.value; drawLibraryList(); });
  $('#libNotes').addEventListener('change', ev => { lib.notes = ev.target.checked; drawLibraryList(); });
  $('#libFlagged').addEventListener('change', ev => { lib.flagged = ev.target.checked; drawLibraryList(); });
  $('#libManageBtn').addEventListener('click', () => { lib.manage = !lib.manage; renderLibrary(); });
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
    app.dataset.view = b.dataset.view;
    document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  }));
  document.querySelector('.tabs button[data-view="clean"]').setAttribute('aria-selected', 'true');

  // "Open τελέω →" in a word card.
  document.addEventListener('lexie-open', ev => { if (ev.detail && ev.detail.id) openSaved(ev.detail.id, true); });

  // STEP Bible's short glosses fill in Default meanings Lexie couldn't read from Thayer.
  LexieForms.load().then(() => { if (!start.hidden) renderStart(); else if (!libSec.hidden) drawLibraryList(); }).catch(() => {});

  addEventListener('popstate', ev => {
    const id = ev.state && ev.state.id;
    if (id) openSaved(id, false);
    else if (ev.state && ev.state.lib) showLibrary(false);
    else showStart(false);
  });

  // A link from another device (#link=CODE) is offered once; the code doesn't stay in the address.
  const linkCode = window.LexieSync ? LexieSync.codeFromHash(location.hash) : null;
  // A fresh load always begins on the start screen (with Continue), and clears any old hash.
  if (location.hash) history.replaceState({}, '', location.pathname + location.search);
  showStart(false);
  if (linkCode && C && Store) setTimeout(() => offerLink(linkCode), 300);
  // The same link pasted into a Lexie tab that's already open.
  addEventListener('hashchange', () => {
    const code = window.LexieSync ? LexieSync.codeFromHash(location.hash) : null;
    if (!code || !C || !Store) return;
    history.replaceState(history.state, '', location.pathname + location.search);
    offerLink(code);
  });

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
