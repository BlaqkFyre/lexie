# Lexie: plan

Lexie is a reading companion for old Greek lexicon entries, starting with Thayer's as shown on Blue Letter Bible (BLB). You paste an entry and Lexie turns it into clean, scannable sections, without changing or losing any of the original text.

Test word: **G5055 τελέω (teleō)**.

## Decisions so far (14 Dec 2026)

- **Its own repo**, set up like the other apps: plain HTML, CSS and JS, no build step, hosted on GitHub Pages, installable on a phone.
- **Works on PC and phone.** On a phone it's one column. On a PC it fits beside BLB, with an optional side-by-side view of the original text.
- **The main goal is making entries easier to understand.**
  - Grammar shorthand (`1 aorist`, `1 future`, `pf. pass.`, …) shows as **pills** in the text. Hover over one (or tap it on a phone) to open a small card: the short meaning, a **plain-English summary**, a **worked example** and the **source** it was checked against. See "Glossary pills" below.
  - Text-critical detail (`L T Tr WH`, `Rec`, `G`, …) is **hidden by default**. A small footnote marker or ⓘ icon opens which editions it means and what the note says.
  - Other abbreviations (`A. V.`, `R. V.`, `cf.`, `sc.`, `i. q.`, `W.`, `B.`, …) work the same way: hover or tap for the full form.
  - **Every Greek word is a soft pill** (light tint, no border; it darkens on hover or tap). Its card shows the transliteration, the pronunciation (Erasmian and modern Greek) and, for New Testament forms, the form in plain words. See "Greek word pills" below. (Decided 14 Dec 2026.)
  - **Grammar words are pills too**, both Thayer's shorthand (`1 aorist`) and plain terms like *participle*, explained as simply as STEPBible does.
  - **Each sense is split into separate rows**, one per use, with classical parallels and grammar citations folded away. See "Reading layout" below.
- **Input:** see "Where entries come from" below.
- **Summaries:** still open (see step 7). The MVP uses only rules: each sense's own opening gloss becomes its one-line summary.

## Where entries come from

