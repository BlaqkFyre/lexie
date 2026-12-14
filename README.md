# Lexie

A reading companion for old Greek lexicon entries (starting with Thayer's, as shown on [Blue Letter Bible](https://www.blueletterbible.org/)). Paste an entry and Lexie lays it out in clean, scannable sections: an outline of the senses, the principal parts, Greek phrases and verse references broken out, and the old shorthand (`1 aorist`, `L T Tr WH`, `A. V.`, `cf.`) explained when you hover or tap.

- Runs entirely in the browser, no server. Plain HTML, CSS and JS with no build step.
- Pasted entries stay on your device. Lexie never fetches text from BLB.

Status: MVP steps 1–3 of 8 done. Paste an entry and see it as clean, foldable sections, one use per row, with verse chips and a hover/tap card for every Greek word (transliteration and pronunciation), and grammar words and abbreviations explained in plain English with an example and a source. See [PLAN.md](PLAN.md).

Tests: open `tests.html` on the local server.

## Run locally

```
python -m http.server 8766 --bind 127.0.0.1
```

Then open http://127.0.0.1:8766/
