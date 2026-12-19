/* Lexie store: entries saved on this device (localStorage), with Export and Import.
 *
 * Each saved entry keeps the pasted text exactly as pasted (raw); everything else
 * (lemma, Strong's number) is worked out again from it, never trusted from a file.
 * One entry per Strong's number: saving the same word again updates it (and keeps your notes).
 * notes: your own one-line summaries, by meaning (key = the sense path, e.g. "2-α").
 * pick: which short meaning to show: none (Default: Thayer, or STEP's gloss as a fallback),
 *   { type: 'note' } (your first note) or { type: 'sense', key: '2-α' } (a meaning you picked).
 * tags: your own tags (a word can have several; a "folder" is just a tag). Up to 20, each up to
 *   30 characters, no two the same ignoring case.
 * flag: true when you marked the entry as reading wrongly (⚑), to add to samples/ later.
 * openedAt: when you last opened it (for "Recently opened"); whole: did the last check find every
 *   word of the paste shown (true / false), or null before it's been opened since this was added.
 * Imported files are untrusted: every field is checked, and anything odd is skipped.
 * Export: the full file (a backup), or a study set (exportJSON({ ids, notes, set })) without ⚑ or dates.
 * Backup reminder (step 14b, this device only): lastExport / markExported, snoozeBackup, backupFacts.
 * Sync (cloud.js): onChange(fn) tells it when something changed here; gone() lists words removed here
 * (with when), so a linked device doesn't bring them back; applyRemote(docs) takes words from the cloud,
 * checked like an imported file.
 */
