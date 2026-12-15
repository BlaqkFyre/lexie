# Lexie walk-through with Luke

Started 16 Dec 2026; paused after part 3 (continue with part 4). **Nothing from parts 1–3 is built yet.** We go area by area; each decision is recorded here as it's made, so the walk-through can stop and pick up again at any point. The numbers in brackets (A1, B12 …) refer to `DESIGN-REVIEW.md`.

| # | Area | Status |
|---|---|---|
| 1 | Start screen | decided, to build |
| 2 | Reading header and At a glance | decided, to build |
| 3 | Forms table | decided, to build |
| 4 | Meanings: rows, pills, chips, folds | next (paused here 16 Dec) |
| 5 | Cards: word, grammar, verse, editions | to do |
| 6 | Themes and Settings | to do |
| 7 | Install, About, anything else | to do |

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
_(being discussed)_
