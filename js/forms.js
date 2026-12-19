/* Lexie word forms: "form in plain words" for New Testament Greek words.
 *
 * data/forms.json (word form -> grammar codes) and data/morph.json (code -> plain
 * phrase + description) are built by tools/build_forms.py from STEPBible's TAGNT and
 * TEGMC (STEPBible.org, based on work at Tyndale House Cambridge, CC BY 4.0).
 * They load the first time a word card asks for them.
 */
(function (global) {
  'use strict';
  let loading = null, FORMS = null, MORPH = null, BARE = null, LEMMAS = null;

  /** Same as key() in tools/build_forms.py: NFC, lower case, grave → acute, Greek letters and marks only. */
  function key(word) {
    let w = word.normalize('NFD').replace(/̀/g, '́');
    w = w.replace(/[^Ͱ-Ͽἀ-῿̀-ͯ]/g, '');
    return w.normalize('NFC').toLowerCase().replace(/ς/g, 'σ');
  }
  const bare = k => k.normalize('NFD').replace(/[̀-ͯ]/g, '');

  function load() {
    if (!loading) {
      loading = Promise.all([
        fetch('data/forms.json?v=2').then(r => r.json()),
        fetch('data/morph.json?v=2').then(r => r.json()),
        fetch('data/lemmas.json?v=1').then(r => r.json())
      ]).then(([f, m, l]) => {
        FORMS = f.f;
        MORPH = m.m;
        LEMMAS = l.l;
        BARE = new Map();
        for (const k of Object.keys(FORMS)) {
          const b = bare(k);
          if (!BARE.has(b)) BARE.set(b, []);
          BARE.get(b).push(k);
        }
      }).catch(e => { loading = null; throw e; });
    }
    return loading;
  }

  /** "Verb Aorist Active Indicative 3rd Singular" → "verb, aorist, active, indicative, 3rd person singular" */
  function plainPhrase(gloss) {
    const words = gloss.trim().toLowerCase().split(/\s+/);
    const out = [];
    for (let i = 0; i < words.length; i++) {
      const w = words[i], next = words[i + 1];
      if (/^(1st|2nd|3rd)$/.test(w) && /^(singular|plural)$/.test(next || '')) {
        out.push(`${w} person ${next}`);
        i++;
      } else out.push(w);
    }
    return out.join(', ');
  }

  /** Explain one grammar code; compound codes ("A-NUI + G3638=A-NUI") are explained part by part. */
  function explain([code, strongs]) {
    const parts = code.split(' + ').map(p => p.replace(/^G\d+[A-Za-z]?=/, ''));
    const known = parts.map(p => MORPH[p]).filter(Boolean);
    const lem = (strongs && (LEMMAS[strongs] || LEMMAS[strongs.replace(/[A-Za-z]$/, '')])) || null;
    const out = { code, strongs: strongs || null, lemma: lem ? lem[0] : null, gloss: lem ? lem[1] : null };
    if (!known.length) return Object.assign(out, { phrase: code, description: '', example: '' });
    return Object.assign(out, {
      phrase: known.map(m => plainPhrase(m[0])).join(' + '),
      description: known.map(m => m[1]).join(' + '),
      example: known.length === 1 ? (known[0][2] || '') : ''
    });
  }

  /** STEP Bible's dictionary form and short gloss for a Strong's number, once the data has loaded. */
  function glossFor(strongs) {
    if (!LEMMAS || !strongs) return null;
    const l = LEMMAS[strongs] || LEMMAS[strongs.replace(/[A-Za-z]$/, '')];
    return l ? { lemma: l[0], gloss: l[1] } : null;
  }

  /**
   * Look a word up. Resolves to { readings: [{code, strongs, lemma, gloss, phrase, description, example}], loose }
   * (loose = matched only without accent marks), or { readings: [] } if it isn't an NT form.
   */
  async function lookup(word) {
    await load();
    const k = key(word);
    let codes = FORMS[k], loose = false;
    if (!codes) {
      const alts = BARE.get(bare(k)) || [];
      if (alts.length) {
        const seen = new Set();
        codes = alts.flatMap(a => FORMS[a]).filter(r => !seen.has(r.join('|')) && seen.add(r.join('|')));
        loose = true;
      }
    }
    return { readings: (codes || []).slice(0, 4).map(explain), more: codes ? Math.max(0, codes.length - 4) : 0, loose };
  }

  /* Dictionary forms (step 17): τελέω, ἀποτελέω … are how dictionaries list a word, but that exact spelling may
   * never occur in the New Testament text, so lookup() finds nothing. STEP's list of dictionary forms does. */
  let LEMMA_KEYS = null, LEMMA_BARE = null;
  function lemmaIndex() {
    if (LEMMA_KEYS) return;
    LEMMA_KEYS = new Map();
    LEMMA_BARE = new Map();
    const add = (m, k, s) => { if (!m.has(k)) m.set(k, []); m.get(k).push(s); };
    for (const [s, l] of Object.entries(LEMMAS)) {
      if (!Array.isArray(l) || !l[0]) continue;
      const k = key(l[0]);
      add(LEMMA_KEYS, k, s);
      add(LEMMA_BARE, bare(k), s);
    }
  }
  /**
   * Is this word a dictionary form of a New Testament word? Resolves to
   * { entries: [{ strongs, lemma, gloss }], loose, listedAs } (loose = matched only without accent marks; listedAs = STEP
   * lists the word with the other ending, -ω or -ομαι: Thayer's ὑποκρίνομαι is STEP's ὑποκρίνω); entries is empty if not.
   */
  async function dictionary(word) {
    await load();
    lemmaIndex();
    const k = key(word);
    let ids = LEMMA_KEYS.get(k) || [], loose = false, listedAs = null;
    if (!ids.length) { ids = LEMMA_BARE.get(bare(k)) || []; loose = ids.length > 0; }
    if (!ids.length) {
      const b = bare(k);
      const other = /ομαι$/.test(b) ? b.replace(/ομαι$/, 'ω') : /ω$/.test(b) ? b.replace(/ω$/, 'ομαι') : null;
      ids = (other && LEMMA_BARE.get(other)) || [];
      if (ids.length) listedAs = LEMMAS[ids[0]][0];
    }
    return { entries: ids.slice(0, 4).map(s => ({ strongs: s, lemma: LEMMAS[s][0], gloss: LEMMAS[s][1] })), loose, listedAs };
  }

  global.LexieForms = { lookup, dictionary, key, plainPhrase, load, glossFor, ready: () => !!LEMMAS };
})(window);
