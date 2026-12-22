/* Lexie tokenizer: splits a piece of entry text into typed spans.
 *
 *   greek – one Greek word
 *   ref   – a Bible reference chip ("Revelation 20:3", then ", 5", "; 26:1" in the same list)
 *   sigla – edition letters right after a reference ("L T Tr WH")
 *   term  – a glossary word or abbreviation ("1 aorist", "cf.", "A. V."), see glossary.js
 *   text  – everything else
 *
 * The spans' text joined together is always exactly the input.
 */
(function (global) {
  'use strict';

  // [BLB key or null, names as Thayer/BLB write them]. Keys follow BLB's verse URLs.
  const BOOKS = [
    ['gen', 'Genesis', 'Gen.'], ['exo', 'Exodus', 'Exod.', 'Ex.'], ['lev', 'Leviticus', 'Lev.'],
    ['num', 'Numbers', 'Num.'], ['deu', 'Deuteronomy', 'Deut.'], ['jos', 'Joshua', 'Josh.'],
    ['jdg', 'Judges', 'Judg.'], ['rth', 'Ruth'], ['1sa', '1 Samuel', '1 Sam.'], ['2sa', '2 Samuel', '2 Sam.'],
    ['1ki', '1 Kings'], ['2ki', '2 Kings'], ['1ch', '1 Chronicles', '1 Chron.'], ['2ch', '2 Chronicles', '2 Chron.'],
    ['ezr', 'Ezra'], ['neh', 'Nehemiah', 'Neh.'], ['est', 'Esther', 'Esth.'], ['job', 'Job'],
    ['psa', 'Psalms', 'Psalm', 'Ps.'], ['pro', 'Proverbs', 'Prov.'], ['ecc', 'Ecclesiastes', 'Eccl.'],
    ['sng', 'Song of Solomon', 'Song'], ['isa', 'Isaiah', 'Isa.'], ['jer', 'Jeremiah', 'Jer.'],
    ['lam', 'Lamentations', 'Lam.'], ['eze', 'Ezekiel', 'Ezek.'], ['dan', 'Daniel', 'Dan.'], ['hos', 'Hosea', 'Hos.'],
    ['joe', 'Joel'], ['amo', 'Amos'], ['oba', 'Obadiah', 'Obad.'], ['jon', 'Jonah'], ['mic', 'Micah', 'Mic.'],
    ['nah', 'Nahum', 'Nah.'], ['hab', 'Habakkuk', 'Hab.'], ['zep', 'Zephaniah', 'Zeph.'], ['hag', 'Haggai', 'Hag.'],
    ['zec', 'Zechariah', 'Zech.'], ['mal', 'Malachi', 'Mal.'],
    ['mat', 'Matthew', 'Matt.'], ['mar', 'Mark'], ['luk', 'Luke'], ['jhn', 'John'], ['act', 'Acts'],
    ['rom', 'Romans', 'Rom.'], ['1co', '1 Corinthians', '1 Cor.'], ['2co', '2 Corinthians', '2 Cor.'],
    ['gal', 'Galatians', 'Gal.'], ['eph', 'Ephesians', 'Eph.'], ['phl', 'Philippians', 'Phil.'],
    ['col', 'Colossians', 'Col.'], ['1th', '1 Thessalonians', '1 Thess.'], ['2th', '2 Thessalonians', '2 Thess.'],
    ['1ti', '1 Timothy', '1 Tim.'], ['2ti', '2 Timothy', '2 Tim.'], ['tit', 'Titus', 'Tit.'],
    ['phm', 'Philemon', 'Philem.'], ['heb', 'Hebrews', 'Heb.'], ['jas', 'James', 'Jas.'],
    ['1pe', '1 Peter', '1 Pet.'], ['2pe', '2 Peter', '2 Pet.'], ['1jo', '1 John'], ['2jo', '2 John'],
    ['3jo', '3 John'], ['jde', 'Jude'], ['rev', 'Revelation', 'Rev.'],
    // Apocrypha: shown as chips, but BLB's KJV has no pages for them, so no link.
    [null, 'Tobit', 'Tob.'], [null, 'Judith'], [null, 'Wisdom of Solomon', 'Wisd.', 'Wis.'], [null, 'Sirach', 'Sir.'],
    [null, 'Baruch', 'Bar.'], [null, '1 Maccabees', '1 Macc.'], [null, '2 Maccabees', '2 Macc.'],
    [null, '3 Maccabees', '3 Macc.'], [null, '4 Maccabees', '4 Macc.'], [null, '1 Esdras', '1 Esdr.'], [null, '2 Esdras', '2 Esdr.']
  ];
  const BOOK_BY_NAME = new Map();
  for (const [key, ...names] of BOOKS) for (const n of names) BOOK_BY_NAME.set(n, { key, name: names[0] });
  // BLB sometimes drops the dot or the space: "Rev 16:9", "2 Cor 13:4", "3Macc. 7:8".
  for (const [n, b] of [...BOOK_BY_NAME]) for (const v of [n.replace(/\.$/, ''), n.replace(/^(\d) /, '$1'), n.replace(/^(\d) /, '$1').replace(/\.$/, '')]) if (!BOOK_BY_NAME.has(v)) BOOK_BY_NAME.set(v, b);

  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const NAMES = [...BOOK_BY_NAME.keys()].sort((a, b) => b.length - a.length).map(esc).join('|');
  const RE_BOOKREF = new RegExp('(?<![A-Za-z0-9])(' + NAMES + ')\\s+(\\d{1,3}):(\\d{1,3})(?:[–-]\\d{1,3})?', 'g');
  const RE_MORE_VERSE = /^(\s*,\s*)(\d{1,3})(?:[–-]\d{1,3})?(?![\d:])/;
  const RE_MORE_CHAP = /^(\s*;\s*)(\d{1,3}):(\d{1,3})(?:[–-]\d{1,3})?/;
  const SIGLA = ['L', 'T', 'Tr', 'WH', 'Rec', 'R', 'G', 'Grsb', 'Lchm', 'Tdf', 'Treg', 'KC'];
  // "Rec." keeps its dot inside the edition note, so no lone "." is left behind ("Revelation 10:7 Rec.;").
  const SIG = SIGLA.map(x => x === 'Rec' ? 'Rec\\.?' : x).join('|');
  const RE_SIGLA = new RegExp('^(\\s+)((?:' + SIG + ')(?:\\s+(?:' + SIG + '))*)(?![A-Za-z])');
  // Edition letters after "ibid." (the verse just named): "ibid. G L T Tr WH".
  const RE_IBID = new RegExp('\\bibid\\.(\\s+)((?:' + SIG + ')(?:\\s+(?:' + SIG + '))*)(?![A-Za-z])', 'g');
  const siglaList = t => t.split(/\s+/).map(x => x.replace(/\.$/, ''));
  const RE_GREEK = /[ΆΈ-Ͽἀ-῾](?:[ΆΈ-Ͽἀ-῝-ͯ])*/g;

  // Thayer's own list of abbreviations ("Explanations and Abbreviations", 1889).
  const EDITIONS = {
    L: 'Lachmann (1842–1850)', Lchm: 'Lachmann (1842–1850)',
    T: 'Tischendorf, 8th edition (1869–1872)', Tdf: 'Tischendorf, 8th edition (1869–1872)',
    Tr: 'Tregelles (1857–1879)', Treg: 'Tregelles (1857–1879)',
    WH: 'Westcott and Hort (1881)',
    R: 'the Textus Receptus (Received Text)', Rec: 'the Textus Receptus (Received Text)',
    G: 'Griesbach (1805)', Grsb: 'Griesbach (1805)',
    KC: 'Kuenen and Cobet, Codex Vaticanus (1860)'
  };

  function bookInfo(name) { return BOOK_BY_NAME.get(name) || null; }
  /** A book's place in the Bible's order (Genesis 0 …), by BLB key; Infinity if unknown. */
  const ORDER = new Map(BOOKS.map((b, i) => [b[0], i]).filter(x => x[0]));
  function bookOrder(key) { return ORDER.has(key) ? ORDER.get(key) : Infinity; }

  /** Split plain text (no refs inside) into greek / term / text spans. */
  /** after: text that follows (not tokenized), so grammar words can see the Greek form after them. */
  function greekSpans(text, after) {
    const out = [];
    let last = 0;
    RE_GREEK.lastIndex = 0;
    let m;
    // Grammar words need to see the Greek word after them ("perfect τετέλεκα"),
    // so terms are found on the whole piece, then Greek words are cut out of the gaps.
    const plain = [];
    while ((m = RE_GREEK.exec(text))) {
      if (m.index > last) plain.push({ start: last, end: m.index });
      out.push({ type: 'greek', text: m[0], start: m.index });
      last = m.index + m[0].length;
    }
    if (last < text.length) plain.push({ start: last, end: text.length });
    const terms = global.LexieGlossary ? global.LexieGlossary.find(text + (after || '')).filter(h => h.end <= text.length) : [];
    for (const p of plain) {
      let pos = p.start;
      for (const h of terms) {
        if (h.start < p.start || h.end > p.end) continue; // a term never spans a Greek word
        if (h.start > pos) out.push({ type: 'text', text: text.slice(pos, h.start), start: pos });
        out.push({ type: 'term', text: text.slice(h.start, h.end), term: h.term, start: h.start });
        pos = h.end;
      }
      if (pos < p.end) out.push({ type: 'text', text: text.slice(pos, p.end), start: pos });
    }
    out.sort((a, b) => a.start - b.start);
    out.forEach(s => delete s.start);
    return out;
  }

  /** Text between references: Greek words and terms, plus edition letters after "ibid.". */
  function gapSpans(text, after) {
    const out = [];
    let last = 0, m;
    RE_IBID.lastIndex = 0;
    while ((m = RE_IBID.exec(text))) {
      const s = m.index + 'ibid.'.length;
      out.push(...greekSpans(text.slice(last, s)));
      out.push({ type: 'text', text: m[1] }, { type: 'sigla', text: m[2], sigla: siglaList(m[2]) });
      last = m.index + m[0].length;
    }
    if (last < text.length || !out.length) out.push(...greekSpans(text.slice(last), after));
    return out;
  }

  function tokenize(text, after) {
    const out = [];
    let last = 0;
    RE_BOOKREF.lastIndex = 0;
    let m;
    while ((m = RE_BOOKREF.exec(text))) {
      if (m.index > last) out.push(...gapSpans(text.slice(last, m.index)));
      const book = bookInfo(m[1]);
      out.push({ type: 'ref', text: m[0], ref: { key: book.key, book: book.name, chapter: +m[2], verse: +m[3] } });
      let pos = m.index + m[0].length;
      let chapter = +m[2];
      // Follow-on verses and chapters of the same book: ", 5, 7" and "; 26:1"
      for (;;) {
        const rest = text.slice(pos);
        let n;
        if ((n = RE_MORE_VERSE.exec(rest))) {
          out.push({ type: 'text', text: n[1] });
          out.push({ type: 'ref', text: n[0].slice(n[1].length), ref: { key: book.key, book: book.name, chapter, verse: +n[2] } });
          pos += n[0].length;
        } else if ((n = RE_MORE_CHAP.exec(rest))) {
          chapter = +n[2];
          out.push({ type: 'text', text: n[1] });
          out.push({ type: 'ref', text: n[0].slice(n[1].length), ref: { key: book.key, book: book.name, chapter, verse: +n[3] } });
          pos += n[0].length;
        } else if ((n = RE_SIGLA.exec(rest))) {
          out.push({ type: 'text', text: n[1] });
          out.push({ type: 'sigla', text: n[2], sigla: siglaList(n[2]) });
          pos += n[0].length;
        } else break;
      }
      last = pos;
      RE_BOOKREF.lastIndex = pos;
    }
    if (last < text.length) out.push(...gapSpans(text.slice(last), after));
    return out;
  }

  /** Does this text contain a Bible reference? */
  function hasRef(text) {
    RE_BOOKREF.lastIndex = 0;
    return RE_BOOKREF.test(text);
  }

  /** BLB verse page for a reference, or null. */
  function verseUrl(ref) {
    return ref && ref.key ? `https://www.blueletterbible.org/kjv/${ref.key}/${ref.chapter}/${ref.verse}/` : null;
  }

  global.LexieTokens = { tokenize, greekSpans, hasRef, verseUrl, bookInfo, bookOrder, EDITIONS, RE_GREEK };
})(window);
