/* Lexie preferences: the choices in Settings, kept on this device (localStorage lexie_prefs_v1).
 *
 * Loaded in the page's <head>, so the theme, font and text size are on the page before it
 * is drawn (no flash of the wrong theme). The Bible for verse cards is kept by verses.js.
 *
 *   theme    auto (Paper by day, Lamplight in dark mode) | paper | parchment | scroll | leather | green (Green leather) | linen (Book cloth)
 *            | clean | modern | lamplight | contrast
 *   texture  on | off          (the theme's texture behind the page; off keeps the same colours and layout)
 *   heads    matched | ledger | fleuron | ribbon   (section headings: each theme's own style, or one style everywhere)
 *   font     book (Palatino) | times | clean (the device's plain sans-serif)
 *   size     s | m | l | xl
 *   say      both | erasmian | modern   (pronunciation shown on word cards and the headword)
 *   forms    folded | open              (the forms table on phones, when an entry opens)
 *   sort     opened | saved | greek | strongs   (saved words on Home and in the Library)
 *
 * Step 18 (19 Dec 2026) renamed two themes: the old light "parchment" (paper grain) is now "paper", and "codex"
 * is now "parchment". Saved choices from before carry a missing or older `v`, and are moved over once.
 */
(function (global) {
  'use strict';
  const KEY = 'lexie_prefs_v1';
  const V = 2;
  const CHOICES = {
    theme: ['auto', 'paper', 'parchment', 'scroll', 'leather', 'green', 'linen', 'clean', 'modern', 'lamplight', 'contrast'],
    texture: ['on', 'off'],
    heads: ['matched', 'ledger', 'fleuron', 'ribbon'],
    font: ['book', 'times', 'clean'],
    size: ['s', 'm', 'l', 'xl'],
    say: ['both', 'erasmian', 'modern'],
    forms: ['folded', 'open'],
    sort: ['opened', 'saved', 'greek', 'strongs']
  };
  const DEFAULTS = { theme: 'auto', texture: 'on', heads: 'matched', font: 'book', size: 'm', say: 'both', forms: 'folded', sort: 'opened' };
  const LABELS = {
    theme: { auto: 'Automatic', paper: 'Paper', parchment: 'Parchment', scroll: 'Scroll', leather: 'Leather binding', green: 'Green leather', linen: 'Book cloth',
      clean: 'Clean', modern: 'Modern', lamplight: 'Lamplight', contrast: 'High contrast' },
    texture: { on: 'On', off: 'Off' },
    heads: { matched: 'Matched', ledger: 'Ledger', fleuron: 'Fleuron', ribbon: 'Ribbon' },
    font: { book: 'Book', times: 'Times', clean: 'Clean' },
    size: { s: 'Small', m: 'Normal', l: 'Large', xl: 'Larger' },
    say: { both: 'Both', erasmian: 'Erasmian', modern: 'Modern Greek' },
    forms: { folded: 'Folded', open: 'Open' },
    sort: { opened: 'Recently opened', saved: 'Recently saved', greek: 'Greek A–Z', strongs: 'Strong’s number' }
  };
  // The browser's own bar colour for each theme (phones and installed app).
  const BAR = { paper: '#7a4b1e', parchment: '#8a5a24', scroll: '#8b3a1a', leather: '#2b1b12', green: '#13241a', linen: '#1f2a33', clean: '#7a4b1e',
    modern: '#3a5a8c', lamplight: '#1b1916', contrast: '#000000' };
  const DARK = new Set(['lamplight', 'leather', 'green', 'linen']);
  // Themes with a texture behind the page (Lamplight and High contrast stay plain).
  const TEXTURED = new Set(['paper', 'parchment', 'scroll', 'leather', 'green', 'linen', 'clean', 'modern']);
  // What the texture is, in plain words, for the Background tile.
  const MATERIAL = { paper: 'Paper grain', parchment: 'Parchment', scroll: 'Papyrus fibres', leather: 'Leather grain', green: 'Green leather grain', linen: 'Cloth weave',
    clean: 'A faint grain', modern: 'Soft colour washes' };
  // Each theme's own heading style (Matched), and its touches.
  const HEAD = { paper: 'ledger', parchment: 'fleuron', scroll: 'ledger', leather: 'fleuron', green: 'fleuron', linen: 'ribbon', clean: 'ledger', modern: 'ribbon',
    lamplight: 'ledger', contrast: 'ledger' };
  const VARIANT = { parchment: 'rubric', scroll: 'rubric', linen: 'notch', clean: 'plain', modern: 'pill' };
  const ORN = { leather: '❦', green: '❦' };

  /** Old saved choices (before step 18): "parchment" was the paper theme, "codex" the parchment one. */
  function migrate(p) {
    if (!p || typeof p !== 'object' || p.v === V) return p;
    const out = Object.assign({}, p, { v: V });
    if (p.theme === 'parchment') out.theme = 'paper';
    else if (p.theme === 'codex') out.theme = 'parchment';
    return out;
  }

  /** Only known choices are kept; anything else falls back to the default. */
  function clean(p) {
    const out = Object.assign({}, DEFAULTS);
    if (p && typeof p === 'object') for (const k in CHOICES) if (CHOICES[k].includes(p[k])) out[k] = p[k];
    return out;
  }

  /** The theme actually shown: Automatic follows the device's light or dark mode. */
  function resolve(theme, dark) {
    return theme === 'auto' ? (dark ? 'lamplight' : 'paper') : theme;
  }

  /** The heading style and its variant for a theme and the "heads" choice. */
  function headFor(theme, heads) {
    if (heads && heads !== 'matched') return { head: heads, variant: '' };
    return { head: HEAD[theme] || 'ledger', variant: VARIANT[theme] || '' };
  }

  /** Put the choices on the page: <html data-theme data-tone data-texture data-head data-variant data-font data-size>. */
  function apply(root, prefs, dark) {
    const theme = resolve(prefs.theme, dark);
    root.dataset.theme = theme;
    root.dataset.tone = DARK.has(theme) ? 'dark' : 'light';
    root.dataset.texture = TEXTURED.has(theme) && prefs.texture !== 'off' ? 'on' : 'off';
    const h = headFor(theme, prefs.heads);
    root.dataset.head = h.head;
    root.dataset.variant = h.variant;
    root.style.setProperty('--orn', `"${ORN[theme] || '✦'}"`);
    root.dataset.font = prefs.font;
    root.dataset.size = prefs.size;
    return theme;
  }

  function create(storage) {
    function raw() {
      try { return JSON.parse(storage.getItem(KEY) || 'null'); } catch (_) { return null; }
    }
    function get() {
      const r = raw();
      const m = migrate(r);
      // Moved over once: save it with the new version mark, so a later "parchment" isn't renamed again.
      if (m !== r && m) { try { storage.setItem(KEY, JSON.stringify(Object.assign(clean(m), { v: V }))); } catch (_) {} }
      return clean(m);
    }
    function set(key, value) {
      if (!CHOICES[key] || !CHOICES[key].includes(value)) return get();
      const p = Object.assign(get(), { [key]: value });
      try { storage.setItem(KEY, JSON.stringify(Object.assign({}, p, { v: V }))); } catch (_) {}
      return p;
    }
    return { get, set };
  }

  let store = null;
  try { store = create(global.localStorage); } catch (_) { store = create({ getItem: () => null, setItem: () => {} }); }

  const darkQuery = global.matchMedia ? global.matchMedia('(prefers-color-scheme: dark)') : null;
  const isDark = () => !!(darkQuery && darkQuery.matches);

  /** Apply the saved choices to this page, and tell anyone listening (e.g. the theme menu). */
  function refresh() {
    const theme = apply(document.documentElement, store.get(), isDark());
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = BAR[theme] || BAR.paper;
    document.dispatchEvent(new CustomEvent('lexie-prefs'));
  }
  refresh();
  if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener('change', refresh);

  global.LexiePrefs = {
    get: () => store.get(),
    set(key, value) { const p = store.set(key, value); refresh(); return p; },
    refresh,
    CHOICES, DEFAULTS, LABELS, TEXTURED, MATERIAL, HEAD, DARK,
    create, clean, resolve, apply, migrate, headFor,
    /** The theme being shown now (Automatic resolved). */
    shown: () => resolve(store.get().theme, isDark())
  };
})(window);
