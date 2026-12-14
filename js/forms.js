/* Lexie word forms: "form in plain words" for New Testament Greek words.
 *
 * data/forms.json (word form -> grammar codes) and data/morph.json (code -> plain
 * phrase + description) are built by tools/build_forms.py from STEPBible's TAGNT and
 * TEGMC (STEPBible.org, based on work at Tyndale House Cambridge, CC BY 4.0).
 * They load the first time a word card asks for them.
 */
(function (global) {
  'use strict';
  let loading = null, FORMS = null, MORPH = null, BARE = null;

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
        fetch('data/forms.json?v=1').then(r => r.json()),
        fetch('data/morph.json?v=1').then(r => r.json())
      ]).then(([f, m]) => {
        FORMS = f.f;
        MORPH = m.m;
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
  function explain(code) {
    const parts = code.split(' + ').map(p => p.replace(/^G\d+[A-Za-z]?=/, ''));
    const known = parts.map(p => MORPH[p]).filter(Boolean);
    if (!known.length) return { code, phrase: code, description: '' };
    return {
      code,
      phrase: known.map(m => plainPhrase(m[0])).join(' + '),
      description: known.map(m => m[1]).join(' + ')
    };
  }

  /**
   * Look a word up. Resolves to { readings: [{code, phrase, description}], loose }
   * (loose = matched only without accent marks), or { readings: [] } if it isn't an NT form.
   */
  async function lookup(word) {
    await load();
    const k = key(word);
    let codes = FORMS[k], loose = false;
    if (!codes) {
      const alts = BARE.get(bare(k)) || [];
      if (alts.length) {
        codes = [...new Set(alts.flatMap(a => FORMS[a]))];
        loose = true;
      }
    }
    return { readings: (codes || []).slice(0, 4).map(explain), more: codes ? Math.max(0, codes.length - 4) : 0, loose };
  }

  global.LexieForms = { lookup, key, plainPhrase, load };
})(window);
