/* Lexie renderer: turns a parsed entry into the Clean view.
 *
 * Fidelity rule: every piece of the paste is shown exactly once, in order.
 * Anything Lexie adds itself (headings, labels, toggles, the lemma title) is marked
 * data-ui, so checkFidelity() can compare the remaining text with the paste.
 * Pasted text is only ever set with textContent, never as HTML.
 */
(function (global) {
  'use strict';
  const T = global.LexieTokens, G = global.LexieGreek;
  /** Settings (js/prefs.js); defaults when it isn't loaded. */
  const pref = key => (global.LexiePrefs ? global.LexiePrefs.get() : { say: 'both', forms: 'folded' })[key];

  /** An element holding pasted text. */
  function src(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.textContent = text;
    return e;
  }

  /** An element Lexie adds (not from the paste). */
  function ui(tag, cls, text) {
    const e = src(tag, cls, text);
    e.setAttribute('data-ui', '');
    return e;
  }

  /* Every section's heading has the same parts (step 18): the name, then for folding sections a count and Show/Hide.
   * How it looks (Ledger, Fleuron or Ribbon, and each theme's touches) comes from <html data-head data-variant>. */
  function card(cls, heading) {
    const c = document.createElement('section');
    c.className = 'card ' + cls;
    if (heading) {
      const h = ui('h3', 'card-title sec-head', '');
      h.append(ui('span', 'sec-name', heading));
      c.append(h);
    }
    return c;
  }
  /** Show ▸ / Hide ▾ at the end of a folding section's heading. */
  function foldChev(d, chev) {
    const label = () => { chev.textContent = d.open ? 'Hide ▾' : 'Show ▸'; };
    label();
    d.addEventListener('toggle', label);
  }

  /** The note marker: the Lexie badge with its colours swapped (red badge, parchment λ); light on dark themes via CSS. */
  const NOTE_ICON = '<svg class="fn-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
    '<circle class="fn-disc" cx="32" cy="32" r="29.5" stroke-width="4"/>' +
    '<circle class="fn-ring" cx="32" cy="32" r="24.5" fill="none" stroke-width="1.6"/>' +
    '<g class="fn-ink" fill="none" stroke-linejoin="round">' +
    '<path d="M20.8 19.2 C23.6 15.6 27.4 15.8 29.2 19.6 L42.8 45.2" stroke-width="5.8"/>' +
    '<path d="M33.2 30.8 L22.6 45.6" stroke-width="2.8"/>' +
    '<path d="M38.6 46.2 H47.6 M19.2 46.2 H26" stroke-width="2.2" stroke-linecap="round"/></g></svg>';

  /** A verse chip: hover or tap shows the verse (NET/KJV); the link itself goes to BLB. */
  function verseChip(text, ref) {
    const url = T.verseUrl(ref);
    // No BLB page (Apocrypha: Sirach, Wisdom, Maccabees …): plain, quieter text, since it has no link or card.
    const a = src(url ? 'a' : 'span', url ? 'ref' : 'ref ref-plain', text);
    // "Revelation 20:3, 5, 7": a chip that is only a verse number shows its chapter too (20:5).
    // The "20:" is Lexie's own label, so the paste and the fidelity check are unchanged.
    if (ref && ref.chapter && /^\s*\d{1,3}(?:\s*[–-]\s*\d{1,3})?\s*$/.test(text)) a.prepend(ui('span', 'ref-ch', ref.chapter + ':'));
    if (url) {
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
    }
    if (ref && ref.key && LexieVerses.OSIS[ref.key]) {
      a.dataset.pop = 'verse';
      a.dataset.key = ref.key;
      a.dataset.book = ref.book;
      a.dataset.chapter = ref.chapter;
      a.dataset.verse = ref.verse;
    }
    return a;
  }

  /* ---------- Inline spans: Greek pills, verse chips, edition notes ---------- */
  function renderSpans(text, after) {
    const frag = document.createDocumentFragment();
    for (const s of T.tokenize(text, after)) {
      if (s.type === 'greek') {
        const b = src('button', 'gk', s.text);
        b.type = 'button';
        b.dataset.pop = 'greek';
        frag.append(b);
      } else if (s.type === 'ref') {
        frag.append(verseChip(s.text, s.ref));
      } else if (s.type === 'term') {
        if (s.term.pending) {
          const u = src('span', 'term-pending', s.text);
          u.title = 'Not explained yet';
          frag.append(u);
        } else {
          const b = src('button', 'term term-' + s.term.kind, s.text);
          b.type = 'button';
          b.dataset.pop = 'term';
          b.dataset.key = s.term.key;
          frag.append(b);
        }
      } else if (s.type === 'sigla') {
        const wrap = document.createElement('span');
        wrap.className = 'sigla';
        const b = ui('button', 'fn', '');
        b.innerHTML = NOTE_ICON; // Lexie's own fixed SVG, never pasted text
        b.type = 'button';
        b.dataset.pop = 'sigla';
        b.dataset.sigla = s.sigla.join(' ');
        b.setAttribute('aria-label', 'Editions: ' + s.text);
        wrap.append(b, src('span', 'sigla-text', s.text));
        frag.append(wrap);
      } else {
        frag.append(s.text);
      }
    }
    return frag;
  }

  const FOLD_LABEL = { classical: 'outside NT', grammar: 'grammar ref' };

  /* ---------- Stray punctuation: hidden on screen, kept in the page ----------
   * Marks that only separate things Lexie already shows apart (a ";" at the end of a row,
   * "( )" around nothing but verse chips, a ":" at the end of a line) are wrapped in a hidden
   * span. They stay in the page, so the fidelity check still sees them, and Original shows them. */
  const HIDE = 'punct-hide';
  const isChip = n => n && n.nodeType === 1 && (n.classList.contains('ref') || n.classList.contains('sigla'));
  const isText = n => n && n.nodeType === 3;

  /** Hide characters [from, to) of a text node; returns the text node that follows them. */
  function hideChars(node, from, to) {
    const t = node.nodeValue;
    const after = document.createTextNode(t.slice(to));
    node.nodeValue = t.slice(0, from);
    node.after(src('span', HIDE, t.slice(from, to)), after);
    return after;
  }

  /** The text of el that shows on screen (skips hidden punctuation and edition letters). */
  function visibleText(el) {
    let out = '';
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentElement.closest('.' + HIDE + ', .sigla-text') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    while (w.nextNode()) out += w.currentNode.nodeValue;
    return out;
  }

  const isPill = m => isChip(m) || (m && m.nodeType === 1 && m.classList.contains('fold'));

  /** Hide stray punctuation among the direct children of a row (el). text: the row's pasted text.
   *  row: the layout row, when its outer brackets were split ("(… . Compare: …)"). */
  function hideStray(el, text, row) {
    // "( … )" around nothing but verse chips, edition notes and fold pills: hide both brackets.
    // Not when the verse inside is in the same book as the one just before: "Psalm 39:10 (Psalms 40:10)"
    // gives the other numbering, and the brackets say so.
    for (let n = el.firstChild; n; n = n.nextSibling) {
      if (!isText(n) || !/\(\s*$/.test(n.nodeValue)) continue;
      let m = n.nextSibling, chips = 0, first = null;
      while (m && (isPill(m) || (isText(m) && /^[\s;,]*$/.test(m.nodeValue)))) {
        if (isChip(m)) { chips++; first = first || m; }
        m = m.nextSibling;
      }
      if (!chips || !isText(m) || !/^\s*\)/.test(m.nodeValue)) continue;
      const before = n.previousSibling;
      if (/^\s*\(\s*$/.test(n.nodeValue) && before && before.classList && before.classList.contains('ref') &&
          first.classList.contains('ref') && before.dataset.key && before.dataset.key === first.dataset.key) continue;
      const close = m.nodeValue.indexOf(')');
      hideChars(m, close, close + 1);
      const open = n.nodeValue.lastIndexOf('(');
      n = hideChars(n, open, open + 1);
    }
    // A "," or ";" alone between two pills (verse chips, edition notes, fold pills): the pills already stand apart.
    for (let n = el.firstChild; n; n = n.nextSibling) {
      if (isText(n) && /^\s*[;,]\s*$/.test(n.nodeValue) && isPill(n.previousSibling) && isPill(n.nextSibling)) {
        const i = n.nodeValue.search(/[;,]/);
        n = hideChars(n, i, i + 1);
      }
    }
    // A ";" between a closing bracket and a verse chip: "Acts 17:18 (T Tr WH omit the dative); Ephesians 2:17".
    for (let n = el.firstChild; n; n = n.nextSibling) {
      const m = isText(n) && isChip(n.nextSibling) && n.nodeValue.match(/\)\s*(;)\s*$/);
      if (m) {
        const i = n.nodeValue.lastIndexOf(';');
        n = hideChars(n, i, i + 1);
      }
    }
    // A whole row in brackets, e.g. "(ἄχρι τελεσθῶσιν αἱ πληγαί, Revelation 15:8);" (not "(Compare …)").
    if (text && /^\s*\((?!\s*Compare\b)/.test(text)) {
      if (wholeBracket(text)) {
        const first = [...el.childNodes].find(n => isText(n) && n.nodeValue.trim());
        const last = [...el.childNodes].reverse().find(n => isText(n) && n.nodeValue.includes(')'));
        if (first && last && first !== last && /^\s*\(/.test(first.nodeValue)) {
          const c = last.nodeValue.lastIndexOf(')');
          hideChars(last, c, c + 1);
          const o = first.nodeValue.indexOf('(');
          hideChars(first, o, o + 1);
        }
      }
    }
    // A whole-row bracket split before "Compare: …": its outer "(" (first row) and ")" (second row).
    if (row && row.hideOpen >= 0) {
      const first = [...el.childNodes].find(n => isText(n) && n.nodeValue.includes('('));
      if (first) { const o = first.nodeValue.indexOf('('); hideChars(first, o, o + 1); }
    }
    if (row && row.closeAt >= 0) {
      const last = [...el.childNodes].reverse().find(n => isText(n) && n.nodeValue.includes(')'));
      if (last) { const c = last.nodeValue.lastIndexOf(')'); hideChars(last, c, c + 1); }
    }
    // A ";" or ":" at the very end of the row, or a "." right after a pill ("Matthew 11:1.").
    const end = [...el.childNodes].reverse().find(n => !(isText(n) && !n.nodeValue.trim()) && !(n.nodeType === 1 && n.classList.contains(HIDE)));
    if (isText(end)) {
      const m = end.nodeValue.match(/[;:](\s*)$/) || (isPill(end.previousSibling) && end.nodeValue.match(/^\s*\.(\s*)$/));
      if (m) hideChars(end, end.nodeValue.length - m[0].length + m[0].search(/[;:.]/), end.nodeValue.length - m[1].length);
    }
    return el;
  }

  /** Render layout parts (plain text and folded asides) into el. */
  function renderParts(parts, el) {
    for (const p of parts) {
      if (p.kind === 'text') { el.append(renderSpans(p.text)); continue; }
      const f = document.createElement('span');
      f.className = 'fold fold-' + p.kind;
      const t = ui('button', 'fold-toggle', FOLD_LABEL[p.kind]);
      t.type = 'button';
      t.setAttribute('aria-expanded', 'false');
      const body = document.createElement('span');
      body.className = 'fold-body';
      body.append(renderSpans(p.text));
      f.append(' ', t, body);
      el.append(f);
    }
    return el;
  }

  function renderRow(row) {
    return hideStray(renderParts(row.parts, document.createElement('li')), row.text, row);
  }

  /* ---------- Forms table (the head: lemma, principal parts, origin) ---------- */
  const RE_GK_CHAR = /[Ͱ-Ͽἀ-῿]/;
  const RE_GK_RUN = /^[Ͱ-Ͽἀ-῿̀-ͯ]+(?:[,\s]+-?[Ͱ-Ͽἀ-῿̀-ͯ]+)*/; // with its endings: "ἀποκάλυψις, -εως, ἡ"

  /** Is the whole row one bracket group, with only ";" or "." after it? */
  function wholeBracket(text) {
    const g = LexieLayout.topGroups(text)[0];
    return !!g && g.start === text.search(/\S/) && /^[\s;.,]*$/.test(text.slice(g.end));
  }

  /** Split one head row into label (before the Greek), the Greek form(s), and what follows. */
  function splitFormRow(text) {
    const g = text.search(RE_GK_CHAR);
    if (g < 0) return { kind: /^\s*to [a-z]/.test(text) ? 'meaning' : 'note', pre: '', greek: '', post: text };
    const pre = text.slice(0, g), after = text.slice(g);
    // A sentence that happens to have Greek in it ("properly, a collecting, collection (see λέγω) — and …") is prose, not a form.
    const open = pre.split(/[(\[]/).length - pre.split(/[)\]]/).length;
    if (pre.length > 45 || (open > 0 && /^\s*[^\s(\[]/.test(pre))) return { kind: /^\s*(?:properly|primarily)\b/.test(pre) ? 'meaning' : 'note', pre: '', greek: '', post: text };
    const greek = (after.match(RE_GK_RUN) || [''])[0];
    const post = after.slice(greek.length);
    let kind = 'other';
    if (!pre.trim()) kind = 'lemma';
    else if (/^\s*\(/.test(pre) && !pre.replace(/^\s*\(\s*/, '').replace(LexieLayout.RE_ORIGIN, '') && wholeBracket(text)) kind = 'origin'; // "(τέλος)", "(εὐάγγελος bringing good news)", "(from ζάω, ζῶ)"
    else if (/^\s*(?:nominative|genitive|dative|accusative|vocative)(?:\s+(?:singular|plural|dual))?\s*$/.test(pre)) kind = 'form'; // "accusative χάριν"
    // Grammar words like "perfect" only count before a Greek form, so check them with the form attached.
    else if (LexieGlossary.find(pre + greek).some(h => h.term.kind === 'grammar' && h.end <= pre.length)) kind = 'form';
    return { kind, pre, greek, post };
  }

  /* What a head row is about, from how it starts (instead of "Note" for everything). Step 17. */
  const NOTE_KINDS = [
    ['heb', /^(?:the\s+)?Hebr?(?:ew|\.)\s/],                         // "Hebrew חֵן, grace"
    ['sept', /^(?:in\s+)?(?:the\s+)?Sept\./i],                       // "the Sept. for …", "in the Sept. very often for …"
    ['vulg', /^Vulg\./],                                              // "Vulg. evangelizo"
    ['ot', /^(?:used\s+)?in\s+the\s+O\.\s*T\./i],                    // "used in the O. T. of …"
    ['nt', /^(?:used\s+)?in\s+the\s+N\.\s*T\./i],                    // "in the N. T. used especially …", "In the N. T. a command"
    // "from Homer down", "from Aeschylus and Herodotus down", "in secular authors from Hesiod down"
    ['inuse', /^(?:in\s+(?:secular|profane|classical|Greek)\s+(?:authors|writers|writings)\b|from\s+[A-Z][\w.]*(?:\s+(?:and|&)\s+[A-Z][\w.]*)?\s+down\b)/]
  ];
  const HISTORY = new Set(['origin', 'inuse', 'heb', 'sept', 'vulg', 'ot', 'nt', 'cont']);
  // A joining word alone ("…, law; and" or "grace; i. e." right before meaning 1) belongs to the row before.
  const RE_JOINER = /^\s*(?:and|or|also|but|i\.\s*e\.|viz\.)\s*[.;:,]?\s*$/i;
  // The definition a noun's head ends with: "an uncovering", "anything established, …", "life", "grace; i. e.".
  // (Without a name in it: "a remark about Homer" is a note.)
  const RE_A_DEFINITION = /^[\s,;]*(?:an?|any|anything|anyone)\s+[a-z]/;
  const RE_BARE_DEFINITION = /^[\s,;]*(?!(?:of|in|on|from|for|to|used|which|with|see|cf|the|also|especially|very|but|and|or|not|as)\b)[a-z][a-z-]+(?:[,\s]+[a-z][a-z-]+){0,4}\s*(?:;\s*i\.\s*e\.)?[\s.;:,]*$/;

  // "exultation, extreme joy: Luke 1:14", "blessed, praised, Vulg. benedictus: applied to God": a definition, then its uses.
  const RE_DEFINITION_USES = /^[\s,;]*(?!(?:of|in|on|from|for|to|used|which|with|see|cf|the|that|also|especially|not|applied|absolutely)\b)[a-z][a-z-]+(?:,?\s[a-z][a-z-]+){0,5}(?:,\s*Vulg\.[^:;]*)?\s*:(?!\d)/;

  /** Cut a head piece (outside brackets) where a new sentence starts "In the N. T." / "In the O. T."; before a case form
   *  (", accusative χάριν"), the article with its origin (", ἡ (χαίρω)") or "from Homer down"; and after "… down,". */
  const RE_FROM_DOWN = /^[(\[]\s*from\s+[A-Z][\w.]*(?:\s+(?:and|&)\s+[A-Z][\w.]*)?\s+down\s*[)\]]$/;
  function sentencePieces(text) {
    const groups = LexieLayout.topGroups(text);
    const inGroup = i => groups.some(g => i > g.start && i < g.end);
    const cuts = new Set();
    for (const m of text.matchAll(/\.(?=\s+In\s+the\s+[NO]\.\s*T\.)|,(?=\s+(?:(?:nominative|genitive|dative|accusative|vocative)\s|(?:ὁ|ἡ|τό|τὸ|τό)\s*\(|from\s+[A-Z][\w.]*(?:\s+(?:and|&)\s+[A-Z][\w.]*)?\s+down\b))|(?<=\sdown),(?=\s+\S)|\n(?=[Ͱ-Ͽἀ-῿])/g)) {
      if (inGroup(m.index)) continue;
      const since = text.slice(Math.max(0, ...cuts), m.index);
      if (m[0] === ',' && /^\s*[ὁἡτ]/.test(text.slice(m.index + 1)) && /^[\sͰ-Ͽἀ-῿̀-ͯ,-]*$/.test(since)) continue; // "νόμος, νόμου, ὁ (νέμω …)": the article stays with the word
      cuts.add(m.index + 1); // (a new line starting with Greek is a second paragraph: ἔλεος, -ους, τό)
    }
    // "[from Homer down]," in brackets is a row of its own.
    for (const g of groups) if (RE_FROM_DOWN.test(text.slice(g.start, g.end))) { cuts.add(g.start); cuts.add(g.end + text.slice(g.end).match(/^[\s,;.]*/)[0].length); }
    const at = [0, ...[...cuts].sort((x, y) => x - y), text.length];
    return at.slice(1).map((x, i) => text.slice(at[i], x)).filter(x => x);
  }

  function formRows(text) {
    const rows = [];
    for (const piece of LexieLayout.splitRows(text).flatMap(r => sentencePieces(r.text).map(t => ({ text: t })))) {
      const r = piece;
      if (!r.text.trim()) continue;
      // A lone "and" joins the row before (νόμος: "…a command, law; and").
      // So does a grammar citation ("…; Winers Grammar, 66 (64); Buttmann, 22 (20).").
      if (rows.length && (RE_JOINER.test(r.text) || LexieLayout.isCitation(r.text))) {
        const prev = rows[rows.length - 1];
        prev.post += r.text;
        prev.text += r.text;
        continue;
      }
      const row = Object.assign(splitFormRow(r.text), { text: r.text });
      // "νόμος, νόμου, ὁ (νέμω to divide …), in secular authors from Hesiod down, …": the bracket is where the
      // word comes from, and what follows is its own row.
      // The same for "ὑποκριτής, …, ὁ (ὑποκρίνομαι, which see);" with nothing after it, for "ἀποκάλυψις, -εως, ἡ,
      // (ἀποκαλύπτω, which see), an uncovering", and for the article on its own: "ἡ (χαίρω)".
      if (row.kind === 'lemma') {
        const lead = row.post.match(/^[\s,]*/)[0].length;
        const g = LexieLayout.topGroups(row.post)[0];
        if (g && g.start === lead && RE_GK_CHAR.test(row.post.slice(g.start, g.end))) {
          let origin = row.post.slice(lead, g.end), rest = row.post.slice(g.end);
          if (!rest.replace(/[\s;:,.]/g, '')) { origin += rest; rest = ''; }
          rows.push(Object.assign({}, row, { post: row.post.slice(0, lead), text: row.pre + row.greek + row.post.slice(0, lead) }));
          rows.push(Object.assign(splitFormRow(origin), { text: origin }));
          if (rest) rows.push(Object.assign(splitFormRow(rest), { text: rest, lead: true }));
          continue;
        }
        // "ἔλεος, -ου, ὁ, mercy: that of God …": the definition starts right after the article.
        const en = /[\s,](?:ὁ|ἡ|τό|τὸ|τό)$/.test(row.greek) && row.post.match(/^[\s,]+(?=[a-z]{3})/);
        if (en) {
          const rest = row.post.slice(en[0].length);
          rows.push(Object.assign({}, row, { post: en[0], text: row.pre + row.greek + en[0] }));
          rows.push(Object.assign(splitFormRow(rest), { text: rest, lead: true }));
          continue;
        }
      }
      // "εὐαγγελίζω: 1 aorist …": the word, then a colon, then the first form. Give that form its own row.
      const colon = row.post.match(/^\s*:/);
      if (!rows.length && row.kind === 'lemma' && colon && row.post.slice(colon[0].length).trim()) {
        const rest = row.post.slice(colon[0].length);
        rows.push(Object.assign({}, row, { post: colon[0], text: row.pre + row.greek + colon[0] }));
        rows.push(Object.assign(splitFormRow(rest), { text: rest }));
        continue;
      }
      rows.push(row);
    }
    const firstWord = r => LexieParse.matchKey((r.greek.match(/^[^,\s]+/) || [''])[0]); // ἔλεος has two paragraphs, ὁ and τό
    let lemmaSeen = false, prevKind = null, inMeaning = false;
    for (const r of rows) {
      if (r.kind === 'lemma') { if (lemmaSeen && firstWord(r) !== firstWord(rows[0])) r.kind = /^(?:ὁ|ἡ|τό|τὸ|τό)$/.test(r.greek) ? 'article' : 'other'; lemmaSeen = true; }
      // Name what a note is about: Septuagint, Vulgate, Old or New Testament use, or its history in Greek ("In use").
      if (r.kind === 'note') {
        const t = r.text.replace(/^[\s,;:.(\[]+/, '');
        const hit = NOTE_KINDS.find(([, re]) => re.test(t));
        if (hit) r.kind = hit[0];
        else if (RE_DEFINITION_USES.test(r.text)) r.kind = 'meaning';
        else if (!T.hasRef(r.text) && r.text.length < 140 && !/\s[A-Z]/.test(r.text) && (RE_A_DEFINITION.test(r.text) || ((r.lead || r === rows[rows.length - 1]) && RE_BARE_DEFINITION.test(r.text)))) r.kind = 'meaning';
      }
      // A row that carries on the one above ("of the joyful tidings …", "in particular, …", a Greek phrase with
      // its verse) stays under that label, without repeating it.
      // Several "to …" definitions in a row (κηρύσσω: "to be a herald; to officiate as herald; …"), and a remark right after
      // them, stay under one Meaning label.
      if (inMeaning && (r.kind === 'meaning' || r.kind === 'note' || r.kind === 'other')) { r.contMeaning = r.kind === 'meaning'; r.kind = 'cont'; }
      else if ((r.kind === 'note' || r.kind === 'other') && prevKind && HISTORY.has(prevKind) && prevKind !== 'origin') r.kind = 'cont';
      inMeaning = r.kind === 'meaning' || (inMeaning && r.kind === 'cont');
      prevKind = r.kind;
      r.voice = null;
    }
    // Thayer lists active forms first, then "passive, …" (or "middle, …") and the forms of that voice.
    let voice = null;
    for (const r of rows) {
      if (r.kind !== 'form') continue;
      const v = r.pre.match(/^\s*(passive|middle)\b/i);
      if (v) voice = v[1].toLowerCase();
      r.voice = voice || 'active';
    }
    return rows;
  }

  const FORM_GROUP = { active: 'Active', passive: 'Passive', middle: 'Middle' };

  function renderForms(text) {
    const box = document.createElement('div');
    box.className = 'forms';
    const rows = formRows(text);
    const voices = new Set(rows.filter(r => r.kind === 'form').map(r => r.voice));
    const head = document.createElement('div');
    head.className = 'forms-row forms-head';
    head.setAttribute('data-ui', '');
    head.append(ui('div', '', 'Type'), ui('div', '', 'Greek form'), ui('div', '', 'Notes & verses'));
    box.append(head);
    let group = null;
    const shown = new Set();
    const divider = (key, label) => {
      if (group === key) return;
      group = key;
      // A heading shows once; coming back to the same group later gets a plain line.
      const named = label && !shown.has(label);
      if (named) shown.add(label);
      box.append(ui('div', 'forms-group' + (named ? '' : ' forms-group-line'), named ? label : ''));
    };
    const LABEL = { lemma: 'Dictionary form', origin: 'Comes from', inuse: 'In use', meaning: 'Meaning', note: 'Note', other: '',
      article: 'Article', heb: 'Hebrew', sept: 'Septuagint', vulg: 'Vulgate', ot: 'Old Testament', nt: 'New Testament', cont: '' };
    for (const r of rows) {
      // Slim dividers: Active / Passive (when both are there), then Origin & history.
      const many = voices.size > 1;
      if (r.kind === 'form') divider(many ? r.voice : 'forms', many ? FORM_GROUP[r.voice] : null);
      else if (r.kind === 'cont') { /* stays with the row above */ }
      else if (HISTORY.has(r.kind) || (r.kind === 'note' && group === 'history')) divider('history', 'Origin & history');
      else if (group && r.kind !== 'lemma') divider('rest', null);
      const row = document.createElement('div');
      row.className = 'forms-row forms-' + r.kind + (r.contMeaning ? ' forms-cont-meaning' : '') + (r.greek ? '' : ' no-greek');
      const label = document.createElement('div');
      label.className = 'forms-label';
      const greek = document.createElement('div');
      greek.className = 'forms-greek';
      const notes = document.createElement('div');
      notes.className = 'forms-notes';
      // Pasted text goes in order: before the Greek (label), the Greek, after it (notes).
      if (LABEL[r.kind]) label.append(ui('span', 'forms-ui-label', LABEL[r.kind]));
      if (r.kind === 'origin') { // "(τέλος)", "(from ζάω)": the bracket and "from" only say "origin"; "(akin to …" keeps its words
        const m = r.pre.match(/^\s*\(\s*(?:from\s+)?/i)[0];
        greek.append(src('span', HIDE, m));
        if (r.pre.length > m.length) greek.append(src('span', 'forms-how', r.pre.slice(m.length)));
      }
      else if (r.pre) {
        const ps = LexieLayout.parts(r.pre);
        // A plain label sees the Greek after it, so "perfect" before τετέλεκα becomes a grammar pill.
        if (ps.length === 1 && ps[0].kind === 'text') label.append(renderSpans(r.pre, r.greek));
        else renderParts(ps, label);
      }
      if (r.greek) {
        greek.append(renderSpans(r.greek));
        // Keep the Greek's own separators: "τελέω, τέλω" → "teleō, telō", "τό σωτήριον Θεοῦ" → "to sōtērion Theou".
        greek.append(ui('span', 'forms-translit', r.greek.replace(/[Ͱ-Ͽἀ-῿̀-ͯ]+/g, w => G.transliterate(w))));
      }
      if (r.kind === 'inuse' && /^\s*[(\[]/.test(r.post)) { // "[from Homer down]": shown, without its brackets
        const spans = renderSpans(r.post);
        notes.append(spans);
        const first = [...notes.childNodes].find(n => isText(n) && /[(\[]/.test(n.nodeValue)), last = [...notes.childNodes].reverse().find(n => isText(n) && /[)\]]/.test(n.nodeValue));
        if (last) { const i = last.nodeValue.search(/[)\]][^)\]]*$/); hideChars(last, i, i + 1); }
        if (first) { const i = first.nodeValue.search(/[(\[]/); hideChars(first, i, i + 1); }
      } else renderParts(LexieLayout.parts(r.post), notes);
      if (r.kind === 'origin') { // the closing bracket of "(τέλος …)"
        const close = [...notes.childNodes].reverse().find(n => isText(n) && n.nodeValue.includes(')'));
        if (close) { const c = close.nodeValue.lastIndexOf(')'); hideChars(close, c, c + 1); }
      }
      hideStray(notes, r.greek ? '' : r.post); // a whole sentence in brackets loses its outer pair
      // A "," that only follows the Greek form, now in its own column: "τό σωτήριον Θεοῦ | , Psalm 95:2".
      // Also the "," left at the start of a row split off the dictionary form (νόμος: "…), in secular authors …").
      const lead = (r.greek || r.lead) && notes.firstChild;
      if (isText(lead) && /^\s*,/.test(lead.nodeValue)) { const i = lead.nodeValue.indexOf(','); hideChars(lead, i, i + 1); }
      // A "," left at the end where the head was cut into rows: "from Homer down, | Hebrew …".
      const tail = [...notes.childNodes].reverse().find(n => isText(n) ? n.nodeValue.trim() : !n.classList.contains(HIDE));
      if (isText(tail) && /,\s*$/.test(tail.nodeValue)) { const i = tail.nodeValue.lastIndexOf(','); hideChars(tail, i, i + 1); }
      // "Hebrew חֵן": the label says it already.
      if (r.kind === 'heb' && isText(notes.firstChild)) {
        const h = notes.firstChild.nodeValue.match(/^[\s,;]*(?:the\s+)?Hebr?(?:ew|\.)\s/);
        if (h) hideChars(notes.firstChild, 0, h[0].length);
      }
      // Only hidden marks left? Then the cell takes no room on a phone.
      if (!visibleText(notes).trim()) notes.classList.add('is-empty');
      row.append(label, greek, notes);
      box.append(row);
    }
    return box;
  }

  /** The forms card: a fold that starts closed on phones, so the meanings are on the first screen. */
  function formsCard(text) {
    const d = document.createElement('details');
    d.className = 'card head';
    d.id = 'sec-forms'; // By meaning's "Forms and origin" jumps here
    const forms = renderForms(text);
    const n = formRows(text).filter(r => r.kind === 'lemma' || r.kind === 'form').length;
    const sum = document.createElement('summary');
    sum.setAttribute('data-ui', '');
    sum.className = 'sec-head';
    sum.append(ui('span', 'card-title sec-name', 'Forms and origin'));
    if (n) sum.append(ui('span', 'forms-count', `· ${n} form${n === 1 ? '' : 's'}`));
    const chev = ui('span', 'forms-chev sec-chev', '');
    sum.append(chev);
    d.append(sum, forms);
    const phone = global.matchMedia && global.matchMedia('(max-width: 700px)').matches;
    d.open = !phone || pref('forms') === 'open';
    foldChev(d, chev);
    return d;
  }

  /* ---------- At a glance: one line per sense, linking to its card ---------- */
  const senseId = path => 'sense-' + path.join('-');
  const noteKey = path => path.join('-');

  /* ---------- Your notes and your chosen short meaning ---------- */
  // Set by renderEntry for saved entries: { rec, notes, onNote(key, text) -> notes, onPick(pick) -> record }.
  let noteCtx = null;
  let glanceSenses = null;
  // Every place a note shows (the band's box), by key, so a save in At a glance updates the band and back.
  let noteViews = new Map();
  const refreshNote = key => (noteViews.get(key) || []).forEach(v => v());

  /** BLB's lexicon page for a Strong's number. STEP writes G0976 or G2424G; BLB uses g976 and g2424. */
  function blbLexiconUrl(strongs) {
    const m = /^G0*(\d+)/i.exec(strongs || '');
    return m ? `https://www.blueletterbible.org/lexicon/g${m[1]}/kjv/tr/0-1/` : null;
  }

  /** Redraw At a glance after a note or the chosen meaning changed. */
  function refreshGlance() {
    const old = document.querySelector('.card.glance');
    if (!old || !glanceSenses) return;
    // The word at the top (with its tick, flag and tags) and the Related words line move into the new card.
    const rel = old.querySelector('.related'), title = old.querySelector(':scope > .entry-title');
    const neu = renderGlance(glanceSenses);
    old.replaceWith(neu);
    if (title) neu.querySelector(':scope > .sec-head').after(title);
    if (rel) placeRelated(neu.closest('.entry') || neu.parentElement, rel);
  }

  /** Where the Related words line goes (Luke, 20 Dec 2026): inside At a glance, under the “Now” line; without a
   *  short-meaning box, under the word at the top. */
  function placeRelated(art, rel) {
    const glance = art.querySelector(':scope > .card.glance');
    const choose = glance && glance.querySelector(':scope > .choose');
    if (choose) choose.append(rel);
    else if (glance) { const h = glance.querySelector(':scope > .entry-title') || glance.querySelector(':scope > .sec-head'); if (h) h.after(rel); else glance.prepend(rel); }
    else { const first = art.querySelector(':scope > .card'); if (first) first.before(rel); else art.append(rel); }
  }

  /** The note editor for one meaning, drawn into box. close(): called after Save, Cancel or Remove.
   *  Saving updates every place the note shows (the band, At a glance, the short meaning). */
  function noteEditor(box, key, close) {
    const ctx = noteCtx;
    box.replaceChildren();
    const ta = document.createElement('textarea');
    ta.className = 'note-input';
    ta.maxLength = 1000;
    ta.rows = 2;
    ta.placeholder = 'In your own words: what does this meaning say?';
    ta.value = ctx.notes[key] || '';
    ta.dataset.saved = ta.value;   // the update notice asks before a reload loses typing
    const save = ui('button', 'btn small primary', 'Save');
    const cancel = ui('button', 'btn small', 'Cancel');
    save.type = cancel.type = 'button';
    const done = text => {
      ctx.notes = ctx.onNote(key, text) || ctx.notes;
      ctx.rec.notes = ctx.notes;
      close();
      refreshNote(key);
      refreshGlance();
    };
    save.addEventListener('click', () => done(ta.value));
    cancel.addEventListener('click', close);
    ta.addEventListener('keydown', e => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) done(ta.value);
      if (e.key === 'Escape') close();
    });
    const row = document.createElement('div');
    row.className = 'note-actions';
    row.append(save, cancel);
    if (ctx.notes[key]) {
      const del = ui('button', 'btn small', 'Remove note');
      del.type = 'button';
      del.addEventListener('click', () => done(''));
      row.append(del);
    }
    box.append(ta, row);
    ta.focus();
  }

  /** Your note for one meaning. pencil: the ✎ button on the meaning's band, which opens the editor. */
  function noteBox(key, pencil) {
    const box = document.createElement('div');
    box.className = 'note';
    box.setAttribute('data-ui', '');
    const ctx = noteCtx;
    function view() {
      if (box.querySelector('textarea')) return; // being edited here: leave it
      const t = ctx.notes[key];
      box.replaceChildren();
      box.classList.toggle('has-note', !!t);
      const tip = t ? 'Edit your summary' : 'Add your own summary';
      pencil.title = tip;
      pencil.setAttribute('aria-label', tip);
      if (t) box.append(ui('span', 'note-label', 'My note'), ui('span', 'note-text', t));
    }
    const close = () => { box.replaceChildren(); view(); };
    pencil.addEventListener('click', e => {
      e.preventDefault(); // a button in the band must not fold the meaning
      e.stopPropagation();
      if (!box.querySelector('textarea')) noteEditor(box, key, close);
    });
    if (!noteViews.has(key)) noteViews.set(key, []);
    noteViews.get(key).push(view);
    view();
    return box;
  }

  function glanceText(s) {
    const g = LexieMeaning.quotes((s.gloss || (s.rest + s.more.join(''))).replace(/\s+/g, ' ').replace(/^[\s:;,.]+/, '').trim());
    if (g.length <= 72) return g;
    const cut = g.slice(0, 72);
    return LexieMeaning.quotes(cut.slice(0, cut.lastIndexOf(' '))) + ' …';
  }

  /** The Default / My note / Picked switch at the top of At a glance (saved entries only). */
  function meaningChooser(ctx) {
    const rec = ctx.rec, M = LexieMeaning;
    const pick = rec.pick;
    if (pick && pick.type === 'sense') ctx.lastSense = pick.key;
    const eff = M.effective(rec);
    const mode = !pick ? 'default' : pick.type === 'note' && eff.source === 'note' ? 'note'
      : pick.type === 'sense' && eff.source === 'picked' ? 'picked' : 'default';
    const box = document.createElement('div');
    box.className = 'choose';
    box.append(ui('span', 'choose-lab', 'Short meaning:'));
    const seg = document.createElement('span');
    seg.className = 'seg';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'Where the short meaning comes from');
    const opt = (label, on, enabled, title, act) => {
      const b = ui('button', on ? 'on' : '', label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(on));
      b.disabled = !enabled;
      if (title) b.title = title;
      b.addEventListener('click', act);
      seg.append(b);
    };
    const set = p => { ctx.rec = ctx.onPick(p) || ctx.rec; refreshGlance(); };
    opt('Default', mode === 'default', true, 'Thayer, as Lexie reads it (STEP Bible’s short gloss if Lexie can’t)', () => set(null));
    opt('My note', mode === 'note', !!M.firstNote(rec), M.firstNote(rec) ? 'Your first note' : 'Write a note on a meaning first',
      () => set({ type: 'note' }));
    opt('☆ Picked', mode === 'picked', !!ctx.lastSense, ctx.lastSense ? 'The meaning you picked' : 'Tap ☆ on a line below to pick it',
      () => set({ type: 'sense', key: ctx.lastSense }));
    box.append(seg);
    const now = ui('span', 'choose-now', '');
    now.append(ui('b', '', 'Now'));
    now.append(eff.text || 'No short meaning found yet');
    if (eff.source) now.append(ui('small', 'choose-src', ' · ' + M.LABELS[eff.source]));
    box.append(now);
    return { box, eff, mode };
  }

  function renderGlance(senses) {
    glanceSenses = senses;
    const c = card('glance', 'At a glance');
    c.setAttribute('data-ui', '');
    const ctx = noteCtx;
    const chooser = ctx && ctx.rec.raw ? meaningChooser(ctx) : null; // needs the saved record
    if (chooser) c.append(chooser.box);
    const ol = document.createElement('ol');
    ol.className = 'glance-list';
    const walk = (list, path) => {
      for (const s of list) {
        const p = path.concat(s.label);
        const li = document.createElement('li');
        li.className = 'glance-level-' + s.level;
        li.dataset.key = noteKey(p);
        const a = document.createElement('a');
        a.href = '#' + senseId(p);
        // "2α", and for Roman/capital levels a dot between: "III.1a"
        const label = p.map((l, i) => (i && /^[A-Z]+$/.test(p[i - 1]) ? '.' : '') + l).join('');
        const text = ui('span', '', glanceText(s));
        // A title that is only a grammar label ("Passive") gets the start of its first use, in grey.
        // Your note on that meaning takes its place.
        const hint = !(noteCtx && noteCtx.notes[noteKey(p)]) && LexieMeaning.labelHint(s);
        if (hint) {
          const h = ui('span', 'glance-hint', hint);
          const tag = ui('span', 'glance-hint-src', 'first use');
          tag.title = 'The start of this meaning’s first use, in Thayer’s words';
          h.append(' ', tag);
          text.append(' ', h);
        }
        a.append(ui('span', 'marker', label), ' ', text);
        li.append(a);
        if (chooser) {
          const key = noteKey(p);
          const using = chooser.mode === 'picked' && chooser.eff.key === key;
          if (using) li.classList.add('picked');
          const use = ui('button', 'use' + (using ? ' on' : ''), using ? '★' : '☆');
          use.type = 'button';
          use.append(ui('span', 'use-word', using ? ' Using' : ' Use'));
          use.title = using ? 'This is the short meaning (tap to go back to Default)' : 'Use this as the short meaning';
          use.setAttribute('aria-pressed', String(using));
          use.addEventListener('click', () => {
            ctx.rec = ctx.onPick(using ? null : { type: 'sense', key }) || ctx.rec;
            refreshGlance();
          });
          li.append(use);
          // ✎ here edits the same note as the ✎ on the meaning's band.
          const pen = ui('button', 'glance-pencil', '✎');
          pen.type = 'button';
          const tip = ctx.notes[key] ? 'Edit your note on this meaning' : 'Add your own note on this meaning';
          pen.title = tip;
          pen.setAttribute('aria-label', tip);
          pen.addEventListener('click', () => {
            if (li.querySelector('.glance-editor')) return;
            const ed = ui('div', 'glance-editor', '');
            const shown = li.querySelector('.glance-note');
            if (shown) shown.hidden = true;
            li.append(ed);
            noteEditor(ed, key, () => { ed.remove(); if (shown) shown.hidden = false; });
          });
          li.append(pen);
        }
        const t = noteCtx && noteCtx.notes[noteKey(p)];
        if (t) li.append(ui('span', 'glance-note', '✎ ' + t));
        ol.append(li);
        walk(s.children, p);
      }
    };
    walk(senses, []);
    if (ol.childNodes.length) c.append(ol);
    return c;
  }

  /** A meaning's own text that only leads into its sub-meanings ("(so that …), i. e."): one plain line. */
  function renderLead(text) {
    const rows = LexieLayout.splitRows(text).filter(r => r.text.trim());
    if (rows.length !== 1 || T.hasRef(text)) return null;
    const p = document.createElement('p');
    p.className = 'sense-lead';
    const r = LexieLayout.splitRows(text);
    for (const row of r) {
      if (!row.text.trim()) p.append(row.text);
      else p.append(...hideStray(renderParts(row.parts, document.createElement('span')), row.text, row).childNodes);
    }
    return p;
  }

  function renderRows(text) {
    const ul = document.createElement('ul');
    ul.className = 'uses';
    for (const row of LexieLayout.splitRows(text)) {
      if (!row.text.trim()) { ul.append(row.text); continue; } // whitespace only
      const li = renderRow(row);
      if (/^[\s.,;:]+$/.test(row.text)) li.classList.add(HIDE); // only a "." left over after the title's aside
      ul.append(li);
    }
    return ul;
  }

  /* ---------- Senses ---------- */
  function renderSense(s, path) {
    path = (path || []).concat(s.label);
    const d = document.createElement('details');
    d.className = 'sense level-' + s.level;
    d.id = senseId(path);
    d.open = true;

    const sum = document.createElement('summary');
    sum.append(src('span', 'marker', (s.prefix + s.marker).trim()));
    let body = s.lead + s.rest + s.more.join('');
    if (s.gloss) {
      const g = document.createElement('span');
      g.className = 'gloss';
      const stray = (s.gloss.match(/^[:;,]+/) || [''])[0]; // BLB's ":λέγω followed by prepositions"
      if (stray) g.append(src('span', HIDE, stray));
      g.append(renderSpans(s.gloss.slice(stray.length)));
      // A ":", ";" or "," right after the gloss reads better on the gloss line.
      const p = s.rest.match(/^\s*[:;,]/);
      if (p) {
        g.append(src('span', 'gloss-punct ' + HIDE, p[0].trim()));
        body = s.lead + s.rest.slice(p[0].length) + s.more.join('');
      }
      sum.append(g);
      // A bracketed aside right after the title goes on the band as its fold pill, and the ":", ";" or ","
      // after it is hidden: "In the active (rare in Greek authors …): with the dative …".
      const ws = body.match(/^\s*/)[0].length;
      const g0 = LexieLayout.topGroups(body)[0];
      const kind = g0 && g0.start === ws && LexieLayout.classify(body.slice(g0.start, g0.end));
      if (kind === 'classical' || kind === 'grammar') {
        renderParts([{ kind: 'text', text: body.slice(0, g0.start) }, { kind, text: body.slice(g0.start, g0.end) }], g);
        body = body.slice(g0.end);
        const q = body.match(/^\s*[:;,]/);
        if (q) {
          g.append(src('span', 'gloss-punct ' + HIDE, q[0]));
          body = body.slice(q[0].length);
        }
      }
    }
    d.append(sum);
    if (noteCtx) {
      const pencil = ui('button', 'note-pencil', '✎');
      pencil.type = 'button';
      sum.append(pencil);
      d.append(noteBox(noteKey(path), pencil));
    }

    if (body.trim()) d.append((s.children.length && renderLead(body)) || renderRows(body));
    if (s.children.length) {
      const kids = document.createElement('div');
      kids.className = 'sense-children';
      s.children.forEach(c => kids.append(renderSense(c, path)));
      d.append(kids);
    }
    return d;
  }

  /* ---------- Verse index ---------- */
  function renderIndexRefs(text, book) {
    const dd = document.createElement('dd');
    const re = /(\d{1,3}):(\d{1,3})/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) dd.append(text.slice(last, m.index));
      const ref = { key: book && book.key, book: book && book.name, chapter: +m[1], verse: +m[2] };
      dd.append(verseChip(m[0], ref));
      last = m.index + m[0].length;
    }
    if (last < text.length) dd.append(text.slice(last));
    return dd;
  }

  function renderIndex(sec) {
    const c = card('index', 'Verses in this entry');
    // Two columns (Luke, 20 Dec 2026): By book (BLB's list, as pasted) and By meaning (Lexie's own, Bible verses only).
    // On phones a small switch shows one at a time.
    // Plain elements (not ui()): they hold the pasted list, which the fidelity check must still read.
    const cols = document.createElement('div');
    cols.className = 'index-cols';
    const byBook = document.createElement('div');
    byBook.className = 'index-col index-by-book';
    const dl = document.createElement('dl');
    let book = null, dd = null;
    for (const l of sec.lines) {
      if (l.kind === 'title') byBook.append(src('p', 'index-title', l.text.trim()));
      else if (l.kind === 'book') { book = T.bookInfo(l.text.trim()); dl.append(src('dt', '', l.text.trim())); dd = null; }
      else if (l.kind === 'refs') {
        const part = renderIndexRefs(l.text.trim(), book);
        if (!dd) { dd = part; dl.append(dd); } else dd.append(' ', ...part.childNodes);
      }
    }
    byBook.append(dl);
    cols.append(byBook);
    const byMeaning = indexEntry ? renderByMeaning(indexEntry) : null;
    if (byMeaning) {
      const sw = ui('div', 'index-switch', '');
      sw.setAttribute('data-ui', '');
      sw.setAttribute('role', 'group');
      sw.setAttribute('aria-label', 'Show the verses');
      const show = which => {
        c.dataset.show = which;
        for (const b of sw.children) { const on = b.dataset.which === which; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
      };
      for (const [which, label] of [['book', 'By book'], ['meaning', 'By meaning']]) {
        const b = ui('button', '', label);
        b.type = 'button';
        b.dataset.which = which;
        b.addEventListener('click', () => show(which));
        sw.append(b);
      }
      c.append(sw);
      cols.append(byMeaning);
      show('book');
    }
    c.append(cols);
    return c;
  }

  /** By meaning: the Bible verses each meaning cites, in Thayer's order without repeats, under a header with the
   *  meaning's number and short summary (as in At a glance) that jumps to it, listed by book in the Bible's order.
   *  Sub-meanings get a small sub-heading.
   *  Verses in the head go first, as "Forms and origin". Lexie's own (data-ui); null when there's nothing to list. */
  function renderByMeaning(entry) {
    const refsIn = text => {
      const seen = new Set(), out = [];
      for (const sp of T.tokenize(text || '')) {
        if (sp.type !== 'ref' || !sp.ref || !sp.ref.key || !sp.ref.chapter || !sp.ref.verse) continue;
        const k = sp.ref.key + ' ' + sp.ref.chapter + ':' + sp.ref.verse;
        if (!seen.has(k)) { seen.add(k); out.push(sp.ref); }
      }
      return out;
    };
    // Like the By book column (Luke, 20 Dec 2026): each book's name, then its verse chips, in the Bible's order.
    const chips = refs => {
      const sorted = [...refs].sort((a, b) => T.bookOrder(a.key) - T.bookOrder(b.key) || a.chapter - b.chapter || a.verse - b.verse);
      const dl = ui('dl', 'bm-books', '');
      let dd = null, key = null;
      for (const r of sorted) {
        if (r.key !== key) { key = r.key; dl.append(ui('dt', '', r.book)); dd = ui('dd', '', ''); dl.append(dd); }
        else dd.append(' ');
        dd.append(verseChip(`${r.chapter}:${r.verse}`, r));
      }
      return dl;
    };
    // Each meaning and sub-meaning folds (Luke, 20 Dec 2026): its heading row is the fold's summary; the name links to it.
    const fold = cls => { const d = ui('details', cls, ''); d.open = true; return d; };
    const head = (cls, label, text, href, title) => {
      const h = ui('summary', cls, '');
      const a = ui('a', 'bm-go', '');
      a.href = href;
      a.title = title;
      if (label) a.append(ui('span', 'marker', label), ' ');
      a.append(ui('span', 'bm-text', text));
      h.append(a);
      return h;
    };
    const col = ui('div', 'index-col index-by-meaning', '');
    col.setAttribute('data-ui', '');
    let any = false;
    const headSec = entry.sections.find(s => s.type === 'head');
    const headRefs = refsIn(headSec ? headSec.lines.join('') : '');
    if (headRefs.length) {
      const g = fold('bm-group');
      g.append(head('bm-head', '', 'Forms and origin', '#sec-forms', 'Go to Forms and origin'), chips(headRefs));
      col.append(g);
      any = true;
    }
    const labelOf = p => p.map((l, i) => (i && /^[A-Z]+$/.test(p[i - 1]) ? '.' : '') + l).join('');
    const ownText = s => (s.lead || '') + (s.gloss || '') + (s.rest || '') + s.more.join('');
    for (const top of entry.senses) {
      const g = fold('bm-group');
      const p0 = [top.label];
      g.append(head('bm-head', labelOf(p0), glanceText(top), '#' + senseId(p0), 'Go to meaning ' + labelOf(p0)));
      let n = 0;
      const own = refsIn(ownText(top));
      if (own.length) { g.append(chips(own)); n += own.length; }
      const walk = (list, path) => {
        for (const s of list) {
          const p = path.concat(s.label);
          const refs = refsIn(ownText(s));
          if (refs.length) {
            const sub = fold('bm-subgroup');
            sub.append(head('bm-sub', labelOf(p), glanceText(s), '#' + senseId(p), 'Go to meaning ' + labelOf(p)), chips(refs));
            g.append(sub);
            n += refs.length;
          }
          walk(s.children, p);
        }
      };
      walk(top.children, p0);
      if (n) { col.append(g); any = true; }
    }
    return any ? col : null;
  }

  /* ---------- Sections ---------- */
  function renderSection(sec) {
    const text = () => sec.lines.join('');
    switch (sec.type) {
      case 'other': {
        if (!text().trim()) return null;
        const c = card('other', 'Other notes');
        c.append(renderRows(text()));
        return c;
      }
      case 'strongs':
        return src('p', 'strongs-line', text().trim());
      case 'head':
        return formsCard(text());
      case 'senses': {
        const c = card('senses', 'Meanings');
        sec.senses.forEach(s => c.append(renderSense(s)));
        return c;
      }
      case 'footer': {
        const d = document.createElement('details');
        d.className = 'card source';
        const sum = ui('summary', 'sec-head', '');
        const chev = ui('span', 'sec-chev', '');
        sum.append(ui('span', 'card-title sec-name', 'Source and copyright'), chev);
        d.append(sum);
        foldChev(d, chev);
        d.append(src('p', 'plain', text().trim()));
        return d;
      }
      case 'index':
        return renderIndex(sec);
    }
    return null;
  }

  /** opts.notes / opts.onNote turn on your own notes (only for entries saved on the device). */
  const COUNT = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M3.5 16.5 V10.5 M8 16.5 V3.5 M12.5 16.5 V7.5 M17 16.5 V12.5" fill="none" stroke-width="2.4" stroke-linecap="round"/></svg>';

  /** The top of At a glance (Luke, 22 Dec 2026): the Greek word and its most used English word, large and centred; how to
   *  say it; then one row: Strong's number (to BLB), the tick, how often it's used, ⚑. The app adds the tick, ⚑ and the
   *  tags below. All Lexie's own (data-ui): the paste's "STRONGS …" line stays in the page, out of sight. */
  function entryTitle(entry) {
    const title = document.createElement('header');
    title.className = 'entry-title';
    title.setAttribute('data-ui', '');
    const h = document.createElement('h2');
    h.className = 'lemma';
    if (entry.lemma) {
      h.style.setProperty('--len', entry.lemma.normalize('NFC').length); // long words get smaller on a phone
      const b = src('button', 'gk lemma-gk', entry.lemma);
      b.type = 'button';
      b.dataset.pop = 'greek';
      h.append(b);
    } else h.textContent = 'Lexicon entry';
    title.append(h);
    const isNt = /^G\d+$/.test(entry.strongs || '') && !!global.LexieEnglish;
    const en = isNt ? ui('p', 'lemma-en', '\u00a0') : null; // keeps its place while the list loads
    if (en) title.append(en);
    if (entry.lemma) {
      const g = G.info(entry.lemma);
      const say = document.createElement('p');
      say.className = 'lemma-say';
      const modern = pref('say') === 'modern' && g.modern;
      say.append(ui('i', '', g.translit), ui('span', 'say-label', ' · say'), ui('b', '', modern ? g.modern : g.erasmian));
      title.append(say);
    }
    const facts = ui('div', 'entry-facts', '');
    if (entry.strongs) {
      const url = blbLexiconUrl(entry.strongs);
      const badge = src(url ? 'a' : 'span', 'badge', entry.strongs);
      if (url) {
        badge.href = url;
        badge.target = '_blank';
        badge.rel = 'noopener';
        badge.title = 'Open ' + (entry.lemma || 'this word') + ' on Blue Letter Bible';
        badge.append(ui('span', 'badge-out', ' ↗'));
      }
      facts.append(badge);
    }
    const index = entry.sections.find(s => s.type === 'index');
    const verses = index ? index.lines.filter(l => l.kind === 'refs').reduce((a, l) => a + (l.text.match(/\d+:\d+/g) || []).length, 0) : 0;
    if (isNt || verses) {
      const c = ui('button', 'count-btn', '');
      c.type = 'button';
      c.innerHTML = COUNT; // Lexie's own fixed SVG
      c.dataset.pop = 'count';
      c.dataset.strongs = entry.strongs || '';
      c.dataset.verses = verses;
      c.setAttribute('aria-label', 'How often this word is used, and its other English words');
      facts.append(c);
      if (isNt) {
        LexieEnglish.get(entry.strongs).then(e => {
          if (e) { en.textContent = e.word; en.style.setProperty('--len', Math.max(...e.word.split(' ').map(w => w.length))); return; }
          en.remove();
          if (!verses) c.remove();
        }).catch(() => { en.remove(); if (!verses) c.remove(); });
      }
    }
    title.append(facts);
    return title;
  }

  let shownStrongs = null; // the entry on screen: its own forms don't offer "Open …" to the same page
  let indexEntry = null;    // the entry being drawn, for the verse section's By meaning column

  function renderEntry(entry, opts) {
    shownStrongs = entry.strongs || null;
    indexEntry = entry;
    noteViews = new Map();
    noteCtx = opts && opts.onNote ? {
      rec: Object.assign({ notes: {} }, opts.record || {}, { notes: Object.assign({}, opts.notes || (opts.record && opts.record.notes)) }),
      notes: Object.assign({}, opts.notes || (opts.record && opts.record.notes)),
      onNote: opts.onNote,
      onPick: opts.onPick || (() => null)
    } : null;
    const art = document.createElement('article');
    art.className = 'entry';
    // At a glance opens the entry, with the word itself first (Luke, 22 Dec 2026).
    const glance = renderGlance(entry.senses);
    glance.querySelector('.sec-head').after(entryTitle(entry));
    art.append(glance);
    // "Source and copyright" goes at the very end, under the verse list. Each section is tagged
    // with its place in the paste (data-sec), so the fidelity check can still read them in order.
    const footers = [];
    entry.sections.forEach((sec, i) => {
      const node = renderSection(sec);
      if (!node) return;
      node.dataset.sec = i;
      if (sec.type === 'footer') footers.push(node);
      else art.append(node);
    });
    footers.forEach(n => art.append(n));
    return art;
  }

  // "At a glance" links: open the sense (and any folded parent) before jumping to it.
  document.addEventListener('click', e => {
    const a = e.target.closest('.glance-list a, a.bm-go');
    if (!a) return;
    const target = document.getElementById(decodeURIComponent(a.hash.slice(1))); // ids can contain Greek (2α)
    if (!target) return;
    e.preventDefault();
    for (let d = target; d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- Pop-up cards ---------- */
  /** "verb, aorist, active, …" with each grammar word Lexie can explain as a tappable pill. */
  function formPhrase(phrase) {
    const p = document.createElement('p');
    p.className = 'pop-form-phrase';
    p.setAttribute('data-ui', '');
    phrase.split(/(,\s*|\s\+\s)/).forEach(part => {
      const t = /^(,\s*|\s\+\s)$/.test(part) ? null : LexieGlossary.lookupWord(part);
      if (t && !t.pending) {
        const b = ui('button', 'term term-' + t.kind, part);
        b.type = 'button';
        b.dataset.pop = 'term';
        b.dataset.key = t.key;
        p.append(b);
      } else p.append(part);
    });
    return p;
  }

  /** STEP's description: its CAPITAL words are emphasis, shown bold in normal case. */
  function stepDescription(text) {
    const p = ui('p', 'pop-small', '');
    text.split(/\b([A-Z]{2,}(?:\s+[A-Z]{2,})*)\b/).forEach((part, i) => {
      if (i % 2) p.append(ui('b', '', part.toLowerCase())); else if (part) p.append(part);
    });
    return p;
  }

  /** STEP's example, e.g. "_he/she/it taught _": the underscored words are the ones in this form. */
  function stepExample(text) {
    const p = ui('p', 'pop-example-step', '');
    p.append('Like: “');
    text.split('_').forEach((part, i) => {
      const t = i === text.split('_').length - 1 ? part.replace(/\s+$/, '') : part;
      if (i % 2) p.append(ui('u', '', t.trim())); else if (t) p.append(t);
    });
    p.append('”');
    return p;
  }

  /** "etelesen · eh-TEH-leh-sen  Erasmian & modern alike  auto": one line for how to say a word. */
  function sayLine(g) {
    const box = document.createElement('div');
    box.setAttribute('data-ui', '');
    const line = ui('div', 'pop-say-line', '');
    line.append(ui('i', 'pop-translit', g.translit));
    const want = pref('say');
    if (want === 'erasmian' && g.erasmian) {
      line.append(ui('span', 'pop-k', '·'), ui('b', 'pop-say', g.erasmian), ui('span', 'pop-k', 'Erasmian'));
    } else if (want === 'modern' && g.modern) {
      line.append(ui('span', 'pop-k', '·'), ui('b', 'pop-say', g.modern), ui('span', 'pop-k', 'modern Greek'));
    } else if (g.erasmian && g.modern && g.erasmian !== g.modern) {
      line.append(ui('span', 'pop-k', '·'), ui('b', 'pop-say', g.erasmian), ui('span', 'pop-k', 'Erasmian'),
        ui('span', 'pop-k', '·'), ui('b', 'pop-say', g.modern), ui('span', 'pop-k', 'modern'));
    } else if (g.erasmian || g.modern) {
      line.append(ui('span', 'pop-k', '·'), ui('b', 'pop-say', g.erasmian || g.modern), ui('span', 'pop-k', 'Erasmian & modern alike'));
    }
    const why = g.hasAccent
      ? 'Made by rules from the letters. Capitals mark the stressed syllable.'
      : 'Made by rules from the letters. This word has no accent mark here, so no stressed syllable is shown.';
    const auto = ui('button', 'pop-auto', 'auto');
    auto.type = 'button';
    auto.title = why;
    auto.setAttribute('aria-expanded', 'false');
    const note = ui('p', 'pop-note pop-auto-note', why);
    note.hidden = true;
    auto.addEventListener('click', () => {
      note.hidden = !note.hidden;
      auto.setAttribute('aria-expanded', String(!note.hidden));
      LexiePop.place();
    });
    line.append(auto);
    box.append(line, note);
    return box;
  }

  LexiePop.register('greek', el => {
    const word = el.textContent;
    const g = G.info(word);
    const f = document.createDocumentFragment();
    // The word, with "Open τελέω →" beside it when that word is saved in Lexie (filled in below).
    const top = ui('div', 'pop-top', '');
    top.append(ui('span', 'pop-word', g.word));
    const openSlot = ui('span', 'pop-open-slot', '');
    top.append(openSlot);
    f.append(top);
    // The word's short meaning: yours if you've saved this word in Lexie, else STEP Bible's short gloss.
    const meaning = ui('div', 'pop-meaning', '');
    f.append(meaning, sayLine(g));

    // Form in plain words (STEPBible), loaded the first time it's needed.
    const form = document.createElement('div');
    form.className = 'pop-form';
    form.setAttribute('data-ui', '');
    form.append(ui('div', 'pop-label', 'Form'), ui('p', 'pop-small', 'Looking it up…'));
    f.append(form);
    LexieForms.lookup(word).then(async res => {
      // Not a form in the New Testament text: it may still be a word's dictionary form (τελέω, ἀποτελέω …).
      const dict = res.readings.length ? null : await LexieForms.dictionary(word).catch(() => null);
      if (LexiePop.current() !== el) return;
      fillMeaning(meaning, res.readings.length ? res.readings : (dict ? dict.entries : []), openSlot);
      form.replaceChildren(ui('div', 'pop-label', 'Form'));
      if (dict && dict.entries.length) {
        form.append(ui('p', 'pop-small', 'Dictionary form: the spelling dictionaries list this word under. The New Testament uses the word, but not this exact spelling, so there are no grammar details.'));
        if (dict.listedAs) form.append(ui('p', 'pop-note', `STEP Bible lists this word as ${dict.listedAs}, with the other ending.`));
        else if (dict.loose) form.append(ui('p', 'pop-note', 'Matched without accent marks, since the paste has none or different ones.'));
        form.append(ui('p', 'pop-credit', 'From STEP Bible (Tyndale House), CC BY 4.0'));
      } else if (!res.readings.length) {
        form.append(ui('p', 'pop-small', 'Not a New Testament form, so no grammar details.'));
      } else {
        if (res.readings.length > 1) form.append(ui('p', 'pop-small', 'This spelling can be read more than one way:'));
        for (const r of res.readings) {
          form.append(formPhrase(r.phrase));
          if (r.description) form.append(stepDescription(r.description));
          if (r.example) form.append(stepExample(r.example));
        }
        if (res.more) form.append(ui('p', 'pop-small', `…and ${res.more} more.`));
        if (res.loose) form.append(ui('p', 'pop-note', 'Matched without accent marks, since the paste has none or different ones.'));
        form.append(ui('p', 'pop-credit', 'From STEP Bible (Tyndale House), CC BY 4.0'));
      }
      LexiePop.place();
    }).catch(() => {
      if (LexiePop.current() !== el) return;
      form.replaceChildren(ui('div', 'pop-label', 'Form'), ui('p', 'pop-small', 'Couldn’t load the word list.'));
    });
    return f;
  });

  /** The meaning line at the top of a word card, and "Open τελέω →" (in openSlot) for a word you've saved. */
  function fillMeaning(box, readings, openSlot) {
    box.replaceChildren();
    if (openSlot) openSlot.replaceChildren();
    const r0 = readings.find(r => r.strongs);
    if (!r0) return;
    const saved = global.LexieStore && LexieStore.byStrongs ? LexieStore.byStrongs(r0.strongs) : null;
    if (saved) {
      const eff = LexieMeaning.effective(saved);
      box.append(ui('span', 'pop-meaning-text', eff.text || r0.gloss || ''));
      const lemma = saved.lemma || r0.lemma;
      box.append(ui('small', 'pop-meaning-src', ` · your meaning for ${lemma}` + (lemma ? ` (${G.info(lemma).translit})` : '')));
      // Inside that word's own entry, Open would only reload the page you're on.
      if (openSlot && saved.strongs !== shownStrongs) {
        const open = ui('button', 'pop-open', `Open ${saved.lemma || r0.lemma} →`);
        open.type = 'button';
        open.addEventListener('click', () => {
          LexiePop.hide();
          document.dispatchEvent(new CustomEvent('lexie-open', { detail: { id: saved.id } }));
        });
        openSlot.append(open);
      }
    } else if (r0.gloss) {
      box.append(ui('span', 'pop-meaning-text', r0.gloss));
      box.append(ui('small', 'pop-meaning-src', ` · ${r0.lemma ? 'from ' + r0.lemma + ', ' : ''}STEP Bible short gloss`));
    }
    // The word's entry on Blue Letter Bible (its dictionary form, by Strong's number).
    const blb = blbLexiconUrl(r0.strongs);
    if (blb) {
      const a = ui('a', 'pop-blb', 'Blue Letter Bible ↗');
      a.href = blb;
      a.target = '_blank';
      a.rel = 'noopener';
      a.title = 'Open ' + (r0.lemma || 'this word') + ' (' + r0.strongs.replace(/^G0*(\d+).*$/i, 'G$1') + ') on Blue Letter Bible';
      box.append(' ', a);
      // Not saved yet: "+ Add to Lexie" opens BLB's entry (in a side window on a PC) and gets the Add sheet ready.
      const num = r0.strongs.replace(/^G0*(\d+).*$/i, 'G$1');
      if (!saved && num !== shownStrongs && global.LexieStore && LexieStore.list) {
        const add = ui('button', 'pop-add', '+ Add to Lexie');
        add.type = 'button';
        add.title = `Open ${r0.lemma || 'this word'} on Blue Letter Bible, copy Thayer's section, and paste it into Lexie`;
        add.addEventListener('click', () => {
          LexiePop.hide();
          document.dispatchEvent(new CustomEvent('lexie-add', { detail: { strongs: num, lemma: r0.lemma || null } }));
        });
        box.append(' ', add);
      }
    }
    const others = [...new Set(readings.filter(r => r.strongs && r.lemma && r.strongs !== r0.strongs).map(r => r.lemma))];
    if (others.length) box.append(ui('div', 'pop-note', 'Can also be a form of ' + others.join(', ') + '.'));
  }

  LexiePop.register('verse', el => {
    const ref = { key: el.dataset.key, book: el.dataset.book, chapter: +el.dataset.chapter, verse: +el.dataset.verse };
    const V = LexieVerses;
    const f = document.createDocumentFragment();
    const head = document.createElement('div');
    head.className = 'pop-verse-head';
    head.setAttribute('data-ui', '');
    head.append(ui('b', '', V.label(ref)));
    const toggle = document.createElement('span');
    toggle.className = 'pop-toggle';
    toggle.setAttribute('role', 'group');
    toggle.setAttribute('aria-label', 'Bible version');
    head.append(toggle);
    f.append(head);
    const body = ui('p', 'pop-verse-text', 'Loading…');
    f.append(body);
    const links = ui('p', 'pop-links', '');
    const credit = ui('p', 'pop-note', '');
    f.append(links, credit);

    function show(bible) {
      toggle.replaceChildren();
      for (const b of Object.keys(V.BIBLES)) {
        const btn = ui('button', b === bible ? 'on' : '', V.BIBLES[b].label);
        btn.type = 'button';
        btn.setAttribute('aria-pressed', String(b === bible));
        btn.addEventListener('click', () => { V.setPreferred(b); show(b); });
        toggle.append(btn);
      }
      links.replaceChildren();
      const step = V.stepUrl(ref, bible);
      if (step) {
        const a = ui('a', 'pop-step', 'Open in STEP Bible ↗');
        a.href = step; a.target = '_blank'; a.rel = 'noopener';
        links.append(a);
      }
      if (el.href) {
        const a = ui('a', '', 'Blue Letter Bible ↗');
        a.href = el.href; a.target = '_blank'; a.rel = 'noopener';
        links.append(' · ', a);
      }
      credit.replaceChildren();
      if (bible === 'NET') {
        const net = ui('a', '', 'NET');
        net.href = 'http://netbible.org'; net.target = '_blank'; net.rel = 'noopener';
        credit.append('(', net, ') NET Bible® copyright ©1996, 2019 by Biblical Studies Press, L.L.C. Used by permission. All rights reserved.');
      } else {
        credit.append('King James Version (public domain), via bible-api.com.');
      }
      body.textContent = 'Loading…';
      V.fetchText(ref, bible).then(t => {
        if (LexiePop.current() !== el) return;
        body.textContent = t;
        LexiePop.place();
      }).catch(() => {
        if (LexiePop.current() !== el) return;
        body.textContent = navigator.onLine === false
          ? 'The verse text needs the internet the first time. Use the link below.'
          : 'Couldn’t load the verse text. Use the link below.';
      });
    }
    show(V.preferred());
    return f;
  });

  LexiePop.register('term', el => {
    const t = LexieGlossary.get(el.dataset.key);
    const f = document.createDocumentFragment();
    const head = ui('div', 'pop-title', el.textContent.trim());
    f.append(head);
    const short = typeof t.short === 'function' ? t.short(el.textContent) : t.short;
    f.append(ui('p', 'pop-short', short));
    // plain: one paragraph, or a list of short ones.
    for (const para of [].concat(t.plain || [])) f.append(ui('p', 'pop-plain', para));
    // A small side-by-side table (e.g. active, passive and deponent forms).
    if (t.compare) {
      const box = ui('div', 'pop-ex-box pop-compare', '');
      box.append(ui('p', 'pop-compare-title', t.compare.title || 'Side by side'));
      const table = document.createElement('table');
      table.setAttribute('data-ui', '');
      const tr = document.createElement('tr');
      for (const h of t.compare.head) tr.append(ui('th', '', h));
      table.append(tr);
      t.compare.rows.forEach((r, i) => {
        const row = document.createElement('tr');
        if (i === t.compare.mark) row.className = 'mark';
        row.append(ui('td', 'pop-greek', r[0]), ui('td', '', r[1]), ui('td', '', r[2]));
        table.append(row);
      });
      box.append(table);
      f.append(box);
    }
    const ex = t.example;
    if (ex) {
      const box = ui('div', 'pop-ex-box', '');
      f.append(box);
      const add = (...n) => box.append(...n);
      const p = document.createElement('p');
      p.className = 'pop-example';
      p.setAttribute('data-ui', '');
      const g = G.info(ex.greek);
      p.append(ui('span', 'pop-greek', ex.greek), ' ', ui('i', '', g.translit), ` “${ex.english}”`);
      add(p);
      if (ex.breakdown) add(ui('p', 'pop-small', ex.breakdown));
      if (ex.quote) {
        const q = document.createElement('p');
        q.className = 'pop-small';
        q.setAttribute('data-ui', '');
        const url = T.verseUrl(ex.ref);
        const r = ui(url ? 'a' : 'span', 'ref', `${ex.ref.book} ${ex.ref.chapter}:${ex.ref.verse}`);
        if (url) { r.href = url; r.target = '_blank'; r.rel = 'noopener'; }
        q.append(r, ' ', ui('span', 'pop-greek', ex.quote), ` “${ex.quoteEnglish}”`);
        add(q);
      }
      if (ex.note) add(ui('p', 'pop-small', ex.note));
    }
    if (t.more) f.append(ui('p', 'pop-small pop-more-line', t.more));
    const more = document.createElement('details');
    more.className = 'pop-more';
    more.setAttribute('data-ui', '');
    const sum = ui('summary', '', '');
    more.append(sum);
    more.addEventListener('toggle', () => LexiePop.place());
    const ul = document.createElement('ul');
    ul.className = 'pop-list pop-sources';
    for (const s of t.sources) {
      const li = document.createElement('li');
      const a = ui('a', '', `${s.title}, ${s.where}`);
      a.href = s.url; a.target = '_blank'; a.rel = 'noopener';
      li.append(a);
      ul.append(li);
    }
    if (ex && ex.ref) {
      const li = document.createElement('li');
      li.append(ui('span', '', 'Greek of the example: SBL Greek New Testament'));
      ul.append(li);
    }
    sum.textContent = `Sources (${ul.children.length})`;
    more.append(ul);
    f.append(more);
    return f;
  });

  // How often the word is used: every English word STEP has for it, with counts, and this entry's verses.
  LexiePop.register('count', el => {
    const f = document.createDocumentFragment();
    const e = global.LexieEnglish && LexieEnglish.peek(el.dataset.strongs);
    const times = n => n + (n === 1 ? ' time' : ' times');
    if (e) {
      f.append(ui('div', 'pop-title', `Used ${times(e.total)} in the New Testament`));
      const ul = ui('ul', 'pop-counts', '');
      const left = e.total - e.list.reduce((a, x) => a + x[1], 0);
      for (const [w, n] of left > 0 ? [...e.list, ['other', left]] : e.list) {
        const li = ui('li', '', '');
        const bar = ui('span', 'pop-count-bar', '');
        bar.style.setProperty('--share', n / e.total);
        li.append(ui('span', 'pop-count-word', w), bar, ui('span', 'pop-count-n', String(n)));
        ul.append(li);
      }
      f.append(ul);
    }
    const v = Number(el.dataset.verses);
    if (v) f.append(ui('p', '', `${v} verse reference${v === 1 ? '' : 's'} in this entry`));
    if (e) f.append(ui('p', 'pop-credit', 'Counted from STEP Bible’s word-by-word English (Tyndale House), CC BY 4.0. Bible versions may word it differently.'));
    return f;
  });
  LexiePop.register('sigla', el => {
    const f = document.createDocumentFragment();
    f.append(ui('div', 'pop-title', 'Editions of the Greek New Testament'));
    f.append(ui('p', '', 'Thayer marks that this reading is found in:'));
    const ul = document.createElement('ul');
    ul.className = 'pop-list';
    for (const s of el.dataset.sigla.split(' ')) {
      const li = document.createElement('li');
      li.append(ui('b', '', s), ' ', ui('span', '', T.EDITIONS[s] || 'an edition Lexie doesn’t know yet'));
      ul.append(li);
    }
    f.append(ul);
    f.append(ui('p', 'pop-note', 'From Thayer’s own list of abbreviations (1889).'));
    return f;
  });

  // Fold toggles (classical parallels, grammar citations).
  document.addEventListener('click', e => {
    const t = e.target.closest('.fold-toggle');
    if (!t) return;
    if (t.closest('summary')) e.preventDefault(); // a fold on a meaning's band: don't fold the meaning

    const open = t.parentElement.classList.toggle('open');
    t.setAttribute('aria-expanded', String(open));
  });

  /** The text of everything under root that came from the paste (skips data-ui). */
  function sourceText(root) {
    // Sections may be shown in a different order (Source goes last): read them in paste order.
    const secs = [...root.querySelectorAll(':scope > [data-sec]')];
    if (secs.length) return secs.sort((a, b) => a.dataset.sec - b.dataset.sec).map(textIn).join('');
    return textIn(root);
  }

  function textIn(root) {
    let out = '';
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentElement.closest('[data-ui]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    while (walker.nextNode()) out += walker.currentNode.nodeValue;
    return out;
  }

  const squash = s => s.replace(/\s+/g, '');

  /** Does the Clean view show every non-space character of the paste, in order, once? */
  function checkFidelity(root, raw) {
    const a = squash(sourceText(root));
    const b = squash(raw);
    if (a === b) return { ok: true };
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return { ok: false, at: i, shown: a.slice(i, i + 40), pasted: b.slice(i, i + 40) };
  }

  global.LexieRender = { placeRelated, renderEntry, renderSpans, checkFidelity, sourceText, formRows, renderRows, renderForms, visibleText, blbLexiconUrl };
})(window);
