/* Lexie store: entries saved on this device (localStorage), with Export and Import.
 *
 * Each saved entry keeps the pasted text exactly as pasted (raw); everything else
 * (lemma, Strong's number) is worked out again from it, never trusted from a file.
 * One entry per Strong's number: saving the same word again updates it (and keeps your notes).
 * notes: your own one-line summaries, by meaning (key = the sense path, e.g. "2-α").
 * pick: which short meaning to show: none (Default: Thayer, or STEP's gloss as a fallback),
 *   { type: 'note' } (your first note) or { type: 'sense', key: '2-α' } (a meaning you picked).
 * Imported files are untrusted: every field is checked, and anything odd is skipped.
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

    /** Is this a well-formed saved entry? (Used for both storage and imported files.) */
    function valid(e) {
      return e && typeof e === 'object' && typeof e.raw === 'string' && e.raw.trim() &&
        e.raw.length <= MAX_RAW && typeof e.id === 'string' && e.id.length <= 40 &&
        Number.isFinite(e.savedAt) && Number.isFinite(e.updatedAt);
    }

    /** Build a clean record from pasted text: only raw and the dates come from outside. */
    function record(raw, id, savedAt, updatedAt, notes, pick) {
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
        pick: cleanPick(pick)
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
        all[i] = rec;
      } else {
        all.push(rec);
        if (all.length > MAX_ENTRIES) all.sort((a, b) => b.updatedAt - a.updatedAt).length = MAX_ENTRIES;
      }
      write(all);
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
      return withMeaning(e);
    }

    /** The saved entry for a Strong's number ("G2424G" also finds "G2424"), or null. */
    function byStrongs(strongs) {
      if (!strongs) return null;
      const base = strongs.replace(/[A-Za-z]$/, '');
      const e = read().find(x => x.strongs === strongs || x.strongs === base);
      return e ? withMeaning(e) : null;
    }

    function remove(id) {
      write(read().filter(e => e.id !== id));
    }

    function exportJSON() {
      return JSON.stringify({ app: 'Lexie', version: 1, exported: new Date().toISOString(), entries: read() }, null, 1);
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
          Math.min(e.savedAt, Date.now()), Math.min(e.updatedAt, Date.now()), e.notes, e.pick);
        const i = all.findIndex(x => x.id === rec.id || x.raw === rec.raw);
        if (i < 0) { all.push(rec); out.added++; }
        else if (rec.updatedAt > all[i].updatedAt) { rec.id = all[i].id; all[i] = rec; out.updated++; }
        else out.skipped++;
      }
      write(all);
      return out;
    }

    return { list, get, save, setNote, setPick, byStrongs, remove, exportJSON, importJSON, setLast, last, KEY, noteKey: path => path.join('-') };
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

  global.LexieStore = Object.assign(store || {}, { create, shortDate });
})(window);
