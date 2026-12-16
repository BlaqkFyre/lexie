/* Lexie pop-up card: one shared card for pills.
 * Hover shows it (on devices with a mouse); click or tap pins it; Escape, a click
 * elsewhere, or a second click on the same pill closes it. On narrow screens it
 * shows as a sheet along the bottom, with a grab handle (swipe down to close) and a small ✕.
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

  // content: the element whose card is showing. Usually the anchor; a pill tapped inside the card
  // (e.g. "aorist" in a word card) opens inside the same card, with a Back button (trail).
  let content = null, trail = [];

  function render(el) {
    card.replaceChildren(builders[el.dataset.pop](el));
    if (trail.length) {
      const back = document.createElement('button');
      back.className = 'pop-back';
      back.type = 'button';
      back.textContent = '← Back';
      back.addEventListener('click', () => { content = trail.pop(); render(content); place(); });
      card.prepend(back);
    }
    if (narrow()) {
      const top = document.createElement('div');
      top.className = 'pop-sheet-top';
      const grab = document.createElement('span');
      grab.className = 'pop-grab';
      grab.setAttribute('aria-hidden', 'true');
      const close = document.createElement('button');
      close.className = 'pop-x';
      close.type = 'button';
      close.textContent = '✕';
      close.setAttribute('aria-label', 'Close');
      close.addEventListener('click', hide);
      top.append(grab, close);
      card.prepend(top);
    }
  }

  /* Swipe the sheet down to close it (only when it's scrolled to its top). */
  let dragY = null, dragDy = 0;
  function dragStart(e) {
    if (!card.classList.contains('sheet') || card.scrollTop > 0 || e.touches.length !== 1) { dragY = null; return; }
    dragY = e.touches[0].clientY;
    dragDy = 0;
  }
  function dragMove(e) {
    if (dragY == null) return;
    dragDy = e.touches[0].clientY - dragY;
    if (dragDy > 0) {
      e.preventDefault(); // the sheet follows the finger instead of the page scrolling
      card.style.transform = `translateY(${dragDy}px)`;
    } else card.style.transform = '';
  }
  function dragEnd() {
    if (dragY == null) return;
    dragY = null;
    card.style.transform = '';
    if (dragDy > 70) hide();
  }

  function show(el, pin) {
    if (!builders[el.dataset.pop]) return;
    clearTimeout(hideTimer);
    if (anchor && anchor !== el) anchor.removeAttribute('aria-expanded');
    anchor = el;
    content = el;
    trail = [];
    pinned = !!pin;
    render(el);
    card.hidden = false;
    el.setAttribute('aria-expanded', 'true');
    place();
  }

  /** A pill inside the card: show its card in place, keeping the way back. */
  function showInside(el) {
    if (!builders[el.dataset.pop]) return;
    clearTimeout(hideTimer);
    trail.push(content);
    content = el;
    pinned = true;
    render(el);
    place();
  }

  function hide() {
    clearTimeout(hideTimer);
    card.hidden = true;
    pinned = false;
    if (anchor) anchor.removeAttribute('aria-expanded');
    anchor = null;
    content = null;
    trail = [];
  }

  function hideSoon() {
    if (pinned) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 180);
  }

  function init() {
    document.body.append(card);
    card.addEventListener('touchstart', dragStart, { passive: true });
    card.addEventListener('touchmove', dragMove, { passive: false });
    card.addEventListener('touchend', dragEnd);
    card.addEventListener('touchcancel', dragEnd);
    document.addEventListener('mouseover', e => {
      if (!canHover()) return;
      const el = e.target.closest('[data-pop]');
      if (card.contains(e.target)) clearTimeout(hideTimer);   // hovering inside the card keeps it open
      else if (el && !pinned) show(el, false);
    });
    document.addEventListener('mouseout', e => {
      if (!canHover()) return;
      if (e.target.closest('[data-pop]') || card.contains(e.target)) hideSoon();
    });
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-pop]');
      if (el && card.contains(el)) {
        e.preventDefault();
        showInside(el);
      } else if (el) {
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
    current: () => content,
    /** Re-place the card after its content changed size. */
    place: () => { if (anchor && !card.hidden) place(); }
  };
})(window);
