/* Lexie pop-up card: one shared card for pills.
 * Hover shows it (on devices with a mouse); click or tap pins it; Escape, a click
 * elsewhere, or a second click on the same pill closes it. On narrow screens it
 * shows as a sheet along the bottom.
 * Elements opt in with data-pop="<kind>"; LexiePop.register(kind, build) supplies
 * the card content. The card is Lexie's own UI (data-ui), never pasted text.
 */
(function (global) {
  'use strict';
  const builders = {};
  const card = document.createElement('div');
  card.className = 'pop';
  card.id = 'pop';
  card.setAttribute('data-ui', '');
  card.setAttribute('role', 'dialog');
  card.hidden = true;
  let anchor = null, pinned = false, hideTimer = null;
  const canHover = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
  const narrow = () => innerWidth < 600;

  function place() {
    card.classList.toggle('sheet', narrow());
    if (narrow()) { card.style.left = card.style.top = ''; return; }
    const r = anchor.getBoundingClientRect();
    const w = card.offsetWidth, h = card.offsetHeight;
    const vw = document.documentElement.clientWidth; // without the scrollbar, so the card never sits under it
    let left = Math.min(Math.max(8, r.left), vw - w - 8);
    let top = r.bottom + 6;
    if (top + h > innerHeight - 8 && r.top - h - 6 > 8) top = r.top - h - 6;
    card.style.left = left + scrollX + 'px';
    card.style.top = top + scrollY + 'px';
  }

  function show(el, pin) {
    const build = builders[el.dataset.pop];
    if (!build) return;
    clearTimeout(hideTimer);
    if (anchor && anchor !== el) anchor.removeAttribute('aria-expanded');
    anchor = el;
    pinned = !!pin;
    card.replaceChildren(build(el));
    if (narrow()) {
      const close = document.createElement('button');
      close.className = 'pop-close';
      close.type = 'button';
      close.textContent = 'Close';
      close.addEventListener('click', hide);
      card.append(close);
    }
    card.hidden = false;
    el.setAttribute('aria-expanded', 'true');
    place();
  }

  function hide() {
    clearTimeout(hideTimer);
    card.hidden = true;
    pinned = false;
    if (anchor) anchor.removeAttribute('aria-expanded');
    anchor = null;
  }

  function hideSoon() {
    if (pinned) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 180);
  }

  function init() {
    document.body.append(card);
    document.addEventListener('mouseover', e => {
      if (!canHover()) return;
      const el = e.target.closest('[data-pop]');
      if (el && !pinned) show(el, false);
      else if (card.contains(e.target)) clearTimeout(hideTimer);
    });
    document.addEventListener('mouseout', e => {
      if (!canHover()) return;
      if (e.target.closest('[data-pop]') || card.contains(e.target)) hideSoon();
    });
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-pop]');
      if (el) {
        e.preventDefault();
        if (anchor === el && pinned) hide();
        else show(el, true);
      } else if (!e.composedPath().includes(card)) hide(); // composedPath: the clicked button may already be redrawn
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
    addEventListener('resize', () => { if (anchor) place(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  global.LexiePop = {
    register: (kind, build) => { builders[kind] = build; },
    hide,
    /** The element the card is open for (builders that load text later check this). */
    current: () => anchor,
    /** Re-place the card after its content changed size. */
    place: () => { if (anchor && !card.hidden) place(); }
  };
})(window);
