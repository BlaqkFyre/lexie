# Lexie walk-through with Luke

Started 16 Dec 2026; all seven parts decided on 16 Dec. Being built as steps 10–15 in `PLAN.md`; parts 1–6 are built (steps 10–13), apart from the Library. We go area by area; each decision is recorded here as it's made, so the walk-through can stop and pick up again at any point. The numbers in brackets (A1, B12 …) refer to `DESIGN-REVIEW.md`.

| # | Area | Status |
|---|---|---|
| 1 | Start screen | built (step 11), except tags and the Library (step 14) |
| 2 | Reading header and At a glance | built (step 11) |
| 3 | Forms table | built (step 10) |
| 4 | Meanings: rows, pills, chips, folds | built (step 10) |
| 5 | Cards: word, grammar, verse, editions | built (step 12) |
| 6 | Themes and Settings | built (step 13), except the Library (step 14) |
| 7 | Install, About, anything else | decided, to build |

## Decisions

### 1. Start screen (and the top bar everywhere)
- **Narrow screens:** **Add a new entry** comes first, Saved words below it. Wide screens keep the two columns.
- **Tags / folders for saved words:** a tag shows as a small pill on each saved-word item, and a separate **Library** page lists every word, filtered and grouped by tag (a bigger piece of work, to plan).
- **About pill:**
  - its label centred vertically (it sits above centre now);
  - a bit more compact;
  - the same width as a saved-word pill.
- **In an entry:** **About** and **Source & copyright** side by side in two columns at the bottom.
- **On narrow screens:** About always goes to the very bottom.
- **Lexie top bar:**
  - **pinned to the top** while scrolling;
  - **no link highlight or underline** on "Lexie", but it still goes home.
- **Placeholders, top right of the top bar:** a **theme** button and a **⚙ settings** button, ready for the theme and Settings work.
- **Saved dates in Australian short form:** day/month/year, e.g. **15/12/26** (instead of "Dec 15, 2026").
- **Not chosen yet** (from the review): A8 richer Continue card, A7 delete in a ⋯ menu, A9 tidy headings with B15 search, B17 pop-up messages.

### 2. Reading header and At a glance
Preview: `design/entry-top.html`.
- **Status line (A1, modified):**
  - keep today's "✓ Every word of the paste is shown.";
  - "Saved on this device." becomes just a **tick**;
  - hover or tap the tick to see the date saved (Australian short form, e.g. "Saved 15/12/26").
- **Saved date in the Library page:** usable as a filter alongside tags and folders.
- **A6, headword without the box:** large plain type, with the transliteration and pronunciation on their own line beneath. Not objected to, so taken as yes (to confirm).
- **Not chosen yet:** A2 (move the STRONGS line into Source), B12/B13 (side outline on PC, Contents in the pinned bar).

### 3. Forms table
Preview: `design/forms-table.html`.
- **Phones (B14, option a):** the table is folded by default ("Forms and origin · 7 forms · Show ▸"), so the meanings are on the first screen.
- **Neater and tighter:**
  - **column headings:** Type · Greek form · Notes & verses;
  - the transliteration beside each form instead of under it;
  - tighter rows;
  - Active / Passive / Origin as slim dividers.
