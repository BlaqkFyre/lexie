# CLAUDE.md: Lexie

Read this first in any new chat about this project. If anything here disagrees with what Luke says in the chat, Luke wins. Then update this file.

## What it is
Lexie makes old Greek lexicon entries (Thayer's, as read on Blue Letter Bible) easier to understand. Luke pastes an entry and Lexie shows it as clean sections, with grammar shorthand as hover/tap pills and text-critical sigla hidden behind footnotes. The plan, data model and MVP steps are in `PLAN.md`.

- Local copy: `C:\Users\Ruth\Documents\GitHub\lexie` (Luke uses GitHub Desktop)
- Repo and live site: not published yet (planned: GitHub Pages from `main`)
- Plain HTML, CSS and JS with no build step. Node isn't installed. Local server: `python -m http.server 8766 --bind 127.0.0.1` (also in `.claude/launch.json`).

## Rules
- **Fidelity first.** The clean view must never drop or change words from the pasted entry. Anything the parser can't place goes into "Other notes". The Original view must always rebuild the paste exactly.
- **BLB text is never committed or fetched.** BLB doesn't allow scraping. Pasted entries live on the device. Test entries go in `samples/`, which is gitignored.
- **Plan first** for any change across several files, and get Luke's OK before writing code.
- **Verify in the browser pane**, at desktop and phone width, with the console checked. Say how something was checked; never report it as done without that.
- For every change, give Luke a **commit title and a short summary**, then **ask before committing or pushing**. One OK = one push. Never force-push.
- **Remind Luke to Fetch origin and Pull in GitHub Desktop** whenever his PC will be behind.

## Current state (14 Dec 2026)
- First commit made on `main`, not on GitHub yet. Luke publishes it from GitHub Desktop (File → Add local repository → Publish repository).
- `PLAN.md` is written, including the glossary pill card (short meaning, plain English, example, checked source). Before step 1, waiting for Luke's OK on the plan and for real BLB samples in `samples/`.

## Change log
- 14 Dec 2026: project set up, plan written, glossary pill design with checked sources (Smyth §542, UGG, SBLGNT Matt 7:28).
