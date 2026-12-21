"""Count the English words that stand for each Greek word, from STEPBible's TAGNT (CC BY 4.0).

Run from the repo root (the source files are gitignored; see CLAUDE.md):

    python -I tools/build_english.py

Reads   tools/stepbible-src/TAGNT-Mat-Jhn.txt, TAGNT-Act-Rev.txt
Writes  data/english.json   Strong's number -> [times in the NT, [[English word, times], ...up to 5]] (most used first)

TAGNT gives a short English rendering for every word of the Greek New Testament ("shall you have completed").
Helper words at either end are dropped, forms of one word are counted together, and the word is shown in its
dictionary form ("complete"). Only this list of counts is committed, never the STEPBible files.
Data: STEPBible.org, based on work at Tyndale House Cambridge, CC BY 4.0.
"""
import collections
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'tools' / 'stepbible-src'
ROW = re.compile(r'^[1-3]?[A-Z][a-z]{1,3}\.\d+\.\d+#\d+')
TOP = 5

# Words that only help an English phrase along; dropped from its ends ("of [the] life," -> "life").
HELP = set('''a an the of to in into by with for from as at on upon unto and or but if that than then
i you he she it we they me him her us them my your his its our their one ones thing things who whom which what
himself herself itself themselves myself yourself yourselves ourselves
is are was were be been being am do does did done has have had having will would shall should may might must can could let
not no also there here this these those o oh all about out up down off over when while'''.split())
AUX = (('have', 'have has had having'), ('do', 'do does did done doing'), ('be', 'is are was were be been being am'))
CAPITAL = {'god', 'lord'}   # besides names, which STEP's own gloss capitalises
# English words whose forms don't follow the rules, as the base word.
IRREG = {}
for base, forms in {
        'say': 'said says', 'go': 'went gone goes', 'come': 'came', 'see': 'saw seen', 'give': 'gave given', 'take': 'took taken',
        'know': 'knew known', 'speak': 'spoke spoken', 'make': 'made', 'find': 'found', 'send': 'sent', 'eat': 'ate eaten',
        'write': 'wrote written', 'rise': 'rose risen', 'arise': 'arose arisen', 'fall': 'fell fallen', 'stand': 'stood', 'sit': 'sat',
        'bring': 'brought', 'teach': 'taught', 'think': 'thought', 'seek': 'sought', 'buy': 'bought', 'catch': 'caught', 'keep': 'kept',
        'leave': 'left', 'lead': 'led', 'hear': 'heard', 'hold': 'held', 'tell': 'told', 'sell': 'sold', 'bear': 'bore borne', 'begin': 'began begun',
        'become': 'became', 'break': 'broke broken', 'choose': 'chose chosen', 'drink': 'drank drunk', 'drive': 'drove driven', 'do': 'did done does',
        'hide': 'hid hidden', 'lie': 'lay lain lying', 'lay': 'laid', 'lose': 'lost', 'meet': 'met', 'pay': 'paid', 'run': 'ran running', 'show': 'shown',
        'sow': 'sown', 'steal': 'stole stolen', 'strike': 'struck stricken', 'swear': 'swore sworn', 'throw': 'threw thrown', 'weep': 'wept', 'sleep': 'slept',
        'build': 'built', 'bind': 'bound', 'feed': 'fed', 'fight': 'fought', 'flee': 'fled', 'forget': 'forgot forgotten', 'forgive': 'forgave forgiven',
        'forsake': 'forsook forsaken', 'grow': 'grew grown', 'raise': 'raised raising', 'shine': 'shone', 'sing': 'sang sung', 'slay': 'slew slain',
        'spend': 'spent', 'spring': 'sprang sprung', 'swim': 'swam', 'tear': 'tore torn', 'wear': 'wore worn', 'win': 'won', 'draw': 'drew drawn',
        'lend': 'lent', 'have': 'had has having', 'be': 'is are was were been being am', 'die': 'died dying dies', 'tie': 'tied tying', 'mean': 'meant',
        'deliver': 'delivered', 'betray': 'betrayed', 'man': 'men', 'woman': 'women', 'child': 'children', 'foot': 'feet', 'tooth': 'teeth',
        'brother': 'brethren', 'ox': 'oxen', 'wife': 'wives', 'life': 'lives', 'loaf': 'loaves', 'wolf': 'wolves', 'thief': 'thieves', 'sheaf': 'sheaves',
        'mouse': 'mice', 'understand': 'understood', 'overcome': 'overcame', 'withdraw': 'withdrew withdrawn', 'cling': 'clung', 'dwell': 'dwelt',
        'shake': 'shook shaken', 'undergo': 'underwent', 'arouse': 'aroused', 'awake': 'awoke', 'wake': 'woke', 'fast': 'fasted fasting', 'cast': 'casting',
}.items():
    for f in forms.split():
        IRREG[f] = base


def clean(text):
    """'of [the] life,' -> 'life'; keeps capitals; '' if nothing is left."""
    t = re.sub(r'<[^>]*>|\[[^\]]*\]', ' ', text.split('/')[0])
    t = re.sub(r"['’]s\b", '', t)
    return re.sub(r"[^A-Za-z' -]", ' ', t).replace(' -', ' ').strip(" '-").split()


