"""Build Lexie's word-form data from STEPBible's TAGNT and TEGMC (CC BY 4.0).

Run from the repo root (the source files are gitignored; download them first, see CLAUDE.md):

    python -I tools/build_forms.py

Reads   tools/stepbible-src/TAGNT-Mat-Jhn.txt, TAGNT-Act-Rev.txt, TEGMC.txt
Writes  data/forms.json   Greek word form -> [[grammar code, Strong's], ...] (most frequent first)
        data/morph.json   grammar code -> [plain phrase, description, example] (only codes used)
        data/lemmas.json  Strong's number -> [dictionary form, short gloss]

Only these small lists are committed, never the STEPBible files themselves (their
header asks that copies of the files aren't posted elsewhere; reformatting is allowed).
Data: STEPBible.org, based on work at Tyndale House Cambridge, CC BY 4.0.
"""
import collections
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'tools' / 'stepbible-src'
OUT = ROOT / 'data'

ROW = re.compile(r'^[1-3]?[A-Z][a-z]{1,3}\.\d+\.\d+#\d+')
VARIANT = re.compile(r'([^\s(;]+) \(t=[^)]*\)[^;]*?-\s*(G\d+[A-Za-z]?)=([A-Z0-9][A-Z0-9-]*)')
GREEK = re.compile(r'[^Ͱ-Ͽἀ-῿̀-ͯ]')


def key(word):
    """Same as LexieForms.key() in js/forms.js: NFC, lower case, grave → acute, no punctuation."""
    w = unicodedata.normalize('NFD', word)
    w = w.replace('̀', '́')  # a grave accent is an acute that changed in running text
    w = GREEK.sub('', w)
    w = unicodedata.normalize('NFC', w).lower().replace('ς', 'σ')
    return w


def main():
    counts = collections.defaultdict(collections.Counter)  # key -> Counter((morph, strongs))
    lemmas = collections.defaultdict(collections.Counter)  # strongs -> Counter((lemma, gloss))
    for name in ('TAGNT-Mat-Jhn.txt', 'TAGNT-Act-Rev.txt'):
        for line in open(SRC / name, encoding='utf-8-sig'):
            c = line.rstrip('\n').split('\t')
            if len(c) < 5 or not ROW.match(c[0]):
                continue
            form = c[1].split(' (')[0]
            strongs, _, morph = c[3].partition('=')
            if not morph:
                continue
            counts[key(form)][(morph, strongs)] += 1
            lemma, _, gloss = c[4].partition('=')
            if lemma.strip():
                lemmas[strongs][(lemma.strip(), gloss.strip())] += 1
            # Spelling variants in other editions: same grammar
            if len(c) > 7:
                for part in c[7].split(';'):
                    if ':' in part:
                        alt = part.split(':', 1)[1].strip()
                        if alt:
                            counts[key(alt)][(morph, strongs)] += 1
            # Meaning variants (e.g. the TR's συνετέλεσεν in Matthew 7:28)
            if len(c) > 6:
                for m in VARIANT.finditer(c[6]):
                    counts[key(m.group(1))][(m.group(3), m.group(2))] += 1

    forms = {}
    used = set()
    for k, ctr in counts.items():
        if not k:
            continue
        readings = []
        for (m, s), _ in ctr.most_common():
            if [m, s] not in readings:
                readings.append([m, s])
        forms[k] = readings
        used.update(m for m, s in readings)

    morph = {}
    text = open(SRC / 'TEGMC.txt', encoding='utf-8-sig').read()
    for block in text.split('\n$'):
        lines = [l.rstrip() for l in block.strip('\n').split('\n') if l.strip()]
        if len(lines) < 3:
            continue
        code = lines[0].split('\t')[0].strip()
        if code in used and code not in morph:
            example = lines[3].strip().strip('"').strip() if len(lines) > 3 else ''
            morph[code] = [lines[1].strip(), lines[2].strip(), example]

    missing = sorted(used - set(morph))
    OUT.mkdir(exist_ok=True)
    meta = {
        'source': 'STEPBible.org TAGNT and TEGMC, based on work at Tyndale House Cambridge (CC BY 4.0). '
                  'https://STEPBible.github.io/STEPBible-Data',
        'built_by': 'tools/build_forms.py'
    }
    (OUT / 'forms.json').write_text(json.dumps({'meta': meta, 'f': forms}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    lem = {}
    for st, ctr in lemmas.items():
        (lemma, gloss), _ = ctr.most_common(1)[0]
        lem[st] = [lemma, gloss]
    for st in list(lem):  # "G2424G" is also findable as "G2424"
        base = re.sub(r'[A-Za-z]$', '', st)
        if base != st and base not in lem:
            lem[base] = lem[st]
    (OUT / 'lemmas.json').write_text(json.dumps({'meta': meta, 'l': lem}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    (OUT / 'morph.json').write_text(json.dumps({'meta': meta, 'm': morph}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'forms: {len(forms)}  grammar codes used: {len(used)}  explained: {len(morph)}  missing: {len(missing)}  lemmas: {len(lem)}')
    if missing:
        print('codes with no TEGMC entry:', ' '.join(missing[:40]))
    for w in ('ἐτέλεσεν', 'συνετέλεσεν', 'τετέλεσται', 'λόγους', 'διατάσσων', 'καὶ'):
        print(w, '->', forms.get(key(w)), file=sys.stdout)
    for st in ('G5055', 'G3056', 'G2097', 'G2424'):
        print(st, '->', lem.get(st))
    print('V-AAI-3S ->', morph.get('V-AAI-3S'))


if __name__ == '__main__':
    main()