| Source | What it gives | Can Lexie use it? |
|---|---|---|
| BLB's Thayer's page (paste) | The full entry exactly as you read it on BLB | **Yes, by pasting.** BLB doesn't allow scraping, so Lexie never fetches from BLB by itself. Pasted entries stay on your device and are never committed to the repo (BLB's 2017 digital edition is BLB's own work). |
| BLB link | Opens the word on BLB | Yes: a "Open in BLB" button for the Strong's number |
| [STEPBible-Data](https://github.com/STEPBible/STEPBible-Data) TAGNT (CC BY 4.0) | Every word of the Greek NT with its Strong's number and grammar code | Yes: Lexie builds a small form → grammar list from it, for the "form in plain words" line on word pills |
| STEPBible-Data TEGMC (CC BY 4.0) | Each grammar code spelled out, with a plain description and an example, e.g. V-AAI-3S = "Verb Aorist Active Indicative 3rd Singular", "an ACTION that happened - by a person or thing being discussed", "he/she/it taught" | Yes, as the base wording for word pills and grammar pills |
| STEPBible-Data TBESG (CC BY 4.0) | A brief definition for every Greek Strong's number | Later, if wanted (not chosen for word pills on 14 Dec 2026) |
| [OpenScriptures Strong's Greek](https://github.com/openscriptures/strongs) (the file header says "CC-BY-SA"; checked 17 Dec 2026, earlier listed here as CC0) | Strong's own short definition, derivation and a list of KJV words (no counts) | Later, if wanted |
| Thayer 1889 scans ([Internet Archive](https://archive.org/details/thayersgreekengl0000thay)) | The public-domain original | Only as OCR, which is too messy for now. Maybe later. |

So the full Thayer text comes from your paste, and Lexie adds the bundled grammar help around it.

**STEPBible terms** (checked 14 Dec 2026): the repo is "CC BY 4.0"; its README says to credit it to "STEP Bible" linked to www.STEPBible.org. The TEGMC file's header asks to "Attribute the data to Tyndale House and STEPBible.org" with a link to STEPBible.github.io/STEPBible-Data, and asks people not to post copies of the file itself elsewhere. So Lexie commits only the small lists it builds from these files, never the files themselves, and shows the credit on an About line and in each card's source. Downloading the files to build those lists needs Luke's OK first. TAGNT is over 10 MB, so its layout gets checked locally after download.

## Stack and architecture

- `index.html` is the app shell and its CSS.
- `js/parse.js` turns the pasted text into an `Entry` (see the data model). Pure functions with no page code, so it can be tested by itself.
- `js/glossary.js` is the shorthand dictionary: every abbreviation and grammar term with a short and a long explanation. This is a data file, so adding a term is a one-line change.
- `js/render.js` turns an `Entry` into the page: cards, pills, footnotes and reference chips.
- `js/store.js` keeps saved entries on the device (localStorage), with Export and Import.
- `tests.html` runs the parser against sample entries in the browser and shows pass or fail. Node isn't installed on this PC, so the tests run in the browser pane instead.
- `data/` holds the bundled TBESG and Strong's files (later step).
- PWA: `manifest.webmanifest`, `icons/` and `sw.js`, as in bridging-terms.

Python + Streamlit was ruled out: it needs a running server, doesn't install on a phone, and doesn't match the other apps.

### Parsing pipeline

1. **Normalise** the paste: line breaks, spaces and quote marks.
2. **Split the head from the senses** at the first sense marker (`1.`). Everything before it is the head: the lemma, forms, etymology and usage ("from Homer down").
3. **Build the sense tree** from the markers. Numbers make the top level (`1.`, `2.`, `3.`). Under them come letters (`a.`, `b.`, or Greek `α.`, `β.`), so `2α.`/`2 a.` is the child *α* of sense *2*. Text that follows a sense marker but no deeper marker belongs to that sense.
4. **Tokenise each piece of text** into typed spans: Greek text (by Unicode range), verse references (book-name list + chapter:verse), edition sigla, glossary terms (longest match first), cross-references (`cf.`, `see …`) and plain text.
5. **Keep the original.** Every span keeps its original characters, so the "Original" view can always be rebuilt word for word. Nothing is dropped. Anything the parser can't place lands in an "Other notes" section, never in the bin.

## Data model

```js
Entry = {
  id, strongs: "G5055", lemma: "τελέω", translit: "teleō",
  source: "Thayer (BLB paste)", savedAt, raw,      // raw = the pasted text, untouched
  head: {
    forms: [ { kind: "1 aorist", form: "ἐτέλεσα", voice, refs: [Ref], editions: [Note] } ],
    etymology: Span[],   // "(τέλος)"
    usage: Span[],       // "from Homer down"
    rest: Span[]         // anything else in the head
  },
  senses: [ Sense ],
  closing: Span[],       // synonyms, "[Compare: …]" and other end notes
  quick: { tbesg, strongs }   // bundled short definitions (later step)
}

Sense = {
  label: "2α",            // as printed
  path: [2, "α"],         // for nesting and anchors
  gloss: Span[],          // the opening definition, e.g. "to perform, execute, complete, fulfil"
  body: Span[],           // everything else in this sense
  examples: [ { greek: Span[], note: Span[], refs: [Ref] } ],
  children: [ Sense ]
}

Span = { type: "text" | "greek" | "ref" | "term" | "edition" | "xref", text, key? }
                          // key points at the glossary entry, or the parsed reference
Ref  = { book: "Rev", chapter: 20, verse: 3, verseEnd?, text: "Revelation 20:3" }
Note = { sigla: ["L","T","Tr","WH"], text }   // shown as a footnote, hidden by default

GlossaryTerm = {
  match: ["1 aorist", "1 aor."],
  kind: "grammar" | "edition" | "abbrev" | "source",
  short: "first aorist",                  // the pill's one-line meaning
  plain: "…",                             // layperson's summary: no jargon, 2–4 sentences
  example: { greek, translit, english, ref, breakdown, note },   // worked example
  more: "…",                              // optional: fuller detail for the curious
  sources: [ { title, section, url, licence } ],   // at least one, required
  checked: "2026-12-14"                   // when the wording and example were last checked
}
```

## Glossary pills

Each pill opens a card with four parts, always in this order:

1. **Short meaning:** one line.
2. **In plain English:** what it means for a reader with no Greek, no jargon, using an English comparison where one exists.
3. **Example:** a real form, ideally from the word you're reading, then a New Testament verse where it occurs, with the form broken into its parts.
4. **Source:** the grammar it was checked against, with a link.

### Source rules

- **Every term needs at least one quality source** before it goes into the glossary. A term without one isn't shown as a pill. It is only underlined as "not explained yet".
- **Preferred sources** (free to read, and free to quote or link):
  - H. W. Smyth, *A Greek Grammar for Colleges* (1920, public domain; text on [CCEL](https://ccel.org/s/smyth/grammar/html/smyth_2Vt_uni.htm)). This is the standard reference grammar.
  - [unfoldingWord Greek Grammar](https://ugg.readthedocs.io/) (CC BY-SA 4.0, as stated on its [repo page](https://git.door43.org/unfoldingWord/en_ugg)). A modern grammar written for New Testament (Koine) Greek.
  - For the edition sigla and Thayer's own abbreviations: Thayer's own list of abbreviations at the front of the 1889 lexicon (public domain; [Internet Archive](https://archive.org/details/thayersgreekengl0000thay)).
  - Winer's and Buttmann's New Testament grammars (19th century, public domain). Thayer cites both as `W.` and `B.`.
- Modern copyrighted grammars (Wallace, Mounce) may be cited by page or section, but not quoted.
- **Examples are checked against the SBL Greek New Testament** (SBLGNT, © 2010 SBL and Logos), read on [BibleGateway](https://www.biblegateway.com/versions/SBL-Greek-New-Testament-SBLGNT/). Single verses are only quoted. Check its licence before bundling any SBLGNT text in the app. English glosses are our own, kept close to the KJV (A. V.) wording so they match what BLB shows.
- Section numbers and verse texts are **checked against the source page before they're added**, never written from memory.

### Worked example: `1 aorist`

> **1 aorist** · *first aorist* (also called the "weak" or "σ-aorist")
>
> **In plain English:** A past-tense form made the "regular" way, by adding **-σα** (-sa) to the verb, much like English adds *-ed* (walk → walked). The **1** names the *pattern*, not the person: it does **not** mean "I". The other pattern, the **2 aorist**, changes the stem instead, like English *write → wrote*. Both patterns mean the same thing: an action seen as one simple, whole event ("he finished"), not an ongoing one ("he was finishing").
>
> **Example:** τελέω (*teleō*, "I finish") → **ἐτέλεσα** (*etelesa*, "I finished")
> ἐ- (past marker) + τελε (stem) + **σα** (first-aorist sign)
> In Matthew 7:28, ὅτε **ἐτέλεσεν** ὁ Ἰησοῦς τοὺς λόγους τούτους means "when Jesus had *finished* these sayings". **ἐτέλεσεν** is a 1 aorist, but it's **3rd** person ("he finished"), which shows that "1" isn't the person.
>
> **Source:** unfoldingWord Greek Grammar, "Tense aorist" ([UGG](https://ugg.readthedocs.io/en/stable/tense_aorist.html)). It covers 1st vs 2nd aorist and says there is no difference in meaning between them. · Smyth, *Greek Grammar* §542, first (sigmatic) aorist ([CCEL](https://ccel.org/s/smyth/grammar/html/smyth_2Vt_uni.htm)) · Greek text: SBLGNT Matthew 7:28.

Checked 14 Dec 2026:
- **Matthew 7:28** was checked against the SBLGNT on BibleGateway. The SBLGNT footnote there notes that WH and Tregelles read ἐτέλεσεν, while the Robinson-Pierpont (Byzantine) text reads συνετέλεσεν. That is exactly the kind of edition note Lexie tucks behind a footnote.
- **UGG** was checked on the page itself.
- **Smyth §542** was checked on the CCEL page. It's headed "first sigmatic aorist system (first aorist active and middle)", and says the first aorist stem is formed "by adding the tense suffix -σα to the verb-stem" (ἔ-λῡ-σα *I loosed*).
- **Worth a note on the τελέω card:** by Smyth §543, verbs whose stem ends in a vowel usually lengthen it before -σα (φιλέω → ἐφίλησα). τελέω keeps its short ε (ἐτέλεσα, not ἐτέλησα), which is why the breakdown shows τελε + σα.

The same card pattern then covers `1 future` (the first future passive, e.g. τελεσθήσομαι, "it will be finished"), `2 aorist`, `pf.` and the rest. The plain-English summary always says what the number *isn't* where readers are likely to confuse it, as with "1st person" here.

### Plain grammar words (participle, passive, aorist, …)

Thayer uses ordinary grammar words too ("with the participle of a verb", "passive"). These become pills with the same card, written **as simply as STEPBible's descriptions**: one short line, then an everyday example. For example, *participle* would read something like "a verb used like an adjective or noun, an *-ing* word: 'the one *teaching*'". STEPBible's wording (TEGMC) is the starting point. Where its wording is awkward (it calls an aorist participle an action "that was happening"), we rewrite it and check the result against UGG or Smyth. The card still credits STEPBible.

## Greek word pills

Every Greek word in the entry is a soft pill. Hover or tap it to see:

> **ἐτέλεσεν**
> **Transliteration:** etelesen
> **Say it:** eh-TEH-leh-sen (Erasmian) · eh-TEH-leh-sen (modern Greek; this word happens to sound the same in both)  `auto`
> **Form:** verb, aorist, active, indicative, 3rd person singular: "he/she/it finished"
> *Form from STEP Bible (Tyndale House), CC BY 4.0*

- **Transliteration** follows the SBL Handbook of Style (the same style BLB uses: *teleō*), made by rules from the Greek letters.
- **Pronunciation** is two easy-read respellings made by rules, both marked `auto` like bridging-terms. The stressed syllable is in capitals, taken from the accent mark. **Erasmian** is the classroom and seminary pronunciation (η = "ay", β = "b", χ = "kh"). **Modern Greek** is how a Greek speaker reads it today (η, ι, υ, ει, οι all = "ee", β = "v", δ = "th" as in *this*). Both rule sets live in `js/pronounce.js`, each rule with its source, and are checked against a published table before they ship.
- **Form in plain words** comes from STEPBible: the word's grammar code in TAGNT, spelled out by TEGMC. Each grammar term in that line (aorist, indicative, …) is itself a grammar pill. If a form can be parsed more than one way, all the readings are shown.
- **Words outside the NT word list** (Thayer's quotes from Homer, Aristotle and others) still get transliteration and pronunciation, and the card says "Not a New Testament form, so no grammar details".
- **Matching:** BLB's accent characters and missing accents (e.g. ἐτελεσα in the head) are handled with `matchKey()`, plus an accent-free fallback.

## Reading layout

Each sense card becomes a list of rows instead of one paragraph:

- **Split at semicolons outside brackets**: one row per use, with its Greek phrase, Thayer's note and its verse chips.
- **Fold what most readers skip**: classical parallels (Homer, Aristotle, Latin authors) go into a closed "Outside the NT" line on that row. Grammar citations (`Winer's Grammar, § 45, 4 a.`, `Buttmann, § 144, 14`) become a small footnote.
- **Keep Thayer's own explanations inline**: "i. e. your flight or journey through the cities", "(A. V. it is finished)".
- **Visual refresh**: a shorter line length, more space between uses, Greek pills in their own tint, verse chips you can tap to open the verse on BLB, and a quieter style for folded material and footnotes.
- **No new words**: every row is Thayer's text, only rearranged and styled. The fidelity check still has to pass.

## How an entry will look

1. **Header card:** lemma, transliteration, Strong's number, "Open in BLB", and the quick meaning (once bundled).
2. **At a glance:** the outline of the senses, one line each (`1` to finish · `2` to perform, fulfil · `2a` …), each linking to its card.
3. **Forms:** a small table of the principal parts. Each form type is a pill, and edition notes are footnote markers.
4. **Sense cards:** the gloss in bold, then the examples: the Greek phrase, a short note and the verse chips. Lettered sub-senses nest inside their parent card and can be folded.
5. **End notes:** synonyms and cross-references, with links where possible.
6. **Original** toggle: the untouched pasted text (side by side on a PC).

## MVP: small steps

Each step ends in something you can open and try. Nothing is pushed without your OK.

1. **Shell + paste.** ✓ Done 14 Dec 2026: paste box, Clean / Original / Side by side, sense tree, fidelity check, tests.
2. **Reading layout + Greek word pills.** ✓ Done 14 Dec 2026. Split senses into rows, fold classical parallels and grammar citations, verse chips, edition sigla behind footnotes, and the visual refresh. Every Greek word becomes a soft pill showing the transliteration and both pronunciations. No downloaded data is needed yet.
3. **Grammar pills.** ✓ Done 15 Dec 2026. `js/glossary.js` with Thayer's shorthand (`1 aorist`, `1 future`, …), plain grammar words (participle, passive, …) and Thayer's common abbreviations. Each has a short meaning, a plain-English summary, an example and a source. Unknown terms get underlined.
4. **Word forms from STEPBible.** ✓ Done 15 Dec 2026, together with verse cards: hover or tap a verse chip to read the verse (NET by default, KJV toggle), with links to STEP Bible and BLB. With Luke's OK, download TAGNT and TEGMC, then build a small form → grammar list (`data/forms.json`) with a Python script in `tools/`. Word pills then show the form in plain words.
5. **Header, Forms and At a glance.** ✓ Done 15 Dec 2026. The principal-parts table and the sense outline.
6. **Save and list.** ✓ Done 15 Dec 2026. Keep entries on the device, a list of saved words, Export and Import.
7. **Summaries.** ✓ Done 15 Dec 2026: Luke chose his own notes per meaning (no AI). Was: Either a short plain-English line you write per sense and save with the entry, or optional AI summaries (your own API key, kept on the device).
7b. **Start screen and first experience** (Luke, 15 Dec 2026). ✓ Done 15 Dec 2026:
   - Lexie opens on the start screen with a **Continue** card for the last word you had open, next to **Add a new entry**.
   - **The Back button works** while you use the tab: start screen ↔ word (the address shows the word, e.g. `…/lexie/#G5055`).
   - **Saved words first** for returning visits, each with its **short meaning** (the first meaning's definition), then the paste box.
   - **Open from a file**: an "Open file" button and drag-and-drop. It takes .txt entries (several at once are all saved) and Lexie's own export files. It warns when a .txt has lost its Greek (the "?????" problem from Notepad's ANSI saving).
   - **Switch words while reading**: a "Saved words" menu in the reading toolbar.
   - **First visit**: a short welcome (what Lexie does) and a 3-step how-to (open the word on BLB → copy the Thayer's section → paste here), hidden once you have saved words. No built-in example entry, since BLB's text can't ship with the app.
   - **Wider on a PC**: the app uses more of the screen (up to about 1200px), while long lines of text stay at a readable length.
8. **Install and publish.** ✓ Done 15 Dec 2026 (installable, offline, About/credits pill at the bottom). PWA files, then GitHub Pages, with the STEPBible credit and the NET notice on the About line.
8b. **Word meanings** ✓ 16 Dec 2026: short meaning on every word card (your chosen one, or STEP's gloss), grammar examples, and choosing each entry's short meaning (Default / My note / ☆ Picked in At a glance).
9. **Walk-through with Luke.** ✓ Done 16 Dec 2026: every decision is in `WALKTHROUGH.md`, with previews in `design/`. Built in steps 10–15 below.

## Build plan: the walk-through decisions (written 16 Dec 2026, approved by Luke the same day)

Six steps, in this order, each one something you can open and try. Every step:
- adds tests to `tests.html`;
- bumps the script `?v=` and the `CACHE` in `sw.js`;
- is checked in the browser pane at PC and phone width, light and dark, with the console clean;
- ends with a commit title and summary, and is only pushed after Luke's OK.

The fidelity rule holds throughout: hidden punctuation stays in the page (so `checkFidelity()` still sees it) and the Original view still shows everything.

10. ✓ Done 16 Dec 2026. **Meanings and forms table** (walk-through parts 3 and 4). Files: `js/render.js`, `js/layout.js`, `index.html`.
    - **Stray punctuation hidden:**
      - the `;` at the end of a row, `( )` around a lone verse chip, a `:` at the end of a line or after a meaning's title;
      - each hidden mark is wrapped in a span that's hidden on screen;
      - tests check that each case is hidden, that useful commas stay, and that the fidelity check still passes on both samples.
    - **Calmer Greek words:** dotted underline, filled in on hover or tap.
    - **✎ on each meaning's band**, instead of "Add your own summary" under it.
    - **Fold pills:** "outside NT" and "grammar ref" as grey pills shaped like the grammar pills, with no arrow.
    - **Forms table:**
      - column headings (Type · Greek form · Notes & verses), the transliteration beside the form, tighter rows, and slim Active / Passive / Origin & history dividers;
      - "Origin & history" has two rows: **Comes from**, and **In use** ("from Homer down");
      - folded by default on phones.
11. ✓ Done 16 Dec 2026. **Start screen, top bar and entry top** (parts 1 and 2, without the Library). Files: `index.html`, `js/app.js`, `js/render.js`.
    - **Top bar:**
      - pinned to the top while scrolling;
      - "Lexie" without a link underline;
      - the theme and ⚙ buttons top right (they open in step 13; until then they say "coming soon").
    - **Start screen on narrow screens:** Add a new entry first, Saved words below it.
    - **About pill:**
      - label centred, more compact, the same width as a saved-word pill;
      - in an entry, About and Source & copyright sit side by side in two columns;
      - on narrow screens About always comes last.
    - **Dates:** Australian short form everywhere (15/12/26).
    - **Status line:** "✓ Every word of the paste is shown." stays; "Saved on this device." becomes a tick, and hover or tap shows "Saved 15/12/26".
    - **Headword:** large plain type, no box; the transliteration and pronunciation on the line beneath.
12. ✓ Done 16 Dec 2026. **Cards** (part 5). Files: `js/render.js`, `js/pop.js`, `index.html`.
    - **Word card:**
      - Open τελέω → beside the word (hidden inside τελέω's own entry);
      - one compact line for the transliteration and pronunciation, with an **auto** tag; "Erasmian & modern alike" when they're the same;
      - one small credit line at the bottom.
    - **Grammar card:** Sources folded ("Sources (3) ▸").
    - **Phone sheet:** a grab handle (swipe down closes it) and a small ✕.
13. ✓ Done 16 Dec 2026. **Themes and Settings** (part 6, plus "Install in Settings" from part 7). New file `js/prefs.js` (choices kept in localStorage `lexie_prefs_v1`); changes to `index.html` and `js/app.js`.
    - **Themes:**
      - all colours move into one set of variables per theme (`data-theme` on the page): Parchment (paper grain), Lamplight, Codex (parchment and ink, as in `design/parchment.html`) and High contrast;
      - Automatic follows the device's light or dark mode;
      - the theme button opens a small menu of the themes.
    - **⚙ Settings** opens a panel:
      - **Look:** theme, font (Book / Times / Clean, each checked with polytonic Greek), text size (four steps);
      - **Reading:** pronunciation (Erasmian / modern / both), the starting Bible (NET / KJV), forms table on phones (folded / open);
      - **Your words:** Export, Import, Library (step 14), Install app (only where the browser offers it).
    - **Moving things:** Export and Import move out of the start screen, and the Install button out of the top bar.
    - **Tests:** prefs are saved and read back, a bad value falls back to the default, and the chosen theme applies on load.
13b. ✓ Done 16 Dec 2026. **Codex speed and top-bar icons** (Luke, 16 Dec 2026: icons dull and off-style; Codex sluggish). Luke chose icon style **B, Ink**, and all three speed fixes. After the fix, Codex scrolls at a steady 16.7 ms a frame (three runs), like the other themes; switching to Codex draws its textures once in the first second.
    - **Measured** in the browser pane at PC size (time per frame while scrolling an entry; 16.7 ms = smooth 60 frames a second):

      | Setup | Median | Slowest |
      |---|---|---|
      | Parchment | 16.7 ms | 17 ms |
      | Codex today | 65 ms (about 15 a second) | 83 ms |
      | Codex, background not `fixed` | 16.7 ms | 17 ms |
      | Codex, no ink filter | 58 ms | 102 ms |
      | Codex, no bar blur | 66 ms | 83 ms |
      | Codex with the fix below (tried live) | 16.6 ms | 24 ms |

    - **Cause:** the parchment's glow and dark edges use `background-attachment: fixed`, which makes the browser repaint the whole page, with all five texture layers, on every scroll step.
    - **Fix 1:** put the parchment on its own fixed layer (`body::before`, `position: fixed`) that the browser paints once and keeps. Same look; the page scrolls over it like paper on a desk.
    - **Fix 2:** drop the blur behind the Codex top bar (no gain on PC, and a known cost on phones); use a near-solid parchment bar.
    - **Fix 3:** keep the uneven-ink filter only on the few big headings (headword, section titles). Lists (At a glance lines, meaning numbers and titles, saved words) keep the ink colour and soft ink edge (text-shadow) without the filter. SVG filters are drawn by the processor rather than the graphics chip, so phones pay most.
    - **Icons** (preview `design/icons.html`): today's ◐ and ⚙ are font characters, so they look different on every device, sit off-centre, look grey and disabled next to the inked logo, and are 32px (below the 40–44px touch size). Three drawn options, each with a 40px tap area and following the theme:
      - **A, Badge:** a tiny copy of the logo's badge;
      - **B, Ink (recommended):** the logo's thick-and-thin pen strokes in the theme's ink, slider knobs in red ink, a parchment circle on hover;
      - **C, Quiet line:** the common even-stroke style.

      Settings becomes three sliders; Theme stays a half-shaded circle.
    - Later, the same drawn style could replace the other font-character buttons (✎, ✕, ☆).

13c. **Next session (Luke, 16 Dec 2026):**
    - **Grammar and punctuation review** of `:` `)` `;` `(` first: go through both samples, list every place a mark still looks stray or doubled, and decide the rules with Luke before changing the parser or `hideStray`.
    - **Codex verse references as sealing wax:** preview `design/seal.html`, with three options:
      - A, wax pill: deep red, gently domed, parchment lettering;
      - B, wax drop before the italic reference;
      - C, faint wax stamp.

      Done 16 Dec 2026: Luke chose **A, wax pill**.
    - Done 16 Dec 2026: the PC page width went from 1040px to 1000px.

13d. ✓ Done 17 Dec 2026. **Punctuation and row fixes** (review 17 Dec 2026; Luke approved all 18 rules the same day). The cases come from both samples (τελέω G5055, εὐαγγελίζω G2097). Hidden marks stay in the page, so the fidelity check and Original are unchanged. Files: `js/layout.js`, `js/tokens.js`, `js/render.js`, `index.html`, `sw.js`, `tests.html`.
    - **Full stops**
      1. A row-end `.` after a verse chip, a fold or an ⓘ is hidden ("Matthew 11:1." → "Matthew 11:1"). A `.` after a word or abbreviation (etc., 2 c.) stays. (`render.js`, `hideStray`)
      2. The dot of "Rec." becomes part of the ⓘ, so "Revelation 10:7 Rec.;" no longer shows a lone "." (`tokens.js`; the ⓘ card ignores the dot).
      3. A `.` right after a verse chip or an ⓘ, with more text after it, starts a new row, the same as `;` ("John 19:30. equivalent to …" → two rows). Then rule 1 hides it. (`layout.js`, `splitRows`)
    - **Colons**
      4. A `:` before verses stays ("proclaimed to him: Matthew 11:5"). No change.
      5. and 15. **A bracket at the start of a meaning goes on the band.** When a meaning's text starts with a folded aside, the fold pill moves onto the band after the title, and a `:` `;` or `,` right after it is hidden:
         - I. "In the active (rare in Greek authors …): with the dative …" → band "In the active [outside NT]", row "with the dative …";
         - II. "Passive (cf. Winer's …);" → band "Passive [grammar ref]";
         - III. "as deponent middle (in Greek writings …), to proclaim …" → band "as deponent middle [outside NT]", row "to proclaim …".
         - For I. to fold, the author list gets Polyaen., Dio Cassius and Lob., and "Greek authors" / "later Greek" count as outside the NT. (`render.js`, `renderSense`; `layout.js`)
         - Clicking the fold pill on the band opens the aside, not the meaning's fold.
    - **Brackets**
      6. Brackets around a verse stay when that verse is in the same book as the verse just before it, because they give the other numbering: "Psalm 39:10 (Psalms 40:10)". (`hideStray`)
      7. A bracket of verses followed by grammar citations ("(Revelation 10:7; …; Winers Grammar, 71 (69); (Buttmann, 35 (30)))"): the verses become chips, the grammar part folds as "grammar ref", and the outer brackets and the `;` between them are hidden. (`layout.js`, `parts`; `hideStray` treats fold pills like chips inside brackets)
      8. A whole-row bracket that ends with "Compare: …" (εὐαγγελίζω's last row) is split: the "Compare: …" gets its own row, the outer `(` and `)` are hidden, and the "(cf. Winer's …)" inside folds as "grammar ref". (`layout.js`, `splitRows`; `hideStray`)
      9. A `;` between a closing bracket and a verse chip is hidden ("Acts 17:18 (T Tr WH omit the dative); Ephesians 2:17").
    - **Commas**
      10. A `,` at the start of a forms-table note is hidden ("τό σωτήριον Θεοῦ | , Psalm 95:2").
      11. and 12. A `,` or `;` standing alone between two pills (verse chips or fold pills) is hidden: "Revelation 20:3 20:5 20:7", "Romans 13:6 [outside NT]". A comma after a word stays ("ἔτη, Revelation 20:3").
    - **Rows**
      13. A meaning whose own text is one row with no verses, before its sub-meanings (τελέω 2: "(so that the thing done corresponds …), i. e."), shows as a plain lead-in line under the band, not as a use row.
      14. "Isaiah 61:1, etc.;" counts as verses only, so it joins the row before. (`layout.js`, `refsOnly`)
    - **Other**
      16. The lone quote mark in τελέω 2α (`command"`) stays as pasted.
      17. Edition letters after "ibid." become an ⓘ ("ibid. G L T Tr WH"). (`tokens.js`)
      18. The transliteration of a Greek phrase keeps the phrase's own spacing: "to sōtērion Theou", not "to, sōtērion, Theou". (`render.js`, `renderForms`)
    - **Tests:** one per rule in `tests.html`, with short made-up fixtures (no BLB text). The "useful commas stay" test changes for rule 11. Both samples still pass the fidelity check.
    - **Check:** rerun the case list on both samples in the browser pane, at PC and phone width, light and Codex, with the console clean. Scripts and `CACHE` go to v31.

13e. ✓ Done 17 Dec 2026. **At a glance quick reads and the deponent pill** (Luke, 17 Dec 2026). Preview: `design/glance.html`. Luke chose **A** only: B (the overall meaning on top) is dropped, because a saved word's At a glance already starts with "Now: … · Thayer". Files: `js/meaning.js`, `js/render.js`, `js/glossary.js`, `index.html`, `sw.js`, `tests.html`.
    - **Quick read after a label (A):**
      - **When:** a meaning's title is a grammar label, not a definition. It doesn't start with "to …", and it names a grammar idea: active, passive, middle, deponent, transitive, intransitive, absolutely, impersonal(ly), or "with the dative / accusative / genitive / infinitive". εὐαγγελίζω's I, II and III qualify; τελέω's titles don't, so τελέω is unchanged.
      - **What:** the start of that meaning's first use, in Thayer's words. A bracketed aside at the start is skipped, and the read stops at the first `:` or verse. It's cut at about 64 characters with "…".
      - **How it shows:** in grey after the title, with a small "first use" tag ("The start of this meaning's first use, in Thayer's words" on hover or tap). Thayer's title itself is unchanged.
      - **Your note wins:** if a meaning has a ✎ note, the note shows (as now) and the quick read is left out.
      - **☆ Use on such a line:** the picked short meaning becomes "title · quick read" ("as deponent middle · to proclaim glad tidings"), so the Saved words list and word cards also get something readable.
      - **Code:** `LexieMeaning.quickRead(sense)` and `isLabel(gloss)` in `js/meaning.js` (no page code, so they're easy to test); `renderGlance` in `js/render.js` adds the grey text. At a glance is all Lexie's own (`data-ui`), so the fidelity check is unaffected.
    - **Deponent grammar pill:**
      - `deponent` stops being "not explained yet" and becomes a grammar pill, matching "deponent middle", "deponent passive", "deponent" and "dep.". The longest match wins, so III's band shows one pill: "deponent middle".
      - **Card**, as in the preview:
        - short meaning: "deponent: looks middle, means active";
        - In plain English: what an ending usually tells you (does it / it comes back to the subject), what a deponent is, and "read it as an ordinary active verb";
        - a **Side by side** table: τελέω (active, "I finish"), τελεῖται (passive, "it is made perfect"), εὐαγγελίζομαι (middle ending, "I proclaim glad tidings", active meaning);
        - the verse: Luke 9:6, εὐαγγελιζόμενοι, "went through the towns, preaching the gospel", a present middle participle (STEP);
        - one "More" line: Smyth's middle deponent (middle aorist, εὐηγγελισάμην) vs passive deponent (passive aorist);
        - Sources, folded: Smyth §356 a–c (Perseus); SBLGNT and KJV for Luke 9:6 and 2 Corinthians 12:9; STEP Bible for the form.
      - **Code:** a new `compare` field (rows of form, looks, means) and a `more` line in `js/glossary.js`, drawn by the term card in `js/render.js`.
      - **All checked 17 Dec 2026:** Smyth §356 on Perseus; Luke 9:6 and 2 Corinthians 12:9 in the SBLGNT and KJV on BibleGateway; εὐαγγελιζόμενοι = V-PMP-NPM in STEP's TAGNT; "I finish" and "I proclaim glad tidings" are Thayer's own (τελέω 1, εὐαγγελίζω III). The origin of the word "deponent" was not checked, so it isn't mentioned.
    - **Not in this step (an open idea):** a word card for a middle form like εὐαγγελιζόμενοι shows STEP's general middle example ("men that are taught by themselves"), which misleads for a deponent verb. A "deponent" note on such word cards would need a list of which verbs are deponent, and Lexie has no checked one yet.
    - **Tests:**
      - `isLabel`: "In the active", "Passive", "as deponent middle" yes; "to pay", "a word" no;
      - `quickRead`: skips a leading aside, stops at ":" or a verse, cuts long text;
      - At a glance: a hint on label lines only, none where a note exists, none for τελέω-style titles;
      - a pick on a label line gives "title · quick read";
      - the glossary finds "deponent middle" as one term, and the card shows the table, the verse and 3 sources;
      - both samples still pass the fidelity check.
    - **Check:** both samples in the browser pane at PC and phone width, light and Codex, with the console clean. Scripts and `CACHE` go to v33.

13f. ✓ Done 17 Dec 2026. **Transliteration in the short meaning, BLB links on word cards, notes from At a glance** (Luke, 17 Dec 2026). Files: `js/render.js`, `js/app.js` (What's new), `index.html`, `sw.js`, `tests.html`.
    - **Transliteration (teleō):**
      - At a glance's heading becomes "At a glance · *teleō*";
      - the Now line starts with the word and its transliteration: "Now **τελέω** *teleō* · to bring to a close, to finish, to end · Thayer";
      - a word card's meaning line for a saved word reads "your meaning for τελέω (*teleō*)".
      - The transliteration is made by the same rules as everywhere else (`LexieGreek`), so it matches the header and saved-words list.
    - **Word cards link to BLB:**
      - every word card for a New Testament word gets "Blue Letter Bible ↗" beside the meaning. It opens BLB's lexicon page for that word's dictionary form (by its Strong's number from STEP's data): `https://www.blueletterbible.org/lexicon/g2097/kjv/tr/0-1/`, the address already used by the entry header (opened and confirmed 15 Dec 2026);
      - words outside the NT word list have no Strong's number, so they get no link;
      - when a spelling can belong to two words, the link goes to the first one (the "Can also be a form of …" line stays).
    - **Notes from At a glance:**
      - each At a glance line of a saved word gets a ✎ beside ☆ Use;
      - it opens the same note editor in place, under that line: Save, Cancel and Remove note, Ctrl+Enter and Esc as on the band;
      - it's the same note as the ✎ on that meaning's band (main meanings and sub-meanings alike), so saving in one place updates the other at once: the band's "My note", the line in At a glance, and the short meaning if it's set to My note;
      - **code:** the editor in `noteBox` becomes one shared function, and each note's views are refreshed after a save.
    - **Tests:**
      - heading and Now line show the transliteration;
      - a word card for a NT word has the BLB lexicon link with the right G-number, and a non-NT word has none;
      - a note written from At a glance shows on the band, and one written on the band shows in At a glance;
      - fidelity is unchanged (all of this is Lexie's own text).
    - **Check:** both samples at PC and phone width, light and Codex, console clean. Scripts and `CACHE` go to v37, with a What's new line. Also done: note boxes got their own height (4.2rem; the paste box's 12rem rule had made them tall).

14. **Library** (parts 1, 6 and 7; redesigned with Luke on 18 Dec 2026). Tags only: a word can have several tags, and there are no separate folders. Two builds, each with its own commit.

    **14a. ✓ Done 18 Dec 2026 (v40). Tags, Home and the Library page.** Preview: `design/library.html`. Files: `js/store.js`, new `js/library.js` (sorting, filters, suggestions), `js/app.js`, `js/prefs.js` (the sort choice), `index.html`, `sw.js`, `tests.html` (8 new tests, 125 pass). As built:
    - the tag row, + Tag box and ⚑ are added by `app.js` after the fidelity check, inside the entry's header (`data-ui`);
    - the sort is one remembered choice (`LexiePrefs` `sort`), shared by Home and the Library;
    - Home keeps its search box (from 6 words) alongside the tag chips; "All N words in the Library →" carries the chosen tag and search over;
    - the entry's tick now gives the date the word was first saved (it gave the last change);
    - remove: Home asks with the browser's confirm; the Library shows the warning on the word's own line, with "Keep it" focused;
    - words never opened since this update sort by their saved date under "Recently opened", and show no tick until opened once.
    - **Tags on a word:**
      - a row of tag pills under the headword, with **+ Tag**; the same on each word's line in the Library;
      - + Tag opens a small box: type to make a new tag (Enter), or tap a suggestion. The empty box shows a changing example of what a tag can be: "New tag, e.g. Galatians study", then Peace, Sermon: John 3, Words for love, To review (Luke, 18 Dec 2026: study names like Galatians study are examples, not starter tags);
      - × on a pill removes that tag from the word.
    - **Suggested tags:** your own most recently used tags first, then a starter set of about two dozen topics you haven't used yet: Grace, Mercy, Love, Faith, Hope, Peace, Joy, Salvation, Redemption, Forgiveness, Repentance, Sin, Righteousness, Holiness, Spirit, Prayer, Worship, Gospel, Kingdom, Covenant, Law, Church, Resurrection, Judgement, OT, NT. Nothing is added until you tap it.
    - **Managing tags** (in the Library): rename (renaming to an existing tag merges the two), and delete a tag (the words stay; only the tag goes).
    - **Home (Saved words):**
      - a row of tag chips (All, then your tags, most used first); tap one to show only its words. The row is one line with no scrollbar: ‹ › arrows appear on the side that has more; tap one to slide the row, or on a PC rest the mouse on it to glide (Luke, 18 Dec 2026). The Library's tag row on phones works the same way;
      - sort: Recently opened (the default), Recently saved, Greek A–Z, Strong's number;
      - each word shows its tag pills;
      - **no saved date on the line any more:** a small green tick instead, like the one in an entry. Its hover/tap says "Every word of the paste is shown · Saved dd/mm/yy". A word that hasn't been opened since this update shows no tick until it's opened once, because the check runs when a word is shown;
      - Home shows the first 8, then "All 23 words in the Library →".
    - **Library page** (`#library`, so Back works; opened from Home, the Saved words menu and Settings):
      - search box, tag chips, and sort, as on Home;
      - filters: saved date (this month, earlier, or a date range), **has my notes**, **⚑ reads wrongly**;
      - each line: the word, transliteration, Strong's, short meaning, tag pills with + Tag, the number of notes, ⚑, and × remove;
      - **remove one word:** a warning that names the word and says it can't be undone (Export first to keep a copy), then a confirm. No "remove all".
    - **⚑ Reads wrongly:** a flag on an entry (beside the tick); flagged words are listed in the Library to add to `samples/`. Nothing is sent anywhere.
    - **Recently opened:** each word remembers when you last opened it (`openedAt`).
    - **Stored with each word:** `tags` (up to 20, each up to 30 characters, no duplicates ignoring case), `flag`, `openedAt`, and `whole` (the last fidelity check passed). Export/Import carry them, checked on import; older export files still import.

    **14b. Backup reminder, export a study set, word families.** ✓ Done 19 Dec 2026 (v55), as planned below with Luke's answers. Detailed plan written 19 Dec 2026 (after step 16's sync, which changes the reminder). As built: the Related line sits after the headword's facts line ("3 meanings · 30 verse references · Open on Blue Letter Bible"), before your tags; `LexieForms.dictionary` gained the -ω ↔ -ομαι fallback (`listedAs`), so word cards for ὑποκρίνομαι and εὐαγγελίζω now find STEP's word too; 6 new tests (146 pass); checked in the browser pane at 1280 px, 573 px and phone width, Lamplight and Paper, console clean, on a copy of Luke's saved words (put back afterwards). Version v55. Files: `js/store.js`, `js/library.js`, new `js/family.js`, `js/render.js`, `js/app.js`, `index.html`, `sw.js`, `tests.html`.
    - **Backup reminder (only on devices that aren't linked):**
      - Lexie remembers when you last exported **everything** (localStorage `lexie_entries_v1_exported`, this device only, not synced). Exporting a tag doesn't count, since it isn't a full copy.
      - **⚙ → Library & backup** shows "Last export: 12 days ago" (or "Never exported"); the Library shows the same line under its word count. On a linked device it reads "Linked · your words are also on your other devices · Last export: …".
      - **Home note,** only on an unlinked device, when there are saved words, something changed since the last export (a word saved, a note, a tag, ⚑, a removal), and the last export (or, if never, the first word saved) is over 30 days old: "Your words are only on this device. **Export a copy** ✕". Export a copy does the full export; ✕ hides the note for 30 days.
      - On iPhone/iPad only, the note and Settings add: "The installed app and Safari keep separate copies, and iOS can clear them."
      - The rule is a plain function, `LexieLibrary.backupDue({ entries, gone, lastExport, snoozedUntil, linked, now })`, with tests.
    - **Export a study set:**
      - In the Library, when a tag is chosen, a button above the list: **Export "Grace" · 5 words**. It exports the words the list shows (so a search or filter on top narrows it; see question 2).
      - File name `lexie-grace-2026-12-19.json` (the tag in lower case, spaces as `-`, letters of any script kept). The file is a normal Lexie export with `"set": "Grace"` added, so Import and Open file take it as they are (unknown fields are already ignored).
      - A shared set never carries ⚑, opened dates or the tick. Notes and the chosen short meaning go only if "Include my notes" is ticked (question 1); without notes, a pick of "My note" falls back to Default.
      - `LexieStore.exportJSON({ ids, notes })`; the full export stays as now.
    - **Word families ("Related words"):**
      - **Where the links come from,** in each entry's own text: the **Comes from** bracket in the head (its first Greek word: τελέω → τέλος, κηρύσσω → κῆρυξ, ἀποκάλυψις → ἀποκαλύπτω, χάρις → χαίρω, ὑποκριτής → ὑποκρίνομαι), and a **"Compare: …"** list (τελέω → ἀποτελέω, διατελέω, ἐκτελέω, ἐπιτελέω, συντελέω; εὐαγγελίζω → προευαγγελίζομαι). Not counted: "see εἰς, A. I. 5 b." and "see γράφω, 2 c." (they point to a use inside another entry, not a relative), and "which see" outside the Comes from bracket.
      - **Both ways:** a saved word whose Comes from or Compare names this word shows here too ("comes from this word"). So with τέλος and τελέω both saved, each lists the other.
      - **Matching a word to a Strong's number:** STEP's dictionary forms (`LexieForms.dictionary`), and if that finds nothing, the same word with -ομαι ↔ -ω swapped, since STEP lists ὑποκρίνομαι as ὑποκρίνω (G5271) and εὐαγγελίζω as εὐαγγελίζομαι (G2097). Checked against the samples in `design/related.html`: every Comes from and Compare word that's a New Testament word matched (τέλος, the five τελέω compounds, προευαγγελίζομαι, κῆρυξ, προκηρύσσω, ὑποκρίνομαι, χαίρω, ἀποκαλύπτω); εὐάγγελος, νέμω and φρουρός aren't New Testament words (question 3).
      - **In an entry** (Luke's choice, 19 Dec 2026: C, opening into A): one short line under the headword and transliteration, "Related from τέλος · ἀποτελέω · διατελέω …" (and "Septuagint for בִּשֵּׂר" once step 20 is built), each word a pill that opens its card, a ✓ after saved ones, and **Show ▸**. Show opens the full list under the line: one row per word with its transliteration, how it's related (comes from · compare · comes from this word), its short meaning (your chosen one if saved, otherwise STEP's gloss), then **Open →** for a saved word or **BLB ↗** for one not saved. **Hide ▾** closes it. It starts closed. It's Lexie's own (`data-ui`), so the fidelity check and Original are unchanged; no line when there are no related words. Not in the Sections bookmark, since it sits at the top of the entry. (Luke had pictured it under At a glance; keep it under the headword for now and move it if needed.)
      - **In the Library:** a word's facts line adds "family: 3" (how many of its relatives are saved), when there are any.
      - Worked out from each saved word's own text (`js/family.js`, plain functions, remembered per word until it changes), not stored, so Export, Import and sync need no change.
    - **Tests:** `backupDue` (never exported, exported recently, changes since, nothing changed, snoozed, linked); exportJSON for a set (only those words; no ⚑ or dates; notes only when asked; a note pick falls back); the set's file imports like any export; tag export leaves "Last export" alone; family from τελέω, εὐαγγελίζω, κηρύσσω, ὑποκριτής and fixtures (Comes from, Compare, "see εἰς" ignored, -ομαι ↔ -ω, both ways); every sample still passes the "every word shown" check.
    - **Checked in the browser pane** at PC and phone width, with the console, on a copy of the saved words (backed up first and put back afterwards), on two themes.
    - **Luke's answers (19 Dec 2026):**
      1. Study set notes: a tick box **"Include my notes", off by default**.
      2. Export **exactly what the list shows** (the tag plus any search or filter).
      3. Related words: **New Testament words only**, but Luke also wants **Strong's numbers for the Old Testament / Hebrew words** an entry names ("the Sept. for בִּשֵּׂר"), and a way to **compare the Septuagint and NT use with the exact Hebrew words and their meanings**. That needs Hebrew data (sources to check first), so it's planned separately as step 20 (below), after a preview.
      4. Where: **one short line under the headword that opens into the full list** (Luke, after the preview `design/related.html`: "I like C for the simplicity … a collapsed form … and it expands into A").
    - **Not in this step:** review cards for a tag (practice mode). Luke didn't pick it for now.

15. ✓ Done 18 Dec 2026 (v38). **Update notice, version and What's new** (part 7). Files: `sw.js`, `js/app.js`, `js/render.js`, `index.html`, `tests.html`.
    - **Update notice:** when a newer version is waiting, a small "Lexie was updated · Reload" note appears. Reload switches to the new version.
    - **About:** shows the version and a short What's new list (kept in one place in `js/app.js`).
    - **Tested** on localhost by bumping the version with the page open.
    - **As built:**
      - the notice is a strip under the pinned bar: "Lexie was updated.", Reload and ✕ (✕ hides it until the next load). It never reloads by itself;
      - the page asks the offline helper its version (message `'version'`, answered from `CACHE`) on load and whenever a new helper takes over; only a helper *newer* than the page shows the notice, so a page that's already new never sees it;
      - Reload asks first if a note editor has unsaved typing (`data-saved` on `.note-input`) or the paste box has text;
      - the app looks for a new version when it comes back on screen, at most every 10 minutes (`reg.update()`);
      - **one reload is enough now:** GitHub Pages sends the page with `Cache-Control: max-age=600`, so the browser could hand back the old page for 10 minutes. The helper now fetches the page with `cache: 'no-cache'`, which always asks GitHub whether it changed.

16. ✓ Done 19 Dec 2026 (v44). **Link devices (sync)** (Luke, 19 Dec 2026: reuse the `bridging-terms` Firebase project, keep Lexie's data and sign-in separate; QR code yes; Settings not synced). As built, differences from the plan below:
    - codes are 24 capitals and digits without look-alikes (no I, O, 0, 1), shown in groups of four, so they're easy to type on a phone;
    - the link record can't be changed once made; only the starting device can delete entries or the record (Stop syncing everywhere);
    - a link pasted into an open Lexie tab works too (`hashchange`);
    - a link only counts as ended when it stays gone for 5 seconds and the server agrees: Firebase briefly shows a refused change made on this device;
    - the second test "device" is `localhost:8767` (a `lexie-2` server in `.claude/launch.json`), since Firebase sign-in allows localhost but not 127.0.0.1;
    - Firebase keeps its copy in memory only, so a device that's offline when Lexie opens catches up next time it's online.
    Files: new `js/sync.js` (merge rules, plain functions, tested), new `js/cloud.js` (Firebase: sign-in, read, write, listen), `js/store.js`, `js/app.js`, `index.html` (Settings section, About wording), `sw.js`, `tests.html`; the security rules go into `bridging-terms/firestore.rules` (the one rules file for the project).
    - **What Luke sees:**
      - **Settings → Link devices.** Not linked: "Link this device…" makes a private sync code and shows it as a link (Copy, Share) and, if Luke agrees (question 1), a QR code.
      - On the other device: open the link (or type the code in Settings). Lexie asks "Link this device to your saved words? Words on both devices are joined." Yes merges both sides.
      - Linked: "Linked · synced 10:42 · 23 words", with Show the link again, **Unlink this device** (keeps its own copy, stops syncing) and **Stop syncing everywhere** (deletes the cloud copy; every device keeps its own words).
      - Everything else works as now. Words, notes, tags, ⚑ and the chosen short meaning follow you between linked devices; changes made offline go up when you're back online.
    - **Kept separate from Bridging Terms:**
      - Lexie starts Firebase under its own app name (`initializeApp(config, 'lexie')`), so it has its **own anonymous account and its own offline cache** in each browser. Both apps are on blaqkfyre.github.io, so without this they'd share one sign-in.
      - Lexie's data lives only under its own collection, `lexieSync`. Bridging Terms' `sharedLists` rules stay as they are; Lexie's rules only cover `lexieSync`.
      - Same web settings (they're public by design; the rules decide access), same Firebase SDK version (13.4.0), loaded from gstatic only once a device is linked. An unlinked Lexie never loads Firebase.
    - **In the database:**
      - `lexieSync/{code}`: `{ owner, created, updated }`. The code is 24 random letters and digits (crypto random; about 140 bits), so it can't be guessed. Nobody can list the codes.
      - `lexieSync/{code}/entries/{id}`: one document per word: `raw` (the paste), `savedAt`, `updatedAt`, `notes`, `pick`, `tags`, `flag`, and `deleted` (a removed word stays as a small marker, so it isn't brought back by another device). `openedAt` and the tick stay on each device.
      - Not synced: Settings (theme, font …), recent tags, the Continue card.
    - **Merging (`js/sync.js`):** the newer `updatedAt` wins, as Import does today. A removal wins over an older copy; saving the word again later brings it back. Everything that arrives from the cloud is checked like an imported file (the lemma and Strong's number worked out again from `raw`, notes and tags tidied). Device clocks a few minutes apart could, in a rare clash, keep the other device's edit; that's accepted.
    - **Security rules** (the `lexieSync` block, added to `bridging-terms/firestore.rules`; Luke pastes the whole file into the Firebase console → Firestore → Rules → Publish):
      - signed in (anonymously) for everything; no listing of `lexieSync`; the code must look like a code;
      - entries: only the known fields; `raw` a string up to 200,000 characters; at most 200 notes and 20 tags of 30 characters; `flag` and `deleted` true/false; times are numbers;
      - only the device that started syncing can stop it everywhere (like Bridging Terms' owner rule).
    - **Luke does in the consoles (one-off; done 19 Dec 2026):**
      - publish the updated rules (above);
      - Google Cloud → Credentials → the API key's website list: add `http://localhost:8766/*` and `http://localhost:8767/*`, so I can test from this PC.
    - **Testing:** the merge rules get unit tests. The real sync is tested with two "devices" on this PC: `localhost:8766` and `127.0.0.1:8766` count as separate sites with separate saved words. Link, add a word, a note, a tag, ⚑, remove, both edit at once, one offline then back, unlink, stop everywhere. Then on the live site between Luke's PC and phone.
    - **Rule change:** CLAUDE.md's "pasted entries live on the device" becomes: entries stay on the device unless Luke links devices; then they're also kept in his own Firebase project, readable only with his sync code. Still never committed to GitHub or fetched from BLB. About's "Nothing is uploaded" sentence will say this too.
    - **Questions for Luke:**
      1. A **QR code** to scan from the PC screen is the easiest way to link a phone. It needs a small QR library (e.g. Kazuhiko Arase's qrcode-generator, MIT licence, one file) downloaded into `js/` with your OK. Or: no QR, just Copy/Share the link.
      2. Should **Settings** (theme, font, text size) sync too? Suggested: no, since phone and PC often want different ones.

17. ✓ Done 19 Dec 2026 (v47). **Forms and origin: clearer rows and labels** (from `ENTRY-REPORT.md`, 19 Dec 2026; Luke approved all six). As built: `NOTE_KINDS`, `sentencePieces` and the joiner rule in `formRows` (`js/render.js`); a group heading shows once, coming back to it gets a plain line; `LexieForms.dictionary(word)` for dictionary forms; `LexieStore.byStrongs` now matches G0976 with G976 (STEP pads numbers under 1000), which also fixes "Open …" on cards for saved words under G1000; the imperfect and infinitive cards use 2 Corinthians 11:32 (ἐφρούρει V-IAI-3S, πιάσαι V-AAN), checked on BibleGateway (SBLGNT, KJV) and in STEP's data, and UGG's tense_imperfect and mood_infinitive pages. 6 new tests (135 pass). Files: `js/layout.js` and/or `js/render.js` (`renderForms`), `js/forms.js` or `js/render.js` (word cards), `index.html`, `sw.js`, `tests.html`. Test entries: `samples/G3551.txt` (νόμος) and `samples/G5432.txt` (φρουρέω), added 19 Dec 2026 from Luke's export, plus made-up fixtures in `tests.html` with the same patterns. Hidden or moved text stays in the page, so the fidelity check and Original are unchanged.
    1. **A lone "and" joins the row before.** νόμος's head ends "…a command, law; and" before meaning 1, so "and" is a row of its own. A head piece that is only a joining word (and, or, also, but) joins the row before, like "etc." does.
    2. **Rows get labels for what they say,** instead of "Note" for everything:
       - **Septuagint**: a row starting "the Sept." / "in the Sept." (εὐαγγελίζω, νόμος);
       - **Vulgate**: "Vulg." (εὐαγγελίζω);
       - **Old Testament**: "used in the O. T. …" (εὐαγγελίζω);
       - **New Testament**: "in the N. T. …" (εὐαγγελίζω, νόμος);
       - **In use**: any "from … down" (today only "from Homer down"), so φρουρέω's "from Aeschylus and Herodotus down" and νόμος's "in secular authors from Hesiod down" count too;
       - rows that carry on the one above ("of the joyful tidings …", "in particular, …", a Greek phrase with its verse) stay under that label without repeating it, with a faint line joining them;
       - anything else keeps "Note".
    3. **A new sentence starts a new row:** in νόμος, ". In the N. T. a command, law" sits inside the Septuagint row; a sentence starting "In the N. T." (or "In the O. T.") after a full stop gets its own row.
    4. **The dictionary-form row is split like the others:** νόμος's row holds "νόμος, νόμου, ὁ (νέμω to divide, distribute, apportion), in secular authors from Hesiod down, anything established …, law". The bracketed origin becomes **Comes from** (as εὐαγγελίζω's already is), and the classical use becomes **In use**.
    5. **Word cards for dictionary forms:** a card for τελέω, ἀποτελέω, ἐπιτελέω … says "Not a New Testament form", which is true of the spelling but confusing. When the word is a dictionary form in STEP's list (`data/lemmas.json`), the card says "Dictionary form" with its short meaning and Strong's number instead.
    6. **Grammar cards for *imperfect* and *infinitive*** (underlined only today; 4 times in Luke's words). Sources checked first (UGG's tense and mood pages, Smyth), as for the other cards. Can be left for a later step.
    - **Tests:** one for each rule, on fixtures; and νόμος, φρουρέω, τελέω and εὐαγγελίζω still pass the "every word shown" check.
    - Not a fault: "τος" in τελέω is in the pasted text itself ("ἐν τοῖς ἔτεσι τος δίς ἑπτά"), probably a typo in BLB's copy, so it stays.

18. **Textured themes, matched headings and a new Settings menu** (Luke, 19 Dec 2026: "all of them, it's great"; adjust each theme and heading style to suit it; design two better Settings menus). ✓ Done 19 Dec 2026 (v50). Luke chose Settings design **B, the quick panel**. Added while building (Luke): **Green leather** (dark green leather, ❦ fleurons, gold-leaf headings: a gradient from pale gold to bronze, "golder than yellow"); a **Section headings** choice (Matched, Ledger, Fleuron, Ribbon) with a live sample, and a font sample; **all four tiles exactly the same size** (Say Greek steps ‹ Both / Erasmian / Modern Greek ›, like Text size). Scrolling measured in the app on νόμος (5,900 px) with the window visible: all eight textured themes 16.7 ms a frame, slowest 5% 16.8 ms (Parchment 17.9). Previews: `design/textures.html` (Headings → Matched) and `design/settings.html`.
    - **Themes** (Settings and the theme menu): Automatic (Paper by day, Lamplight in dark mode), **Paper**, **Parchment**, **Scroll**, **Leather binding**, **Book cloth**, **Clean**, **Modern**, Lamplight and High contrast. Each texture theme has its own colours and its own heading style:
      - Leather binding: centred headings between gold rules with ❦ (Fleuron); dark;
      - Scroll: rubric-red small capitals over a double rule (Ledger);
      - Parchment: rubric-red, centred between rules with ✦ (Fleuron); keeps Codex's wax-seal verse pills and ink on the headword;
      - Paper: quiet small capitals and a hairline (Ledger);
      - Book cloth: a maroon silk bookmark ribbon with a cut end (Ribbon); dark;
      - Clean: plain headings, no ornaments;
      - Modern: soft rounded tabs, sans-serif headings.
      Lamplight and High contrast stay plain (no texture), and High contrast keeps its strong colours.
    - **Old choices carry over:** today's Parchment theme (light, paper grain) becomes **Paper**, and Codex becomes **Parchment**; Automatic and the rest stay as they are.
    - **Background texture: On / Off** in Settings (`LexiePrefs` `texture`). Off keeps the same colours and layout.
    - **How textures are drawn:** once per theme, after the page shows (it shows the plain colour first, then the texture fades in), from the browser's noise filters into one picture on the fixed page layer (`body::before`), covering the screen and never repeated. No image files. Cards slightly see-through. Measured 16.7 ms a frame for all seven (step 18 preview).
    - **One heading for every section:** At a glance, Forms and origin, Meanings, Verses in this entry and Source and copyright all get the same heading structure (name, count, Show/Hide at the end), styled by the theme. The folding ones keep folding.
    - **Settings menu: the quick panel** (design B in `design/settings.html`), replacing today's ⚙ dialog and the ◐ menu (◐ goes):
      - on a PC a panel under ⚙ (396 px wide); on a phone a bottom sheet with a grab handle;
      - **Theme:** all ten as round swatches in two rows of five, the name of the current one beside the heading;
      - **four matching tiles** in a 2 × 2 grid, each control filling its tile: **Background** (switch; the line under it says what's behind the page: "Leather grain behind the page", "Plain colour behind the page", or "None for this theme" with the switch greyed out for Lamplight and High contrast; Luke: "on/off is too vague"), **Text size** (A− Normal A+), **Say Greek** (Both / Erasmian / Modern) and **Bible for verses** (NET / KJV);
      - rows one tap deeper (‹ Back): **Reading and text** (font; **Section headings**: Matched (each theme's own style, the default), Ledger, Fleuron or Ribbon in every theme (Luke, 19 Dec 2026); forms table on phones), **Library & backup** (was "Your words": Library, Export, Import), **Link devices** (with its status), **About Lexie** (version, What's new, install, credits);
      - **toggles in a list are all the same width,** their options sharing it equally (Luke: NET/KJV looked odd shorter than Folded/Open).
      - **a small live sample under each style choice** (Luke, 19 Dec 2026): a Greek-and-English line in the chosen font, and a mini "Forms and origin" heading in the chosen heading style (Matched shows the current theme's own style);
      - inside the panel, each label sits above its toggle and every toggle is full width.
    - Every theme checked at PC and phone width, with scrolling measured in the app itself, and the fidelity check unchanged.

19. ✓ Done 19 Dec 2026 (v54). **κηρύσσω, a tidier Forms and origin, the page's last line, and a Sections bookmark** (Luke: "b … go").
    - **κηρύσσω (G2784) had no At a glance or Meanings:** its meanings are lettered a., b., and a list of meanings could only start at A., I. or 1., so the whole entry fell into the forms table. A list may now also start at a. or α. (still only at a line start and in sequence; "aa." can't start one). All 8 of Luke's words were checked: every one has its meanings and passes the "every word shown" check.
    - **Forms and origin:** several "to …" definitions in a row (and a remark right after them) stay under one Meaning label, all bold; rows with no Greek form start their text right after the label instead of two columns along.
    - **The page's last line** (Luke chose option B): "Source and copyright · About Lexie, credits and notices", each opening its text in a sheet (a centred card on a PC, a bottom sheet on a phone). The entry's Source section lives inside its sheet (`#footSource`), so it's still in the page for the fidelity check. Footer items never take the section heading styles (that caused the misplaced ribbon).
    - **Sections bookmark (PC, 900 px and wider):** a button above ↑ Top in the same corner, shown whenever an entry is open; its menu lists every section with each meaning under Meanings, and jumps there (opening anything folded). Source and copyright opens its sheet.
    - Test entries added to `samples/` from Luke's export: G2784 κηρύσσω, G5273 ὑποκριτής, G5485 χάρις, G602 ἀποκάλυψις.

20. **Draft (19 Dec 2026), not approved: Hebrew words, with Strong's numbers and meanings** (Luke's answer to 14b question 3: Strong's for the Old Testament / Hebrew words, and a way to compare Septuagint and NT use with the exact Hebrew words and meanings). Sources to download and check first, with Luke's OK.
    - **What the samples name:** "the Sept. for בִּשֵּׂר" (εὐαγγελίζω), "the Sept. for קָרָא" (κηρύσσω), "in the Sept. very often for תּורָה, also for חֻקָּה, דָּת" (νόμος), "Hebrew חֵן" (χάρις), "(Job 34:30; Job 36:13, for חָנֵף, profane, impious)" (ὑποκριτής). Lexie shows them as plain text today.
    - **Data available from STEP Bible (CC BY 4.0, read on their GitHub page 19 Dec 2026):** **TBESH** (brief Hebrew lexicon, abridged BDB, by extended Strong's number) and **TAHOT** (the Hebrew Old Testament with a Strong's number on every word). **Not available yet:** **TAGOT**, their tagged Greek Old Testament (Septuagint), is listed under "Datasets coming"; so is TBCWG (Hebrew and Greek word groups). Without TAGOT there's no checked list of which Hebrew words the Septuagint translates with a Greek word across the whole OT.
    - **What could be built now (H1 and H2):**
      - **H1, Hebrew word pills:** each Hebrew word in an entry becomes a pill (right to left) with a card: the dictionary form, transliteration, Strong's number (e.g. H…), TBESH's short meaning, how often it occurs in the OT (counted from TAHOT), and a Blue Letter Bible link. In Related words they get their own group, "Septuagint for" / "Hebrew".
      - **H2, the exact Hebrew word in a cited OT verse:** Thayer usually cites the OT verses next to the Hebrew word ("the Sept. for בִּשֵּׂר … 1 Samuel 31:9"). An OT verse card could show the Hebrew word TAHOT has there that matches the entry's Hebrew word (e.g. 1 Samuel 31:9: the Hebrew word, its Strong's number and meaning), so you can compare the Septuagint's Greek with the exact Hebrew. Needs a verse → Strong's index built from TAHOT (loaded only when an OT verse card opens), and the Psalm numbering difference Thayer already notes ("Psalm 39:10 (Psalms 40:10)").
      - **Later, when STEP releases TAGOT (H3):** for a Greek word, the Hebrew words the Septuagint uses it for, with counts.
    - **A known difficulty:** Thayer often gives a verb in a stem form (בִּשֵּׂר, Piel), not the dictionary form (בָּשַׂר), and without vowels the same letters can be different words (בשר: "to bear news" or "flesh"). Matching would try the exact form first, then the letters only, and use the OT verses Thayer cites beside it (from TAHOT) to choose; if it still can't choose, the card shows the candidates rather than guessing.
    - **Files (likely):** `tools/build_hebrew.py` (new, builds `data/hebrew.json` and the verse index from TBESH and TAHOT in `tools/stepbible-src/`, gitignored like TAGNT), `js/tokens.js` (Hebrew spans), `js/render.js` and `js/pop.js` (Hebrew card), `js/verses.js` (H2), `js/family.js`, `index.html` (Hebrew font and right-to-left), `sw.js`, `tests.html`. The fidelity check is unchanged (the Hebrew stays as pasted).
    - **Questions for Luke:** OK to download TBESH and TAHOT from STEP's GitHub into `tools/stepbible-src/`? H1 only first, or H1 and H2 together?

21. ✓ **Done 19 Dec 2026 (v56), with Luke's answers (both as suggested: + Add buttons, and a Paste button on Home too). Open BLB's entry in its own window, then paste it into Lexie without changing tabs.** As built: BLB's `#lexThayers` scrolls its page to Thayer's section but leaves it closed (checked in the browser pane), so the window opens there; the pane blocks pop-ups from Claude's clicks, so the window was tested with a stand-in, and the real window still needs Luke's try in Chrome or Edge. 4 new tests (150 pass). Picks up option 2 of "a simpler way to add a word" (below). Luke: "only window for the blb entry to verify and copy to lexie. current verses hover and tap tooltips remain as is." Version v56.
    - **Which links open the window:** only links to a word's **BLB lexicon entry** (`/lexicon/g5056/kjv/tr/0-1/`):
      - the entry's own "Open on Blue Letter Bible ↗" (under the headword): to **verify** the entry against BLB;
      - "Blue Letter Bible ↗" in a word card, and "BLB ↗" in the Related words list: to **look at or add** that word.
      - **Unchanged:** verse chips and their hover/tap cards (NET/KJV, "Open in STEP Bible", BLB verse links), and every other link.
    - **The window (PC):** one named window (`lexie-blb`), so a second click reuses it instead of opening another. About 45% of the screen wide (at most 760 px) and the full screen height, on the right-hand side of the screen. It's opened blank first and its link back to Lexie is cut (`opener = null`) before it goes to BLB, so BLB's page can't touch Lexie, while Lexie can still tell when the window closes. If the browser blocks it, the link opens as a normal tab, as today.
    - **Phones and the installed app:** browsers there don't open separate windows; the link opens as today (a new tab, or the in-app browser sheet in the installed app). The Add sheet below is waiting when you come back to Lexie.
    - **Adding a word that isn't saved yet** (suggested: from a **+ Add** button, question 1, so just looking at a word on BLB never pops up a sheet): it opens BLB's entry in the window and gets Lexie ready for it:
      - when the BLB window closes, or you come back to Lexie (focus or `visibilitychange`), an **Add sheet** opens (a centred card on a PC, a bottom sheet on a phone, like Source and About): "Add τέλος · G5056", one line saying "On Blue Letter Bible, open Thayer's Greek Lexicon, copy the whole section, then paste it here.", a paste box, **Paste** (reads the clipboard on your tap), **Show**, **Open Blue Letter Bible again** and ✕;
      - **Show** saves and opens the word like the paste box on Home does, and Back returns to the entry you came from;
      - **a check:** if the paste's Strong's number isn't the one you asked for ("This is G5055 τελέω, not G5056 τέλος"), Lexie says so, with **Add it anyway** and **Paste again**;
      - ✕ or Escape closes the sheet and forgets the word; it doesn't come back until you open BLB for a word again.
    - **Verifying a saved word** (the entry's own BLB link, or a saved word's card): just the window, no Add sheet.
    - **Paste button:** `navigator.clipboard.readText()` only on a tap. The first time, Chrome and Edge ask permission and Safari shows its own "Paste" bubble; if it's refused or not supported, the sheet says "Press Ctrl+V (on a phone: hold the box, then Paste)". Nothing is read without a tap.
    - **Rules kept:** Lexie never reads BLB's page (a browser can't read another site's window, and Lexie doesn't try); you copy by hand, as now. The fidelity check, saving and sync are unchanged.
    - **To check first:** whether BLB has an address that opens Thayer's section already expanded (to save a tap); only by opening BLB pages in the browser pane, nothing fetched by script.
    - **Files:** new `js/blb.js` (plain functions: window size and place, which links count as lexicon links, the Strong's check; tested), `js/render.js` (the header link and word cards use it), `js/app.js` (Related words, the Add sheet, coming back to Lexie), `index.html` (the sheet and its CSS), `sw.js`, `tests.html`.
    - **Tests:** window size and place for a few screen sizes; lexicon links vs verse links; the Strong's check (match, a different number, no STRONGS line); a blocked window falls back to a normal link (window.open stubbed).
    - **Checking:** the browser pane may not open real pop-up windows, so the window itself is checked in Chrome or Edge on this PC if the pane can't; the Add sheet, Paste and the check in the pane at PC and phone width, with the console. Luke checks the phone flow on his phone.
    - **Questions for Luke:**
      1. Suggested: in Related words, an unsaved word's **BLB ↗** becomes **+ Add**, and word cards for unsaved New Testament words get **+ Add to Lexie** beside "Blue Letter Bible ↗" (which then only opens the window, to look). Or: no Add buttons, and every BLB link for an unsaved word gets the sheet ready?
      2. Also put a **Paste** button beside Show in Home's "Add a new entry" box?

## Parked: textured section backgrounds and one heading style (Luke, 19 Dec 2026)

Luke wants the entry's sections (At a glance, Forms and origin, Meanings, Verses in this entry, Source and copyright) to look consistent: the same heading style, and backgrounds with texture, for style and clarity.
- **Musts:** smooth scrolling at full frame rate (measure it: a requestAnimationFrame loop scrolling 25px a frame, median 16.7 ms, as for Codex in step 13b), and **no visible tiling** (no repeating pattern or seams).
- **Ways to get there without slowing scrolling:** one texture on a fixed full-page layer that shows through slightly see-through section cards (no texture repeats and nothing repaints on scroll); or one large texture per section, drawn once and not repeated. No `background-attachment: fixed`, and no filters on scrolling content.
- **Headings:** today some sections are folds ("Forms and origin · 8 forms Show ▸", "Source and copyright") and others plain titles; the plan would give every section the same title look (font, size, small caps, rule or ornament, where counts and Show ▸ sit).
- **First step when it's picked up:** a preview in `design/` with two or three options in each theme, with the scrolling measured for each.
- **Preview made 19 Dec 2026:** `design/textures.html`. Seven textures, each with its own colours: Leather binding (dark, gold), Scroll (papyrus fibres, darker rolled ends), Parchment, Paper, Book cloth (dark blue linen, brass), Clean, Modern (cool washes, sans-serif headings). Three heading styles: A Ledger (small capitals and a hairline), B Fleuron (centred between rules with ornaments), C Ribbon (a bookmark ribbon on the card's edge). Each texture is drawn once (0.2–1.4 s) as one 1600 × 1600 picture from the browser's noise filters (no image files) on a layer behind the page, shown at cover size (never repeated). Cards are slightly see-through. A **Measure scrolling** button reports frame times (only meaningful with the page on screen; a hidden tab slows its timer). **Measured 19 Dec 2026** with the pane on screen: every texture, and texture off, at PC width, and Leather with Ribbon headings at phone width, scrolled at a median 16.7 ms a frame, slowest 5% 16.8 ms (full 60 fps).
- **Settings switch (Luke, 19 Dec 2026):** "Background texture: On / Off". Off keeps the same colours and layout, so nothing about using Lexie changes either way.
- ✓ **Decided and built in step 18** (19 Dec 2026, v50): each texture is a theme of its own, with matched headings and a Section headings choice.

## Parked small changes (Luke, 17 Dec 2026)

✓ All three done 17 Dec 2026 (v34), together with a fourth from Luke: the status line became a small green tick (hover or tap explains it). Step 15's update notice was built on 18 Dec 2026 (v38).

Add these with the next bigger update, not on their own:

1. **Version and changelog:** show the site version (e.g. v31) in **Settings**, and add a changelog to **About**. This overlaps step 15 (version and What's new in About), so build them together: one version number and one list of changes, shown in both places.
2. **"To top" button in entries:** a small button that scrolls back to the top of the entry you're reading.
3. **"Copy all" on the Original view:** a button that copies the whole original paste of an entry.

**Confirmed by Luke (16 Dec 2026):**
- **A6:** the plain large headword.
- **Open τελέω →** hidden inside τελέω's own entry.
- **Tags and folders as one idea:** tags, where a folder is just a tag.
- **The theme button** opens a small menu, rather than switching theme on each tap.

## Parked: KJV translation counts (Luke, 17 Dec 2026; pick up later)

Like BLB's box: "KJV Translation Count — Total: 49x. The KJV translates Strong's G2094 in the following manner: year (49x)." Two ways, both checked 17 Dec 2026:

1. **Read it from the paste** (suggested first: small, and exactly BLB's numbers). Luke copies BLB's count box with the Thayer text; Lexie recognises it, like the verse list, and shows a line such as "KJV: year (49×)". It stays on the device like the rest of the paste.
2. **Build counts from open data**, so nothing extra is copied:
   - **CrossWire's KJV module** (KJV 1769 with Strong's numbers; the NT tags come from CrossWire's KJV2003 project). Its page says CrossWire "grants a general public license to use this text for any purpose", and the distribution licence is GPL. It's in SWORD format, so the build script needs a reader. Counts may differ slightly from BLB's, because the tagging is different. Download only with Luke's OK.
   - **scrollmapper/bible_databases** has the same KJV with Strong's as JSON/CSV. The repo is MIT, but the KJV file's own licence wasn't read; it's probably derived from CrossWire.
   - Not usable for counts: OpenScriptures' Strong's (only a list of KJV words) and STEPBible (no KJV).
3. **NET:** not possible. Its licence allows quoting verses, not bundling, and the API gives verses, not word matches.

## Next to-do: a simpler way to add a word (parked by Luke, 15 Dec 2026)

**19 Dec 2026:** Luke picked up part of option 2 (the BLB window and a Paste button): planned as step 21 above.

**Today:** on BLB, Luke expands the Thayer's section, then copies the Thayer text, the Strong's line and the verse list, and pastes them into Lexie. The aim is a shorter, legitimate alternative.

**Options, easiest and safest first:**

1. **Copy only the Thayer's text; Lexie fills in the rest.** From STEPBible's TAGNT (already downloaded, CC BY 4.0), build:
   - a dictionary-form → Strong's number list, so Lexie can tell that τελέω is G5055 from the first line of the entry;
   - a Strong's number → New Testament verse list, so Lexie can show every verse the word appears in (with a count per book) without copying BLB's list.
   - **Note:** BLB's "Scripture Index of Thayer's" lists the verses *Thayer cites*, while TAGNT gives *every NT occurrence*. Label them differently ("Where the word appears in the NT"). When a paste does include BLB's index, show both.
   - **Size:** about 5,500 words and about 140,000 occurrences. Split the data into small files that load only for the word you open.
2. **Fewer steps in Lexie itself:**
   - a **Paste** button that reads the clipboard in one tap;
   - **Share to Lexie** on Android: select text in the BLB app or site → Share → Lexie (needs the installed app; iPhone doesn't support this for web apps);
   - a **Look up G-number** box that opens BLB's Thayer's page for that number, ready to copy.
3. **A "Send to Lexie" button on BLB's page** (a bookmarklet or browser extension): it would take the Thayer's section, the Strong's number and the verse list from the page you're viewing and open them in Lexie. Technically easy, but **BLB's permissions page says it doesn't allow scraping**. It's close to copying by hand, but **ask BLB first** (their permissions contact) and don't build it without their OK.
4. **Type a G-number and get an entry with no copying at all**, from an open lexicon bundled with Lexie:
   - **Abbott-Smith, *A Manual Greek Lexicon of the NT* (1922, public domain).** There's a TEI XML edition on GitHub ([biblicalhumanities/Abbott-Smith](https://github.com/biblicalhumanities/Abbott-Smith), and the [translatable-exegetical-tools](https://github.com/translatable-exegetical-tools/Abbott-Smith) copy). It's described as public domain, but some text is OCR that still needs cleaning. It has no Strong's numbers, so they'd be matched through STEPBible's TBESG, which is based on Abbott-Smith. **To check:** the licence files and the quality of the entries.
   - **STEPBible TBESG** (brief definitions, CC BY): short, but covers every Strong's number.
   - **Thayer (1889) itself:** public domain, but **no clean, openly licensed digital text was found** (searched 15 Dec 2026). The electronic editions on BLB and Bible Hub are Biblesoft's copyrighted edition, and the [archive.org scan](https://archive.org/details/thayersgreekengl0000thay) is only rough OCR. Not workable for now.
   - The parser would need a reading mode for each new lexicon's format.

**Suggested order:** 1 and 2 first (legitimate, quick, and they cut out copying the Strong's line and verse list). Ask BLB about 3. Look at 4 (Abbott-Smith as a second, fully offline lexicon) after that.

**Questions for Luke when this starts:** Should the verse list be the verses Thayer cites, every NT occurrence, or both? Will adding happen mostly on the phone or the PC?

The **Settings** menu (Luke, 15 Dec 2026) is now step 13 of the build plan above.

Later, if wanted: a dictionary form and short meaning on word pills (TBESG), and an "Open in BLB" link.

## Samples

- `samples/G5055.txt` (τελέω) is in place. One or two more entries of a different shape (a noun, or an entry with `a.`/`b.` sub-senses or `aa.` levels) would help test the row splitting in step 2. They stay on your PC, since that folder is gitignored.
