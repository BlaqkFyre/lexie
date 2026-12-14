/* Lexie Greek helpers: transliteration and easy-read pronunciation, made by rules.
 *
 * Nothing here looks words up; everything comes from the letters and marks of the
 * word as written. Output is marked "auto" in the app.
 *
 * Sources (see CLAUDE.md "Rule sources" for what is checked and what isn't yet):
 * - Transliteration: SBL Handbook of Style (η = ē, ω = ō, iota subscript not written).
 * - Modern Greek values: Wikipedia, "Romanization of Greek", Modern Greek IPA column.
 * - Erasmian values: classroom convention; table still to be checked against a source.
 */
(function (global) {
  'use strict';

  const SMOOTH = '̓', ROUGH = '̔', ACUTE = '́', GRAVE = '̀',
    CIRC = '͂', IOTA_SUB = 'ͅ', DIAER = '̈';
  const VOWELS = 'αεηιουω';
  const DIPHTHONGS = ['αι', 'ει', 'οι', 'υι', 'αυ', 'ευ', 'ηυ', 'ου'];
  const VELARS = 'γκξχ';
  const FRONT = ['ε', 'η', 'ι', 'υ', 'αι', 'ει', 'οι', 'υι']; // front vowels for modern γ
  const VOICELESS = 'θκξπστφχψ';
  // Consonant groups that can begin a Greek word, so they start a syllable together.
  const ONSETS = new Set(('βλ βρ γλ γν γρ δρ θλ θν θρ κλ κν κρ κτ μν πλ πν πρ πτ σβ σθ σκ σμ σπ στ σφ σχ ' +
    'τλ τμ τρ φθ φλ φρ χθ χλ χν χρ σκλ σκρ σπλ σπρ στρ σφρ').split(' '));

  const isGreekLetter = ch => /[Ͱ-Ͽἀ-῿]/.test(ch);

  /** Split a word into letters with their marks. */
  function letters(word) {
    const out = [];
    for (const ch of word.normalize('NFD')) {
      if (/[̀-ͯ]/.test(ch)) { if (out.length) out[out.length - 1].marks += ch; continue; }
      if (!isGreekLetter(ch)) continue; // apostrophes etc.
      const lower = ch.toLowerCase();
      out.push({ ch: lower === 'ς' ? 'σ' : lower, upper: ch !== lower, marks: '' });
    }
    return out;
  }

  /** Group letters into units: vowels (single or diphthong) and consonants. */
  function units(word) {
    const ls = letters(word);
    const us = [];
    for (let i = 0; i < ls.length; i++) {
      const a = ls[i], b = ls[i + 1];
      if (VOWELS.includes(a.ch)) {
        if (b && DIPHTHONGS.includes(a.ch + b.ch) && !b.marks.includes(DIAER)) {
          us.push({ v: a.ch + b.ch, marks: a.marks + b.marks, upper: a.upper });
          i++;
        } else {
          us.push({ v: a.ch, marks: a.marks, upper: a.upper });
        }
      } else {
        us.push({ c: a.ch, marks: a.marks, upper: a.upper });
      }
    }
    return us;
  }

  const stressed = u => u.v && (u.marks.includes(ACUTE) || u.marks.includes(GRAVE) || u.marks.includes(CIRC));

  /* ---------- Transliteration (SBL-style) ---------- */
  const TR_C = { β: 'b', γ: 'g', δ: 'd', ζ: 'z', θ: 'th', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', π: 'p',
    ρ: 'r', σ: 's', τ: 't', φ: 'ph', χ: 'ch', ψ: 'ps' };
  const TR_V = { α: 'a', ε: 'e', η: 'ē', ι: 'i', ο: 'o', υ: 'y', ω: 'ō',
    αι: 'ai', ει: 'ei', οι: 'oi', υι: 'yi', αυ: 'au', ευ: 'eu', ηυ: 'ēu', ου: 'ou' };

  function transliterate(word) {
    const us = units(word);
    let out = '';
    us.forEach((u, i) => {
      const next = us[i + 1];
      if (u.v) {
        out += (u.marks.includes(ROUGH) ? 'h' : '') + TR_V[u.v];
      } else if (u.c === 'γ' && next && next.c && VELARS.includes(next.c)) {
        out += 'n';
      } else if (u.c === 'ρ' && u.marks.includes(ROUGH)) {
        out += 'rh';
      } else {
        out += TR_C[u.c] || '';
      }
    });
    if (us.length && us[0].upper) out = out.charAt(0).toUpperCase() + out.slice(1);
    return out;
  }

  /* ---------- Syllables ---------- */
  function syllables(us) {
    const nuclei = [];
    us.forEach((u, i) => { if (u.v) nuclei.push(i); });
    if (!nuclei.length) return [us];
    const cuts = []; // index where each syllable after the first starts
    for (let n = 1; n < nuclei.length; n++) {
      const from = nuclei[n - 1] + 1, to = nuclei[n]; // consonants in [from, to)
      const cons = us.slice(from, to).map(u => u.c).join('');
      // Give the next syllable the longest tail of the group that can begin a word
      // (a single consonant always can): λόγος → λό-γος, ἄγγελος → ἄγ-γε-λος, κόσμος → κό-σμος.
      let k = 0;
      while (cons.length - k > 1 && !ONSETS.has(cons.slice(k))) k++;
      cuts.push(from + k);
    }
    const sylls = [];
    let s = 0;
    for (const c of cuts) { sylls.push(us.slice(s, c)); s = c; }
    sylls.push(us.slice(s));
    return sylls;
  }

  /* ---------- Easy-read respelling ---------- */
  // Vowel sounds: [in an open syllable, in a closed syllable]
  const ERASMIAN_V = { α: ['ah', 'a'], ε: ['eh', 'e'], η: ['ay', 'ay'], ι: ['ee', 'i'], ο: ['o', 'o'],
    υ: ['ü', 'ü'], ω: ['oh', 'oh'], αι: ['ai', 'ai'], ει: ['ay', 'ay'], οι: ['oy', 'oy'], υι: ['wee', 'wee'],
    αυ: ['ow', 'ow'], ευ: ['yoo', 'yoo'], ηυ: ['ayoo', 'ayoo'], ου: ['oo', 'oo'] };
  const ERASMIAN_C = { β: 'b', γ: 'g', δ: 'd', ζ: 'dz', θ: 'th', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'ks',
    π: 'p', ρ: 'r', σ: 's', τ: 't', φ: 'f', χ: 'kh', ψ: 'ps' };

  const MODERN_V = { α: ['ah', 'a'], ε: ['eh', 'e'], η: ['ee', 'i'], ι: ['ee', 'i'], ο: ['oh', 'o'],
    υ: ['ee', 'i'], ω: ['oh', 'o'], αι: ['eh', 'e'], ει: ['ee', 'i'], οι: ['ee', 'i'], υι: ['ee', 'i'],
    ου: ['oo', 'oo'] };
  const MODERN_C = { β: 'v', γ: 'gh', δ: 'dh', ζ: 'z', θ: 'th', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'ks',
    π: 'p', ρ: 'r', σ: 's', τ: 't', φ: 'f', χ: 'kh', ψ: 'ps' };

  function consonant(us, i, modern) {
    const u = us[i], prev = us[i - 1], next = us[i + 1];
    if (u.c === 'γ' && next && next.c && VELARS.includes(next.c)) return modern && i === 0 ? '' : 'n';
    if (!modern) return ERASMIAN_C[u.c] || '';
    if (u.c === 'γ' && prev && prev.c === 'γ') return 'g';             // γγ = ng
    if (u.c === 'κ' && prev && prev.c === 'γ') return 'g';             // γκ = ng (g at the start)
    if (u.c === 'γ' && next && next.v && FRONT.includes(next.v)) return 'y';
    if (u.c === 'π' && prev && prev.c === 'μ') return 'b';             // μπ = mb / b
    if (u.c === 'μ' && next && next.c === 'π' && i === 0) return '';
    if (u.c === 'τ' && prev && prev.c === 'ν') return 'd';             // ντ = nd / d
    if (u.c === 'ν' && next && next.c === 'τ' && i === 0) return '';
    return MODERN_C[u.c] || '';
  }

  function vowel(us, i, closed, modern) {
    const u = us[i], next = us[i + 1];
    if (modern && (u.v === 'αυ' || u.v === 'ευ' || u.v === 'ηυ')) {
      const base = { αυ: 'a', ευ: 'e', ηυ: 'i' }[u.v];
      const f = !next || (next.c && VOICELESS.includes(next.c));
      return base + (f ? 'f' : 'v');
    }
    const table = modern ? MODERN_V : ERASMIAN_V;
    const pair = table[u.v] || ['', ''];
    return pair[closed ? 1 : 0];
  }

  function respell(word, modern) {
    const us = units(word);
    if (!us.some(u => u.v)) return '';
    const hasStress = us.some(stressed);
    const parts = [];
    let pos = 0;
    for (const syl of syllables(us)) {
      let s = '';
      const nucleus = syl.findIndex(u => u.v);
      syl.forEach((u, k) => {
        const i = pos + k;
        if (u.v) {
          const closed = k < syl.length - 1;
          const rough = !modern && u.marks.includes(ROUGH) ? 'h' : '';
          s += rough + vowel(us, i, closed, modern);
        } else {
          s += consonant(us, i, modern);
        }
      });
      const stress = hasStress && nucleus >= 0 && stressed(syl[nucleus]);
      parts.push(stress ? s.toUpperCase() : s);
      pos += syl.length;
    }
    const out = parts.filter(Boolean);
    // One syllable: there's nothing to pick out, so no capitals (δίς → dis).
    return out.length === 1 ? out[0].toLowerCase() : out.join('-');
  }

  function info(word) {
    const us = units(word);
    return {
      word,
      translit: transliterate(word),
      erasmian: respell(word, false),
      modern: respell(word, true),
      hasAccent: us.some(stressed)
    };
  }

  global.LexieGreek = { transliterate, respell, info, units, syllables };
})(window);
