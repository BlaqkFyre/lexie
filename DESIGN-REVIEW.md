# Lexie: design review (16 Dec 2026)

A review of the live app as a modern UI/app designer would see it. I went through every screen at PC (1280px) and phone (375px) width, in light and dark: the start screen, the reading view (header, At a glance, forms table, meanings) and the word, grammar and verse cards.

**Nothing here is built yet.** Pick what you want and I'll plan it as steps. The theme options can be compared on `design/themes.html` (open it on the local server).

## What already works well

- **Reading comfort:** a serif for the lexicon text and a sans-serif for Lexie's own labels is the right split. The 100-character line cap keeps long rows readable on a PC.
- **One use per row** and the **bands on each meaning's first row** make Thayer's dense paragraphs scannable. This is the app's biggest win.
- **Cards on demand** (hover on a PC, bottom sheet on a phone) keep the explanations out of the way until wanted.
- **Trust signals:** "every word is shown", the Original view, and sources on every card. These are unusual and valuable; keep them, just quieter (see 1).

## The main problem: too many things are shouting

On a typical meaning row, every Greek word has a blue background, every grammar word a purple one, every verse a tan chip, and every fold a pill button. Each is useful alone, but together the row looks like a string of buttons, and the reading text (what you came for) is the quietest thing on the screen. Most suggestions below turn the volume down on the extras so the words come forward, while keeping every feature one tap away.

## Suggestions, ranked

### A. Quick wins (small and low-risk; about one session together)

1. **A quieter status line.** "✓ Every word of the paste is shown. Saved on this device." reads like a developer message. Replace it with a small **✓ Saved** mark by the word. Show the full sentence on hover, and only show a loud warning when something is actually wrong.
2. **Move the "STRONGS G5055:" line** into the Source and copyright pill at the bottom. It repeats the badge in the header. The fidelity check already allows sections to move.
3. **Calmer Greek pills by default.** Use the Greek colour with a faint dotted underline instead of a filled background, and fill only on hover or tap. Grammar pills keep a light tint, and verse chips stay as chips. Rows then read like text with clickable words, not like rows of buttons. (A Settings option could bring back filled pills.)
4. **Tidy punctuation around chips.** Mute stand-alone `;` `(` `)` slightly, and remove the extra gap so "( 2 Timothy 4:7 );" reads "(2 Timothy 4:7);". Nothing is removed; it's only styled.
5. **"✎ Add your own summary" on every meaning is clutter.** Make it a small ✎ icon at the right end of the meaning's band, with a tooltip. Once a note exists, it shows as it does now.
6. **Headword without a box.** The big τελέω in the header looks like a button. Show it as plain large serif type (still tappable, with an underline on hover), with the transliteration and pronunciation on a line beneath, like a dictionary headword.
7. **Safer delete in Saved words.** The always-visible × sits right next to the word, easy to hit on a phone. Move it into a small **⋯** menu (Remove, Export this word), or show it only on hover on a PC.
8. **A richer Continue card.** Add the transliteration, "opened 2 hours ago" and an **Open →** button feel, so it reads as the main action on the screen.
9. **Consistent section headings** on the start screen ("Saved words" and "Add a new entry" use different sizes and alignment, and Export floats beside one of them).
10. **Reading font safety net.** The app's serif list is Palatino Linotype → Book Antiqua → Palatino → Noto Serif → **Georgia** → serif. Georgia can't draw accented Greek (see Themes), so replace it with Cambria / Times New Roman. Windows, Macs, iPhones and Android are already covered before it, so this is just a safeguard.
11. **Empty cells in the forms table** that hold only `;` can be muted, so the eye goes to the Greek forms.

### B. Medium (bigger layout changes; one or two sessions each)