(function (global) {
  'use strict';
  const KEY = 'lexie_entries_v1';
  const MAX_RAW = 200000;       // characters per entry
  const MAX_ENTRIES = 2000;
  const RE_STRONGS = /^[GH]\d{1,5}$/;
  const RE_NOTE_KEY = /^[0-9A-Za-zα-ω]{1,4}(?:-[0-9A-Za-zα-ω]{1,4}){0,5}$/;
  const MAX_NOTE = 1000, MAX_NOTES = 200;

  /** Keep only well-formed notes: short strings under sense-path keys. */
  function cleanNotes(n) {
    const out = {};
    if (!n || typeof n !== 'object' || Array.isArray(n)) return out;
    for (const [k, v] of Object.entries(n).slice(0, MAX_NOTES)) {
      if (RE_NOTE_KEY.test(k) && typeof v === 'string' && v.trim()) out[k] = v.trim().slice(0, MAX_NOTE);
    }
    return out;
  }

  const MAX_TAGS = 20, MAX_TAG = 30;
  /** One tag, tidied: spaces collapsed, no control characters, at most 30 characters; '' if nothing is left. */
  function cleanTag(t) {
    if (typeof t !== 'string') return '';
    return t.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_TAG).trim();
  }
  /** A word's tags: tidy, no repeats (ignoring case), at most 20. */
  function cleanTags(list) {
    const out = [], seen = new Set();
    if (!Array.isArray(list)) return out;
    for (const x of list) {
      const t = cleanTag(x);
      const k = t.toLocaleLowerCase();
      if (!t || seen.has(k)) continue;
      seen.add(k);
      out.push(t);
      if (out.length >= MAX_TAGS) break;
    }
    return out;
  }
  const cleanTime = t => (Number.isFinite(t) && t > 0 ? Math.min(t, Date.now()) : null);
  const cleanWhole = w => (w === true || w === false ? w : null);

  /** Keep only a well-formed pick, else none (Default). */
  function cleanPick(p) {
    if (!p || typeof p !== 'object') return null;
    if (p.type === 'note') return { type: 'note' };
    if (p.type === 'sense' && typeof p.key === 'string' && RE_NOTE_KEY.test(p.key)) return { type: 'sense', key: p.key };
    return null;
  }

  function create(storage) {
    function read() {
      try {
        const v = JSON.parse(storage.getItem(KEY) || '[]');
        return Array.isArray(v) ? v.filter(valid) : [];
      } catch (_) { return []; }
    }
    function write(list) {
      storage.setItem(KEY, JSON.stringify(list)); // throws if the device storage is full
    }

    /* Change listeners: fn(source), source 'local' (a change made here) or 'remote' (from a linked device). */
    const listeners = new Set();
    function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
    function notify(source) { for (const fn of listeners) { try { fn(source || 'local'); } catch (_) {} } }

    /* Words removed on this device: { id: removedAt }. */
    function gone() {
      try {
        const g = JSON.parse(storage.getItem(KEY + '_gone') || '{}');
        if (!g || typeof g !== 'object' || Array.isArray(g)) return {};
        const out = {};
        for (const [id, t] of Object.entries(g)) if (typeof id === 'string' && id.length <= 40 && Number.isFinite(t)) out[id] = t;
        return out;
      } catch (_) { return {}; }
    }
    function setGone(g) { try { storage.setItem(KEY + '_gone', JSON.stringify(g)); } catch (_) {} }
    function unGone(ids) {
      const g = gone();
      let changed = false;
      for (const id of ids) if (id in g) { delete g[id]; changed = true; }
      if (changed) setGone(g);
    }

    /** Is this a well-formed saved entry? (Used for both storage and imported files.) */
    function valid(e) {
      return e && typeof e === 'object' && typeof e.raw === 'string' && e.raw.trim() &&
        e.raw.length <= MAX_RAW && typeof e.id === 'string' && e.id.length <= 40 &&
        Number.isFinite(e.savedAt) && Number.isFinite(e.updatedAt);
    }

    /** Build a clean record from pasted text: only raw and the dates come from outside. */
    function record(raw, id, savedAt, updatedAt, notes, pick, extra) {
      const x = extra || {};
      const entry = LexieParse.parseEntry(raw);
      const strongs = entry.strongs && RE_STRONGS.test(entry.strongs) ? entry.strongs : null;
      return {
        id: strongs || id || ('x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)),
        strongs,
        lemma: entry.lemma || null,
        meaning: shortMeaning(entry),
        raw,
        savedAt,
        updatedAt,
        notes: cleanNotes(notes),
        pick: cleanPick(pick),
        tags: cleanTags(x.tags),
        flag: x.flag === true,
        openedAt: cleanTime(x.openedAt),
        whole: cleanWhole(x.whole)
      };
    }

    /** The first meaning's opening definition, for the saved-words list. */
    function shortMeaning(entry) {
      const s = entry.senses[0];
      // A plain "to …" definition in the opening paragraph comes first (G2097); else the first meaning's.
      const g = entry.definition || (s ? (s.gloss || (s.children[0] && s.children[0].gloss) || '') : '');
      return g.replace(/\s+/g, ' ').trim().slice(0, 160) || null;
    }

    /** Older saved entries don't have a short meaning yet: work it out once. */
    function withMeaning(e) {
      // Older saved entries may lack a short meaning, or a lemma (before the "word:" fix): work them out again.
      if (e.meaning == null || !e.lemma) {
        const parsed = LexieParse.parseEntry(e.raw);
        if (e.meaning == null) e.meaning = shortMeaning(parsed);
        if (!e.lemma) e.lemma = parsed.lemma || null;
      }
      return e;
    }

    /** Remember which word was open last (for the Continue card). */
    function setLast(id) { try { storage.setItem(KEY + '_last', id); } catch (_) {} }
    function last() {
      const id = storage.getItem(KEY + '_last');
      return (id && get(id)) || list()[0] || null;
    }

    /** Newest first. */
    function list() {
      return read().sort((a, b) => b.updatedAt - a.updatedAt).map(withMeaning);
    }

    function get(id) {
      const e = read().find(x => x.id === id);
      return e ? withMeaning(e) : null;
    }

    /** Save pasted text. Same Strong's number (or same text) updates the old entry. Returns the record. */
    function save(raw) {
      if (typeof raw !== 'string' || !raw.trim() || raw.length > MAX_RAW) return null;
      const now = Date.now();
      const all = read();
      const rec = record(raw, null, now, now);
      const i = all.findIndex(e => e.id === rec.id || e.raw === raw);
      if (i >= 0) {
        rec.id = all[i].id;
        rec.savedAt = all[i].savedAt;
        rec.notes = cleanNotes(all[i].notes);
        rec.pick = cleanPick(all[i].pick);
        rec.tags = cleanTags(all[i].tags);
        rec.flag = all[i].flag === true;
        rec.openedAt = cleanTime(all[i].openedAt);
        all[i] = rec;
      } else {
        all.push(rec);
        if (all.length > MAX_ENTRIES) all.sort((a, b) => b.updatedAt - a.updatedAt).length = MAX_ENTRIES;
      }
      write(all);
      unGone([rec.id]);
      notify('local');
      return rec;
    }

    /** Set (or with empty text, remove) your note for one meaning. Returns the updated record. */
    function setNote(id, key, text) {
      if (!RE_NOTE_KEY.test(key)) return null;
      const all = read();
      const e = all.find(x => x.id === id);
      if (!e) return null;
      e.notes = cleanNotes(e.notes);
      const t = String(text || '').trim().slice(0, MAX_NOTE);
      if (t) e.notes[key] = t; else delete e.notes[key];
      e.updatedAt = Date.now();
      write(all);
      notify('local');
      return e;
    }

    /** Choose the short meaning: null = Default, { type: 'note' }, or { type: 'sense', key }. */
    function setPick(id, pick) {
      const all = read();
      const e = all.find(x => x.id === id);
      if (!e) return null;
      e.pick = cleanPick(pick);
      e.updatedAt = Date.now();
      write(all);
      notify('local');
      return withMeaning(e);
    }

    /** Change one saved entry (fn edits it in place); returns it, or null if it isn't there. */
    function change(id, fn, touch) {
      const all = read();
      const e = all.find(x => x.id === id);
      if (!e) return null;
      fn(e);
      if (touch !== false) e.updatedAt = Date.now();
      write(all);
      if (touch !== false) notify('local');
      return withMeaning(e);
    }

    /** Your tags for a word (tidied). Each new tag also goes to the front of your recent tags. */
    function setTags(id, tags) {
      const clean = cleanTags(tags);
      const r = change(id, e => {
        const had = new Set(cleanTags(e.tags).map(t => t.toLocaleLowerCase()));
        e.tags = clean;
        for (const t of clean) if (!had.has(t.toLocaleLowerCase())) useTag(t);
      });
      return r;
    }
    function addTag(id, tag) {
      const t = cleanTag(tag);
      if (!t) return get(id);
      // Use the spelling of a tag you already have ("grace" joins "Grace").
      const same = tagCounts().map(x => x[0]).find(x => x.toLocaleLowerCase() === t.toLocaleLowerCase()) || t;
      const e = get(id);
      return e ? setTags(id, [...(e.tags || []), same]) : null;
    }
    function removeTag(id, tag) {
      const e = get(id);
      return e ? setTags(id, (e.tags || []).filter(t => t !== tag)) : null;
    }
    /** ⚑ Reads wrongly. */
    function setFlag(id, on) { return change(id, e => { e.flag = on === true; }); }
    /** Opened just now; whole = the check found every word of the paste shown. Doesn't count as a change. */
    function markOpened(id, whole) {
      return change(id, e => { e.openedAt = Date.now(); e.whole = cleanWhole(whole); }, false);
    }

    /** Every tag in use with how many words have it: [[tag, count]], most used first. */
    function tagCounts() {
      const m = new Map();
      for (const e of read()) for (const t of cleanTags(e.tags)) m.set(t, (m.get(t) || 0) + 1);
      return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    }
    /** Your tags, most recently used first (only ones still in use). */
    function recentTags() {
      const inUse = new Set(tagCounts().map(x => x[0]));
      let r = [];
      try { r = JSON.parse(storage.getItem(KEY + '_tags') || '[]'); } catch (_) { r = []; }
      return (Array.isArray(r) ? r : []).filter(t => typeof t === 'string' && inUse.has(t));
    }
    function useTag(t) {
      let r = [];
      try { r = JSON.parse(storage.getItem(KEY + '_tags') || '[]'); } catch (_) { r = []; }
      if (!Array.isArray(r)) r = [];
      r = [t, ...r.filter(x => x !== t)].slice(0, 40);
      try { storage.setItem(KEY + '_tags', JSON.stringify(r)); } catch (_) {}
    }
    function renameRecent(from, to) {
      let r = [];
      try { r = JSON.parse(storage.getItem(KEY + '_tags') || '[]'); } catch (_) { r = []; }
      if (!Array.isArray(r)) return;
      r = [...new Set(r.map(x => (x === from ? to : x)).filter(x => x))];
      try { storage.setItem(KEY + '_tags', JSON.stringify(r)); } catch (_) {}
    }

    /** Rename a tag on every word. Renaming to a tag you already have merges the two. Returns how many words changed. */
    function renameTag(from, to) {
      const t = cleanTag(to);
      if (!t || t === from) return 0;
      const all = read();
      const existing = tagCounts().map(x => x[0]).find(x => x !== from && x.toLocaleLowerCase() === t.toLocaleLowerCase());
      const name = existing || t;
      let n = 0;
      for (const e of all) {
        const tags = cleanTags(e.tags);
        if (!tags.includes(from)) continue;
        e.tags = cleanTags(tags.map(x => (x === from ? name : x)));
        e.updatedAt = Date.now();
        n++;
      }
      if (n) { write(all); notify('local'); }
      renameRecent(from, name);
      return n;
    }
    /** Take a tag off every word (the words stay). Returns how many words changed. */
    function deleteTag(tag) {
      const all = read();
      let n = 0;
      for (const e of all) {
        const tags = cleanTags(e.tags);
        if (!tags.includes(tag)) continue;
        e.tags = tags.filter(x => x !== tag);
        e.updatedAt = Date.now();
        n++;
      }
      if (n) { write(all); notify('local'); }
      renameRecent(tag, null);
      return n;
    }

    /** The saved entry for a Strong's number ("G2424G" also finds "G2424"), or null. */
    function byStrongs(strongs) {
      if (!strongs) return null;
      // STEP writes G0976 and G2424G; a saved entry has G976 / G2424. Compare without leading zeros or a letter after.
      const norm = s => String(s || '').replace(/^([GH])0+(?=\d)/i, '$1').replace(/(\d)[A-Za-z]$/, '$1').toUpperCase();
      const want = norm(strongs);
      const e = read().find(x => x.strongs && norm(x.strongs) === want);
      return e ? withMeaning(e) : null;
    }

    function remove(id) {
      write(read().filter(e => e.id !== id));
      const g = gone();
      g[id] = Date.now();
      setGone(g);
      notify('local');
    }

    /**
     * Words from a linked device (already checked by LexieSync.fromDoc). A removal takes the word off
     * if our copy is older; a word replaces ours if it's newer. One write for the lot. Returns the ids changed.
     */
    function applyRemote(docs) {
      const all = read();
      const g = gone();
      const changed = [];
      for (const d of docs || []) {
        if (!d || typeof d.id !== 'string') continue;
        const i = all.findIndex(x => x.id === d.id);
        const mine = i >= 0 ? all[i] : null;
        if (d.deleted) {
          if (mine && mine.updatedAt < d.updatedAt) { all.splice(i, 1); changed.push(d.id); }
          if (!mine || mine.updatedAt < d.updatedAt) g[d.id] = Math.max(g[d.id] || 0, d.updatedAt);
          continue;
        }
        if (mine && mine.updatedAt >= d.updatedAt) continue;
        if (!mine && g[d.id] && g[d.id] >= d.updatedAt) continue;   // removed here after that copy was made
        let rec;
        try {
          rec = record(d.raw, d.id, Math.min(d.savedAt, Date.now()), d.updatedAt, d.notes, d.pick, {
            tags: d.tags, flag: d.flag,
            openedAt: mine ? mine.openedAt : null,
            whole: mine && mine.raw === d.raw ? mine.whole : null
          });
        } catch (_) { continue; }
        if (rec.id !== d.id) continue;   // the text's Strong's number doesn't match: not ours to use
        if (mine) all[i] = rec; else all.push(rec);
        delete g[d.id];
        changed.push(d.id);
      }
      if (changed.length) write(all);
      setGone(g);
      if (changed.length) notify('remote');
      return changed;
    }

    /**
     * The export file. With no options: every word, as it is (a full backup).
     * opts.ids: only these words, as a study set to share (opts.set names it): no ⚑, opened dates or tick,
     * and your notes and chosen meaning only with opts.notes (without them, a "My note" pick falls back to Default).
     */
    function exportJSON(opts) {
      const o = opts || {};
      const all = read();
      if (!o.ids) return JSON.stringify({ app: 'Lexie', version: 1, exported: new Date().toISOString(), entries: all }, null, 1);
      const want = new Set(o.ids);
      const entries = all.filter(e => want.has(e.id)).map(e => {
        const notes = o.notes ? cleanNotes(e.notes) : {};
        let pick = cleanPick(e.pick);
        if (!o.notes && pick && pick.type === 'note') pick = null;
        return { id: e.id, strongs: e.strongs || null, lemma: e.lemma || null, meaning: e.meaning == null ? null : e.meaning,
          raw: e.raw, savedAt: e.savedAt, updatedAt: e.updatedAt, notes, pick, tags: cleanTags(e.tags) };
      });
      const file = { app: 'Lexie', version: 1, exported: new Date().toISOString() };
      if (o.set) file.set = cleanTag(o.set) || null;
      file.entries = entries;
      return JSON.stringify(file, null, 1);
    }

    /* Backup reminder (this device only, not synced): when everything was last exported, and "not now". */
    const readTime = k => { const t = Number(storage.getItem(KEY + k)); return Number.isFinite(t) && t > 0 ? t : null; };
    function lastExport() { return readTime('_exported'); }
    function markExported(t) { try { storage.setItem(KEY + '_exported', String(t || Date.now())); } catch (_) {} }
    function backupSnooze() { return readTime('_backupSnooze'); }
    function snoozeBackup(until) { try { storage.setItem(KEY + '_backupSnooze', String(until)); } catch (_) {} }
    /** What the reminder needs: how many words, the first saved, the last change (a word, note, tag, ⚑ or removal). */
    function backupFacts() {
      const all = read();
      let firstSaved = null, lastChange = null;
      for (const e of all) {
        if (firstSaved == null || e.savedAt < firstSaved) firstSaved = e.savedAt;
        if (lastChange == null || e.updatedAt > lastChange) lastChange = e.updatedAt;
      }
      for (const t of Object.values(gone())) if (lastChange == null || t > lastChange) lastChange = t;
      return { count: all.length, firstSaved, lastChange, lastExport: lastExport(), snoozedUntil: backupSnooze() };
    }

    /** Merge entries from an exported file. Newer versions win. Returns counts. */
    function importJSON(text) {
      let data;
      try { data = JSON.parse(text); } catch (_) { throw new Error('This isn’t a Lexie export file.'); }
      if (!data || data.app !== 'Lexie' || !Array.isArray(data.entries)) throw new Error('This isn’t a Lexie export file.');
      const all = read();
      const out = { added: 0, updated: 0, skipped: 0 };
      for (const e of data.entries.slice(0, MAX_ENTRIES)) {
        if (!valid(e)) { out.skipped++; continue; }
        const rec = record(e.raw, /^[A-Za-z0-9_-]{1,40}$/.test(e.id) ? e.id : null,
          Math.min(e.savedAt, Date.now()), Math.min(e.updatedAt, Date.now()), e.notes, e.pick,
          { tags: e.tags, flag: e.flag, openedAt: e.openedAt, whole: e.whole });
        const i = all.findIndex(x => x.id === rec.id || x.raw === rec.raw);
        if (i < 0) { all.push(rec); out.added++; }
        else if (rec.updatedAt > all[i].updatedAt) { rec.id = all[i].id; all[i] = rec; out.updated++; }
        else out.skipped++;
      }
      write(all);
      if (out.added || out.updated) { unGone(all.map(e => e.id)); notify('local'); }
      return out;
    }

    return { list, get, save, setNote, setPick, byStrongs, remove, exportJSON, importJSON, setLast, last,
      setTags, addTag, removeTag, setFlag, markOpened, tagCounts, recentTags, renameTag, deleteTag,
      onChange, gone, applyRemote, lastExport, markExported, backupSnooze, snoozeBackup, backupFacts,
      KEY, noteKey: path => path.join('-') };
  }

  let store = null;
  try { store = create(global.localStorage); } catch (_) { store = null; }
  /** A date in Australian short form, day/month/year: 15/12/26. */
  function shortDate(t) {
    const d = new Date(t);
    if (isNaN(d)) return '';
    const two = n => String(n).padStart(2, '0');
    return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${two(d.getFullYear() % 100)}`;
  }

  global.LexieStore = Object.assign(store || {}, { create, shortDate, cleanTag, cleanTags, MAX_TAGS, MAX_TAG });
})(window);
