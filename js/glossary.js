/* Lexie glossary: grammar words and Thayer's abbreviations, shown as pills.
 *
 * Every explained term has at least one source that was opened and read
 * (checked 15 Dec 2026). Example verses were checked against the SBL Greek
 * New Testament on BibleGateway. English glosses are our own, kept close to the KJV.
 *
 * Fields:
 *   key      – id
 *   kind     – 'grammar' | 'abbrev' | 'book'
 *   match    – strings (or RegExps) as they appear in BLB's Thayer text
 *   context  – 'grammar' = only when used as grammar: followed (after other grammar
 *              words) by a Greek word, e.g. "perfect τετέλεκα" but not "(made perfect)"
 *   short    – the one-line meaning
 *   plain    – in plain English
 *   example  – { greek, english, ref, quote, breakdown, note }
 *   sources  – [{ title, where, url }]
 *   pending  – true: a known grammar word with no checked explanation yet.
 *              It's underlined, not a pill.
 */
(function (global) {
  'use strict';

  const UGG = (where, page) => ({ title: 'unfoldingWord Greek Grammar', where, url: 'https://ugg.readthedocs.io/en/stable/' + page });
  const S = {
    aorist: UGG('Tense aorist', 'tense_aorist.html'),
    paradigms: UGG('Paradigms, tables 6 (future) and 7 (aorist)', 'paradigms.html'),
    perfect: UGG('Tense perfect', 'tense_perfect.html'),
    present: UGG('Tense present', 'tense_present.html'),
    future: UGG('Tense future', 'tense_future.html'),
    passive: UGG('Voice passive', 'voice_passive.html'),
    middle: UGG('Voice middle', 'voice_middle.html'),
    participle: UGG('Mood participle', 'mood_participle.html'),
    subjunctive: UGG('Mood subjunctive', 'mood_subjunctive.html'),
    person: UGG('Person', 'person.html'),
    number: UGG('Number', 'number.html'),
    smyth542: { title: 'H. W. Smyth, Greek Grammar (1920)', where: '§542, the first aorist', url: 'https://ccel.org/s/smyth/grammar/html/smyth_2Vt_uni.htm' },
    smyth356: { title: 'H. W. Smyth, Greek Grammar (1920)', where: '§356 a–c, voices and deponent verbs', url: 'https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.04.0007:smythp=356' },
    gatewayDep: { title: 'SBLGNT (Greek) and KJV (English) on BibleGateway', where: 'Luke 9:6 and 2 Corinthians 12:9', url: 'https://www.biblegateway.com/passage/?search=Luke%209%3A6%3B%202%20Corinthians%2012%3A9&version=SBLGNT;KJV' },
    imperfect: UGG('Tense imperfect', 'tense_imperfect.html'),
    infinitive: UGG('Mood infinitive', 'mood_infinitive.html'),
    gateway2co1132: { title: 'SBLGNT (Greek) and KJV (English) on BibleGateway', where: '2 Corinthians 11:32', url: 'https://www.biblegateway.com/passage/?search=2%20Corinthians%2011%3A32&version=SBLGNT;KJV' },
    step2co1132: { title: 'STEP Bible (TAGNT)', where: 'in 2 Corinthians 11:32, ἐφρούρει = V-IAI-3S (imperfect active indicative) and πιάσαι = V-AAN (aorist active infinitive)', url: 'https://www.stepbible.org/?q=version=NET2full@reference=2Cor.11.32' },
    stepDep: { title: 'STEP Bible (TAGNT)', where: 'εὐαγγελιζόμενοι in Luke 9:6 = V-PMP-NPM, a present middle participle', url: 'https://www.stepbible.org/?q=version=NET2full@reference=Luke.9.6' },
    thayerAbbr: { title: 'Thayer’s Greek-English Lexicon (1889)', where: 'Explanations and Abbreviations', url: 'https://archive.org/details/thayersgreekengl0000thay' },
    thayerBooks: { title: 'Thayer’s Greek-English Lexicon (1889)', where: 'List of Books', url: 'https://archive.org/details/thayersgreekengl0000thay' }
  };
  const ref = (key, book, chapter, verse) => ({ key, book, chapter, verse });

  const TERMS = [
    /* ---------- Tenses ---------- */
    {
      key: '1aorist', kind: 'grammar', match: ['1 aorist', '1 aor.'],
      short: 'first aorist (also called the “weak” or “σ-aorist”)',
      plain: 'A past-tense form made the “regular” way: the verb adds -σα (-sa), much like English adds -ed (walk → walked). The “1” names the pattern, not the person: it does not mean “I”. The other pattern, the 2 aorist, changes the stem instead (like write → wrote). Both mean the same thing: an action seen as one whole event (“he finished”), not an ongoing one (“he was finishing”). In a list of passive forms, Thayer’s “1 aorist” is the passive one, made with -θη- (-thē-): ἐτελέσθην, “I was finished”.',
      example: { greek: 'ἐτέλεσεν', english: 'he finished', ref: ref('mat', 'Matthew', 7, 28),
        quote: 'ὅτε ἐτέλεσεν ὁ Ἰησοῦς τοὺς λόγους τούτους', quoteEnglish: 'when Jesus had finished these sayings',
        breakdown: 'ἐ- (past marker) + τελε (stem) + σεν (the first-aorist σ with the he/she/it ending)',
        note: 'A 1 aorist, yet 3rd person (“he”): the “1” isn’t the person.' },
      sources: [S.aorist, S.smyth542, S.paradigms]
    },
    {
      key: '2aorist', kind: 'grammar', match: ['2 aorist', '2 aor.'],
      short: 'second aorist (also called the “strong” aorist)',
      plain: 'A past-tense form made by changing the verb’s stem instead of adding -σα, like English write → wrote. It means the same as a 1 aorist: an action seen as one whole event. The “2” names the pattern, not the person.',
      example: { greek: 'ἔλαβον', english: 'they received', ref: ref('jhn', 'John', 1, 12),
        quote: 'ὅσοι δὲ ἔλαβον αὐτόν', quoteEnglish: 'but as many as received him',
        breakdown: 'λαμβάνω (I receive) → stem changes to λαβ → ἔ-λαβ-ον',
        note: 'No -σα anywhere: the changed stem shows it’s an aorist.' },
      sources: [S.aorist, S.paradigms]
    },
    {
      key: 'aorist', kind: 'grammar', match: ['aorist', 'aor.'],
      short: 'aorist: an action seen as one simple, whole event',
      plain: 'The aorist looks at an action as a single whole, without saying it was ongoing. In statements it usually points to the past: “he finished”, “they received”. It comes in two patterns (1 aorist and 2 aorist) that mean the same thing.',
      example: { greek: 'ἐτέλεσεν', english: 'he finished', ref: ref('mat', 'Matthew', 7, 28),
        quote: 'ὅτε ἐτέλεσεν ὁ Ἰησοῦς τοὺς λόγους τούτους', quoteEnglish: 'when Jesus had finished these sayings' },
      sources: [S.aorist]
    },
    {
      key: '1future', kind: 'grammar', match: ['1 future', '1 fut.'],
      short: 'first future passive',
      plain: 'A “will be …-ed” form: the future passive built on the aorist passive stem with -θησ- (-thēs-), as in τελεσθήσομαι, “I will be finished”. The “1” names the pattern (with θ), not the person. The 2 future passive has -ησ- without the θ.',
      example: { greek: 'τελεσθήσεται', english: 'it will be accomplished', ref: ref('luk', 'Luke', 18, 31),
        quote: 'καὶ τελεσθήσεται πάντα τὰ γεγραμμένα', quoteEnglish: 'and all things that are written … shall be accomplished',
        breakdown: 'τελε (stem) + σ + θησ (first future passive sign) + εται (it)' },
      sources: [S.paradigms]
    },
    {
      key: '2future', kind: 'grammar', match: ['2 future', '2 fut.'],
      short: 'second future passive',
      plain: 'A “will be …-ed” form built like the 2 aorist passive, with -ησ- and no θ (for example χαρήσομαι). The “2” names the pattern, not the person.',
      sources: [S.paradigms]
    },
    {
      key: 'future', kind: 'grammar', match: ['future', 'fut.'], context: 'grammar',
      short: 'future: something that will happen',
      plain: 'The future tense describes an action that will take place after the moment of speaking: “will finish”, “will be finished”.',
      example: { greek: 'τελεσθήσεται', english: 'it will be accomplished', ref: ref('luk', 'Luke', 18, 31),
        quote: 'καὶ τελεσθήσεται πάντα τὰ γεγραμμένα', quoteEnglish: 'and all things that are written … shall be accomplished' },
      sources: [S.future]
    },
    {
      key: 'perfect', kind: 'grammar', match: ['perfect', 'pf.'], context: 'grammar',
      short: 'perfect: done, and the result still stands',
      plain: 'The perfect tense describes a completed action whose result carries on into the present: not just “it ended”, but “it is finished and stays finished”. English often uses “have …”: “I have finished”.',
      example: { greek: 'Τετέλεσται', english: 'it is finished', ref: ref('jhn', 'John', 19, 30),
        quote: 'εἶπεν· Τετέλεσται', quoteEnglish: 'he said, It is finished',
        note: 'Also τετέλεκα, “I have finished”: τὸν δρόμον τετέλεκα, “I have finished my course” (2 Timothy 4:7).' },
      sources: [S.perfect]
    },
    {
      key: 'present', kind: 'grammar', match: ['present', 'pres.'], context: 'grammar',
      short: 'present: happening now, or ongoing',
      plain: 'The present tense pictures an action as in progress or repeated (“you are paying”, “you pay”), rather than as one finished event.',
      example: { greek: 'τελεῖτε', english: 'you pay', ref: ref('rom', 'Romans', 13, 6),
        quote: 'διὰ τοῦτο γὰρ καὶ φόρους τελεῖτε', quoteEnglish: 'for this cause pay ye tribute also' },
      sources: [S.present]
    },

    /* ---------- Voice, mood, person, number ---------- */
    {
      key: 'passive', kind: 'grammar', match: ['passive'],
      short: 'passive: the subject receives the action',
      plain: 'In the passive the action is done to the subject, not by it: “it is finished” rather than “he finished it”. When Thayer writes “passive” before a verse, the word is used in the passive there.',
      example: { greek: 'Τετέλεσται', english: 'it is finished', ref: ref('jhn', 'John', 19, 30),
        quote: 'εἶπεν· Τετέλεσται', quoteEnglish: 'he said, It is finished' },
      sources: [S.passive]
    },
    {
      key: 'middle', kind: 'grammar', match: ['middle', 'mid.'], context: 'grammar',
      short: 'middle: the subject acts on or for itself',
      plain: 'In the middle voice the subject does the action to itself or for its own benefit, like “he washed himself”. In some tenses middle and passive forms look the same.',
      sources: [S.middle]
    },
    {
      key: 'participle', kind: 'grammar', match: ['participle', 'ptcp.'],
      short: 'participle: a verb used like an adjective (an “-ing” word)',
      plain: 'A participle is a “verbal adjective”, like English eating, going, running. It still carries a verb’s sense of action, but it describes someone or something: “the one commanding”.',
      example: { greek: 'διατάσσων', english: 'commanding', ref: ref('mat', 'Matthew', 11, 1),
        quote: 'ὅτε ἐτέλεσεν ὁ Ἰησοῦς διατάσσων', quoteEnglish: 'when Jesus had made an end of commanding',
        note: 'This is the verse Thayer gives for τελέω “with the participle of a verb”: finished + commanding = made an end of commanding.' },
      sources: [S.participle]
    },
    {
      key: 'subjunctive', kind: 'grammar', match: ['subjunctive', 'subjunc.', 'subj.'],
      short: 'subjunctive: what may or should happen',
      plain: 'The subjunctive speaks of an action as possible or expected rather than as plain fact: “may finish”, “until they were finished”. It doesn’t say anything about time by itself.',
      example: { greek: 'τελεσθῶσιν', english: 'they were finished', ref: ref('rev', 'Revelation', 15, 8),
        quote: 'ἄχρι τελεσθῶσιν αἱ ἑπτὰ πληγαὶ', quoteEnglish: 'till the seven plagues … were fulfilled' },
      sources: [S.subjunctive]
    },
    {
      key: 'person', kind: 'grammar', match: [/[123](?:st|nd|rd)?\s+person\s+(?:singular|plural)/, /[123](?:st|nd|rd)?\s+person/],
      short: m => {
        const n = (m.match(/[123]/) || ['3'])[0];
        const plural = /plural/.test(m), singular = /singular/.test(m);
        const who = { 1: ['I', 'we'], 2: ['you (one person)', 'you (more than one)'], 3: ['he, she or it', 'they'] }[n];
        const ord = { 1: '1st', 2: '2nd', 3: '3rd' }[n];
        if (singular) return `${ord} person singular: “${who[0]}”`;
        if (plural) return `${ord} person plural: “${who[1]}”`;
        return `${ord} person: “${who[0]}” or “${who[1]}”`;
      },
      plain: 'Person says who does the action: 1st person is the speaker (I, we), 2nd is the one spoken to (you), 3rd is anyone else (he, she, it, they). Singular means one, plural means more than one.',
      example: { greek: 'τελεῖται', english: 'it is made perfect', ref: ref('2co', '2 Corinthians', 12, 9),
        quote: 'ἡ γὰρ δύναμις ἐν ἀσθενείᾳ τελεῖται', quoteEnglish: 'for my strength is made perfect in weakness',
        note: '3rd person singular (“it”). Some manuscripts read τελειοῦται here; the SBLGNT notes that the Robinson-Pierpont text has it.' },
      sources: [S.person, S.number]
    },

    /* ---------- Thayer's abbreviations ---------- */
    { key: 'cf', kind: 'abbrev', match: ['cf.'], short: 'compare', plain: 'Thayer’s list: “cf. = compare.” Look at the place or word that follows to compare it with this one.', sources: [S.thayerAbbr] },
    { key: 'ie', kind: 'abbrev', match: ['i. e.', 'i.e.'], short: 'that is', plain: 'Thayer’s list: “i. e. = that is.” What follows explains or restates what came before.', sources: [S.thayerAbbr] },
    { key: 'eg', kind: 'abbrev', match: ['e. g.', 'e.g.'], short: 'for example', plain: 'Thayer’s list: “e. g. = for example.”', sources: [S.thayerAbbr] },
    { key: 'iq', kind: 'abbrev', match: ['i. q.'], short: 'the same as', plain: 'Thayer’s list: “i. q. = the same as, or equivalent to.”', sources: [S.thayerAbbr] },
    { key: 'sc', kind: 'abbrev', match: ['sc.'], short: 'namely', plain: 'Thayer’s list: “sc. namely, to wit.” Thayer uses it to supply a word the Greek leaves unsaid.', sources: [S.thayerAbbr] },
    { key: 'qv', kind: 'abbrev', match: ['q. v.', 'which see'], short: 'look that word up too', plain: 'Thayer’s list: “q. v. = which see.” The word just named has its own entry, worth reading alongside this one.', sources: [S.thayerAbbr] },
    { key: 'av', kind: 'abbrev', match: ['A. V.'], short: 'the Authorized Version (King James Version)', plain: 'Thayer’s list: “A. V. = the current or so-called ‘Authorized Version’” of the English Bible, i.e. the King James Version.', sources: [S.thayerAbbr] },
    { key: 'rv', kind: 'abbrev', match: ['R. V.'], short: 'the Revised Version of 1881', plain: 'Thayer’s list: “R. V. = the Revised New Testament of 1881.” A rendering marked R. V. is found in the Revision only; one marked A. V. can be taken to stand in the Revision too, unless Thayer says otherwise.', sources: [S.thayerAbbr] },
    { key: 'sept', kind: 'abbrev', match: ['Sept.'], short: 'the Septuagint (Greek Old Testament)', plain: 'Thayer’s List of Books: “Sept. = the translation of the Old Testament into Greek known as the Septuagint.” Thayer used Tischendorf’s 6th edition (1880).', sources: [S.thayerBooks] },
    { key: 'winer', kind: 'book', match: ['Winer\'s Grammar', 'Winers Grammar', 'Winer’s Grammar'], short: 'G. B. Winer, Grammar of the Idiom of the New Testament', plain: 'A 19th-century grammar of New Testament Greek that Thayer cites often. Thayer used the 1883 Andover translation of the 7th German edition (edited by Lünemann), citing its page with the German page in brackets.', sources: [S.thayerBooks] },
    { key: 'buttmann', kind: 'book', match: ['Buttmann'], short: 'Alexander Buttmann, Grammar of the New Testament Greek', plain: 'A 19th-century New Testament grammar Thayer cites as “B.”. He used the authorized English translation “with numerous additions and corrections by the author” (Andover, 1873).', sources: [S.thayerBooks] },
    { key: 'homer', kind: 'abbrev', match: ['from Homer down'], short: 'used in Greek from Homer onward', plain: 'The word is found in Greek writing from Homer (the Iliad and the Odyssey) onward: an old, well-established word, not one new to the New Testament. Thayer doesn’t list this phrase; it’s plain English for his “fr. Hom. down”.', sources: [S.thayerAbbr] },

    /* ---------- Known grammar words with no checked explanation yet ---------- */
    {
      key: 'imperfect', kind: 'grammar', match: ['imperfect', 'impf.'],
      short: 'imperfect: was doing, kept doing (in the past)',
      plain: 'The imperfect tells of a past action as going on, not as one finished event: “was guarding”, “kept preaching”. It can mean something repeated, usual, or just beginning (“began to …”). It is only used for statements (the indicative), and its forms usually start with an added ε-, like the aorist’s (ἔλυον, “I was loosing”).',
      example: { greek: 'ἐφρούρει', english: 'was guarding', ref: ref('2co', '2 Corinthians', 11, 32),
        quote: 'ὁ ἐθνάρχης Ἁρέτα τοῦ βασιλέως ἐφρούρει τὴν πόλιν Δαμασκηνῶν', quoteEnglish: 'the governor under Aretas the king kept the city of the damascenes with a garrison',
        note: 'One of the verses Thayer gives for φρουρέω: the guard went on, day after day, while Paul was there.' },
      sources: [S.imperfect, S.gateway2co1132, S.step2co1132]
    },
    { key: 'pluperfect', kind: 'grammar', match: ['pluperfect', 'plpf.'], pending: true },
    { key: 'active', kind: 'grammar', match: ['active', 'act.'], context: 'grammar', pending: true },
    {
      key: 'infinitive', kind: 'grammar', match: ['infinitive', 'inf.'],
      short: 'infinitive: the “to …” form of a verb',
      plain: 'An infinitive is a verb used like a noun, much like English “to seize”, “to eat”. It shows the kind of action (ongoing, or one event) and its voice, but not who does it: no person or number.',
      example: { greek: 'πιάσαι', english: 'to seize, to apprehend', ref: ref('2co', '2 Corinthians', 11, 32),
        quote: 'ἐφρούρει τὴν πόλιν Δαμασκηνῶν πιάσαι με', quoteEnglish: 'kept the city of the damascenes with a garrison, desirous to apprehend me',
        note: 'πιάσαι is an aorist infinitive: “to seize” as one event. (“desirous” in the KJV comes from a word some manuscripts add.)' },
      sources: [S.infinitive, S.gateway2co1132, S.step2co1132]
    },
    { key: 'imperative', kind: 'grammar', match: ['imperative', 'impv.'], pending: true },
    { key: 'optative', kind: 'grammar', match: ['optative', 'opt.'], pending: true },
    { key: 'indicative', kind: 'grammar', match: ['indicative', 'indic.'], pending: true },
    {
      // Checked 17 Dec 2026: Smyth §356 a–c (Perseus); SBLGNT and KJV of Luke 9:6 and 2 Corinthians 12:9 (BibleGateway);
      // εὐαγγελιζόμενοι = V-PMP-NPM (STEP TAGNT). "I finish" and "I proclaim glad tidings" are Thayer's own (τελέω 1, εὐαγγελίζω III).
      key: 'deponent', kind: 'grammar', match: ['deponent middle', 'deponent passive', 'deponent', 'dep.'],
      short: 'deponent: looks middle, means active',
      plain: ['A Greek verb’s ending usually shows whether the subject does the action (active), or the action comes back to it: done to it (passive), or for or to itself (middle).',
        'A deponent verb has middle (or passive) endings but a plain active meaning: the subject simply does it. εὐαγγελίζομαι, “I proclaim glad tidings”, is one: I’m the one announcing, nothing is done to me.',
        'So when Thayer writes “as deponent middle”, read it as an ordinary active verb. Only the form is middle, not the meaning.'],
      example: { greek: 'εὐαγγελιζόμενοι', english: 'preaching the gospel', ref: ref('luk', 'Luke', 9, 6),
        quote: 'διήρχοντο κατὰ τὰς κώμας εὐαγγελιζόμενοι', quoteEnglish: 'went through the towns, preaching the gospel',
        note: 'A present middle participle (STEP Bible), yet the disciples are the ones preaching: middle in form, active in meaning.' },
      compare: {
        head: ['Form', 'Ending looks', 'Means'],
        rows: [['τελέω', 'active', 'I finish'], ['τελεῖται', 'passive', 'it is made perfect'], ['εὐαγγελίζομαι', 'middle', 'I proclaim glad tidings (active meaning)']],
        mark: 2
      },
      more: 'Smyth sorts deponents by their aorist: a middle deponent has a middle aorist (εὐηγγελισάμην, “I proclaimed glad tidings”); a passive deponent has a passive one.',
      sources: [S.smyth356, S.gatewayDep, S.stepDep]
    }
  ];

  const BY_KEY = new Map(TERMS.map(t => [t.key, t]));
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // One regex per match string. Word edges: no letter before; no letter after (dots end abbreviations).
  const MATCHERS = [];
  for (const t of TERMS) {
    for (const m of t.match) {
      const body = m instanceof RegExp ? m.source : esc(m).replace(/\\?\s+/g, '\\s+');
      MATCHERS.push({ term: t, re: new RegExp('(?<![A-Za-z])(?:' + body + ')(?![A-Za-z])', 'g') });
    }
  }

  // Words that may sit between a grammar word and its Greek form: "passive, present 3 person singular τελεῖται".
  const GRAMMAR_FILLER = /^(?:[\s,]|\d|person\b|singular\b|plural\b|active\b|passive\b|middle\b|present\b|perfect\b|future\b|aorist\b|indicative\b|subjunctive\b|participle\b|infinitive\b|tense\b|of\b)+/;
  const GREEK_START = /^[Ͱ-Ͽἀ-῿]/;

  function usedAsGrammar(after) {
    const rest = after.replace(GRAMMAR_FILLER, '');
    return GREEK_START.test(rest) || /^(?:passive|active|middle|participle|infinitive|subjunctive|tense)\b/.test(after.trim());
  }

  /** Find glossary terms in plain text: [{start, end, term}], earliest first, longest wins. */
  function find(text) {
    const hits = [];
    for (const { term, re } of MATCHERS) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        if (term.context === 'grammar' && !usedAsGrammar(text.slice(m.index + m[0].length))) continue;
        hits.push({ start: m.index, end: m.index + m[0].length, term });
      }
    }
    hits.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
    const out = [];
    let pos = 0;
    for (const h of hits) if (h.start >= pos) { out.push(h); pos = h.end; }
    return out;
  }

  /** The term a single grammar word stands for ("aorist", "3rd person singular"), ignoring context; or null. */
  function lookupWord(word) {
    const w = String(word).trim();
    if (!w) return null;
    for (const t of TERMS) {
      for (const m of t.match) {
        if (m instanceof RegExp ? new RegExp('^(?:' + m.source + ')$', 'i').test(w) : m.toLowerCase() === w.toLowerCase()) return t;
      }
    }
    return null;
  }

  global.LexieGlossary = { TERMS, get: k => BY_KEY.get(k), find, usedAsGrammar, lookupWord };
})(window);
