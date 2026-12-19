/* Lexie library: sorting, filtering and tag suggestions for saved words.
 * Plain functions (no page), used by app.js for Home and the Library page, and by the tests.
 */
(function (global) {
  'use strict';

  /** Starter topics offered when you tag a word (Luke, 18 Dec 2026). Nothing is added until you tap one. */
  const STARTER = ['Grace', 'Mercy', 'Love', 'Faith', 'Hope', 'Peace', 'Joy', 'Salvation', 'Redemption', 'Forgiveness',
    'Repentance', 'Sin', 'Righteousness', 'Holiness', 'Spirit', 'Prayer', 'Worship', 'Gospel', 'Kingdom', 'Covenant',
    'Law', 'Church', 'Resurrection', 'Judgement', 'OT', 'NT'];
  /** Examples shown in turn in the empty "new tag" box, to show what a tag can be. */
  const EXAMPLES = ['Galatians study', 'Peace', 'Sermon: John 3', 'Words for love', 'To review'];

  /** Lower case, accents and breathings removed: "Εὐαγγελίζω" → "ευαγγελιζω". */
  const bare = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase();
  const same = (a, b) => a.toLocaleLowerCase() === b.toLocaleLowerCase();
  // Words not opened since "opened" was added go by when they were saved (not by a later tag or note).
  const opened = e => e.openedAt || e.savedAt || 0;
  const strongsNum = e => { const m = /^[GH](\d+)/.exec(e.strongs || ''); return m ? Number(m[1]) : Infinity; };

  const SORTS = {
    opened: { label: 'Recently opened', cmp: (a, b) => opened(b) - opened(a) },
    saved: { label: 'Recently saved', cmp: (a, b) => b.savedAt - a.savedAt },
    greek: { label: 'Greek A–Z', cmp: (a, b) => bare(a.lemma || '￿').localeCompare(bare(b.lemma || '￿'), 'el') },
    strongs: { label: 'Strong’s number', cmp: (a, b) => strongsNum(a) - strongsNum(b) || bare(a.lemma).localeCompare(bare(b.lemma), 'el') }
  };
  function sortWords(list, key) {
    const s = SORTS[key] || SORTS.opened;
    return [...list].sort(s.cmp);
  }

  const noteCount = e => (e.notes && typeof e.notes === 'object' ? Object.keys(e.notes).length : 0);

  /** Start of this month, local time. */
  const monthStart = now => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
  /** "2026-12-18" (from a date box) → the start of that day, local time; NaN if empty. */
  const dayStart = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : NaN; };

  /**
   * Which words to show.
   * f.tag: a tag, NONE (words with no tag) or null (all); f.q: search text (Greek with or without accents,
   * transliteration, G-number, short meaning or tag); f.date: any | month | earlier | range (with f.from / f.to
   * as yyyy-mm-dd); f.notes: only words with your notes; f.flagged: only ⚑ words. meaningOf(e) gives a word's short meaning.
   */
  const NONE = '\u0000none';
  function filterWords(list, f, meaningOf, translit) {
    f = f || {};
    const now = f.now || Date.now();
    const q = bare((f.q || '').trim());
    const from = dayStart(f.from), to = dayStart(f.to);
    return list.filter(e => {
      const tags = e.tags || [];
      if (f.tag === NONE ? tags.length : f.tag && !tags.includes(f.tag)) return false;
      if (f.notes && !noteCount(e)) return false;
      if (f.flagged && !e.flag) return false;
      if (f.date === 'month' && e.savedAt < monthStart(now)) return false;
      if (f.date === 'earlier' && e.savedAt >= monthStart(now)) return false;
      if (f.date === 'range') {
        if (!isNaN(from) && e.savedAt < from) return false;
        if (!isNaN(to) && e.savedAt >= to + 864e5) return false;
      }
      if (q) {
        const hay = [e.lemma, translit ? translit(e.lemma || '') : '', e.strongs, meaningOf ? meaningOf(e) : '', ...tags].map(bare);
        if (!hay.some(h => h.includes(q))) return false;
      }
      return true;
    });
  }

  /**
   * Tags to offer for a word: your recent tags, then your other tags (most used), then starter topics
   * not used yet; none the word already has. typed narrows them; fresh is the typed text when it isn't
   * one of them (offered as "+ New tag").
   */
  function suggest(wordTags, recent, counts, typed) {
    const has = t => (wordTags || []).some(x => same(x, t));
    const q = bare((typed || '').trim());
    const fits = t => !q || bare(t).includes(q);
    const mine = [];
    for (const t of [...(recent || []), ...(counts || []).map(x => x[0])]) {
      if (!has(t) && fits(t) && !mine.some(x => same(x, t))) mine.push(t);
    }
    const topics = STARTER.filter(t => !has(t) && fits(t) && !mine.some(x => same(x, t)));
    const raw = (typed || '').trim();
    const fresh = raw && !has(raw) && ![...mine, ...topics].some(t => same(t, raw)) ? raw : null;
    return { mine, topics, fresh };
  }

  /** The spelling to use for a tag: one you already have, then a starter topic, else as typed. */
  function spelling(t, counts) {
    const all = [...(counts || []).map(x => x[0]), ...STARTER];
    return all.find(x => same(x, t)) || t;
  }

  /* ---------- Backup reminder (step 14b) ---------- */
  const DAY = 864e5, BACKUP_DAYS = 30;
  /**
   * Is it time for the Home note "Your words are only on this device. Export a copy"?
   * Only on a device that isn't linked, with saved words, after something changed since the last full export,
   * and when that export (or, if never, the first word saved) is more than 30 days old; not while snoozed (✕).
   * f: { count, firstSaved, lastChange, lastExport, snoozedUntil, linked, now }
   */
  function backupDue(f) {
    f = f || {};
    const now = f.now || Date.now();
    if (f.linked || !f.count) return false;
    if (f.snoozedUntil && now < f.snoozedUntil) return false;
    if (f.lastExport && !(f.lastChange > f.lastExport)) return false;
    const since = f.lastExport || f.firstSaved;
    return !!since && now - since > BACKUP_DAYS * DAY;
  }
  /** "today", "yesterday", "12 days ago" (by calendar day, local time). */
  function daysAgo(t, now) {
    const day = x => { const d = new Date(x); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
    const n = Math.round((day(now || Date.now()) - day(t)) / DAY);
    return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`;
  }
  /** A study set's file name: "Grace" → lexie-grace-2026-12-19.json (letters of any script kept). */
  function setFileName(name, now) {
    const slug = String(name || '').toLocaleLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'set';
    const d = new Date(now || Date.now());
    const two = n => String(n).padStart(2, '0');
    return `lexie-${slug}-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
  }

  global.LexieLibrary = { STARTER, EXAMPLES, SORTS, NONE, sortWords, filterWords, suggest, spelling, noteCount, bare,
    backupDue, daysAgo, setFileName, BACKUP_DAYS };
})(window);
