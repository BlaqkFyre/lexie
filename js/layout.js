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
    'Athen.', 'Hesych.', 'Suidas', 'Pind.', 'Hom.', 'Attic writings', 'Attic writers', 'profane writers',
    'Polyaen.', 'Polyaenus', 'Dio Cassius', 'Lob.', 'Greek authors', 'later Greek'];
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const RE_AUTHOR = new RegExp('(?<![A-Za-z])(' + AUTHORS.map(esc).join('|') + ')(?![A-Za-z])');
  const RE_GRAMMAR_CITE = /(Winer'?s Grammar|Winers Grammar|Buttmann|\bW\.\s*§|\bB\.\s*§)/;
  const RE_GREEK = /[Ͱ-Ͽἀ-῿]/;
  const OPEN = '([', CLOSE = ')]';

  /** Words that may open an origin bracket, before the Greek: "(from ζάω, ζῶ)", "(akin to …)". */
  const RE_ORIGIN = /^(?:(?:perhaps|probably|apparently)\s+)?(?:(?:derived\s+)?from|akin\s+to|allied\s+(?:to|with)|fr\.)\s+(?:the\s+root\s+)?/i;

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

  /** Pieces of text at depth 0, cut at ";" (each piece keeps its start offset). */
  function semiPieces(text) {
    const out = [];
    let depth = 0, from = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (OPEN.includes(ch)) depth++;
      else if (CLOSE.includes(ch) && depth > 0) depth--;
      else if (ch === ';' && depth === 0) { out.push({ start: from, text: text.slice(from, i) }); from = i + 1; }
    }
    out.push({ start: from, text: text.slice(from) });
    return out;
  }

  const isGrammarCite = t => RE_GRAMMAR_CITE.test(t) && !RE_GREEK.test(t) && !LexieTokens.hasRef(t);

  /**
   * "(Revelation 10:7; 1 Samuel 31:9; Winers Grammar, 71 (69); (Buttmann, 35 (30)))": verses first,
   * then only grammar citations. Returns the offset in the group where the grammar part starts, or -1.
   */
  function grammarTail(group) {
    const ps = semiPieces(group.slice(1, -1));
    for (let k = 1; k < ps.length; k++) {
      if (ps.slice(0, k).every(p => refsOnly(p.text)) && ps.slice(k).every(p => isGrammarCite(p.text))) {
        return 1 + ps[k].start + ps[k].text.search(/\S/);
      }
    }
    return -1;
  }

  /** Is this only a citation of a grammar or commentary ("Winer's Grammar, 66 (64)", "cf. Buttmann § 129")? */
  const isCitation = t => t.length < 120 && /^\s*(?:[Cc]f\.\s*)?\[?(?:Winers?|Winer's|Buttmann|Alexander|WHs|Tdf|Curtius)\b/.test(t) && classify('(' + t + ')') === 'grammar';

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
      const group = text.slice(g.start, g.end);
      const kind = classify(group);
      if (kind === 'text') {
        // Verses, then grammar citations, in one bracket: the verses stay inline and the citations fold.
        const t = LexieTokens.hasRef(group) ? grammarTail(group) : -1;
        if (t < 0) continue;
        out.push({ kind: 'text', text: text.slice(last, g.start + t) });
        out.push({ kind: 'grammar', text: group.slice(t, -1) });
        last = g.end - 1;
        continue;
      }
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
      spans.every(s => s.type === 'ref' || s.type === 'sigla' || s.type === 'text') &&
      /^[\s,.;:–-]*(?:etc\.)?[\s,.;:–-]*$/.test(spans.filter(s => s.type === 'text').map(s => s.text).join('')); // "Isaiah 61:1, etc.;"
  }

  /** Does this text end with a verse reference or edition letters ("John 19:30", "12:9 L T Tr WH")? */
  function endsWithRef(text) {
    const spans = LexieTokens.tokenize(text).filter(s => !(s.type === 'text' && !s.text.trim()));
    const last = spans[spans.length - 1];
    return !!last && (last.type === 'ref' || last.type === 'sigla');
  }

  /**
   * Rows of a sense's text. A row may carry hideOpen / closeAt: the outer brackets of a
   * "(… . Compare: …)" row that was split in two (render hides them).
   */
  function splitRows(text) {
    // 1. Cut after ";" at depth 0, before a depth-0 "(Compare", and after a "." that follows a verse
    //    ("John 19:30. equivalent to …"). A whole-row bracket that ends with ". Compare: …)" is cut
    //    before "Compare", so it gets its own row.
    const pieces = [];
    let depth = 0, from = 0, openAt = -1, meta = {};
    const cut = at => { pieces.push(Object.assign({ text: text.slice(from, at) }, meta)); from = at; meta = {}; };
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (OPEN.includes(ch)) {
        if (depth === 0 && /^\(\s*Compare\b/.test(text.slice(i)) && text.slice(from, i).trim()) cut(i);
        if (depth === 0) openAt = i;
        depth++;
      } else if (CLOSE.includes(ch) && depth > 0) {
        depth--;
        if (depth === 0 && meta.split) { meta.closeAt = i - from; delete meta.split; }
      } else if (ch === ';' && depth === 0) cut(i + 1);
      else if (ch === '.' && depth === 1 && !text.slice(from, openAt).trim() &&
               /^\.\s+Compare\b/.test(text.slice(i))) {
        meta.hideOpen = openAt - from;
        cut(i + 1);
        meta.split = true;
      } else if (ch === '.' && depth === 0 && /^\.\s+[^\s;,.:)\]]/.test(text.slice(i)) && endsWithRef(text.slice(from, i))) cut(i + 1);
    }
    if (from < text.length) cut(text.length);
    for (const p of pieces) delete p.split;

    // 2. Pieces that are only references join the row before them; whitespace-only pieces too.
    const rows = [];
    for (const p of pieces) {
      if (rows.length && (!p.text.trim() || refsOnly(p.text))) rows[rows.length - 1].text += p.text;
      else rows.push(p);
    }
    for (const r of rows) {
      if (r.hideOpen >= 0) {
        // The outer "(" is hidden; what's inside is folded as if it were at depth 0.
        const o = r.hideOpen + 1;
        r.parts = [{ kind: 'text', text: r.text.slice(0, o) }, ...parts(r.text.slice(o))];
        if (r.parts[1] && r.parts[1].kind === 'text') r.parts.splice(0, 2, { kind: 'text', text: r.parts[0].text + r.parts[1].text });
      } else r.parts = parts(r.text);
    }
    return rows;
  }

  global.LexieLayout = { RE_ORIGIN, isCitation, splitRows, parts, topGroups, classify, refsOnly };
})(window);
