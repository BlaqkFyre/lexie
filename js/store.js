/* Lexie store: entries saved on this device (localStorage), with Export and Import.
 *
 * Each saved entry keeps the pasted text exactly as pasted (raw); everything else
 * (lemma, Strong's number) is worked out again from it, never trusted from a file.
 * One entry per Strong's number: saving the same word again updates it.
 * Imported files are untrusted: every field is checked, and anything odd is skipped.
 */
(function (global) {
  'use strict';
  const KEY = 'lexie_entries_v1';
  const MAX_RAW = 200000;       // characters per entry
  const MAX_ENTRIES = 2000;
  const RE_STRONGS = /^[GH]\d{1,5}$/;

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
    function record(raw, id, savedAt, updatedAt) {
      const entry = LexieParse.parseEntry(raw);
      const strongs = entry.strongs && RE_STRONGS.test(entry.strongs) ? entry.strongs : null;
      return {
        id: strongs || id || ('x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)),
        strongs,
        lemma: entry.lemma || null,
        raw,
        savedAt,
        updatedAt
      };
    }

    /** Newest first. */
    function list() {
      return read().sort((a, b) => b.updatedAt - a.updatedAt);
    }

    function get(id) {
      return read().find(e => e.id === id) || null;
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
        all[i] = rec;
      } else {
        all.push(rec);
        if (all.length > MAX_ENTRIES) all.sort((a, b) => b.updatedAt - a.updatedAt).length = MAX_ENTRIES;
      }
      write(all);
      return rec;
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
          Math.min(e.savedAt, Date.now()), Math.min(e.updatedAt, Date.now()));
        const i = all.findIndex(x => x.id === rec.id || x.raw === rec.raw);
        if (i < 0) { all.push(rec); out.added++; }
        else if (rec.updatedAt > all[i].updatedAt) { rec.id = all[i].id; all[i] = rec; out.updated++; }
        else out.skipped++;
      }
      write(all);
      return out;
    }

    return { list, get, save, remove, exportJSON, importJSON, KEY };
  }

  let store = null;
  try { store = create(global.localStorage); } catch (_) { store = null; }
  global.LexieStore = Object.assign(store || {}, { create });
})(window);
