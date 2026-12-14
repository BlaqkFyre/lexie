/* Lexie layout: splits a sense's text into rows (one per use) and marks the
 * bracketed asides that get folded away.
 *
 * Rows: split after each ";" that is not inside brackets. A piece that is only
 * Bible references ("Matt. 19:1;") joins the row before it. "(Compare: …)" starts a row.
 * Asides (whole bracket groups, outside any other bracket):
 *   classical – quotes from Greek and Latin writers outside the Bible ("Outside the NT")
 *   grammar   – only a grammar citation such as "(cf. Winer's Grammar, § 13, 3 c.)"
 * Everything else stays inline. Joining all parts of all rows gives back the input exactly.
 */
(function (global) {
  'use strict';

  const AUTHORS = ['Homer', 'Hesiod', 'Aristotle', 'Aristot.', 'Plato', 'Xenophon', 'Xen.', 'Herodotus', 'Hdt.',
    'Thucydides', 'Thuc.', 'Sophocles', 'Soph.', 'Euripides', 'Eur.', 'Aeschylus', 'Aeschyl.', 'Pindar', 'Lucian',
    'Polybius', 'Polyb.', 'Plutarch', 'Plut.', 'Demosthenes', 'Dem.', 'Isocrates', 'Aristophanes', 'Diodorus',
    'Dionysius', 'Strabo', 'Josephus', 'Joseph.', 'Philo', 'Cicero', 'Vergil', 'Virgil', 'Tibull.', 'Tibullus',
    'Flor.', 'Horace', 'Livy', 'Pausanias', 'Epictetus', 'Aelian', 'Herodian', 'Theophrastus', 'Arrian', 'Appian',
    'Hippocrates', 'Galen', 'Lysias', 'Aeschines', 'Antiphon', 'Theognis', 'Callimachus', 'Apollonius', 'Anthol.',
    'Athen.', 'Hesych.', 'Suidas', 'Pind.', 'Hom.', 'Attic writings', 'Attic writers', 'profane writers'];
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const RE_AUTHOR = new RegExp('(?<![A-Za-z])(' + AUTHORS.map(esc).join('|') + ')(?![A-Za-z])');
  const RE_GRAMMAR_CITE = /(Winer'?s Grammar|Winers Grammar|Buttmann|\bW\.\s*§|\bB\.\s*§)/;
  const RE_GREEK = /[Ͱ-Ͽἀ-῿]/;
  const OPEN = '([', CLOSE = ')]';

  /** Find bracket groups at depth 0: [{start, end}] (end exclusive). Unbalanced brackets are left alone. */
  function topGroups(text) {
    const groups = [];
    let depth = 0, start = -1;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (OPEN.includes(ch)) { if (depth === 0) start = i; depth++; }
      else if (CLOSE.includes(ch) && depth > 0) { depth--; if (depth === 0) groups.push({ start, end: i + 1 }); }
    }
    return groups;
  }

  function classify(group) {
    const inner = group.slice(1, -1);
    if (/^\s*Compare\b/.test(inner)) return 'text';
    if (LexieTokens.hasRef(inner)) return 'text';
    if (RE_AUTHOR.test(inner)) return 'classical';
    if (RE_GRAMMAR_CITE.test(inner) && !RE_GREEK.test(inner)) return 'grammar';
    return 'text';
  }

  /** Split one row's text into parts: plain text and foldable bracket groups. */
  function parts(text) {
    const out = [];
    let last = 0;
    for (const g of topGroups(text)) {
      const kind = classify(text.slice(g.start, g.end));
      if (kind === 'text') continue;
      if (g.start > last) out.push({ kind: 'text', text: text.slice(last, g.start) });
      out.push({ kind, text: text.slice(g.start, g.end) });
      last = g.end;
    }
    if (last < text.length) out.push({ kind: 'text', text: text.slice(last) });
    return out;
  }

  /** Only references, edition letters and punctuation? */
  function refsOnly(text) {
    // A bare "26:1;" continues the book of the reference before it ("Matt. 19:1; 26:1").
    if (/^\s*\d{1,3}:\d{1,3}(?:[–-]\d{1,3})?(?:\s*,\s*\d{1,3})*\s*[;.,]?\s*$/.test(text)) return true;
    const spans = LexieTokens.tokenize(text);
    return spans.some(s => s.type === 'ref') &&
      spans.every(s => s.type === 'ref' || s.type === 'sigla' || (s.type === 'text' && /^[\s,.;:–-]*$/.test(s.text)));
  }

  function splitRows(text) {
    // 1. Cut after ";" at depth 0, and before a depth-0 "(Compare".
    const pieces = [];
    let depth = 0, from = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (OPEN.includes(ch)) {
        if (depth === 0 && /^\(\s*Compare\b/.test(text.slice(i)) && text.slice(from, i).trim()) {
          pieces.push(text.slice(from, i)); from = i;
        }
        depth++;
      } else if (CLOSE.includes(ch) && depth > 0) depth--;
      else if (ch === ';' && depth === 0) { pieces.push(text.slice(from, i + 1)); from = i + 1; }
    }
    if (from < text.length) pieces.push(text.slice(from));

    // 2. Pieces that are only references join the row before them; whitespace-only pieces too.
    const rows = [];
    for (const p of pieces) {
      if (rows.length && (!p.trim() || refsOnly(p))) rows[rows.length - 1] += p;
      else rows.push(p);
    }
    return rows.map(r => ({ text: r, parts: parts(r) }));
  }

  global.LexieLayout = { splitRows, parts, topGroups, classify };
})(window);
