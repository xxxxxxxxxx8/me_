"""python prepare.py NVD_FOLDER OUT [--no-pairs]   Keeps the CVEs with one bug class, cuts them into words and counts their terms.

The 8,000 terms (words and pairs of neighbouring words) found in the most training descriptions become the features.
They are chosen twice, both times from training descriptions only: from January 2016 to September 2025 to tune the model
on October to December 2025 (OUT/tune.npz), and from all of 2016 to 2025 for the final model, tested on 2026 (OUT/final.npz).
"""
import glob, json, sys
from array import array
from pathlib import Path
import numpy as np
from scipy import sparse
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'language-model'))
from data import KINDS, kind
from words import FEATURES, idf_of, words

folder, out = sys.argv[1:3]
pairs = '--no-pairs' not in sys.argv
Path(out).mkdir(parents=True, exist_ok=True)
CLASSES = list(KINDS)
STAGES = {'tune': (('fit', '2016-01-01', '2025-09-30'), ('valid', '2025-10-01', '2025-12-31')),
          'final': (('train', '2016-01-01', '2025-12-31'), ('test', '2026-01-01', '2026-12-31'))}

# Every word gets a number, and all descriptions become one long array of word numbers.
vocab, ids, days, label, tok, start = {}, [], [], [], array('i'), [0]
for name in sorted(glob.glob(f'{folder}/*.jsonl')):
    for line in open(name, encoding='utf-8'):
        r = json.loads(line)
        k = kind(r['cwe'])
        if k is None or not '2016-01-01' <= r['day'] <= '2026-12-31': continue
        ids.append(r['id']); days.append(r['day']); label.append(CLASSES.index(k))
        tok.extend(vocab.setdefault(w, len(vocab)) for w in words(r['text']))
        start.append(len(tok))
tok, days, label = np.frombuffer(tok, np.int32), np.array(days), np.array(label, np.int8)
doc = np.repeat(np.arange(len(ids), dtype=np.int32), np.diff(start))
spelling = list(vocab)
V = len(spelling)
print(f'{len(ids):,} CVEs with one class, {len(tok):,} words, {V:,} different words')

# A pair is two neighbours in the same description.
same = doc[1:] == doc[:-1]
pdoc = doc[1:][same]
codes, pid = np.unique(tok[:-1][same].astype(np.int64) * V + tok[1:][same], return_inverse=True)
pid = pid.astype(np.int32)
P = len(codes) if pairs else 0
print(f'{len(codes):,} different pairs' + ('' if pairs else ', not used'))


def counted(mask):
    """How many descriptions of the mask hold each word and each pair."""
    m = mask[doc]
    wdf = np.bincount(np.unique(doc[m].astype(np.int64) * V + tok[m]) % V, minlength=V)
    if not pairs: return wdf
    m = mask[pdoc]
    return np.concatenate([wdf, np.bincount(np.unique(pdoc[m].astype(np.int64) * P + pid[m]) % P, minlength=P)])


def name(t):
    if t < V: return spelling[t]
    a, b = divmod(int(codes[t - V]), V)
    return f'{spelling[a]} {spelling[b]}'


def matrix(mask, where):
    """One row per description of the mask, one column per feature, holding how often the feature occurs."""
    row = np.cumsum(mask) - 1
    r, c = [row[doc][mask[doc]]], [where[tok][mask[doc]]]
    if pairs: r.append(row[pdoc][mask[pdoc]]); c.append(where[V + pid][mask[pdoc]])
    r, c = np.concatenate(r), np.concatenate(c)
    keep = c >= 0
    x = sparse.csr_array((np.ones(keep.sum(), np.uint16), (r[keep], c[keep])), shape=(int(mask.sum()), FEATURES))
    x.sum_duplicates()
    return x


for stage, ((a, first, last), (b, first2, last2)) in STAGES.items():
    train, other = (days >= first) & (days <= last), (days >= first2) & (days <= last2)
    df = counted(train)
    cut = np.sort(df)[-FEATURES]  # the 8,000th largest count; ties are broken by spelling
    chosen = sorted(np.flatnonzero(df >= cut), key=lambda t: (-df[t], name(t)))[:FEATURES]
    where = np.full(V + P, -1, np.int32)
    where[chosen] = np.arange(FEATURES)
    terms = [name(t) for t in chosen]
    n = int(train.sum())
    save = {}
    for part, mask in ((a, train), (b, other)):
        x = matrix(mask, where)
        save |= {f'{part}_data': x.data, f'{part}_indices': x.indices.astype(np.int16), f'{part}_indptr': x.indptr.astype(np.int32),
                 f'{part}_y': label[mask], f'{part}_days': days[mask], f'{part}_ids': np.array(ids)[mask]}
        empty = int((np.diff(x.indptr) == 0).sum())
        print(f'{stage} {part}: {len(x.indptr) - 1:,} CVEs from {first if part == a else first2} to {last if part == a else last2}, '
              f'{x.nnz / max(1, len(x.indptr) - 1):.1f} features each on average, {empty} without any feature')
    np.savez(f'{out}/{stage}.npz', **save)
    json.dump({'classes': CLASSES, 'features': terms, 'df': [int(df[t]) for t in chosen], 'idf': idf_of([df[t] for t in chosen], n).tolist(),
               'documents': n, 'pairs': pairs}, open(f'{out}/{stage}.json', 'w'))
    two = sum(' ' in t for t in terms)
    print(f'{stage}: {FEATURES - two} words and {two} pairs, each found in at least {int(cut)} of {n:,} training descriptions')
