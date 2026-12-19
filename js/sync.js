/* Lexie sync rules: how a saved word on this device and its copy in the cloud are merged.
 * Plain functions (no Firebase), used by cloud.js and by the tests.
 *
 * Each word is one cloud document: { raw, savedAt, updatedAt, notes, pick, tags, flag, deleted }.
 * A removed word stays as a small marker { deleted: true, updatedAt }, so another device that still
 * has it doesn't bring it back. The newer updatedAt wins, as Import does; a removal wins over an
 * older copy, and saving the word again later brings it back.
 * openedAt and the tick ("whole") stay on each device; Settings aren't synced.
 */
(function (global) {
  'use strict';

  /** Sync codes: 24 letters and digits with no look-alikes (no I, O, 0, 1); about 120 bits. */
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const CODE_LEN = 24;
  const RE_CODE = new RegExp('^[' + CODE_CHARS + ']{' + CODE_LEN + '}$');
  const RE_ID = /^[A-Za-z0-9_-]{1,40}$/;
  const MAX_RAW = 200000;

  function newCode(random) {
    const a = new Uint8Array(CODE_LEN);
    (random || (x => crypto.getRandomValues(x)))(a);
    // 256 is a multiple of 32, so every character is equally likely.
    return [...a].map(x => CODE_CHARS[x % CODE_CHARS.length]).join('');
  }
  /** A typed or pasted code, tidied: spaces and dashes removed, capitals. null if it isn't a code. */
  function cleanCode(text) {
    const c = String(text || '').toUpperCase().replace(/[\s-]+/g, '');
    return RE_CODE.test(c) ? c : null;
  }
  /** "ABCD EFGH …": easier to read out or type. */
  const showCode = c => (c.match(/.{1,4}/g) || []).join(' ');
  /** The link that joins another device: …/lexie/#link=CODE */
  const linkFor = (base, code) => base.replace(/#.*$/, '') + '#link=' + code;
  /** The code in a page address, if any. */
  function codeFromHash(hash) {
    const m = /^#link=([A-Za-z0-9 -]+)$/.exec(hash || '');
    return m ? cleanCode(decodeURIComponent(m[1])) : null;
  }

  const num = t => (Number.isFinite(t) && t > 0 ? t : 0);

  /**
   * What to do with one word. local: the saved entry, or { deleted: true, updatedAt } if it was removed
   * here, or null. remote: the cloud document, or null. Returns 'push' (send ours), 'pull' (take theirs)
   * or 'same'.
   */
  function decide(local, remote) {
    if (!local && !remote) return 'same';
    if (!remote) return local ? 'push' : 'same';
    if (!local) return remote.deleted ? 'same' : 'pull';
    const l = num(local.updatedAt), r = num(remote.updatedAt);
    if (l > r) return 'push';
    if (r > l) return 'pull';
    return 'same';
  }

  /** The cloud document for a saved entry (or a removal marker). */
  function toDoc(e) {
    if (e.deleted) return { deleted: true, updatedAt: num(e.updatedAt) || Date.now() };
    return {
      raw: e.raw,
      savedAt: num(e.savedAt),
      updatedAt: num(e.updatedAt),
      notes: e.notes && typeof e.notes === 'object' && !Array.isArray(e.notes) ? e.notes : {},
      pick: e.pick || null,
      tags: Array.isArray(e.tags) ? e.tags : [],
      flag: e.flag === true,
      deleted: false
    };
  }

  /**
   * A cloud document checked before it's used (the cloud is untrusted, like an imported file).
   * Returns { deleted: true, updatedAt } or the fields for LexieStore, or null if it's unusable.
   * The store tidies notes and tags further and works the lemma and Strong's number out again from raw.
   */
  function fromDoc(id, d) {
    if (!RE_ID.test(id || '') || !d || typeof d !== 'object') return null;
    const updatedAt = num(d.updatedAt);
    if (!updatedAt) return null;
    if (d.deleted === true) return { id, deleted: true, updatedAt };
    if (typeof d.raw !== 'string' || !d.raw.trim() || d.raw.length > MAX_RAW) return null;
    return {
      id,
      raw: d.raw,
      savedAt: num(d.savedAt) || updatedAt,
      updatedAt,
      notes: d.notes && typeof d.notes === 'object' && !Array.isArray(d.notes) ? d.notes : {},
      pick: d.pick && typeof d.pick === 'object' ? d.pick : null,
      tags: Array.isArray(d.tags) ? d.tags : [],
      flag: d.flag === true
    };
  }

  /**
   * Which local words to send: ones the cloud doesn't have, or has an older copy of.
   * entries: saved entries; gone: { id: removedAt } for words removed here; remote: Map id → { updatedAt, deleted }.
   */
  function toPush(entries, gone, remote) {
    const out = [];
    for (const e of entries) if (decide(e, remote.get(e.id) || null) === 'push') out.push(e.id);
    for (const [id, at] of Object.entries(gone || {})) {
      const r = remote.get(id);
      if (r && !r.deleted && decide({ deleted: true, updatedAt: at }, r) === 'push') out.push(id);
    }
    return out;
  }

  global.LexieSync = { CODE_CHARS, CODE_LEN, newCode, cleanCode, showCode, linkFor, codeFromHash, decide, toDoc, fromDoc, toPush };
})(window);
