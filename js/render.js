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

  function card(cls, heading) {
    const c = document.createElement('section');
    c.className = 'card ' + cls;
    if (heading) c.append(ui('h3', 'card-title', heading));
    return c;
  }

  /** A verse chip: hover or tap shows the verse (NET/KJV); the link itself goes to BLB. */
  function verseChip(text, ref) {
    const url = T.verseUrl(ref);
    const a = src(url ? 'a' : 'span', 'ref', text);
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
  function renderSpans(text) {
    const frag = document.createDocumentFragment();
    for (const s of T.tokenize(text)) {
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
        const b = ui('button', 'fn', 'ⓘ');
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

  const FOLD_LABEL = { classical: 'outside the NT', grammar: 'grammar ref' };

  function renderRow(row) {
    const li = document.createElement('li');
    for (const p of row.parts) {
      if (p.kind === 'text') { li.append(renderSpans(p.text)); continue; }
      const f = document.createElement('span');
      f.className = 'fold fold-' + p.kind;
      const t = ui('button', 'fold-toggle', FOLD_LABEL[p.kind]);
      t.type = 'button';
      t.setAttribute('aria-expanded', 'false');
      const body = document.createElement('span');
      body.className = 'fold-body';
      body.append(renderSpans(p.text));
      f.append(' ', t, body);
      li.append(f);
    }
    return li;
  }

  function renderRows(text) {
    const ul = document.createElement('ul');
    ul.className = 'uses';
    for (const row of LexieLayout.splitRows(text)) {
      if (!row.text.trim()) { ul.append(row.text); continue; } // whitespace only
      ul.append(renderRow(row));
    }
    return ul;
  }

  /* ---------- Senses ---------- */
  function renderSense(s) {
    const d = document.createElement('details');
    d.className = 'sense level-' + s.level;
    d.open = true;

    const sum = document.createElement('summary');
    sum.append(src('span', 'marker', (s.prefix + s.marker).trim()));
    let body = s.lead + s.rest + s.more.join('');
    if (s.gloss) {
      const g = document.createElement('span');
      g.className = 'gloss';
      g.append(renderSpans(s.gloss));
      // A ":" or ";" right after the gloss reads better on the gloss line.
      const p = s.rest.match(/^\s*[:;]/);
      if (p) {
        g.append(src('span', 'gloss-punct', p[0].trim()));
        body = s.lead + s.rest.slice(p[0].length) + s.more.join('');
      }
      sum.append(g);
    }
    d.append(sum);

    if (body.trim()) d.append(renderRows(body));
    if (s.children.length) {
      const kids = document.createElement('div');
      kids.className = 'sense-children';
      s.children.forEach(c => kids.append(renderSense(c)));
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
    const dl = document.createElement('dl');
    let book = null, dd = null;
    for (const l of sec.lines) {
      if (l.kind === 'title') c.append(src('p', 'index-title', l.text.trim()));
      else if (l.kind === 'book') { book = T.bookInfo(l.text.trim()); dl.append(src('dt', '', l.text.trim())); dd = null; }
      else if (l.kind === 'refs') {
        const part = renderIndexRefs(l.text.trim(), book);
        if (!dd) { dd = part; dl.append(dd); } else dd.append(' ', ...part.childNodes);
      }
    }
    c.append(dl);
    return c;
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
      case 'head': {
        const c = card('head', 'Forms and origin');
        c.append(renderRows(text()));
        return c;
      }
      case 'senses': {
        const c = card('senses', 'Meanings');
        sec.senses.forEach(s => c.append(renderSense(s)));
        return c;
      }
      case 'footer': {
        const d = document.createElement('details');
        d.className = 'card source';
        d.append(ui('summary', 'card-title', 'Source and copyright'));
        d.append(src('p', 'plain', text().trim()));
        return d;
      }
      case 'index':
        return renderIndex(sec);
    }
    return null;
  }

  function renderEntry(entry) {
    const art = document.createElement('article');
    art.className = 'entry';
    const title = document.createElement('header');
    title.className = 'entry-title';
    title.setAttribute('data-ui', '');
    title.append(src('h2', 'lemma', entry.lemma || 'Lexicon entry'));
    if (entry.lemma) {
      const g = G.info(entry.lemma);
      title.append(src('span', 'lemma-say', `${g.translit} · ${g.erasmian}`));
    }
    if (entry.strongs) title.append(src('span', 'badge', entry.strongs));
    art.append(title);
    for (const sec of entry.sections) {
      const node = renderSection(sec);
      if (node) art.append(node);
    }
    return art;
  }

  /* ---------- Pop-up cards ---------- */
  function row(dl, label, value, cls) {
    dl.append(ui('dt', '', label));
    const dd = ui('dd', cls || '', value);
    dl.append(dd);
    return dd;
  }

  LexiePop.register('greek', el => {
    const g = G.info(el.textContent);
    const f = document.createDocumentFragment();
    f.append(ui('div', 'pop-word', g.word));
    const dl = document.createElement('dl');
    dl.className = 'pop-facts';
    row(dl, 'Transliteration', g.translit, 'pop-translit');
    if (g.erasmian) row(dl, 'Say it (Erasmian)', g.erasmian, 'pop-say');
    if (g.modern) row(dl, 'Say it (modern Greek)', g.modern, 'pop-say');
    f.append(dl);
    const note = g.hasAccent
      ? 'Made by rules from the letters (auto). Capitals mark the stressed syllable.'
      : 'Made by rules from the letters (auto). This word has no accent mark here, so no stressed syllable is shown.';
    f.append(ui('p', 'pop-note', note));

    // Form in plain words (STEPBible), loaded the first time it's needed.
    const form = document.createElement('div');
    form.className = 'pop-form';
    form.setAttribute('data-ui', '');
    form.append(ui('div', 'pop-label', 'Form'), ui('p', 'pop-small', 'Looking it up…'));
    f.append(form);
    LexieForms.lookup(el.textContent).then(res => {
      if (LexiePop.current() !== el) return;
      form.replaceChildren(ui('div', 'pop-label', 'Form'));
      if (!res.readings.length) {
        form.append(ui('p', 'pop-small', 'Not a New Testament form, so no grammar details.'));
      } else {
        if (res.readings.length > 1) form.append(ui('p', 'pop-small', 'This spelling can be read more than one way:'));
        for (const r of res.readings) {
          form.append(ui('p', 'pop-form-phrase', r.phrase));
          if (r.description) form.append(ui('p', 'pop-small', r.description));
        }
        if (res.more) form.append(ui('p', 'pop-small', `…and ${res.more} more.`));
        if (res.loose) form.append(ui('p', 'pop-note', 'Matched without accent marks, since the paste has none or different ones.'));
        form.append(ui('p', 'pop-note', 'Form from STEP Bible (Tyndale House), CC BY 4.0.'));
      }
      LexiePop.place();
    }).catch(() => {
      if (LexiePop.current() !== el) return;
      form.replaceChildren(ui('div', 'pop-label', 'Form'), ui('p', 'pop-small', 'Couldn’t load the word list.'));
    });
    return f;
  });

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
    if (t.plain) {
      f.append(ui('div', 'pop-label', 'In plain English'));
      f.append(ui('p', '', t.plain));
    }
    const ex = t.example;
    if (ex) {
      f.append(ui('div', 'pop-label', 'Example'));
      const p = document.createElement('p');
      p.className = 'pop-example';
      p.setAttribute('data-ui', '');
      const g = G.info(ex.greek);
      p.append(ui('span', 'pop-greek', ex.greek), ' ', ui('i', '', g.translit), ` “${ex.english}”`);
      f.append(p);
      if (ex.breakdown) f.append(ui('p', 'pop-small', ex.breakdown));
      if (ex.quote) {
        const q = document.createElement('p');
        q.className = 'pop-small';
        q.setAttribute('data-ui', '');
        const url = T.verseUrl(ex.ref);
        const r = ui(url ? 'a' : 'span', 'ref', `${ex.ref.book} ${ex.ref.chapter}:${ex.ref.verse}`);
        if (url) { r.href = url; r.target = '_blank'; r.rel = 'noopener'; }
        q.append(r, ' ', ui('span', 'pop-greek', ex.quote), ` “${ex.quoteEnglish}”`);
        f.append(q);
      }
      if (ex.note) f.append(ui('p', 'pop-small', ex.note));
    }
    f.append(ui('div', 'pop-label', 'Source'));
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
    f.append(ul);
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
    const open = t.parentElement.classList.toggle('open');
    t.setAttribute('aria-expanded', String(open));
  });

  /** The text of everything under root that came from the paste (skips data-ui). */
  function sourceText(root) {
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

  global.LexieRender = { renderEntry, renderSpans, checkFidelity, sourceText };
})(window);
