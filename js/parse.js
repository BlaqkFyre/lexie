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

  const ALPHABETS = ['abcdefghijklmnopqrstuvwxyz', 'αβγδεζηθικλμνξοπρστυφχψω'];

  const RE_STRONGS = /^\s*STRONG'?S\s+([GH]\d{1,5})\s*:?\s*$/i;
  const RE_FOOTER = /^\s*(THAYER.S GREEK LEXICON|Copyright\s+©|All rights reserved)/i;
  const RE_INDEX = /^\s*BLB Scripture Index/i;
  const RE_REFS = /^[\s\d:;,.\-–]+$/;
  const RE_GREEK = /[Ͱ-Ͽἀ-῿]/;

  // Sense markers, only at the start of a line.
  const RE_NUMLET = /^(\s*)(\d{1,2})\s?([a-z]|[α-ω])\.(?=\s|$)/; // 2α.  2 a.
  const RE_NUM = /^(\s*)(\d{1,2})\.(?=\s|$)/;                    // 1.
  const RE_DOUBLE = /^(\s*)(([a-z])\3|([α-ω])\4)\.(?=\s|$)/;     // aa.  αα.
  const RE_LETTER = /^(\s*)([a-z]|[α-ω])\.(?=\s|$)/;             // a.  α.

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

  /**
   * Is `label` the next marker after the existing siblings?
   * Numbers must run 1, 2, 3…; letters a, b, c… or α, β, γ…; doubled letters aa, bb…
   * This stops things like "i. e." at the start of a line being read as a sense.
   */
  function follows(siblings, label) {
    const prev = siblings.length ? siblings[siblings.length - 1].label : null;
    if (/^\d+$/.test(label)) {
      if (prev === null) return label === '1';
      return /^\d+$/.test(prev) && +label === +prev + 1;
    }
    const ch = label[0];
    const abc = ALPHABETS.find(a => a.includes(ch));
    if (!abc) return false;
    if (prev === null) return abc.indexOf(ch) === 0;
    return prev.length === label.length && abc.includes(prev[0]) &&
      abc.indexOf(ch) === abc.indexOf(prev[0]) + 1;
  }

  /**
   * Split the text after a sense marker into: leading space, the gloss (the opening
   * definition, up to the first ":", " (" or ";"), and the rest. lead + gloss + rest === after.
   */
  function splitGloss(after) {
    const lead = after.match(/^\s*/)[0];
    const s = after.slice(lead.length);
    const nl = s.match(/[\r\n]*$/)[0];
    const core = s.slice(0, s.length - nl.length);
    let cut = -1;
    for (const d of [':', ' (', ';']) {
      const i = core.indexOf(d);
      if (i > 0 && (cut < 0 || i < cut)) cut = i;
    }
    if (cut < 0) cut = core.length <= 140 ? core.length : 0;
    if (cut > 220) cut = 0; // too long to be a gloss: leave it all in the body
    return { lead, gloss: core.slice(0, cut), rest: core.slice(cut) + nl };
  }

  function makeSense(label, level, prefix, marker, after) {
    const g = splitGloss(after);
    return { label, level, prefix, marker, lead: g.lead, gloss: g.gloss, rest: g.rest, more: [], children: [] };
  }

  /** Try to read `line` as a new sense. Returns false if it isn't one (then it's a continuation). */
  function addSense(sec, stack, line) {
    const t = line.text;
    const root = sec.senses;
    const num = stack[0] || null;
    const letter = stack[1] || null;
    let m;

    if ((m = RE_NUMLET.exec(t))) {
      const n = m[2], l = m[3];
      const after = t.slice(m[0].length);
      const numPart = t.slice(m[1].length, m[0].length - l.length - 1); // "2" or "2 "
      if (follows(root, n) && follows([], l)) {
        const p = makeSense(n, 1, m[1], numPart, '');
        const c = makeSense(l, 2, '', l + '.', after);
        p.children.push(c);
        root.push(p);
        stack.length = 0; stack.push(p, c);
        return true;
      }
      if (num && num.label === n && follows(num.children, l)) {
        const c = makeSense(l, 2, m[1], numPart + l + '.', after);
        num.children.push(c);
        stack.length = 1; stack.push(c);
        return true;
      }
    }
    if ((m = RE_NUM.exec(t)) && follows(root, m[2])) {
      const p = makeSense(m[2], 1, m[1], m[2] + '.', t.slice(m[0].length));
      root.push(p);
      stack.length = 0; stack.push(p);
      return true;
    }
    if ((m = RE_DOUBLE.exec(t)) && letter && follows(letter.children, m[2])) {
      const c = makeSense(m[2], 3, m[1], m[2] + '.', t.slice(m[0].length));
      letter.children.push(c);
      stack.length = 2; stack.push(c);
      return true;
    }
    if ((m = RE_LETTER.exec(t)) && num && follows(num.children, m[2])) {
      const c = makeSense(m[2], 2, m[1], m[2] + '.', t.slice(m[0].length));
      num.children.push(c);
      stack.length = 1; stack.push(c);
      return true;
    }
    return false;
  }

  function parseEntry(raw) {
    const entry = { raw, strongs: null, lemma: null, lemmaKey: null, sections: [], senses: [] };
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
        if (!addSense(sec, stack, line)) stack[stack.length - 1].more.push(line.text);
        continue;
      }
      // Before the senses: "1." starts them, anything else is head.
      const m1 = RE_NUM.exec(t);
      if (m1 && m1[2] === '1') {
        const senses = entry.senses.length ? [] : entry.senses;
        open('senses', { senses });
        stack = [];
        addSense(sec, stack, line);
        continue;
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
    return entry;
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

  global.LexieParse = { parseEntry, rebuild, matchKey, splitGloss, follows, splitLines };
})(window);
