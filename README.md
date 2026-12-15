# Lexie

A reading companion for old Greek lexicon entries (starting with Thayer's, as shown on [Blue Letter Bible](https://www.blueletterbible.org/)). Paste an entry and Lexie lays it out in clean, scannable sections: an outline of the senses, the principal parts, Greek phrases and verse references broken out, and the old shorthand (`1 aorist`, `L T Tr WH`, `A. V.`, `cf.`) explained when you hover or tap.

- Runs entirely in the browser, no server. Plain HTML, CSS and JS with no build step.
- Pasted entries stay on your device (saved in the browser; Export/Import moves them between devices). Lexie never fetches text from BLB.

Status: all 8 MVP steps done. Lexie can be installed as an app (Android/PC: Install app; iPhone: Share → Add to Home Screen) and works offline. Live: https://blaqkfyre.github.io/lexie/ Paste an entry and see it as clean, foldable sections, one use per row, with verse chips and a hover/tap card for every Greek word (transliteration and pronunciation), and grammar words and abbreviations explained in plain English with an example and a source. Each entry opens with an "at a glance" outline and a table of the verb's forms. You can add your own one-line summary to any meaning. Word cards show a short meaning (your chosen one for saved words, else STEP Bible's gloss) and the form in plain words with an example; you choose each word's short meaning; verse chips show the verse (NET, or KJV) with links to STEP Bible and BLB. See [PLAN.md](PLAN.md).

Tests: open `tests.html` on the local server.

## Credits
- Word forms and grammar descriptions: [STEPBible.org](https://www.stepbible.org) data (TAGNT, TEGMC), based on work at Tyndale House Cambridge, CC BY 4.0, from [STEPBible-Data](https://STEPBible.github.io/STEPBible-Data). Lexie only keeps the lists built from it (`data/`, by `tools/build_forms.py`).
- Verse text is fetched when you open a verse: (NET) Scripture quoted by permission, NET Bible® copyright ©1996, 2019 by Biblical Studies Press, L.L.C. http://netbible.com All rights reserved. KJV: public domain, via bible-api.com.

## Icons
Rebuild the PNG app icons after changing `icons/favicon.svg`: `python -I tools/make_icons.py` (needs Pillow).

## Run locally

```
python -m http.server 8766 --bind 127.0.0.1
```

Then open http://127.0.0.1:8766/