def trim(words):
    """Drop helper words from both ends. If only helper words are there, keep them (ἐν = 'in')."""
    a, b = 0, len(words)
    while a < b and words[a].lower() in HELP:
        a += 1
    while b > a and words[b - 1].lower() in HELP:
        b -= 1
    return words[a:b] or words


def main():
    rows = []
    vocab = collections.Counter()     # every English word seen, to find real base words
    infinitive = collections.Counter()  # "to finish": base forms of verbs
    for name in ('TAGNT-Mat-Jhn.txt', 'TAGNT-Act-Rev.txt'):
        for line in open(SRC / name, encoding='utf-8-sig'):
            c = line.rstrip('\n').split('\t')
            if len(c) < 5 or not ROW.match(c[0]):
                continue
            strongs, _, morph = c[3].partition('=')
            m = re.match(r'G0*(\d+)', strongs)
            if not m:
                continue
            if ' + ' in c[4]:                    # two words written as one (κἀγώ = "and I")
                continue
            words = clean(c[2])
            gloss = c[4].partition('=')[2]
            number = {'6063': '1492'}.get(m[1], m[1])   # οἶδα "know": Strong's (and BLB) list it under G1492
            rows.append(('G' + number, morph[:1], words, gloss))
            vocab.update(w.lower() for w in words)
            for t in (c[2], gloss, c[9] if len(c) > 9 else ''):
                infinitive.update(x.lower() for x in re.findall(r'\bto ([A-Za-z]+)', t))
            vocab.update(x.lower() for x in re.findall(r'[A-Za-z]+', gloss))

    def base(word, verb):
        """The dictionary form of one English word, only if that form is a real word in the data."""
        w = word.lower()
        if w in IRREG:
            return IRREG[w]
        known = (lambda x: x in infinitive) if verb else (lambda x: x in vocab)
        tries = []
        if w.endswith('ies') or w.endswith('ied'):
            tries += [w[:-3] + 'y']
        for end in (('ing', 'ed', 'es', 's') if verb else ('es', 's')):
            if w.endswith(end) and len(w) - len(end) >= 2 and not w.endswith('ss'):
                r = w[:-len(end)]
                if end in ('ing', 'ed'):
                    tries += [r, r + 'e'] + ([r[:-1]] if len(r) > 2 and r[-1] == r[-2] else [])
                elif end == 'es':
                    tries += [r + 'e', r]
                else:
                    tries += [r]
        found = [t for t in tries if known(t)] or ([t for t in tries if t in vocab and len(t) > 3] if verb else [])
        return max(found, key=lambda t: (infinitive if verb else vocab)[t]) if found else w

    count = collections.Counter()
    english = collections.defaultdict(collections.Counter)
    glosses = collections.defaultdict(collections.Counter)
    for strongs, kind, words, gloss in rows:
        count[strongs] += 1
        glosses[strongs][gloss] += 1
        if not words:
            continue
        w = trim(words)
        if len(w) > 4:
            continue
        verb = kind == 'V'
        low = [x.lower() for x in w]
        if all(x in HELP for x in low):          # only helper words: "you have", "of him", "these things"
            if verb:
                low = next(([b] for b, f in AUX if set(f.split()) & set(low)), low)
            elif kind == 'P' and len(low) == 2 and low[0] in ('of', 'to', 'by', 'with', 'from', 'in', 'for'):
                low = low[1:]
        elif verb:
            i = 1 if len(low) == 2 and low[0].endswith('ly') else 0   # "earnestly testified"
            low[i] = base(low[i], True)
        else:
            low[-1] = base(low[-1], False)
        english[strongs][' '.join(low)] += 1

    table = {}
    for s in sorted(english, key=lambda x: int(x[1:])):
        top = []
        gloss = glosses[s].most_common(1)[0][0]
        # Most used first; on a tie, the word STEP's own gloss uses.
        order = sorted(english[s].items(), key=lambda t: (-t[1], t[0] not in gloss.lower(), t[0]))
        for k, n in order[:TOP]:
            if k in CAPITAL or (gloss[:1].isupper() and k.split()[0] in gloss.lower()):   # God, Jesus
                k = ' '.join(x[:1].upper() + x[1:] for x in k.split())
            top.append([k, n])
        # The odd one-off renderings only add noise once there's a clear main word.
        table[s] = [count[s], [t for i, t in enumerate(top) if i == 0 or t[1] > 1 or count[s] < 12]]
    meta = {'source': 'Counted from STEPBible.org TAGNT, based on work at Tyndale House Cambridge (CC BY 4.0). '
                      'https://STEPBible.github.io/STEPBible-Data', 'built_by': 'tools/build_english.py'}
    out = ROOT / 'data' / 'english.json'
    out.write_text(json.dumps({'meta': meta, 'e': table}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{len(table)} words, {out.stat().st_size // 1024} KB')
    return table


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    T = main()
    for s in sys.argv[1:]:
        print(s, T.get(s))