12. **An outline beside the text on a PC.** Use the extra width for a narrow left column with the At a glance outline, which stays in view while you scroll and highlights the meaning you're reading (like a book's table of contents). On a phone it becomes a **Contents** button that opens the outline as a sheet.
13. **A compact top bar while reading.** Once you scroll past the header, a slim bar holds the word, the Contents button, and the Saved words switcher, so you never have to scroll back up.
14. **Meanings first on a phone.** On a phone the forms table fills the first screen. Fold it by default there ("Forms · 7"), or move it below the meanings.
15. **A better word switcher.** Replace the drop-down with a quick search: press `/` on a PC, or tap 🔍 on a phone, and type Greek, a transliteration or a G-number.
16. **Bottom-sheet polish on phones:** a grab handle, swipe down to close, and a slightly taller sheet for long grammar cards. On a PC, give the card a small pointer arrow towards its word.
17. **Toasts for Export, Import and Open file results** (a message that slides in and fades), instead of text that appears under the paste box.
18. **The Settings panel** already planned. It would hold:
    - the **theme** (see below);
    - the **pill style** (calm or filled);
    - **text size** (A− / A+);
    - the **default Bible** (NET or KJV);
    - **which pronunciation to show** first, or both;
    - what the saved list shows as the **short meaning** (Thayer's or your note).

### C. Larger ideas (worth discussing)

19. **Focus mode:** one switch that hides the folds, the footnote markers and all pill styling, leaving clean, readable Thayer text where any word is still tappable.
20. **A built-in example entry** for first-time visitors, so they can see Lexie working before they paste. It needs a public-domain or self-written entry, since BLB's text can't ship. Abbott-Smith (in the parked plan) could supply it.
21. **Print / Save as PDF styling:** a clean printout of an entry with your notes.

### Accessibility checks to fold into the work

- **Contrast:** check the purple-on-lavender grammar pills and the muted grey text in both themes. Aim for 4.5:1 or better.
- **Keyboard:** every pill is a button, so Tab stops on every Greek word, and a long entry has hundreds. Consider one Tab stop per row, with the arrow keys moving between words.
- **Touch targets:** the saved-word × and the fold buttons are under the recommended 44px tap size on phones.

## Themes

### How themes would work

- **Colour and type become named design "tokens"** (CSS variables) by role rather than by thing: surface, raised surface, ink, muted ink, line, brand, rubric (red), band 1 and 2, Greek, grammar, verse chip, focus ring; plus the reading font, UI font, corner radius and spacing scale.
- **Each theme is one block of token values.** The page carries `data-theme="…"`, and the Settings panel saves your choice on the device.
- **"Automatic"** (the default) follows the device's light or dark setting.
- **The phone's status-bar colour** (`theme-color`) changes with the theme.
- **Fonts must have full Greek with accents and breathings** (polytonic). Palatino Linotype, Cambria, Times New Roman, Segoe UI and Verdana do. **Georgia does not**: in the preview it showed τὸν as "το`ν", so it's not used for reading. Phones and Macs have different fonts, so each theme lists several in order, and the order matters.
- **Only fonts already on the device are used**, so themes work offline with no font downloads or licences. If you want the best polytonic Greek everywhere, **Gentium Plus** (SIL Open Font License) could be bundled later, with your OK to download it.

### Five theme options (compare them on `design/themes.html`)

| Theme | Feel | Colours | Type |
|---|---|---|---|
| **Parchment** (today's light, refined) | Warm study desk | Cream paper, brown accent, red λ | Palatino reading, Segoe UI labels |
| **Lamplight** (today's dark, refined) | Reading by a lamp at night | Deep warm charcoal, amber accent, soft blue Greek | Same as Parchment |
| **Codex** | An old manuscript: black ink, red rubrics | Vellum white, black-brown text, rubric red for meaning numbers and headings, no pill fills (underlines only) | Palatino throughout, small caps for labels |
| **Clear** | Modern, clean study tool | White, slate text, indigo accent, light outlined pills | Segoe UI / system font for labels, Cambria for reading |
| **High contrast** | Accessibility | Pure white and black, strong blue links, thick focus rings, underlined pills | Large text by default |

**My recommendation:** keep Parchment and Lamplight as the automatic light/dark pair, and add **Codex** as the "signature" theme, because it fits a lexicon of an ancient text best. Add **High contrast** for accessibility, and **Clear** if you want a plain modern option.

## Suggested order when you're back

1. **Quick wins 1–11**, together with the **theme tokens**, so every later change is themeable from the start.
2. **Settings panel** with theme and pill style.
3. **Outline beside the text, compact top bar, meanings first on phones** (12–14).
4. The rest as you like, alongside the parked "simpler way to add a word".
