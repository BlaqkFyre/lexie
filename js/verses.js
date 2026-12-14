/* Lexie verses: the text shown when you hover or tap a verse chip.
 *
 * NET (default): fetched from labs.bible.org one verse at a time, as in Luke's
 *   decision-wheel app. NET terms (netbible.com/copyright): non-commercial quoting is
 *   allowed with "(NET)" linked to netbible.org and the copyright notice.
 * KJV (option): fetched from bible-api.com (public-domain text).
 * Verses seen once are remembered on the device, so they also work offline.
 * Nothing is bundled or downloaded with the app.
 */
(function (global) {
  'use strict';
  const CACHE_KEY = 'lexie_verses_v1', PREF_KEY = 'lexie_bible';
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {}; } catch (_) { cache = {}; }

  // BLB book keys -> OSIS names used by STEP Bible links.
  const OSIS = {
    gen: 'Gen', exo: 'Exod', lev: 'Lev', num: 'Num', deu: 'Deut', jos: 'Josh', jdg: 'Judg', rth: 'Ruth',
    '1sa': '1Sam', '2sa': '2Sam', '1ki': '1Kgs', '2ki': '2Kgs', '1ch': '1Chr', '2ch': '2Chr', ezr: 'Ezra',
    neh: 'Neh', est: 'Esth', job: 'Job', psa: 'Ps', pro: 'Prov', ecc: 'Eccl', sng: 'Song', isa: 'Isa',
    jer: 'Jer', lam: 'Lam', eze: 'Ezek', dan: 'Dan', hos: 'Hos', joe: 'Joel', amo: 'Amos', oba: 'Obad',
    jon: 'Jonah', mic: 'Mic', nah: 'Nah', hab: 'Hab', zep: 'Zeph', hag: 'Hag', zec: 'Zech', mal: 'Mal',
    mat: 'Matt', mar: 'Mark', luk: 'Luke', jhn: 'John', act: 'Acts', rom: 'Rom', '1co': '1Cor', '2co': '2Cor',
    gal: 'Gal', eph: 'Eph', phl: 'Phil', col: 'Col', '1th': '1Thess', '2th': '2Thess', '1ti': '1Tim',
    '2ti': '2Tim', tit: 'Titus', phm: 'Phlm', heb: 'Heb', jas: 'Jas', '1pe': '1Pet', '2pe': '2Pet',
    '1jo': '1John', '2jo': '2John', '3jo': '3John', jde: 'Jude', rev: 'Rev'
  };

  const BIBLES = {
    NET: { label: 'NET', step: 'NET2full' },
    KJV: { label: 'KJV', step: 'KJV' }
  };

  function preferred() {
    const v = localStorage.getItem(PREF_KEY);
    return BIBLES[v] ? v : 'NET';
  }
  function setPreferred(v) { try { localStorage.setItem(PREF_KEY, v); } catch (_) {} }

  function stepUrl(ref, bible) {
    const b = OSIS[ref.key];
    return b ? `https://www.stepbible.org/?q=version=${BIBLES[bible].step}@reference=${b}.${ref.chapter}.${ref.verse}` : null;
  }

  const label = ref => `${ref.book} ${ref.chapter}:${ref.verse}`;

  async function fetchText(ref, bible) {
    const id = `${bible}|${ref.key}.${ref.chapter}.${ref.verse}`;
    if (cache[id]) return cache[id];
    const q = encodeURIComponent(label(ref));
    let text;
    if (bible === 'NET') {
      const r = await fetch(`https://labs.bible.org/api/?passage=${q}&type=json&formatting=plain`);
      if (!r.ok) throw new Error('net');
      const arr = await r.json();
      text = arr.map(v => String(v.text).replace(/<[^>]*>/g, '').trim()).join(' ');
    } else {
      const r = await fetch(`https://bible-api.com/${q}?translation=kjv`);
      if (!r.ok) throw new Error('kjv');
      const j = await r.json();
      text = String(j.text || '').replace(/\s+/g, ' ').trim();
    }
    if (!text) throw new Error('empty');
    cache[id] = text;
    try {
      const keys = Object.keys(cache);
      if (keys.length > 500) delete cache[keys[0]];
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch (_) {}
    return text;
  }

  global.LexieVerses = { fetchText, stepUrl, preferred, setPreferred, label, BIBLES, OSIS };
})(window);
