/* Lexie app: paste box, saved words, Clean / Original / Side-by-side views. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const app = $('#app');
  const paste = $('#paste');
  const pastePanel = $('#pastePanel');
  const result = $('#result');
  const clean = $('#clean');
  const original = $('#original');
  const status = $('#status');
  const Store = window.LexieStore && window.LexieStore.list ? window.LexieStore : null;

  function show(raw) {
    if (!raw.trim()) { paste.focus(); return; }
    const entry = LexieParse.parseEntry(raw);
    // Keep it on this device first, so notes can be attached to the saved entry.
    let saved = null, saveError = false;
    if (Store) {
      try { saved = Store.save(raw); } catch (e) { saveError = true; }
    }
    const art = LexieRender.renderEntry(entry, saved ? {
      notes: saved.notes,
      onNote: (key, text) => {
        try { const r = Store.setNote(saved.id, key, text); return r && r.notes; }
        catch (e) { alert('Couldn’t save the note: this device’s storage is full.'); return null; }
      }
    } : null);
    clean.replaceChildren(art);
    original.replaceChildren();
    original.append(Object.assign(document.createElement('pre'), { className: 'original-text', textContent: raw }));

    const fid = LexieRender.checkFidelity(art, raw);
    const sameAsPaste = LexieParse.rebuild(entry) === raw;
    if (fid.ok && sameAsPaste) {
      status.className = 'status ok';
      status.textContent = '✓ Every word of the paste is shown.';
    } else {
      status.className = 'status warn';
      status.textContent = '⚠ Some of the pasted text may be missing or out of order. Check the Original view.';
      console.warn('Lexie fidelity check', { fid, sameAsPaste });
    }

    if (saved) status.append(' Saved on this device.');
    else if (saveError) status.append(' (Couldn’t save: this device’s storage is full.)');

    pastePanel.hidden = true;
    result.hidden = false;
    document.title = (entry.lemma ? entry.lemma + ' · ' : '') + 'Lexie';
    window.scrollTo(0, 0);
  }

  function setView(v) {
    app.dataset.view = v;
    document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.view === v)));
  }

  /* ---------- Saved words ---------- */
  const savedList = $('#savedList'), savedEmpty = $('#savedEmpty'), savedFilter = $('#savedFilter'), savedMsg = $('#savedMsg');

  function fmtDate(t) {
    return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function matches(e, q) {
    if (!q) return true;
    const k = LexieParse.matchKey(q.trim()).toLowerCase();
    const bare = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const hay = [e.lemma || '', e.strongs || '', e.lemma ? LexieGreek.transliterate(e.lemma) : ''];
    return hay.some(h => LexieParse.matchKey(h).toLowerCase().includes(k) || bare(h).includes(bare(k)));
  }

  function renderSaved() {
    if (!Store) { $('#savedPanel').hidden = true; return; }
    const all = Store.list();
    savedFilter.hidden = all.length < 6;
    savedEmpty.hidden = all.length > 0;
    savedList.replaceChildren();
    for (const e of all.filter(x => matches(x, savedFilter.value))) {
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
      open.addEventListener('click', () => { paste.value = e.raw; show(e.raw); });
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
        renderSaved();
      });
      li.append(open, del);
      savedList.append(li);
    }
  }

  savedFilter.addEventListener('input', renderSaved);

  $('#exportBtn').addEventListener('click', () => {
    if (!Store) return;
    const n = Store.list().length;
    if (!n) { savedMsg.className = 'status'; savedMsg.textContent = 'Nothing to export yet.'; return; }
    const blob = new Blob([Store.exportJSON()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `lexie-saved-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    savedMsg.className = 'status ok';
    savedMsg.textContent = `Exported ${n} saved word${n === 1 ? '' : 's'}. Open the file in Lexie on another device with Import.`;
  });

  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', async ev => {
    const file = ev.target.files[0];
    ev.target.value = '';
    if (!file || !Store) return;
    try {
      if (file.size > 20e6) throw new Error('That file is too big to be a Lexie export.');
      const r = Store.importJSON(await file.text());
      savedMsg.className = 'status ok';
      savedMsg.textContent = `Imported: ${r.added} new, ${r.updated} updated` + (r.skipped ? `, ${r.skipped} skipped (already here, or not valid).` : '.');
    } catch (e) {
      savedMsg.className = 'status warn';
      savedMsg.textContent = e.name === 'QuotaExceededError' ? 'This device’s storage is full.' : e.message;
    }
    renderSaved();
  });

  /* ---------- Paste and views ---------- */
  $('#showBtn').addEventListener('click', () => show(paste.value));
  paste.addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) show(paste.value);
  });
  $('#newBtn').addEventListener('click', () => {
    LexiePop.hide();
    result.hidden = true;
    pastePanel.hidden = false;
    savedMsg.textContent = '';
    renderSaved();
    document.title = 'Lexie';
    paste.select();
    paste.focus();
  });
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  setView('clean');
  renderSaved();

  // Local testing only: samples/ is gitignored, so the live site doesn't even look for it.
  const sampleBtn = $('#sampleBtn');
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) fetch('samples/G5055.txt', { cache: 'no-store' })
    .then(r => (r.ok ? r.text() : null))
    .then(t => {
      if (!t) return;
      sampleBtn.hidden = false;
      sampleBtn.addEventListener('click', () => { paste.value = t; show(t); });
    })
    .catch(() => {});
})();
