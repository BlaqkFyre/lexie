/* Lexie renderer: turns a parsed entry into the Clean view.
 *
 * Fidelity rule: every piece of the paste is shown exactly once, in order.
 * Anything Lexie adds itself (headings, labels, the lemma title) is marked
 * data-ui, so checkFidelity() can compare the remaining text with the paste.
 * Pasted text is only ever set with textContent, never as HTML.
 */
(function (global) {
  'use strict';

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

  function renderSense(s) {
    const d = document.createElement('details');
    d.className = 'sense level-' + s.level;
    d.open = true;

    const sum = document.createElement('summary');
    sum.append(src('span', 'marker', (s.prefix + s.marker).trim()));
    let body = s.lead + s.rest + s.more.join('');
    if (s.gloss) {
      const g = src('span', 'gloss', s.gloss);
      // A ":" or ";" right after the gloss reads better on the gloss line.
      const p = s.rest.match(/^\s*[:;]/);
      if (p) {
        g.append(src('span', 'gloss-punct', p[0].trim()));
        body = s.lead + s.rest.slice(p[0].length) + s.more.join('');
      }
      sum.append(g);
    }
    d.append(sum);

    if (body.trim()) d.append(src('p', 'sense-body', body.trim()));
    if (s.children.length) {
      const kids = document.createElement('div');
      kids.className = 'sense-children';
      s.children.forEach(c => kids.append(renderSense(c)));
      d.append(kids);
    }
    return d;
  }

  function renderIndex(sec) {
    const c = card('index', 'Verses in this entry');
    const dl = document.createElement('dl');
    let dd = null;
    for (const l of sec.lines) {
      if (l.kind === 'title') c.append(src('p', 'index-title', l.text.trim()));
      else if (l.kind === 'book') { dl.append(src('dt', '', l.text.trim())); dd = null; }
      else if (l.kind === 'refs') {
        if (!dd) { dd = document.createElement('dd'); dl.append(dd); }
        else dd.append(' ');
        dd.append(l.text.trim());
      }
    }
    c.append(dl);
    return c;
  }

  function renderSection(sec) {
    const text = () => sec.lines.join('').trim();
    switch (sec.type) {
      case 'other': {
        if (!text()) return null;
        const c = card('other', 'Other notes');
        c.append(src('p', 'plain', text()));
        return c;
      }
      case 'strongs':
        return src('p', 'strongs-line', text());
      case 'head': {
        const c = card('head', 'Forms and origin');
        c.append(src('p', 'plain head-text', text()));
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
        d.append(src('p', 'plain', text()));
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
    if (entry.strongs) title.append(src('span', 'badge', entry.strongs));
    art.append(title);
    for (const sec of entry.sections) {
      const node = renderSection(sec);
      if (node) art.append(node);
    }
    return art;
  }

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

  global.LexieRender = { renderEntry, checkFidelity, sourceText };
})(window);
