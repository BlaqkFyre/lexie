/* Lexie and Blue Letter Bible's lexicon entries (step 21).
 *
 * On a PC, a link to a word's BLB lexicon entry opens in one side window (named "lexie-blb", reused), so you can
 * check the entry, or copy Thayer's section and paste it into Lexie, without changing tabs. Only lexicon-entry
 * links do this; verse links and everything else open as before. On phones, and if the browser blocks the window,
 * the link opens as a normal tab.
 * The window is opened blank and its link back to Lexie is cut (opener = null) before it goes to BLB, so BLB's page
 * can't reach Lexie, while Lexie can still see when the window closes. Lexie never reads BLB's page.
 * BLB's page has the Thayer's section at #lexThayers: the address ends with it, so the page opens there.
 */
(function (global) {
  'use strict';
  const NAME = 'lexie-blb';
  const RE_LEXICON = /^https:\/\/www\.blueletterbible\.org\/lexicon\/g\d+\//i;

  /** "G0658", "G5056" → BLB's lexicon entry, opened at Thayer's; null for anything else. */
  function entryUrl(strongs) {
    const m = /^G0*(\d+)/i.exec(String(strongs || ''));
    return m ? `https://www.blueletterbible.org/lexicon/g${m[1]}/kjv/tr/0-1/#lexThayers` : null;
  }
  /** Is this a link to a word's BLB lexicon entry (not a verse, not another page)? */
  const isLexiconUrl = url => RE_LEXICON.test(String(url || ''));
  /** The same address, opened at the Thayer's section. */
  const atThayers = url => String(url).replace(/#.*$/, '') + '#lexThayers';

  /** The window: about 45% of the screen wide (at most 760 px), full height, at the right-hand side. */
  function windowFeatures(scr) {
    const aw = scr.availWidth, ah = scr.availHeight;
    const width = Math.max(420, Math.min(760, Math.round(aw * 0.45)));
    const left = (scr.availLeft || 0) + Math.max(0, aw - width);
    return `popup,width=${width},height=${ah},left=${left},top=${scr.availTop || 0}`;
  }
  /** Only on a PC: a mouse or trackpad and a wide screen. Phones and tablets open a tab, as before. */
  function canWindow(env) {
    const w = env || global;
    try {
      return !!(w.matchMedia && w.matchMedia('(pointer: fine)').matches && w.screen && w.screen.availWidth >= 1000);
    } catch (_) { return false; }
  }

  let watch = null;
  /**
   * Open a BLB lexicon address in the side window. Returns true if it did; false means "open it the normal way".
   * opts.onClosed: called once when that window is closed. opts.env: the window to use (tests).
   */
  function open(url, opts) {
    const o = opts || {};
    const env = o.env || global;
    if (!canWindow(env)) return false;
    let w = null;
    try { w = env.open('', NAME, windowFeatures(env.screen)); } catch (_) { w = null; }
    if (!w) return false;
    try { w.opener = null; } catch (_) {}
    try { w.location.href = url; } catch (_) { try { w.close(); } catch (__) {} return false; }
    try { w.focus(); } catch (_) {}
    clearInterval(watch);
    if (o.onClosed) {
      watch = setInterval(() => {
        let closed = true;
        try { closed = w.closed; } catch (_) {}
        if (closed) { clearInterval(watch); watch = null; o.onClosed(); }
      }, 600);
    }
    return true;
  }

  /**
   * Is the paste the word you asked for? Compares its "STRONGS G…:" line with the number wanted.
   * { state: 'match' | 'other' | 'none' (no STRONGS line), got: 'G5055' | null, lemma }
   */
  function checkStrongs(raw, wanted) {
    const e = global.LexieParse.parseEntry(String(raw || ''));
    const norm = s => String(s || '').replace(/^([GH])0+(?=\d)/i, '$1').replace(/(\d)[A-Za-z]$/, '$1').toUpperCase();
    if (!e.strongs) return { state: 'none', got: null, lemma: e.lemma || null };
    return { state: norm(e.strongs) === norm(wanted) ? 'match' : 'other', got: norm(e.strongs), lemma: e.lemma || null };
  }

  // Lexicon-entry links anywhere in Lexie (the headword's "Open on Blue Letter Bible", word cards, Related words)
  // open in the side window. A Ctrl/⌘/Shift click or a middle click still opens a tab, as the reader asked.
  if (global.document) {
    global.document.addEventListener('click', ev => {
      if (ev.defaultPrevented || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
      const a = ev.target.closest && ev.target.closest('a[href]');
      if (!a || !isLexiconUrl(a.href)) return;
      if (open(atThayers(a.href))) ev.preventDefault();
    });
  }

  global.LexieBlb = { NAME, entryUrl, isLexiconUrl, atThayers, windowFeatures, canWindow, open, checkStrongs };
})(window);