- **Stray punctuation is hidden, not just muted** (Luke: "when not clearly apparent why there"): the `;` at row ends, `( )` wrapping just a verse chip, and a `:` at the end of a line. Punctuation that does a job (the comma in "τελέω, τέλω") stays. Hidden marks stay in the page, so the fidelity check still passes, and the Original view shows them all. *Confirm in part 4 whether the same rule applies to the meaning rows.*
- **Origin & history group** (replacing "Origin"):
  - **Comes from:** τέλος, the origin (the word it's built from);
  - **In use:** Thayer's "from Homer down", meaning the word is found in Greek writing from Homer onward. It's a note on the whole word's history of use, not on a form or the origin, so it doesn't share the Comes-from row.
- **Fold pills** ("grammar ref", and "outside the NT" in the meanings) behave like the other pills in the table: the **same font, size and shape as the grammar pills**, in neutral grey, with no ▸ arrow.

### 4. Meanings: rows, pills, chips, folds
Preview: `design/meanings.html` (today vs proposed, PC and phone, light and dark).
Luke: yes to all four (16 Dec).
- **Stray punctuation hidden** in meaning rows too, as in the forms table: row-end `;`, `( )` around a lone chip, and the `:` after each meaning's title.
- **Calmer Greek words (A3):** blue text with a dotted underline, filling in on hover or tap.
- **✎ on the band (A5):** replaces "Add your own summary" under every meaning. Written notes still show under the band.
- **Fold pills** look like grammar pills (same font and size, grey, no arrow), as already decided in part 3.
- **Fold label:** "outside NT" (not "outside the NT").

### 5. Cards: word, grammar, verse, editions
Preview: `design/cards.html`. Luke: yes, keep (16 Dec).
- **Word card:**
  - the meaning first, with **Open τελέω →** beside the word;
  - the transliteration and pronunciation on one compact line with a small **auto** tag (hover or tap for the explanation); when Erasmian and modern Greek sound the same, the card says so once;
  - the credit as one small line at the bottom.
- **Grammar card:** short meaning, plain English and the example visible; **Sources** folded ("Sources (3) ▸").
- **Phone sheet:** a grab handle (swipe down to close) and a small ✕ instead of the big Close button.
- **Verse card and editions note:** unchanged.
- **"Open τελέω →"** opens your saved Lexie entry for the word's dictionary form (only shown when that word is saved). Inside that same entry it would just reopen the page you're on, so there it's hidden (to confirm).

### 6. Themes and Settings
- **Themes (Luke, 16 Dec):** Parchment, Lamplight, Codex and High contrast. Clear is dropped. (Automatic: Parchment by day, Lamplight in dark mode.)
- Luke wants a theme where the page looks like parchment and the headings look written in ink, and the default page to have a texture that fits and doesn't look cheap. Preview `design/parchment.html`:
  - **Parchment (default):** a quiet paper grain; cards slightly see-through so the paper shows.
  - **Codex = the parchment-and-ink theme:**
    - parchment with a soft cloudy tone, fine fibres and darker edges;
    - headings, the headword and meaning titles in dark iron-gall ink with slightly uneven edges;
    - rubric red for numbers, section titles and the Lexie name;
    - verse references in italic.
  - All drawn in code (SVG noise, gradients): no image or font files. A hand-lettered font could come later (openly licensed, download only with Luke's OK).
  - Luke: yes, both look right (16 Dec).
- **Settings (⚙, top right; each choice remembered on the device).** Luke's changes (16 Dec): add a font choice; remove words one at a time (not all at once); tags/folders/filter belong here too.
  - **Look:**
    - Theme: Automatic (Parchment by day, Lamplight in dark mode), Parchment, Lamplight, Codex, High contrast.
    - Font: Book (Palatino, today's), Times, Clean (the device's plain sans-serif). Every choice must show polytonic Greek properly (Georgia can't, so it's not offered). Gentium Plus (SIL Open Font Licence, made for Greek) or a hand-lettered font could come later, downloaded only with Luke's OK.
    - Text size: Small, Normal, Large, Larger.
  - **Reading:**
    - Pronunciation: Erasmian, modern Greek, or both.
    - Bible for verse cards: NET or KJV (the starting choice; the card's toggle still works).
    - Forms table on phones: folded or open to start.
  - **Your words:**
    - Export, Import.
    - **Library** (the separate page from part 1): tags/folders, filter by tag and saved date, and remove a word, one at a time, with a warning and a confirm.
  - About stays at the bottom of each page.

### 7. Install, About, anything else
Luke chose all four (16 Dec):
- **Install in Settings:** the "Install app" button moves from the top bar into Settings (shown only where the browser offers it); the install tips stay in About. The top bar keeps just the theme and ⚙ buttons.
- **Update notice:** when a new version is live, an installed copy shows a small "Lexie was updated · Reload" note.
- **Version and What's new:** About shows the version (e.g. v22) and a short list of recent changes.
- **"Reads wrongly" flag:** mark an entry that Lexie read wrongly. It's saved on the device; a list (in the Library) shows the flagged entries to add to `samples/` for parser fixes. Nothing is sent anywhere.
