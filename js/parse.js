/* Lexie parser: turns a pasted lexicon entry into ordered sections.
 *
 * Fidelity rule: every character of the paste ends up in exactly one place
 * in the result, in the original order, so rebuild(entry) === entry.raw.
 * Nothing is dropped or rewritten; the parser only decides where each piece goes.
 *
 * Sections (in the order they appear in the paste):
 *   other   – text before anything recognisable (rare)
 *   strongs – the "STRONGS G5055:" line BLB puts on top
 *   head    – lemma, forms, etymology, usage: everything before sense 1
 *   senses  – the numbered / lettered meanings, as a tree
 *   footer  – the copyright / source lines
 *   index   – BLB's "Scripture Index" (book lines and verse lines)
 */
(function (global) {
  'use strict';

  const LATIN = 'abcdefghijklmnopqrstuvwxyz';
  const GREEK_ABC = 'αβγδεζηθικλμνξοπρστυφχψω';
  const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

  const RE_STRONGS = /^\s*STRONG'?S\s+([GH]\d{1,5})\s*:?\s*$/i;
  const RE_FOOTER = /^\s*(THAYER.S GREEK LEXICON|Copyright\s+©|All rights reserved)/i;
  const RE_INDEX = /^\s*BLB Scripture Index/i;
  const RE_REFS = /^[\s\d:;,.\-–]+$/;
  const RE_GREEK = /[\u0370-\u03FF\u1F00-\u1FFF]/;

  /*
   * Sense markers, only at the start of a line. Thayer's levels, from the top:
   *   A. B. (capital letters) › I. II. (Roman) › 1. 2. › a. b. › α. β. › aa. bb.
   * A marker nests under the nearest open marker of a higher level, and must continue
   * its siblings' sequence (or start one), so "i. e." at the start of a line isn't a sense.
   */
  const TYPES = [
    { kind: 'double', rank: 5, re: /^(\s*)(([a-z])\3|([α-ω])\4)\.(?=\s|$)/ },
    { kind: 'roman', rank: 1, re: /^(\s*)(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)\.(?=\s|$)/ },
    { kind: 'upper', rank: 0, re: /^(\s*)([A-Z])\.(?=\s|$)/ },
    { kind: 'num', rank: 2, re: /^(\s*)(\d{1,2})\.(?=\s|$)/ },
    { kind: 'latin', rank: 3, re: /^(\s*)([a-z])\.(?=\s|$)/ },
    { kind: 'greek', rank: 4, re: /^(\s*)([α-ω])\.(?=\s|$)/ }
  ];
  const RANK = Object.fromEntries(TYPES.map(t => [t.kind, t.rank]));
  const RE_NUMLET = /^(\s*)(\d{1,2})\s?([a-z]|[α-ω])\.(?=\s|$)/; // 2α.  2 a.

  /** Split into lines, each keeping its own line ending, so joining them gives the input back. */
  function splitLines(raw) {
    const lines = [];
    let i = 0;
    while (i < raw.length) {
      let j = i;
      while (j < raw.length && raw[j] !== '\n' && raw[j] !== '\r') j++;
      let k = j;
      if (raw[k] === '\r') k++;
      if (raw[k] === '\n') k++;
      lines.push({ text: raw.slice(i, k), body: raw.slice(i, j) });
      i = k;
    }
    return lines;
  }

  /** The first label of a sequence, and the label after `prev`, for each kind of marker. */
  function nextLabel(kind, prev) {
    if (kind === 'num') return prev === null ? '1' : String(+prev + 1);
    if (kind === 'roman') return prev === null ? 'I' : ROMAN[ROMAN.indexOf(prev) + 1];
    if (kind === 'upper') return prev === null ? 'A' : UPPER[UPPER.indexOf(prev) + 1];
    const abc = (kind === 'latin' || (kind === 'double' && (prev === null || LATIN.includes(prev[0])))) ? LATIN : GREEK_ABC;
    if (kind === 'double') {
      if (prev === null) return null; // checked separately (aa or αα)
      const c = abc[abc.indexOf(prev[0]) + 1];
      return c ? c + c : undefined;
    }
    return prev === null ? abc[0] : abc[abc.indexOf(prev) + 1];
  }

  /** Is `label` (of `kind`) the next marker among these siblings? */
  function follows(siblings, label, kind) {
    kind = kind || (/^\d+$/.test(label) ? 'num' : /^(.)\1$/.test(label) ? 'double' : LATIN.includes(label) ? 'latin' : 'greek');
    const same = siblings.filter(s => (s.kind || kindOf(s.label)) === kind);
    const prev = same.length ? same[same.length - 1].label : null;
    if (kind === 'double' && prev === null) return label === 'aa' || label === 'αα';
    return nextLabel(kind, prev) === label;
  }
  const kindOf = l => /^\d+$/.test(l) ? 'num' : ROMAN.includes(l) ? 'roman' : /^[A-Z]$/.test(l) ? 'upper'
    : /^(.)\1$/.test(l) ? 'double' : LATIN.includes(l) ? 'latin' : 'greek';

  /**
   * Split the text after a sense marker into: leading space, the gloss (the opening
   * definition, up to the first ":", " (", ";" or verse), and the rest. lead + gloss + rest === after.
   * The ":" inside a verse ("2 Corinthians 1:15") doesn't count, and a "," left at the end goes with the rest.
   */
  // A bracket in the middle of a phrase belongs to it: "a kind (or style) of speaking", "equivalent to the (force i. e.) meaning".
  const RE_MID_BEFORE = /\b(?:the|an?|of|to|in|by|and|or|with|from|for|as)$/i, RE_MID_AFTER = /^\s+(?:of|to|in|by|for|with|and|or)\s+[a-z]/;
  /** Where the first aside starts (" (…"), or -1. */
  function asideAt(core) {
    for (let i = core.indexOf(' ('); i > 0; i = core.indexOf(' (', i + 2)) {
      let depth = 0, end = i + 1;
      for (; end < core.length; end++) { if (core[end] === '(') depth++; else if (core[end] === ')' && !--depth) break; }
      if (end - i > 40 || !(RE_MID_BEFORE.test(core.slice(0, i)) || RE_MID_AFTER.test(core.slice(end + 1)))) return i;
      i = end - 1;
    }
    return -1;
  }
  function splitGloss(after) {
    const lead = after.match(/^\s*/)[0];
    const s = after.slice(lead.length);
    const nl = s.match(/[\r\n]*$/)[0];
    const core = s.slice(0, s.length - nl.length);
    let cut = asideAt(core);
    const from = /^[:;,]/.test(core) ? 1 : 0; // a stray mark before the title (BLB's λέγω: "i. :λέγω followed by …")
    for (const d of [/:(?!\d)|(?<!\d):/, /;/, /,?\s+(?:[1-4]\s)?[A-Z][a-z]+\.?\s\d{1,3}:\d/]) {
      const i = core.slice(from).search(d) + from;
      if (i > from && (cut < 0 || i < cut)) cut = i;
    }
    if (cut < 0) cut = core.length <= 140 ? core.length : 0;
    if (cut > 220) cut = 0; // too long to be a gloss: leave it all in the body
    while (cut > 0 && /[\s,]/.test(core[cut - 1])) cut--; // "universally," → "universally"
    return { lead, gloss: core.slice(0, cut), rest: core.slice(cut) + nl };
  }

  function makeSense(label, level, prefix, marker, after, kind) {
    const g = splitGloss(after);
    return { label, kind: kind || kindOf(label), level, prefix, marker, lead: g.lead, gloss: g.gloss, rest: g.rest, more: [], children: [] };
  }

  /** Where would a marker of this kind go? Returns { depth, siblings } (depth = how much of the stack stays open). */
  function placeFor(root, stack, kind) {
    let depth = stack.length;
    while (depth > 0 && RANK[stack[depth - 1].kind] >= RANK[kind]) depth--;
    return { depth, siblings: depth ? stack[depth - 1].children : root };
  }

  /**
   * Try to read `line` as a new sense. Returns false if it isn't one (then it's a continuation).
   * starting: true before any sense, when only the first of a top sequence (A., I., 1., a., α.) may start them.
   */
  function addSense(root, stack, line, starting) {
    const t = line.text;
    let m;

    // "2α." / "2 a.": a number and its first (or next) lettered part on one line.
    if (!starting && (m = RE_NUMLET.exec(t))) {
      const n = m[2], l = m[3];
      const after = t.slice(m[0].length);
      const numPart = t.slice(m[1].length, m[0].length - l.length - 1); // "2" or "2 "
      const lk = LATIN.includes(l) ? 'latin' : 'greek';
      const openNum = stack.find(x => x.kind === 'num' && x.label === n);
      if (openNum && follows(openNum.children, l, lk)) {
        const c = makeSense(l, stack.indexOf(openNum) + 2, m[1], numPart + l + '.', after, lk);
        openNum.children.push(c);
        stack.length = stack.indexOf(openNum) + 1; stack.push(c);
        return true;
      }
      const at = placeFor(root, stack, 'num');
      if (follows(at.siblings, n, 'num') && follows([], l, lk)) {
        const p = makeSense(n, at.depth + 1, m[1], numPart, '', 'num');
        const c = makeSense(l, at.depth + 2, '', l + '.', after, lk);
        p.children.push(c);
        at.siblings.push(p);
        stack.length = at.depth; stack.push(p, c);
        return true;
      }
    }

    // Every kind of marker this line could be; a marker that continues a sequence beats one that starts a new one.
    const options = [];
    for (const type of TYPES) {
      if (!(m = type.re.exec(t))) continue;
      const label = m[2];
      const at = placeFor(root, stack, type.kind);
      if (!follows(at.siblings, label, type.kind)) continue;
      const continues = at.siblings.some(s => s.kind === type.kind);
      // Senses start with A., I., 1., or (G2784 κηρύσσω, 19 Dec 2026) a. or α. when an entry's meanings are only lettered.
      if (starting && (continues || type.kind === 'double')) continue;
      // A new top-level sequence can't begin after other top-level meanings ("A. V. it is…" isn't sense A).
      if (!starting && !at.depth && at.siblings.length && !continues) continue;
      options.push({ type, m, at, continues });
    }
    if (!options.length) return false;
    const pick = options.find(o => o.continues) || options[0];
    const { type, at } = pick;
    m = pick.m;
    const node = makeSense(m[2], at.depth + 1, m[1], m[2] + '.', t.slice(m[0].length), type.kind);
    at.siblings.push(node);
    stack.length = at.depth; stack.push(node);
    return true;
  }

  function parseEntry(raw) {
    const entry = { raw, strongs: null, lemma: null, lemmaKey: null, definition: null, sections: [], senses: [] };
    let sec = null;
    let stack = [];
    const open = (type, extra) => {
      sec = Object.assign({ type, lines: [] }, extra);
      entry.sections.push(sec);
      return sec;
    };

    for (const line of splitLines(raw)) {
      const t = line.body;

      if (!t.trim()) { // blank line: stays with whatever came before it
        if (!sec) open('other').lines.push(line.text);
        else if (sec.type === 'senses') stack[stack.length - 1].more.push(line.text);
        else if (sec.type === 'index') sec.lines.push({ kind: 'blank', text: line.text });
        else sec.lines.push(line.text);
        continue;
      }

      const ms = RE_STRONGS.exec(t);
      if (ms && !entry.strongs && (!sec || sec.type === 'other')) {
        entry.strongs = ms[1].toUpperCase();
        open('strongs').lines.push(line.text);
        continue;
      }
      if (RE_INDEX.test(t)) { open('index').lines.push({ kind: 'title', text: line.text }); continue; }
      if (RE_FOOTER.test(t) && (!sec || sec.type !== 'footer')) { open('footer').lines.push(line.text); continue; }
      if (sec && sec.type === 'footer') { sec.lines.push(line.text); continue; }
      if (sec && sec.type === 'index') {
        sec.lines.push({ kind: RE_REFS.test(t) ? 'refs' : 'book', text: line.text });
        continue;
      }
      if (sec && sec.type === 'senses') {
        if (!addSense(sec.senses, stack, line, false)) stack[stack.length - 1].more.push(line.text);
        continue;
      }
      // Before the senses: "1.", "I." or "A." starts them; anything else is head.
      {
        const senses = entry.senses.length ? [] : entry.senses;
        const tryStack = [];
        if (addSense(senses, tryStack, line, true)) {
          open('senses', { senses });
          stack = tryStack;
          continue;
        }
      }
      if (!sec || sec.type !== 'head') open('head');
      sec.lines.push(line.text);
    }

    const head = entry.sections.find(s => s.type === 'head');
    const first = head && head.lines.find(l => l.trim());
    if (first) {
      // The dictionary form is the Greek word the entry starts with, whatever follows it:
      // "τελέω, τέλω;", "εὐαγγελίζω: 1 aorist …", "λόγος, -ου".
      const m = first.trim().match(/^[\u0370-\u03FF\u1F00-\u1FFF\u0300-\u036F]+/);
      const lemma = m ? m[0] : '';
      if (lemma && lemma.length < 40) {
        entry.lemma = lemma;            // shown exactly as pasted
        entry.lemmaKey = matchKey(lemma); // for matching and lookups
      }
    }
    entry.definition = headDefinition(head ? head.lines.join('') : '', !entry.senses.length);
    return entry;
  }

  /** A plain definition in the head, e.g. G2097's "…; to bring good news, to announce glad tidings; …". */
  function headDefinition(text, only) {
    const m = text.match(/(?:^|[;:]\s*)(to [a-z][^;()]{3,160}?)\s*(?=;|$)/m);
    if (m) return m[1].trim();
    // An entry with no numbered meanings has its definition in the head: "…; exultation, extreme joy: Luke 1:14".
    const n = only && text.match(/;\s*((?!(?:of|in|on|from|for|used|which|with|see|cf|the|that|also|not|applied)\b)[a-z][a-z-]+(?:,?\s[a-z][a-z-]+){0,5})(?=\s*:(?!\d)|,\s*Vulg\.)/);
    return n ? n[1].trim() : null;
  }

  /**
   * Key for comparing Greek text. BLB writes accents with the "oxia" characters
   * (e.g. U+1F73 έ) where most other sources use "tonos" (U+03AD έ). They look the
   * same, and NFC turns one into the other. Display text is never changed.
   */
  function matchKey(s) {
    return s.normalize('NFC');
  }

  function senseText(s) {
    return s.prefix + s.marker + s.lead + s.gloss + s.rest + s.more.join('') +
      s.children.map(senseText).join('');
  }

  function sectionText(sec) {
    if (sec.type === 'senses') return sec.senses.map(senseText).join('');
    if (sec.type === 'index') return sec.lines.map(l => l.text).join('');
    return sec.lines.join('');
  }

  /** Put the entry back together. Must always equal entry.raw. */
  function rebuild(entry) {
    return entry.sections.map(sectionText).join('');
  }

  global.LexieParse = { parseEntry, rebuild, matchKey, splitGloss, follows, splitLines, headDefinition };
})(window);
