/* Lexie meaning: the one short meaning shown for a saved word, everywhere
 * (saved list, Continue card, At a glance, and word cards for that word).
 *
 *   Default : Thayer, as Lexie reads it (a "to …" definition in the opening, else the
 *             first meaning's gloss). If Lexie couldn't read one, STEP Bible's short gloss.
 *   My note : your first note, in outline order.
 *   Picked  : a meaning you chose with ☆ Use in At a glance.
 * A pick that no longer matches (e.g. the note was removed) falls back to Default.
 */
(function (global) {
  'use strict';
  const cache = new Map();

  function parsed(rec) {
    const k = rec.id + '|' + rec.raw.length + '|' + rec.raw.slice(0, 40);
    if (!cache.has(k)) cache.set(k, LexieParse.parseEntry(rec.raw));
    return cache.get(k);
  }

  /** Every sense in outline order, with its key ("2-α"). */
  function outline(senses, path, out) {
    path = path || []; out = out || [];
    for (const s of senses) {
      const p = path.concat(s.label);
      out.push({ key: p.join('-'), sense: s });
      outline(s.children, p, out);
    }
    return out;
  }

  const tidy = t => (t || '').replace(/\s+/g, ' ').trim().slice(0, 160);

  /** The text a sense stands for: its gloss, else the start of its text. */
  function senseText(s) {
    if (s.gloss && s.gloss.trim()) return tidy(s.gloss);
    const body = (s.lead + s.rest + s.more.join('')).replace(/^\s*[:;,.]\s*/, '');
    return tidy(body.split(/[;:]/)[0]);
  }

  function defaultMeaning(rec) {
    if (rec.meaning) return { text: rec.meaning, source: 'thayer' };
    const g = global.LexieForms && LexieForms.glossFor(rec.strongs);
    if (g && g.gloss) return { text: g.gloss, source: 'step' };
    return { text: null, source: null };
  }

  function firstNote(rec) {
    const notes = rec.notes || {};
    if (!Object.keys(notes).length) return null;
    for (const { key } of outline(parsed(rec).senses)) if (notes[key]) return { key, text: tidy(notes[key]) };
    const k = Object.keys(notes)[0];
    return { key: k, text: tidy(notes[k]) };
  }

  function pickedSense(rec) {
    const pick = rec.pick;
    if (!pick || pick.type !== 'sense') return null;
    const hit = outline(parsed(rec).senses).find(o => o.key === pick.key);
    return hit ? { key: hit.key, text: senseText(hit.sense) } : null;
  }

  /** The meaning to show, and where it came from: 'picked' | 'note' | 'thayer' | 'step' | null. */
  function effective(rec) {
    if (!rec) return { text: null, source: null };
    const pick = rec.pick;
    if (pick && pick.type === 'sense') {
      const p = pickedSense(rec);
      if (p && p.text) return { text: p.text, source: 'picked', key: p.key };
    }
    if (pick && pick.type === 'note') {
      const n = firstNote(rec);
      if (n) return { text: n.text, source: 'note', key: n.key };
    }
    return defaultMeaning(rec);
  }

  const LABELS = { picked: '☆ picked', note: '✎ your note', thayer: 'Thayer', step: 'STEP Bible' };

  global.LexieMeaning = { effective, defaultMeaning, firstNote, senseText, outline, LABELS };
})(window);
