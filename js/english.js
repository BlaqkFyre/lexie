/* Lexie English words: the word most used for a Greek word in the New Testament ("grace", 131 of 155 times).
 *
 * data/english.json is counted from STEPBible's TAGNT by tools/build_english.py (STEPBible.org, based on work at
 * Tyndale House Cambridge, CC BY 4.0): Strong's number -> [times in the NT, [[English word, times], …]].
 * These are STEP's renderings, not one Bible version's. Loaded the first time it's needed.
 */
(function (global) {
  'use strict';
  let loading = null, WORDS = null;
  function load() {
    if (!loading) {
      loading = fetch('data/english.json?v=1').then(r => { if (!r.ok) throw new Error('english.json ' + r.status); return r.json(); })
        .then(d => { WORDS = d.e; }).catch(e => { loading = null; throw e; });
    }
    return loading;
  }
  /** "G0602" and "G2424G" → "G602", "G2424". */
  const num = s => { const m = /^G0*(\d+)/i.exec(s || ''); return m ? 'G' + m[1] : null; };
  /** { word, count, total, list: [[word, count], …] }, or null (not a New Testament word, or not loaded yet). */
  function peek(strongs) {
    const e = WORDS && WORDS[num(strongs)];
    return e && e[1].length ? { word: e[1][0][0], count: e[1][0][1], total: e[0], list: e[1] } : null;
  }
  async function get(strongs) { await load(); return peek(strongs); }
  global.LexieEnglish = { load, get, peek };
})(window);
