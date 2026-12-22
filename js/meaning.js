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

  /** A quote mark whose partner was cut off ("join words together, i. e. "to say") is left out of a short line. */
  const quotes = t => ((t.match(/"/g) || []).length % 2 ? t.replace(/"/g, '') : t);
  const tidy = t => quotes((t || '').replace(/\s+/g, ' ').trim().slice(0, 160));

  /* ---------- Quick reads: a meaning whose title is only a grammar label ----------
   * εὐαγγελίζω's meanings are "In the active", "Passive", "as deponent middle": labels, not definitions.
   * For those, At a glance adds the start of the meaning's first use, in Thayer's words. */
  const RE_LABEL = /\b(active|passive|middle|deponent|transitive|intransitive|absolutely|impersonal(?:ly)?|with (?:the )?(?:dative|accusative|genitive|infinitive))\b/i;

  // A title that only says how the word is used ("metaphorically", "universally", "used emphatically").
  const RE_USAGE = /^\s*(?:used\s+)?(?:metaphorically|figuratively|tropically|universally|properly|specifically|generally|absolutely|emphatically)[\s,.]*$/i;

  /** Is this title only a label (grammar, or how it's used) rather than a definition? */
  function isLabel(gloss) {
    return !!gloss && !/^\s*to [a-z]/.test(gloss) && (RE_LABEL.test(gloss) || RE_USAGE.test(gloss));
  }

  /** The start of a meaning's first use: its own words, without a leading aside, up to the first ":" or verse. */
  function quickRead(s, max) {
    max = max || 64;
    let body = s.rest + s.more.join('');
    const ws = body.match(/^\s*/)[0].length;
    const g0 = LexieLayout.topGroups(body)[0];
    if (g0 && g0.start === ws && /^(classical|grammar)$/.test(LexieLayout.classify(body.slice(g0.start, g0.end)))) body = body.slice(g0.end);
    body = body.replace(/^\s*[:;,]/, '');
    const row = LexieLayout.splitRows(body).find(r => r.text.trim());
    if (!row) return '';
    let text = '';
    for (const sp of LexieTokens.tokenize(row.text)) {
      if (sp.type === 'ref' || sp.type === 'sigla') break;
      text += sp.text;
    }
    text = text.split(':')[0].replace(/\s+/g, ' ').replace(/[\s,;.(]+$/, '').trim();
    if (!/[a-z]{3}/i.test(text)) return ''; // only a Greek word or two: nothing to read
    text = quotes(text);
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    return cut.slice(0, cut.lastIndexOf(' ')) + ' …';
  }

  /** The quick read for a sense, only when its title is a label ('' otherwise). */
  function labelHint(s) {
    return isLabel(s.gloss) ? quickRead(s) : '';
  }

  /** The text a sense stands for: its gloss (with the quick read when the gloss is only a label), else the start of its text. */
  function senseText(s) {
    if (s.gloss && s.gloss.trim()) {
      const h = labelHint(s);
      return tidy(h ? s.gloss + ' · ' + h : s.gloss);
    }
    const body = (s.lead + s.rest + s.more.join('')).replace(/^\s*[:;,.]\s*/, '');
    return tidy(body.split(/[;:]/)[0]);
  }

  /* ---------- Default: Thayer's own definition ----------
   * The one at the top of the entry, before meaning 1, when there is one (Luke, 22 Dec 2026): ἔλεος "mercy", ζωή "life",
   * δύναμις "strength, ability, power". Else the first meaning; under a heading like λόγος's "As respects speech", the
   * first real definition below it. Worked out from the text each time, so better reading reaches words already saved. */
  const RE_HEADING = /^\s*as\s+(?:respects|regards|to)\b/i;
  const fromEntry = new WeakMap();
  function topDefinition(entry) {
    if (entry.definition) return entry.definition;
    const head = entry.sections.find(s => s.type === 'head');
    if (!head || !global.LexieRender) return '';
    // The rows Forms and origin labels Meaning; not a note on the word's origin ("properly, a collecting, collection …").
    const row = LexieRender.formRows(head.lines.join('')).find(r => r.kind === 'meaning' && !/^[\s,;]*(?:properly|primarily)\b/.test(r.text));
    return row ? row.text.replace(/^[\s,;]+/, '').split(/[;(]|:(?!\d)|,\s*Vulg\./)[0].replace(/[\s,.]+$/, '') : '';
  }
  function thayerMeaning(entry) {
    if (!fromEntry.has(entry)) {
      let s = entry.senses[0];
      while (s && s.children[0] && (!s.gloss || RE_HEADING.test(s.gloss))) s = s.children[0];
      fromEntry.set(entry, tidy(topDefinition(entry) || (s && s.gloss) || '') || null);
    }
    return fromEntry.get(entry);
  }

  function defaultMeaning(rec) {
    const text = rec.raw ? thayerMeaning(parsed(rec)) : rec.meaning;
    if (text) return { text, source: 'thayer' };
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

  global.LexieMeaning = { effective, defaultMeaning, thayerMeaning, firstNote, senseText, outline, LABELS, quotes, isLabel, quickRead, labelHint };
})(window);
