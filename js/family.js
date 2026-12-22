/* Lexie word families ("Related words", step 14b).
 *
 * Related words come only from each entry's own text:
 *  - "Comes from": the first bracket in the head that starts with a Greek word: "(τέλος)", "(κῆρυξ, which see)", "(from ζάω, ζῶ)";
 *  - "Compare: …": a list of Greek words, usually at the end of the last meaning: "(Compare: ἀποτελέω, διατελέω …)".
 * Grammar cross-references ("see εἰς, A. I. 5 b.") are not relatives, so they don't count.
 * Each word is matched to a New Testament word by STEP's dictionary forms (LexieForms.dictionary, which also tries the
 * other ending, -ω / -ομαι); words that aren't New Testament words are left out. Links go both ways: a saved word whose
 * Comes from or Compare names this word is related too.
 * Nothing is stored: it's worked out from the saved text, so Export, Import and sync need no change.
 */
(function (global) {
  'use strict';
  const RE_GK_WORD = /(?<![\u0370-\u03FF\u1F00-\u1FFF\u0300-\u036F])[\u0370-\u03FF\u1F00-\u1FFF][\u0370-\u03FF\u1F00-\u1FFF\u0300-\u036F]*(?![-\u0370-\u03FF\u1F00-\u1FFF\u0300-\u036F])/g; // whole words; "εὐ-, συν-" are only prefixes
  const RE_GK_START = /^[\u0370-\u03FF\u1F00-\u1FFF][\u0370-\u03FF\u1F00-\u1FFF\u0300-\u036F]*/;

  /** "G0601" and "G2424G" → "G601", "G2424" (as a saved entry writes it). */
  const normStrongs = s => String(s || '').replace(/^([GH])0+(?=\d)/i, '$1').replace(/(\d)[A-Za-z]$/, '$1').toUpperCase();

  const namedCache = new Map();
  /** The Greek words an entry names as relatives, in order: [{ word, how: 'from' | 'compare' }]. */
  function named(raw) {
    if (typeof raw !== 'string') return [];
    if (namedCache.has(raw)) return namedCache.get(raw);
    const out = [];
    const entry = LexieParse.parseEntry(raw);
    const head = (entry.sections.find(s => s.type === 'head') || { lines: [] }).lines.join('');
    const own = entry.lemma ? LexieParse.matchKey(entry.lemma) : null;
    const add = (word, how) => {
      if (own && LexieParse.matchKey(word) === own) return;
      if (!out.some(x => x.word === word)) out.push({ word, how });
    };
    for (const g of LexieLayout.topGroups(head)) {
      // "(τέλος)", "(from ζάω, ζῶ)"
      const m = head.slice(g.start + 1, g.end - 1).trim().replace(LexieLayout.RE_ORIGIN, '').match(RE_GK_START);
      if (m) { add(m[0], 'from'); break; }
    }
    for (const m of raw.matchAll(/\bCompare:\s*([^)\n]*)/g)) for (const w of m[1].match(RE_GK_WORD) || []) add(w, 'compare');
    if (namedCache.size > 500) namedCache.clear();
    namedCache.set(raw, out);
    return out;
  }

  const resolveCache = new Map();
  /** A word's New Testament dictionary form: { strongs, lemma, gloss } or null. */
  function resolve(word) {
    if (!resolveCache.has(word)) {
      resolveCache.set(word, LexieForms.dictionary(word).then(async d => {
        // Thayer writes συν- in full ("συνχαίρω"); STEP writes it as it's spoken ("συγχαίρω").
        const alt = word.normalize('NFC').replace(/^συν(?=[γκχξ])/, 'συγ').replace(/^συν(?=[βπφψμ])/, 'συμ').replace(/^συν(?=λ)/, 'συλ');
        const e = d.entries[0] || (alt !== word.normalize('NFC') ? (await LexieForms.dictionary(alt)).entries[0] : null);
        return e ? { strongs: normStrongs(e.strongs), lemma: e.lemma, gloss: e.gloss } : null;
      }).catch(() => { resolveCache.delete(word); return null; }));
    }
    return resolveCache.get(word);
  }

  /** A saved word's relatives, resolved: [{ word, how, strongs, lemma, gloss }]. */
  async function resolvedFor(raw) {
    const out = [];
    for (const n of named(raw)) {
      const r = await resolve(n.word);
      if (r && !out.some(x => x.strongs === r.strongs)) out.push(Object.assign({}, n, r));
    }
    return out;
  }

  /**
   * Related words for an entry, with the saved ones marked:
   * [{ word, how: 'from' | 'compare' | 'to', strongs, lemma, gloss, saved }] ('to' = that saved word comes from this one).
   * rec: { raw, strongs }; saved: the saved words (LexieStore.list()).
   */
  async function forEntry(rec, saved) {
    const me = normStrongs(rec.strongs);
    const byStrongs = new Map((saved || []).filter(e => e.strongs).map(e => [normStrongs(e.strongs), e]));
    const out = [];
    for (const r of await resolvedFor(rec.raw)) {
      if (r.strongs === me) continue;
      out.push(Object.assign(r, { saved: byStrongs.get(r.strongs) || null }));
    }
    if (me) {
      for (const e of saved || []) {
        const s = normStrongs(e.strongs);
        if (!e.strongs || s === me || out.some(x => x.strongs === s)) continue;
        const hit = (await resolvedFor(e.raw)).find(x => x.strongs === me);
        if (hit) out.push({ word: e.lemma, how: hit.how === 'from' ? 'to' : 'compare', strongs: s, lemma: e.lemma, gloss: null, saved: e });
      }
    }
    return out;
  }

  /** For the Library: how many saved relatives each saved word has. Map id → count (words with none left out). */
  async function counts(saved) {
    const list = (saved || []).filter(e => e.strongs);
    const links = new Map(list.map(e => [e.id, new Set()]));
    const idOf = new Map(list.map(e => [normStrongs(e.strongs), e.id]));
    for (const e of list) {
      for (const r of await resolvedFor(e.raw)) {
        const other = idOf.get(r.strongs);
        if (!other || other === e.id) continue;
        links.get(e.id).add(other);
        links.get(other).add(e.id);
      }
    }
    const out = new Map();
    for (const [id, set] of links) if (set.size) out.set(id, set.size);
    return out;
  }

  const HOW = { from: 'comes from', compare: 'compare', to: 'comes from this word' };

  global.LexieFamily = { named, resolve, forEntry, counts, normStrongs, HOW };
})(window);
