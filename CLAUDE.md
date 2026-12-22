# CLAUDE.md: Lexie

Read this first in any new chat about this project. If anything here disagrees with what Luke says in the chat, Luke wins. Then update this file.

## What it is
Lexie makes old Greek lexicon entries (Thayer's, as read on Blue Letter Bible) easier to understand. Luke pastes an entry and Lexie shows it as clean sections, with grammar shorthand as hover/tap pills and text-critical sigla hidden behind footnotes. The plan, data model and MVP steps are in `PLAN.md`.

- Local copy: `C:\Users\Ruth\Documents\GitHub\lexie` (Luke uses GitHub Desktop)
- Repo: `BlaqkFyre/lexie` (https://github.com/BlaqkFyre/lexie). Live site: https://blaqkfyre.github.io/lexie/ (GitHub Pages from `main`, root; switched on by Luke on 15 Dec 2026). Every push to `main` goes live. `.nojekyll` keeps GitHub from running Jekyll.
- Plain HTML, CSS and JS with no build step. Node isn't installed. Local server: `python -m http.server 8766 --bind 127.0.0.1` (also in `.claude/launch.json`).

## Rules
- **Fidelity first.** The clean view must never drop or change words from the pasted entry. Anything the parser can't place goes into "Other notes". The Original view must always rebuild the paste exactly.
- **BLB text is never committed or fetched.** BLB doesn't allow scraping. Pasted entries live on the device, unless Luke links his devices: then they're also kept in his own Firebase project (`bridging-terms`, under `lexieSync`), readable only with his private sync code (Luke, 19 Dec 2026). Test entries go in `samples/`, which is gitignored.
- **Plan first** for any change across several files, and get Luke's OK before writing code.
- **Verify in the browser pane**, at desktop and phone width, with the console checked. Say how something was checked; never report it as done without that.
- For every change, give Luke a **commit title and a short summary**, then **ask before committing or pushing**. One OK = one push. Never force-push.
- **Remind Luke to Fetch origin and Pull in GitHub Desktop** whenever his PC will be behind.

## Current state (19 Dec 2026)
- Published to GitHub by Luke from GitHub Desktop (14 Dec 2026). GitHub Pages is on (15 Dec 2026), so every push to `main` is live.
- `PLAN.md` is written, including the glossary pill card (short meaning, plain English, example, checked source).
- **MVP step 1 done** (paste box, Clean / Original / Side by side views, head, sense tree, source note, verse index).
- **MVP step 2 done** (14 Dec 2026): senses and head split into rows (one use per row), classical parallels and grammar-only citations folded, verse chips linking to BLB, `L T Tr WH` behind an ⓘ note, every Greek word a soft pill with a card (transliteration + Erasmian + modern pronunciation), visual refresh. 
- **MVP step 3 done** (15 Dec 2026): grammar words and Thayer's abbreviations are pills (`js/glossary.js`): 1/2 aorist, aorist, 1/2 future, future, perfect, present, passive, middle, participle, subjunctive, person/number, cf., i. e., e. g., i. q., sc., q. v./which see, A. V., R. V., Sept., Winer, Buttmann, "from Homer down". Each card has a short meaning, plain English, an example and sources. Ambiguous words (perfect, present, future, middle, active) only count before a Greek form. Known grammar words with no checked source yet (imperfect, pluperfect, active, infinitive, imperative, optative, indicative) are just underlined. Deponent got its card on 17 Dec 2026 (step 13e). 
- **MVP step 4 done** (15 Dec 2026): word cards show the form in plain words (STEPBible TAGNT + TEGMC, built into `data/forms.json` and `data/morph.json` by `tools/build_forms.py`). Verse chips open a verse card: NET by default (fetched from labs.bible.org, like decision-wheel), KJV as a toggle (bible-api.com), remembered per device, with "Open in STEP Bible" and BLB links. Nothing Bible-text is bundled. 
- **MVP step 5 done** (15 Dec 2026): header (lemma as a word pill, transliteration and pronunciation, Strong's badge, "3 meanings · 30 verse references · Open on Blue Letter Bible"), an "At a glance" outline linking to each sense (opens folded ones), and the head shown as a forms table (Dictionary form, Active forms, Passive forms, Comes from, Note; transliteration under each form). 
- **MVP step 6 done** (15 Dec 2026): every entry you show is saved on the device (`js/store.js`, localStorage `lexie_entries_v1`, one entry per Strong's number); a Saved words list on the start screen (search box from 6 entries; × removes after a confirm); Export downloads `lexie-saved-YYYY-MM-DD.json`, Import merges one (newer wins; every field checked, lemma recomputed from the text). 
- **MVP step 7 done** (15 Dec 2026): Luke chose **his own notes** (no AI). Each meaning has "✎ Add your own summary"; a note shows above Thayer's text ("My note") and under that line in At a glance, is saved with the entry (`notes`, key = sense path like `2-α`, max 1000 characters), and goes with Export/Import (checked on import). 
- **Step 7b done** (15 Dec 2026): start screen with a first-visit welcome and how-to, a Continue card (last word opened), saved words first with their short meaning, Add a new entry, Open file / drag-and-drop (.txt entries, several at once, and Lexie exports; warns when a .txt lost its Greek to "?"), a Saved words menu while reading, the Back button (`#G5055` history steps; a fresh load always starts on the start screen), wider layout (text rows capped at 100ch), and a tab icon (`icons/favicon.svg`): Luke chose a round parchment badge with a Times-style serif λ in red ink, drawn as SVG shapes (no font file, so it looks the same everywhere and has no font licence). 
- **MVP step 8 done** (15 Dec 2026): installable app (`manifest.webmanifest`, PNG icons drawn by `tools/make_icons.py`, `sw.js` offline helper, "Install app" button where the browser offers it); an "About Lexie, credits and notices" pill at the bottom of every page (credits, NET notice, KJV, install tips incl. iPhone's separate storage); "Source and copyright" now sits under the verse list; the row where each meaning starts has a band; PC width 1040px (Luke: between the old 860 and 1240), then 1000px (Luke, 16 Dec 2026: 40px narrower). Next: **the walk-through with Luke**, and the parked to-do **"a simpler way to add a word"** (options and questions in `PLAN.md`; Luke parked it on 15 Dec 2026 as the next to-do, so don't start it until he says).
- **Word meanings and the chosen short meaning** (16 Dec 2026, from Luke's phone feedback):
  - Every Greek word card starts with a short meaning. For a word saved in Lexie (matched by Strong's), it's that entry's chosen meaning, with "Open … →". Otherwise it's STEP Bible's short gloss (from TAGNT, already downloaded; Luke chose this over a TBESG download).
  - The form line's grammar words are pills that open in the same card, with ← Back. STEP's description (CAPS shown as bold) and example ("Like: he/she/it taught") are underneath.
  - Each saved entry's short meaning: **Default** (Thayer as Lexie reads it; STEP's short gloss if Lexie can't), **My note** (first note in outline order) or **☆ Picked** (☆ Use on any line of At a glance). Stored as `pick`. Shown in Saved words, Continue, At a glance and word cards. Logic is in `js/meaning.js`.
  - **Parsing will keep improving** (Luke, 16 Dec): when an entry reads wrongly, add it to `samples/` and fix the parser, with a test.
- **After step 8, Luke wants to walk through the whole app together** for ideas and changes before anything else.
- **Walk-through done** (`WALKTHROUGH.md`, 16 Dec 2026): all seven parts decided, **none built yet**. Previews are in `design/` (`entry-top.html`, `forms-table.html`, `meanings.html`, `cards.html`, `parchment.html`, `themes.html`). Build plan (steps 10–15) is in `PLAN.md`, approved by Luke on 16 Dec.
- **Step 10 done** (16 Dec 2026):
  - stray punctuation hidden (`hideStray` in `js/render.js`: row-end `;`/`:`, `;` between chips or a fold and a chip, `( )` around only chips, a whole row in brackets except "(Compare …)", the `:` after a meaning's title), wrapped in `.punct-hide` spans so the fidelity check still sees them;
  - Greek words with a dotted underline;
  - ✎ on each meaning's band;
  - grey fold pills reading "outside NT";
  - forms table as one grid with headings, slim dividers and an Origin & history group ("Comes from", "In use" for "from Homer down"; an origin with a gloss inside its brackets counts too), folded on phones.
- **Step 11 done** (16 Dec 2026):
  - pinned top bar (`scroll-padding-top` keeps At a glance jumps below it), no underline on "Lexie";
  - ◐ and ⚙ placeholders top right ("coming soon" until step 13);
  - Add a new entry first on narrow screens;
  - About as a compact pill at the bottom, in a `.foot` grid with the entry's Source and copyright beside it (`app.js` moves the Source card into `#footSource` after the fidelity check); About always last on narrow screens;
  - dates as dd/mm/yy (`LexieStore.shortDate`);
  - "Saved on this device." became a ✓ (hover or tap for "Saved 16/12/26");
  - plain large headword, with the transliteration and pronunciation on the line beneath.
- **Step 12 done** (16 Dec 2026):
  - word card: Open τελέω → beside the word (hidden inside that word's own entry, via `shownStrongs` in `render.js`), one line for saying it with an **auto** tag (tap for the explanation; "Erasmian & modern alike" when they match), one credit line at the bottom;
  - grammar card: plain English and the example in a soft box, Sources folded ("Sources (4) ▸");
  - phone sheet: grab handle and small ✕ pinned at its top, swipe down (more than 70px, from the sheet's top) closes it.
- **Step 13 done** (16 Dec 2026):
  - `js/prefs.js` (loaded in `<head>`, so there's no flash of the wrong theme) keeps the Settings choices in localStorage `lexie_prefs_v1` (theme, font, size, say, forms; unknown values fall back to defaults) and sets `<html data-theme data-tone data-font data-size>`;
  - four themes as CSS variables: Parchment (default light, paper grain), Lamplight (dark), Codex (textured parchment, ink filter `#ink` on headings, rubric red, italic verse refs), High contrast; Automatic = Parchment or Lamplight from the device. Dark-only colours use `[data-tone="dark"]`, not the media query;
  - ◐ opens a theme menu; ⚙ opens the Settings dialog (Look: theme, font Book/Times/Clean, text size; Reading: pronunciation, Bible for verse cards (still kept by `verses.js` in `lexie_bible`), forms table on phones; Your words: Export, Import, Library placeholder; App: Install app or how to install);
  - Export left the start screen; Install left the top bar.
- **Step 13b done** (16 Dec 2026):
  - Codex's parchment is on a fixed `body::before` layer;
  - no blur behind the bar;
  - the `#ink` filter only on the headword, card titles, the Lexie name and the welcome heading;
  - scrolling went from about 65 ms a frame to 16.7 ms;
  - the top-bar ◐ and ⚙ (and Settings' ✕) are drawn SVG icons in the logo's ink style (thick-and-thin strokes, red-ink slider knobs, `--icon` and `--icon-red` per theme) with a 40px tap area.
- **Codex verse references are sealing-wax pills** (Luke chose option A of `design/seal.html`, 16 Dec 2026).
- **Verse-only chips show their chapter** (Luke, 16 Dec 2026): "Revelation 20:3, 5, 7" shows chips Revelation 20:3 · 20:5 · 20:7. The added "20:" is a `data-ui` span (`.ref-ch`) inside the chip, so the fidelity check and Original are unchanged.
- **Next session (Luke, 16 Dec 2026):**
  - start by reviewing the grammar and punctuation problems with `:` `)` `;` `(` (stray or doubled marks still showing in rows, the forms table and glosses); collect the cases from both samples first. **Done 17 Dec 2026:** 18 cases found, and Luke approved a rule for each. Built the same day as step 13d (see below);
  - step 14 (Library) was redesigned with Luke on 18 Dec 2026 (tags only, suggested tags, Home sort and tag chips, Library page, backup reminder, word families): plan in `PLAN.md` as 14a and 14b. **14a built 18 Dec 2026 (v40); 14b built 19 Dec 2026 (v55).**
  - **Link devices (sync)**: built 19 Dec 2026 as step 16 (v44); see below.
  - **Step 17** (Forms and origin rows and labels, dictionary-form cards, imperfect and infinitive cards) built 19 Dec 2026 (v47); see below.
  - **Step 18** (textured themes, matched headings, the ⚙ quick panel) built 19 Dec 2026 (v50); see below.
  - **Step 19** (lettered meanings for κηρύσσω, tidier forms table, footer line with sheets, Sections bookmark) built 19 Dec 2026 (v54); see below.
  - **KJV translation counts** are parked (Luke, 17 Dec 2026). Options, with the sources checked, are in `PLAN.md` under "Parked: KJV translation counts".
- **Next session (Luke, 20 Dec 2026), start here:**
  - **Plan a way to integrate Lexie with Luke's Unmuddle app** (local copy `C:\Users\Ruth\Documents\GitHub\unmuddle`). Read Unmuddle's CLAUDE.md / README first to learn what it does, then propose options to Luke (plan only; no code until he says).
- **Live site at phone width:** checked 18 Dec 2026 in the browser pane (v37, mobile preset): scripts all v37, εὐαγγελίζω shown in full with the tick, At a glance quick reads, nothing spilling sideways.
- **Real phone:** Luke tested v54 on his phone on 19 Dec 2026 ("phone works"): themes, quick panel, footer sheets and sync.
- **Step 14b done** (19 Dec 2026, v55): **backup reminder, study sets, Related words.** Preview: `design/related.html` (real parser on `samples/`, local only).
  - **Related words:** one line inside At a glance, right under the “Now” short meaning (v58, Luke 20 Dec 2026, from a marked screenshot; v57 had it under the card, v55–56 under the headword); under At a glance's heading when there's no short-meaning box, and before the first section when an entry has no At a glance: "Related from τέλος · ἀποτελέω …", each a word pill, ✓ after saved ones, and **Show ▸** opening the full list in place (transliteration, comes from / compare / comes from this word, the short meaning (yours if saved, else STEP's gloss), Open → or BLB ↗). Starts closed. Built by `relatedLine` in `app.js` after the fidelity check (`data-ui`). Placed by `LexieRender.placeRelated` (also after `refreshGlance` redraws the card when the short meaning changes).
  - **Where they come from** (`js/family.js`): the first bracket in the head that starts with Greek (Comes from) and any "Compare: …" list; "see εἰς, A. I. 5 b." doesn't count. Matched by `LexieForms.dictionary`, which now also tries the other ending (-ω ↔ -ομαι; `listedAs`, and the word card says "STEP Bible lists this word as …"). Not New Testament words (εὐάγγελος, νέμω, φρουρός) are left out. Both ways: a saved word whose Comes from or Compare names this word is listed too. Not stored; worked out from the text, so Export, Import and sync are unchanged. Library lines show "family: N" (saved relatives).
  - **Backup reminder:** `lexie_entries_v1_exported` (set only by a full export, after the download) and `lexie_entries_v1_backupSnooze`, this device only. Home note "Your words are only on this device. Export a copy ✕" when `LexieLibrary.backupDue` says so (not linked, words saved, changed since the last full export, and that export or the first word saved over 30 days ago; ✕ hides it 30 days). "Last export: 12 days ago (07/12/26)" / "Never exported" in ⚙ → Library & backup and under the Library's heading; linked devices add "Linked · your words are also on your other devices". iPhone/iPad add that the installed app and Safari keep separate copies.
  - **Study sets:** in the Library, with a tag chosen, **Export "Grace" · 5 words** exports what the list shows, as `lexie-grace-2026-12-19.json` (`LexieLibrary.setFileName`) with `"set"` added; "Include my notes" is off each time you pick a tag. `LexieStore.exportJSON({ ids, notes, set })` leaves out ⚑, opened dates and the tick; without notes, a "My note" pick falls back to Default.
- **Step 20 drafted** (19 Dec 2026, not approved): Hebrew words with Strong's numbers and meanings (STEP's TBESH and TAHOT; their tagged Septuagint, TAGOT, isn't released yet). Downloaded with Luke's OK on 20 Dec 2026 into `tools/stepbible-src/hebrew/` (gitignored): TBESH (3.3 MB) and TAHOT's four files (Gen-Deu, Jos-Est, Job-Sng, Isa-Mal; about 70 MB), sizes matching STEP's GitHub. Building step 20 waits until Luke's weekly usage resets (he had 10% left).
- **Step 21 done** (19 Dec 2026, v56): **Blue Letter Bible's entry in a side window, and + Add.**
  - **Lexicon-entry links only** (`/lexicon/g…/`: the headword's "Open on Blue Letter Bible", word cards, Related words) open on a PC in one window named `lexie-blb` (45% of the screen, at most 760 px, full height, right-hand side), opened blank with `opener = null` before it goes to BLB. The address ends `#lexThayers`, which scrolls BLB's page to Thayer's section (it stays closed: one tap to open it; checked 19 Dec 2026). Verse links and verse cards are unchanged. Ctrl/⌘/Shift or middle clicks, phones and tablets (`LexieBlb.canWindow`: a fine pointer and a screen at least 1000 px wide), and a blocked window all open a normal tab. One delegated click handler in `js/blb.js`.
  - **+ Add** (unsaved words in Related words) and **+ Add to Lexie** (word cards of unsaved NT words; `lexie-add` event) open BLB's entry and get the **Add sheet** (`#addDlg`) ready: it opens when that window closes or you come back to Lexie (blur then focus, or `visibilitychange`). Paste, Show (`showPasted`, so Back returns to the word you came from), Open Blue Letter Bible again, ✕ (forgets the word). A paste whose STRONGS line is another number warns ("This is τελέω (G5055), not τέλος (G5056).") with Add it anyway / Paste again (`LexieBlb.checkStrongs`).
  - **Paste** buttons (Add sheet and Home) read the clipboard only on a tap. The browser decides whether they may: while it's asking, Lexie says to choose Allow; if it's blocked or dismissed, it says so and how to unblock it (`pasteInto` in `app.js`). A site can't override that, so **Ctrl+V works anywhere** on the Add sheet and the start screen without clicking the box (a `paste` listener on the document; v69, Luke's bug report). Cause of the report: clipboard permission not granted (Edge is Luke's default browser).
  - **Testing the clipboard:** the pane can't, but a hidden Edge or Chrome can (`--headless=new`, a throwaway `--user-data-dir`, its own clipboard), driven over the DevTools protocol with Python's `websockets`: `Browser.setPermission` for `clipboard-read` (granted / denied / prompt), real clicks with `Input.dispatchMouseEvent`, and `Emulation.setFocusEmulationEnabled`. Load pages one at a time: the little Python server drops files when many pages load at once.
  - **Checked:** the Claude browser pane blocks pop-up windows opened by Claude's clicks, so the real window was checked with a stand-in window (name, size, opener cut, address); Luke tried the real window and + Add on his PC on 20 Dec 2026: "works fine for now". The phone flow is still to try on his phone. The pane also refuses clipboard reads without a real tap.
- **The word first, inside At a glance** (22 Dec 2026, v67; Luke chose B, "title page", of `design/glance-top.html`; it replaced the title card of `design/entry-head.html`). Every entry opens with At a glance (also with one meaning or none), and its header (`entryTitle` in `render.js`, still `.entry-title`) is at the top of that card, centred: the Greek word, its **most used English word** (`.lemma-en`), both large (`--len` shrinks long words to fit a phone); transliteration · say; then one row (`.entry-facts`): G-number ↗ (BLB), tick, **count icon** (`.count-btn`, card kind `count`: times used in the NT, the other English words with bars, this entry's verse count), ⚑ last; tags on the line below. `refreshGlance` moves the header and Related into the redrawn card. Gone: "N meanings", "Open on Blue Letter Bible", the word repeated in the Now line, the transliteration in the heading, and ⌂ Start on entries (the logo goes home). The "STRONGS G…:" line is hidden by CSS but stays in the page for the fidelity check.
  - **English counts:** `data/english.json`, built by `tools/build_english.py` from STEP's TAGNT (helper words trimmed, forms grouped into the dictionary form; G6063 οἶδα counted with G1492). They're STEP's renderings, not the KJV's (εὐαγγελίζω = "evangelise"); the card says versions may differ. KJV counts, like BLB's box, are still parked. Luke hasn't objected to STEP as the source; he may still want the KJV.
- **Noun heads and titles read better** (22 Dec 2026, v72, from ζωή and a review of the 8 samples):
  - **Forms and origin:** an origin bracket may open with "from", "akin to", "perhaps from" … (`LexieLayout.RE_ORIGIN`; "from" is hidden, the others show), counts with nothing after it (ὑποκριτής) and after "-εως, ἡ," (ἀποκάλυψις), and feeds Related words. The head is also cut before a case form (", accusative χάριν"), before ", ἡ (χαίρω)" and ", from Homer down", and after "… down," (`sentencePieces`). New rows: **Article**, **Hebrew**. A definition ("an uncovering", "anything established …", or a last word alone like "life") is labelled **Meaning**, unless it has a name in it. A lone "i. e." joins the row before; commas left at row ends are hidden.
  - **Titles** (`splitGloss`): stop before a verse, never inside "1:15", and drop a last comma.
  - **At a glance:** a title that only says how a word is used ("metaphorically", "universally") gets a quick read; a quick read needs some English; a quote mark without its partner is left out. A row holding only "." is hidden.
  - **BLB's own slips, left as pasted:** κηρύσσω "univ to publish" and "Matt. Matthew 3:1"; τελέω 2α's closing quote with no opening one.
- **Parsing review of Luke's 19 words** (22 Dec 2026, v75, from his export; the 11 new ones are in `samples/`: G3056, G3004, G5463, G2222, G20, G1656, G5278, G2128, G1391, G1411, G1380):
  - "[from Homer down]" in brackets is an **In use** row, never an "outside NT" pill. A new line starting with Greek is a second paragraph (ἔλεος: ὁ and τό), with its own Dictionary form. A definition right after the article gets its own Meaning row. Grammar citations (`LexieLayout.isCitation`) join the row before.
  - A sentence with Greek in it ("properly, a collecting … (see λέγω)") isn't a form: anything over 45 characters before the Greek, or Greek inside a bracket, is prose (`splitFormRow`).
  - Entries with no numbered meanings (ἀγαλλίασις, εὐλογητός) take `definition` from the head ("exultation, extreme joy").
  - Titles keep a bracket that's in mid-phrase ("a kind (or style) of speaking", `asideAt`); a stray ":" before a title is hidden (λέγω II.1i).
  - References without the dot or space count ("Rev 16:9", "3Macc. 7:8"). In Compare lists "εὐ-, συν-" are only prefixes; συνχαίρω is found as STEP's συγχαίρω.
  - **To repeat the review** with a new export: copy the new entries into `samples/`, open tests.html and list for each entry the glance lines, forms rows and odd rows (unbalanced brackets, very short, leftovers), missed references, and folds over 160 characters.
- **Default short meaning** (22 Dec 2026, v78; Luke): Thayer's definition at the top of the entry when there is one (the row Forms and origin labels Meaning: ἔλεος "mercy", ζωή "life", ἀποκάλυψις "an uncovering"; not an origin note starting "properly"), else meaning 1, going past a heading like "As respects speech" (λόγος) to the first definition under it. `LexieMeaning.thayerMeaning` works it out from the text each time, so saved words follow parser fixes; the `meaning` stored with a word is only a copy. My note and ☆ Picked still win. The Now line in At a glance is large and bold (1.4rem, 1.2rem on phones), so it's easy to spot.
- **Verses by meaning** (20 Dec 2026, v60; Luke's idea): "Verses in this entry" has two columns on a PC: **By book** (BLB's list as pasted; chips wrap inside the column) and **By meaning** (`renderByMeaning` in `render.js`, `data-ui`): a "Forms and origin" group for verses in the head, then one group per top-level meaning with its number and At a glance summary (`glanceText`) linking to it (`a.bm-go`, handled like At a glance links; Forms and origin jumps to `#sec-forms`), and a small sub-heading per sub-meaning that cites verses. **Bible verses only** (refs with a BLB key), no repeats, listed like By book (v61, Luke): each book's name, then its chapter:verse chips, in the Bible's order (`LexieTokens.bookOrder`); sub-meaning headings lightly underlined. Each meaning and sub-meaning is a fold (v62, Luke: `details.bm-group` / `details.bm-subgroup`, open to start; the heading row is the summary with ▾/▸ drawn by CSS, the name inside still jumps), with a space after each list of verses. Phones (< 900 px): a **By book | By meaning** switch (`.index-switch`, `data-show` on the card). The wrappers are plain elements, not `ui()`, because they hold the pasted list the fidelity check reads.
- **The word in the top bar** (20 Dec 2026, v64; Luke): once an entry's headword scrolls under the pinned bar (`topCheck` in `app.js`), the middle of the bar shows the word, its transliteration and its Strong's number (a link to BLB, so it opens in the side window on a PC), plus `#barMenu`, a copy of the Saved words menu. It changes only when you open another word (no meanings). Logo top left and ⚙ top right always; "Greek lexicon companion" hides while it shows. Phones (< 600 px): just the icon, the word, a narrow ▾ menu and ⚙; tap (or hover) the word for a small card with the transliteration and Strong's number (`.bar-word.peek`). In By meaning, each meaning's heading row has a light tint (`--accent-faint`).
- **Apocrypha references** (Sirach, Wisdom, Maccabees …: no BLB page, so no link or card) are plain, muted text (`.ref-plain`) instead of chips (Luke, 20 Dec 2026).
- **Small changes done** (17 Dec 2026, v34):
  - **Version:** read by `app.js` from its own `?v=`, and shown in Settings (with a "What's new" link) and in About.
  - **What's new:** the `CHANGES` list at the top of `js/app.js`, shown in About. **Add a line there with every version.**
  - **↑ Top:** a button in an entry, shown once you've scrolled 600px down.
  - **Copy all:** above the Original view. It needs a real click, because a script's click is refused by the clipboard.
  - **Status:** a small green tick on the headword row, right after the Strong's badge (Luke, v36), instead of "✓ Every word of the paste is shown". Hover explains it; a tap opens "Every word of the paste is shown · Saved dd/mm/yy on this device" on the line underneath. A problem still shows the full ⚠ sentence above the entry.
  - Step 15's update notice was built on 18 Dec 2026 (v38, see below).
- **Step 13d done** (17 Dec 2026): punctuation and row fixes (the 18 rules are listed in `PLAN.md`):
  - hidden: a row-end `.` after a chip, fold or ⓘ; a `,` or `;` alone between two pills; a `;` between `)` and a chip; a leading `,` in a forms-table note;
  - a `.` right after a verse, with more text after it, starts a new row;
  - "Rec." keeps its dot inside the ⓘ, and edition letters after "ibid." are an ⓘ too;
  - brackets stay around another numbering of the same verse ("Psalm 39:10 (Psalms 40:10)");
  - a bracket of verses then grammar citations: the verses are chips and the citations fold;
  - a whole-row bracket that ends with "Compare: …" is split into two rows, with the outer brackets hidden;
  - a bracketed aside right after a meaning's title goes on the band as its fold pill (the pill opens the aside, not the meaning's fold);
  - a meaning's own text before its sub-meanings, with no verses, is a plain lead-in line (`.sense-lead`);
  - "…, etc.;" after verses joins the row before;
  - forms-table transliterations keep the phrase's own spacing;
  - more authors count as outside the NT: Polyaen., Dio Cassius, Lob., "Greek authors", "later Greek".
- **Step 13e done** (17 Dec 2026):
  - **At a glance quick read:** when a meaning's title is only a grammar label ("In the active", "Passive", "as deponent middle"), the start of its first use follows in grey with a "first use" tag. The logic is `LexieMeaning.isLabel` / `quickRead` / `labelHint` in `js/meaning.js`. A ✎ note replaces it, and ☆ Use on such a line picks "title · quick read".
  - Luke dropped option B (the overall meaning on top), because the "Now: … · Thayer" line already gives it. Preview: `design/glance.html` (it runs the real parser on `samples/`, so it only works locally).
  - **Deponent card:** a grammar pill matching "deponent middle", "deponent passive", "deponent" and "dep.". It has plain English as three short paragraphs (`plain` can be a list), a side-by-side table (`compare`: τελέω / τελεῖται / εὐαγγελίζομαι), Luke 9:6, a `more` line (middle vs passive deponents, Smyth), and 4 sources.
  - **Open idea:** word cards for a deponent's middle forms show STEP's general middle example ("taught by themselves"), which misleads. Fixing it needs a checked list of deponent verbs.
- **Step 13f done** (17 Dec 2026, v37):
  - **Transliteration:** At a glance's heading reads "At a glance · teleō"; the Now line reads "Now τελέω teleō · …"; a word card says "your meaning for τελέω (teleō)".
  - **BLB on word cards:** NT words get "Blue Letter Bible ↗" to their dictionary form's BLB lexicon page (`LexieRender.blbLexiconUrl`).
  - **Notes from At a glance:** a ✎ on each line of a saved word opens the same note editor (`noteEditor`) under that line. A save updates the band, At a glance and the short meaning (`noteViews` / `refreshNote`).
- **Step 14a done** (18 Dec 2026, v40): **tags, Home and the Library.** Preview: `design/library.html` (Luke's changes: ‹ › side arrows instead of a scrollbar on tag rows; "Galatians study" is an example in the new-tag box, not a starter tag).
  - **Tags:** pills under the headword with × and **+ Tag**. The box suggests your recent tags, then 26 starter topics (`LexieLibrary.STARTER`), and its placeholder cycles through examples (`EXAMPLES`). Up to 20 tags of 30 characters per word, no repeats ignoring case; a tag you have keeps its spelling. Recent tags are kept in localStorage `lexie_entries_v1_tags`.
  - **⚑ Reads wrongly** beside the tick; listed by the Library's ⚑ filter.
  - **Home:** sort menu (Recently opened, Recently saved, Greek A–Z, Strong's number; remembered as `LexiePrefs` `sort`), Library button, tag chips in a sliding row with ‹ › arrows (tap, or rest the mouse to glide), the first 8 words, then "All N words in the Library →". Each word shows a tick (tap for "Saved dd/mm/yy") instead of the date, and its tags.
  - **Library** (`#library`, Back works): search, sort, saved date (this month, before, a range), Has my notes, ⚑; tags down the side on PCs, a sliding row on phones; each line has the tags with + Tag, saved and opened dates, notes count, ⚑ and × (a warning on the line, "Keep it" focused). Manage tags: rename (into an existing tag merges) and delete. Opened from Home, the Saved words menu ("Library…") and Settings.
  - **Stored per word:** `tags`, `flag`, `openedAt`, `whole` (the last fidelity check passed). Opening a word sets `openedAt`/`whole` without changing `updatedAt`. Export/Import carry them, checked; older exports import with no tags.
- **Step 19 done** (19 Dec 2026, v54):
  - **Lettered meanings:** a list of meanings may start at a. or α. as well as A., I. or 1. (κηρύσσω G2784 had none shown before).
  - **Forms and origin:** consecutive "to …" definitions and a remark after them stay under one bold Meaning group (`contMeaning`); rows without a Greek form (`no-greek`) start their text right after the label.
  - **Footer:** one quiet line, "Source and copyright · About Lexie, credits and notices" (`.foot-line`), each opening a `dialog.sheet` (`#sourceDlg` holding the entry's Source section in `#footSource`, `#aboutDlg` holding the About text and What's new). The old `.foot` grid and `<details id="about">` are gone.
  - **Sections bookmark** (PC, ≥ 900 px): `#sectionsBtn` above ↑ Top in `.float-tools`, menu `#sectionsMenu` built from the entry's `.sec-head` names and each top-level meaning; `jumpTo` opens folded parts first.
  - Test entries in `samples/` now: G5055, G2097, G3551, G5432, G2784, G5273, G5485, G602.
- **Step 18 done** (19 Dec 2026, v50): **textured themes, one heading style for every section, and the quick panel.** Previews: `design/textures.html`, `design/settings.html`.
  - **Themes** (`LexiePrefs` `theme`): Automatic (Paper by day, Lamplight in dark mode), Paper, Parchment, Scroll, Leather binding, Green leather, Book cloth (`linen`), Clean, Modern, Lamplight, High contrast. Old choices move once (prefs `v: 2`): the old light `parchment` → `paper`, `codex` → `parchment` (keeps Codex's ink and wax-seal verse pills).
  - **Textures:** one SVG picture per theme (`--tex` in `index.html`, made from SVG noise; no image files), on the fixed `body::before` layer, `100lvh` tall so a phone's address bar doesn't make it redraw, at cover size, never repeated. `<html data-texture="on|off">` (prefs `texture`; Lamplight and High contrast never have one). Cards slightly see-through (`--card-bg`); solid when the texture is off.
  - **Section headings:** every section (At a glance, Forms and origin, Meanings, Verses, Source, Other notes) has the same `.sec-head` > `.sec-name` (+ `.forms-count`, `.sec-chev` Show ▸ / Hide ▾). `<html data-head>` = ledger | fleuron | ribbon and `data-variant` (rubric, plain, notch, pill) set by prefs from `heads` (Matched = each theme's own: Paper/Scroll/Clean/Lamplight/High contrast Ledger, Parchment and both leathers Fleuron, Book cloth and Modern Ribbon). Fleuron ornament from `--orn` (❦ for the leathers). Green leather's headings are gold leaf (`--gold-leaf`, text clipped to a gradient).
  - **The ⚙ quick panel** replaces the old Settings dialog and the ◐ theme menu (◐ is gone). It's still `<dialog id="settings">`: a panel under ⚙ on a PC, a bottom sheet on phones. Top: 11 theme swatches; four equal tiles (Background switch with what's behind the page, Text size A− A+, Say Greek ‹ › , Bible NET | KJV); rows to **Reading and text** (Font with a sample line, Section headings with a live sample heading, Forms table on phones), **Library & backup** (Library, Export, Import), **Link devices**, **About Lexie** (version, What's new, Install, Credits). `openSettings(view)` opens a page directly (links from other devices open Link devices).
- **Step 17 done** (19 Dec 2026, v47): **clearer Forms and origin**, from `ENTRY-REPORT.md` (a report of every part an entry shows, with tallies for Luke's 4 exported words).
  - Rows are named by what they say: **Septuagint**, **Vulgate**, **Old Testament**, **New Testament**, **In use** (any "from … down", "in secular authors …"); rows that carry on the one above have no label and a faint joining line (`cont`); anything else stays **Note**. A group heading shows once.
  - A lone "and" (or, also, but) joins the row before (νόμος); a sentence starting "In the N. T." / "In the O. T." after a full stop starts a row; a bracket with Greek right after the dictionary form becomes **Comes from**, and the rest its own row (leading comma hidden).
  - Word cards for dictionary forms (τελέω, ἀποτελέω) say "Dictionary form" and show the meaning, Strong's number and BLB link (`LexieForms.dictionary`, from `data/lemmas.json`); principal parts not in the NT still say "Not a New Testament form".
  - Grammar cards for **imperfect** and **infinitive** (no longer underlined only). Still underlined only: pluperfect, active, imperative, optative, indicative.
  - `samples/G3551.txt` (νόμος, the longest entry so far) and `samples/G5432.txt` (φρουρέω) added as test entries from Luke's export.
- **Step 16 done** (19 Dec 2026, v44): **Link devices.**
  - **⚙ Settings → Link devices:** "Link this device…" makes a private code and shows a QR code, the link (Copy, Share…) and the code to type (`ABCD EFGH …`). The other device scans, opens the link (it asks first) or types the code. Linked: "✓ Linked · N words in sync", Link another device…, Unlink this device, and Stop syncing everywhere (only on the device that started it; deletes the cloud copy, every device keeps its words).
  - **Synced:** words, notes, tags, ⚑ and the chosen short meaning; newer wins, removals are remembered (`lexie_entries_v1_gone`) so they aren't brought back. **Not synced:** Settings, recent tags, opened dates, the tick.
  - **Firebase:** project `bridging-terms`, same web settings as Bridging Terms, SDK 13.4.0 from gstatic, loaded only once a device is linked. Lexie uses its own app name (`'lexie'`), so it has its own anonymous account; data only under `lexieSync/{code}` and `lexieSync/{code}/entries/{id}`. This device's link: localStorage `lexie_sync_v1`.
  - **Security rules:** the `lexieSync` block at the end of `bridging-terms/firestore.rules`, the one rules file for the project. After any change, Luke pastes the whole file into Firebase console → Firestore → Rules → Publish. Published by Luke on 19 Dec 2026. The API key allows `localhost:8766` and `localhost:8767` for testing (added by Luke the same day). The key is also limited to three APIs (Cloud Firestore, Identity Toolkit, Token Service; Luke, 19 Dec 2026, both apps checked afterwards): a new Firebase service would need adding there. The GitHub secret-scanning alert for the key is a false positive (Firebase web keys are public by design); Luke closed it.
  - **Checked 19 Dec 2026** with two "devices" (ports 8766 and 8767): link by code and by link, words, tags, ⚑, a note and a removal both ways, a removed word saved again comes back, reload stays linked, Stop everywhere unlinks the other device, both keep their words; the rules refused listing codes, guessed codes, bad fields, a missing link, changing the link record, and deletes by the other device. Luke scanned the QR code from the PC with his phone on 20 Dec 2026: it works.
  - **QR codes:** `js/qrcode.js` (qrcode-generator 2.0.4 by Kazuhiko Arase, MIT, copied unchanged; licence in `js/qrcode-LICENSE.txt`), drawn as an SVG by `app.js`.
- **Step 15 done** (18 Dec 2026, v38): **update notice.**
  - When a newer Lexie arrives while it's open, a strip under the pinned bar reads "Lexie was updated." with Reload and ✕. It never reloads by itself, and Reload asks first if a note or the paste box has unsaved typing.
  - The page asks the offline helper its version (`postMessage('version')`; `sw.js` answers from `CACHE`), so **`CACHE` must keep matching `?v=`**. Only a helper newer than the page shows the notice.
  - The app checks for updates when it comes back on screen (at most every 10 minutes).
  - **One reload is enough now:** GitHub Pages sends the page with `max-age=600`, so `sw.js` fetches it with `cache: 'no-cache'`. Installed copies still on v37 need one more reload to pick up v38's helper; after that, the notice handles it.
- **Design review (16 Dec 2026, while Luke was away):** `DESIGN-REVIEW.md` (UX and visual suggestions, ranked A/B/C, plus a theme system) and `design/themes.html` (5 theme options as mock previews: Parchment, Lamplight, Codex, Clear, High contrast). Nothing in the app was changed for it. Go through it with Luke in the walk-through.
- STEPBible data (TAGNT, TEGMC) was downloaded with Luke's OK on 15 Dec 2026 into `tools/stepbible-src/` (gitignored). Only the lists built from it (`data/*.json`) are committed, never the files themselves (their header asks that). Rebuild: `python -I tools/build_forms.py` from the repo root. Credit: STEPBible.org, based on work at Tyndale House Cambridge, CC BY 4.0, link STEPBible.github.io/STEPBible-Data.
- `samples/G5055.txt` (τελέω) is the test entry. Tests: open `/tests.html` on the local server (169 pass as of 22 Dec 2026).

## Rule sources: what is checked and what is still open
- **Checked:** Thayer's edition sigla (L, T, Tr, WH, R/Rec, G/Grsb, KC) from the "Explanations and Abbreviations" in the 1889 lexicon (archive.org OCR). Modern Greek letter values from Wikipedia "Romanization of Greek" (Modern Greek IPA column). SBL transliteration η = ē, ω = ō, υ = u or y, and that iota subscript isn't transliterated. BLB verse URLs `https://www.blueletterbible.org/kjv/<key>/<ch>/<v>/` (opened for jhn, phl and jde; eph, 3jo and rev seen in BLB's own links).
- **Still to check (the site is live now):** the rest of the SBL Greek table (h for rough breathing, ng for γγ/γκ, ch, ph, rh). The SBL PDFs couldn't be read by tools; Luke could look at §5.3 of the SBL Handbook. The **Erasmian** sound table (η = ay, υ = ü, ζ = dz, ευ = yoo): no source read yet. The other BLB book keys in `js/tokens.js`.
- Pronunciations show "auto" in the card, as in bridging-terms.
- **Verse cards (checked 15 Dec 2026):** NET terms from netbible.com/copyright: non-commercial quoting allowed; for internet apps "(NET)" must be linked to netbible.org, with the copyright notice. labs.bible.org's API page (pasted by Luke on 15 Dec 2026, since it's behind a bot check): requests are `https://labs.bible.org/api/?passage=…&type=json&formatting=plain` (what `js/verses.js` sends), and "Use of the NET Bible API must comply with the NET Bible Copyright", which the card follows with "(NET)" linked to netbible.org plus the notice. bible-api.com (KJV) works from the browser; its usage limits aren't checked. STEP links: `https://www.stepbible.org/?q=version=NET2full@reference=2Cor.12.9` (opened and confirmed; `version=X|reference=Y` without `&options=` showed Genesis 1).
- **Deponent (checked 17 Dec 2026):** Smyth §356 a–c, read in the browser pane on Perseus (CCEL and Perseus refuse the fetch tool with 403, but the pane loads them); Luke 9:6 and 2 Corinthians 12:9 (SBLGNT and KJV, BibleGateway); εὐαγγελιζόμενοι = V-PMP-NPM in STEP's TAGNT. UGG's voice pages don't mention deponents. The origin of the word "deponent" wasn't checked, so the card doesn't mention it.
- **Glossary sources (checked 15 Dec 2026):** UGG pages (tense aorist/perfect/present/future, voice passive/middle, mood participle/subjunctive, person, number, paradigms tables 6–7), Smyth §542, Thayer's Explanations and Abbreviations and List of Books (archive.org OCR). Example verses Matt 7:28, 11:1; John 1:12, 19:30; Luke 18:31; Rom 13:6; 2 Cor 12:9; Rev 15:8 checked against the SBLGNT on BibleGateway. Thayer doesn't list "from Homer down" or "1 aor."/"1 fut."; those cards say so or rely on UGG/Smyth. Merriam-Webster refused automated reading.

## Files
| File | Role |
|---|---|
| `index.html` | App shell and all CSS |
| `js/parse.js` | `LexieParse`: paste → ordered sections (`other`, `strongs`, `head`, `senses` tree, `footer`, `index`). `rebuild(entry)` must equal the paste. |
| `js/greek.js` | `LexieGreek`: transliteration (SBL style), syllables, and Erasmian/modern easy-read respelling, all by rules |
| `js/glossary.js` | `LexieGlossary`: grammar words and abbreviations with cards and sources; `find(text)` with longest-match and the grammar-context rule |
| `js/forms.js` | `LexieForms.lookup(word)`: loads `data/forms.json` + `data/morph.json` on first use; exact key, then an accent-free fallback (`loose`) |
| `js/prefs.js` | `LexiePrefs`: Settings choices (theme, texture, heads, font, size, pronunciation, forms on phones, sort), applied to `<html>` (data-theme, tone, texture, head, variant, font, size) before the page draws; `migrate` moves old theme names once; `create(storage)` for tests |
| `js/meaning.js` | `LexieMeaning.effective(record)`: the short meaning to show (picked › note › Thayer › STEP) and its source |
| `data/lemmas.json` | Strong's → [dictionary form, short gloss], built from TAGNT by `tools/build_forms.py` |
| `js/verses.js` | `LexieVerses`: NET (labs.bible.org) / KJV (bible-api.com) verse text with a device cache, STEP links (OSIS book names), preferred Bible in localStorage `lexie_bible` |
| `data/forms.json`, `data/morph.json` | Built from STEPBible data by `tools/build_forms.py`; don't hand-edit. forms: word → [[grammar code, Strong's], …]; morph: code → [phrase, description, example] |
| `js/tokens.js` | `LexieTokens`: text → spans (`greek`, `ref`, `sigla`, `term`, `text`). Book list with BLB keys, edition names, `verseUrl()` |
| `js/layout.js` | `LexieLayout.splitRows()`: rows at `;` outside brackets (bare refs join the row before), folds classical and grammar-only bracket groups |
| `js/pop.js` | `LexiePop`: the shared hover/tap card (bottom sheet on phones); kinds registered in render.js |
| `js/render.js` | `LexieRender`: entry → Clean view. Pasted text only via `textContent`; Lexie's own labels carry `data-ui`, and `checkFidelity()` compares everything else with the paste. Folded and hidden text stays in place in the page, so the check still sees it. |
| `js/store.js` | `LexieStore`: saved entries (save/list/get/remove/exportJSON/importJSON), tags (setTags/addTag/removeTag/tagCounts/recentTags/renameTag/deleteTag), setFlag, markOpened; `LexieStore.create(storage)` for tests |
| `js/sync.js` | `LexieSync`: sync codes (newCode, cleanCode, showCode, linkFor, codeFromHash) and merge rules (decide, toDoc, fromDoc, toPush); plain functions, tested |
| `js/cloud.js` | `LexieCloud`: Link devices through Firebase (init, create, join, unlink, stopEverywhere, onStatus); Lexie's own app name and anonymous account |
| `js/qrcode.js` | QR code library (MIT, unchanged; `js/qrcode-LICENSE.txt`) |
| `ENTRY-REPORT.md` | What each part of an entry shows, with tallies for Luke's saved words (19 Dec 2026); rerun the counting when asked |
| `js/library.js` | `LexieLibrary`: sortWords, filterWords, tag suggestions (`suggest`, `spelling`), STARTER topics and EXAMPLES, `backupDue`, `daysAgo`, `setFileName`; plain functions used by Home, the Library page and the tests |
| `js/blb.js` | `LexieBlb`: BLB lexicon-entry links in a side window on a PC (`open`, `windowFeatures`, `canWindow`, `entryUrl`, `isLexiconUrl`), and `checkStrongs` for the Add sheet; one delegated click handler |
| `js/english.js`, `data/english.json` | `LexieEnglish.get(strongs)` / `peek`: the most used English word for a Greek word, with counts; data built by `tools/build_english.py`, don't hand-edit |
| `js/family.js` | `LexieFamily`: related words from an entry's Comes from and Compare (`named`), matched to STEP's dictionary forms (`resolve`), with saved ones and the other direction (`forEntry`), and per-word counts for the Library (`counts`) |
| `js/app.js` | Start screen (welcome, Continue, saved words, add new), Open file / drag-and-drop, Export, word menu, Back button history, view switch, fidelity status line, "Load sample" button (only on localhost) |
| `icons/favicon.svg` | Tab icon: round parchment badge, red serif λ drawn as shapes |
| `icons/*.png`, `tools/make_icons.py` | App icons (192, 512, maskable 512, Apple 180) drawn to match the SVG: `python -I tools/make_icons.py` |
| `manifest.webmanifest` | Installable-app description (name, colours, icons) |
| `sw.js` | Offline helper: the page network-first, versioned files and `data/` cache-first, other sites untouched; precaches what index.html links to; tests.html and samples/ are left alone |
| `tests.html` | Browser tests: own fixtures (committed) plus the G5055 sample when it's present |

## Things learned from real pastes
- BLB writes Greek accents with **oxia** characters (e.g. U+1F73 έ), and most other sources use **tonos** (U+03AD έ). They look the same. Keep display text as pasted, and compare with `LexieParse.matchKey()` (NFC).
- A `<textarea>` turns CRLF into LF, so a paste never has `\r`. Files read with `fetch` keep their CRLF.
- BLB's footer says the text is Biblesoft's licensed electronic edition of Thayer, which is another reason BLB text is never committed.
- Sense markers only count at the start of a line and in sequence (1, 2, 3…; a/α, b/β…), so "i. e." at the start of a line isn't read as a sense.
- Scripts load with `?v=N` (now 78; `js/prefs.js` is in the `<head>` with the same `?v=`). **Bump `CACHE` in `sw.js` to match** (`lexie-v78`), so installed copies drop old files. The HTML pages can be cached too; add `?fresh=N` to the page address when testing. Bump N on every tag in `index.html` and `tests.html` whenever `js/` changes. The browser does cache them, even on the local server.
- Thayer's head lists principal parts that may never occur in the NT (e.g. ἐτέλεσα), so those word cards honestly say "Not a New Testament form".
- The pop-up's outside-click check uses `composedPath()`, because buttons inside a card (NET/KJV) redraw themselves before the click reaches the document.
- Sense ids contain Greek letters (`sense-2-α`); link hashes come back URL-encoded, so decode them before `getElementById`.
- Grammar words need to see the Greek after them, so `renderSpans(text, after)` / `tokenize(text, after)` take the following text as look-ahead (used by forms-table labels).
- Thayer's head lists active forms, then "passive, …" and the passive forms; the forms table groups them that way.
- **Never use `background-attachment: fixed`** for page textures: it makes the browser repaint the whole page on every scroll step (Codex was 65 ms a frame). Put a fixed texture on its own `position: fixed` layer instead. Measure scrolling with a requestAnimationFrame loop that scrolls 25px a frame (median 16.7 ms = smooth).
- Card tests that open the pop-up must wait for the page to load (`pageReady()` in tests.html), since the card joins the page on DOMContentLoaded.
- BLB lexicon page: `https://www.blueletterbible.org/lexicon/g5055/kjv/tr/0-1/` (opened and confirmed). BLB uses no leading zeros (g976 opened as G976 βίβλος on 17 Dec 2026, and BLB's own links use g975/g977). STEP writes G0976 and adds letters (G2424G), so both are stripped.
- Rendered sections carry `data-sec` (their place in the paste), so they can be shown in another order (Source last) while `checkFidelity()` still reads them in paste order.
- Pop-up cards place themselves within `documentElement.clientWidth` (not `innerWidth`), so they never slide under the scrollbar.
- Offline was tested by stopping the local server and reloading: the saved word opened and word forms loaded from the offline copy.
- The Claude app's browser pane can't register service workers on external sites (bridging-terms fails the same way, "An unknown error occurred when fetching the script"), so the live install/offline check has to be done in a real browser (Chrome/Edge/phone). On localhost it registers fine.
- The lemma is the first Greek word of the head, whatever follows it: G2097 starts `εὐαγγελίζω: 1 aorist …` (a colon), which showed as "Untitled entry" until 16 Dec. Saved entries without a lemma get one worked out again when listed.
- Scripts and `CACHE` in `sw.js` are now v78 (a test checks that they match); data files forms/morph v2, lemmas v1, english v1. The Lexie logo/name in the top bar is a home link, lined up with the page content.
- **Sense levels** (since 16 Dec, from G2097): A. B. › I. II. (Roman) › 1. 2. › a. b. › α. β. › aa. bb. A marker nests under the nearest open higher level and must continue its siblings' sequence; a new top-level sequence can't start after other top-level meanings (so "A. V. …" at a line start stays text). Senses can start with A., I., 1., a. or α. (a./α. since 19 Dec, for κηρύσσω G2784, whose meanings are only lettered).
- **Short meaning**: a plain "to …" definition in the head (`entry.definition`, e.g. G2097 "to bring good news, to announce glad tidings") wins over the first meaning's gloss; the forms table labels that row **Meaning**. "word: first form" in the head is split into two forms rows.
- `samples/G2097.txt` (εὐαγγελίζω) is the second test entry.
- Unbalanced brackets in a paste make the rest of that sense one row. No text is lost; it's just less split.
- **Never reuse a version number after it has run in the browser:** the offline helper keeps `?v=N` files cache-first, so a file changed under the same N stays old (18 Dec 2026, v39 → v40). The helper also leaves `sw.js` itself alone, or a test reading it gets an old copy.
- A sideways-scrolling row inside a CSS grid needs the column as `minmax(0, 1fr)`, or the row widens the whole page on phones.
- Test the app in the browser pane without losing Luke's local saved words: copy the `lexie_` keys to a backup key first, and put them back afterwards.
- **Two devices on one PC:** `localhost:8766` and `localhost:8767` are separate sites with separate saved words and separate Firebase accounts. Use `localhost`, not `127.0.0.1`: Firebase sign-in only allows authorised domains, and localhost is one by default.
- The browser pane dismisses `confirm()` questions by itself (as if Cancel was pressed). To test a flow behind one, set `window.confirm = () => true` first, then trigger it from the page (e.g. set `location.hash`).
- The offline helper leaves `sw.js` and script fetches of `index.html` alone (the tests read both); only page loads go through its network-first page handling.
- **Measure scrolling only with the Claude window visible** (`tabs_context` says "displayed", and the window not minimised or covered): otherwise the browser caps the page at 30 frames a second and every theme reads 33 ms.
- CSS custom properties pass down to child elements: a test that checks a theme's `--tex` on an element inside a page must give the page itself a theme without one.
- Firebase shows this device's own writes at once, even ones the server then refuses (a refused delete looks like the document is gone for a moment). Don't act on a single snapshot for anything drastic.

## Change log
- 22 Dec 2026: v78: the short meaning uses the definition at the top of the entry; a larger Now line. (v76 and v77 were only ever local.)
- 22 Dec 2026: v75: parsing fixes from a review of Luke's 19 words (ἔλεος, δόξα, λόγος, λέγω, δύναμις, ἀγαλλίασις, εὐλογητός …). (v73 and v74 were only ever local.)
- 22 Dec 2026: v72: noun heads read properly (Comes from with "from", case forms, Article, Hebrew, Meaning), titles stop before a verse, quick reads for usage titles. (v70 and v71 were only ever local.)
- 22 Dec 2026: v69: Ctrl+V works anywhere on the Add sheet and start screen; the Paste button explains a blocked clipboard. (v68 was only ever local.)
- 22 Dec 2026: v67: the word first in At a glance (Greek and its most used English word, large), a count icon, tags below; ⌂ Start gone from entries. (v65 and v66 were only ever local.)
- 22 Dec 2026: v65: Fleuron section headings stay on one line and centred on phones.
- 20 Dec 2026: v64: the word you're reading in the top bar (word, transliteration, Strong's → BLB, word menu), tap for details on phones; light tint on By meaning's rows. (v63 was only ever local.)
- 20 Dec 2026: v62: By meaning groups fold, with a space after each list of verses.
- 20 Dec 2026: v61: By meaning lists verses by book in the Bible's order, like By book; sub-meaning headings underlined.
- 20 Dec 2026: v60: verses By book and By meaning (two columns on a PC, a switch on phones); Apocrypha references as plain text. (v59 was only ever local.)
- 20 Dec 2026: v58: Related words inside At a glance, under the “Now” line.
- 20 Dec 2026: v57: Related words moved under At a glance.
- 19 Dec 2026: v56 (step 21): BLB entry links in a side window on a PC, + Add with an Add sheet and a check, Paste buttons.
- 19 Dec 2026: v55 (step 14b): Related words under the headword, export a tag as a study set, a backup reminder on unlinked devices.
- 19 Dec 2026: v54 (step 19): lettered meanings (κηρύσσω), tidier Forms and origin, the page's last line with Source and About sheets, a Sections bookmark on PC.
- 19 Dec 2026: v50 (step 18): textured themes (Paper, Parchment, Scroll, Leather binding, Green leather, Book cloth, Clean, Modern), matched section headings with a choice of Ledger, Fleuron or Ribbon, a Background switch, and the ⚙ quick panel in place of Settings and ◐.
- 19 Dec 2026: v47 (step 17): Forms and origin rows named Septuagint, Vulgate, Old/New Testament, In use; no lone "and" rows; dictionary-form word cards; imperfect and infinitive cards. `ENTRY-REPORT.md` added.
- 19 Dec 2026: v44 (step 16): Link devices: sync saved words, notes, tags and ⚑ through Firebase (bridging-terms project, Lexie kept separate), with a QR code.
- 18 Dec 2026: v40 (step 14a): tags with suggested topics, ⚑ reads wrongly, Home sort and tag chips, the Library page.
- 18 Dec 2026: v38 (step 15): update notice ("Lexie was updated · Reload"); one reload is enough after an update.
- 17 Dec 2026: v37 (step 13f): transliteration with the short meaning and At a glance, BLB links on word cards, notes from At a glance.
- 17 Dec 2026: headword row centred: the word, Strong's badge and tick share one centre line (CSS only, still v36).
- 17 Dec 2026: v36: the green tick moved onto the headword row, after the Strong's number.
- 17 Dec 2026: v34: version and What's new (Settings, About), ↑ Top, Copy all on Original, green status tick.
- 17 Dec 2026: step 13e: At a glance quick read after a grammar-label title; deponent grammar card with a side-by-side table.
- 17 Dec 2026: step 13d: punctuation and row fixes (18 rules from both samples), with 14 new tests.
- 16 Dec 2026: Codex verse references as sealing-wax pills; verse-only chips show their chapter (20:5).
- 16 Dec 2026: PC page width 1000px (was 1040).
- 16 Dec 2026: step 13b: Codex scrolls smoothly (fixed parchment layer, no bar blur, ink filter only on big headings); top-bar icons redrawn in the logo's ink style.
- 16 Dec 2026: build step 13: themes (Parchment, Lamplight, Codex, High contrast) with a ◐ menu, and the ⚙ Settings panel (font, text size, pronunciation, Bible, forms on phones, Export/Import, Install).
- 16 Dec 2026: build step 12: compact word card (Open beside the word, one say line, auto tag), grammar Sources folded, phone sheet with grab handle, swipe and ✕.
- 16 Dec 2026: build step 11: pinned top bar with theme/settings placeholders, Add first on phones, compact About beside Source, dd/mm/yy dates, saved tick, plain headword.
- 16 Dec 2026: build step 10: stray punctuation hidden, calmer Greek words, ✎ on the band, grey "outside NT" pills, forms table with headings and Origin & history, folded on phones.
- 14 Dec 2026: project set up, plan written, glossary pill design with checked sources (Smyth §542, UGG, SBLGNT Matt 7:28).
- 14 Dec 2026: MVP step 1: parser, Clean/Original/Side-by-side views, fidelity check, browser tests.
- 16 Dec 2026: word cards show a short meaning (your chosen one, or STEP's gloss), tappable grammar words with Back, STEP's example; choose each entry's short meaning (Default / My note / ☆ Picked).
- 15 Dec 2026: MVP step 8: installable and offline (manifest, icons, service worker, install button), About/credits pill, Source under the verse list, meaning-start bands, width 1040px.
- 15 Dec 2026: step 7b: start screen (welcome, Continue, saved words with meanings, open file, drag-and-drop), word menu, Back button, wider layout, tab icon.
- 15 Dec 2026: MVP step 7: your own notes per meaning, on the card and in At a glance, saved and exported.
- 15 Dec 2026: MVP step 6: saved words on the device, list with search and remove, Export/Import.
- 15 Dec 2026: GitHub Pages switched on by Luke; live site checked (loads, word data and NET/KJV verses fetch from github.io).
- 15 Dec 2026: MVP step 5: header with facts and BLB lexicon link, At a glance outline, forms table with active/passive groups.
- 15 Dec 2026: pushed steps 1–4 to GitHub (Luke's OK).
- 15 Dec 2026: MVP step 4: word forms from STEPBible on word cards; verse cards (NET default, KJV toggle, STEP and BLB links).
- 15 Dec 2026: MVP step 3: grammar and abbreviation pills with plain-English cards, examples and sources.
- 14 Dec 2026: MVP step 2: reading layout (rows, folds), verse chips, edition notes, Greek word pills with transliteration and two pronunciations, visual refresh.
