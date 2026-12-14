/* Lexie app: paste box, Clean / Original / Side-by-side views. */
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

  function show(raw) {
    if (!raw.trim()) { paste.focus(); return; }
    const entry = LexieParse.parseEntry(raw);
    const art = LexieRender.renderEntry(entry);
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
    pastePanel.hidden = true;
    result.hidden = false;
    document.title = (entry.lemma ? entry.lemma + ' · ' : '') + 'Lexie';
    window.scrollTo(0, 0);
  }

  function setView(v) {
    app.dataset.view = v;
    document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.view === v)));
  }

  $('#showBtn').addEventListener('click', () => show(paste.value));
  paste.addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) show(paste.value);
  });
  $('#newBtn').addEventListener('click', () => {
    result.hidden = true;
    pastePanel.hidden = false;
    paste.select();
    paste.focus();
  });
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  setView('clean');

  // Local testing only: samples/ is gitignored, so on the live site this button stays hidden.
  const sampleBtn = $('#sampleBtn');
  fetch('samples/G5055.txt', { cache: 'no-store' })
    .then(r => (r.ok ? r.text() : null))
    .then(t => {
      if (!t) return;
      sampleBtn.hidden = false;
      sampleBtn.addEventListener('click', () => { paste.value = t; show(t); });
    })
    .catch(() => {});
})();
