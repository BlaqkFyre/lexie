/* Lexie preferences: the choices in Settings, kept on this device (localStorage lexie_prefs_v1).
 *
 * Loaded in the page's <head>, so the theme, font and text size are on the page before it
 * is drawn (no flash of the wrong theme). The Bible for verse cards is kept by verses.js.
 *
 *   theme  auto (Parchment by day, Lamplight in dark mode) | parchment | lamplight | codex | contrast
 *   font   book (Palatino) | times | clean (the device's plain sans-serif)
 *   size   s | m | l | xl
 *   say    both | erasmian | modern   (pronunciation shown on word cards and the headword)
 *   forms  folded | open              (the forms table on phones, when an entry opens)
 *   sort   opened | saved | greek | strongs   (saved words on Home and in the Library)
 */
(function (global) {
  'use strict';
  const KEY = 'lexie_prefs_v1';
  const CHOICES = {
    theme: ['auto', 'parchment', 'lamplight', 'codex', 'contrast'],
    font: ['book', 'times', 'clean'],
    size: ['s', 'm', 'l', 'xl'],
    say: ['both', 'erasmian', 'modern'],
    forms: ['folded', 'open'],
    sort: ['opened', 'saved', 'greek', 'strongs']
  };
  const DEFAULTS = { theme: 'auto', font: 'book', size: 'm', say: 'both', forms: 'folded', sort: 'opened' };
  const LABELS = {
    theme: { auto: 'Automatic', parchment: 'Parchment', lamplight: 'Lamplight', codex: 'Codex', contrast: 'High contrast' },
    font: { book: 'Book', times: 'Times', clean: 'Clean' },
    size: { s: 'Small', m: 'Normal', l: 'Large', xl: 'Larger' },
    say: { both: 'Both', erasmian: 'Erasmian', modern: 'Modern Greek' },
    forms: { folded: 'Folded', open: 'Open' },
    sort: { opened: 'Recently opened', saved: 'Recently saved', greek: 'Greek A–Z', strongs: 'Strong’s number' }
  };
  // The browser's own bar colour for each theme (phones and installed app).
  const BAR = { parchment: '#7a4b1e', lamplight: '#1b1916', codex: '#8a5a24', contrast: '#000000' };
  const DARK = new Set(['lamplight']);

  /** Only known choices are kept; anything else falls back to the default. */
  function clean(p) {
    const out = Object.assign({}, DEFAULTS);
    if (p && typeof p === 'object') for (const k in CHOICES) if (CHOICES[k].includes(p[k])) out[k] = p[k];
    return out;
  }

  /** The theme actually shown: Automatic follows the device's light or dark mode. */
  function resolve(theme, dark) {
    return theme === 'auto' ? (dark ? 'lamplight' : 'parchment') : theme;
  }

  /** Put the choices on the page: <html data-theme data-tone data-font data-size>. */
  function apply(root, prefs, dark) {
    const theme = resolve(prefs.theme, dark);
    root.dataset.theme = theme;
    root.dataset.tone = DARK.has(theme) ? 'dark' : 'light';
    root.dataset.font = prefs.font;
    root.dataset.size = prefs.size;
    return theme;
  }

  function create(storage) {
    function get() {
      try { return clean(JSON.parse(storage.getItem(KEY) || 'null')); } catch (_) { return clean(null); }
    }
    function set(key, value) {
      if (!CHOICES[key] || !CHOICES[key].includes(value)) return get();
      const p = Object.assign(get(), { [key]: value });
      try { storage.setItem(KEY, JSON.stringify(p)); } catch (_) {}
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
    if (meta) meta.content = BAR[theme] || BAR.parchment;
    document.dispatchEvent(new CustomEvent('lexie-prefs'));
  }
  refresh();
  if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener('change', refresh);

  global.LexiePrefs = {
    get: () => store.get(),
    set(key, value) { const p = store.set(key, value); refresh(); return p; },
    refresh,
    CHOICES, DEFAULTS, LABELS,
    create, clean, resolve, apply
  };
})(window);
