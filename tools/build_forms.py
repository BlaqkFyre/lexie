"""Build Lexie's word-form data from STEPBible's TAGNT and TEGMC (CC BY 4.0).

Run from the repo root (the source files are gitignored; download them first, see CLAUDE.md):

    python -I tools/build_forms.py

Reads   tools/stepbible-src/TAGNT-Mat-Jhn.txt, TAGNT-Act-Rev.txt, TEGMC.txt
Writes  data/forms.json   Greek word form -> grammar codes (most frequent first)
        data/morph.json   grammar code -> [plain phrase, description] (only codes used)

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
        readings = [m for (m, s), _ in ctr.most_common()]
        # keep each grammar code once, most frequent first
        seen = []
        for m in readings:
            if m not in seen:
                seen.append(m)
        forms[k] = seen
        used.update(seen)

    morph = {}
    text = open(SRC / 'TEGMC.txt', encoding='utf-8-sig').read()
    for block in text.split('\n$'):
        lines = [l.rstrip() for l in block.strip('\n').split('\n') if l.strip()]
        if len(lines) < 3:
            continue
        code = lines[0].split('\t')[0].strip()
        if code in used and code not in morph:
            morph[code] = [lines[1].strip(), lines[2].strip()]

    missing = sorted(used - set(morph))
    OUT.mkdir(exist_ok=True)
    meta = {
        'source': 'STEPBible.org TAGNT and TEGMC, based on work at Tyndale House Cambridge (CC BY 4.0). '
                  'https://STEPBible.github.io/STEPBible-Data',
        'built_by': 'tools/build_forms.py'
    }
    (OUT / 'forms.json').write_text(json.dumps({'meta': meta, 'f': forms}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    (OUT / 'morph.json').write_text(json.dumps({'meta': meta, 'm': morph}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'forms: {len(forms)}  grammar codes used: {len(used)}  explained: {len(morph)}  missing: {len(missing)}')
    if missing:
        print('codes with no TEGMC entry:', ' '.join(missing[:40]))
    for w in ('ἐτέλεσεν', 'συνετέλεσεν', 'τετέλεσται', 'τελεσθήσεται', 'διατάσσων', 'καὶ'):
        print(w, '->', forms.get(key(w)), file=sys.stdout)


if __name__ == '__main__':
    main()
