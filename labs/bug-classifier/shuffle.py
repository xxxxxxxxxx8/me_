"""python shuffle.py OUT   Why the test is a later year and not a random sample. Run it after test.py; it changes nothing in the model.

The same settings, trained twice on 2016 to 2025 plus the same number of 2026 CVEs, and tested on the rest of 2026: once split by date
(January to June to learn, July to December to test) and once at random. For the random split it also counts the test CVEs that have
a near copy among the CVEs it learned from, published on the same day: TF-IDF vectors that point the same way, cosine 0.9 or more.
"""
import json, sys
import numpy as np
from scipy import sparse
from train import learn, load
from words import report

out = sys.argv[1]
chosen = json.load(open(f'{out}/train.json'))['final']
meta, part = load(out, 'final')
K = len(meta['classes'])
_, old_x, old_y = part('train')
_, new_x, new_y = part('test')
days = np.load(f'{out}/final.npz')['test_days']
by_date = days <= '2026-06-30'
at_random = np.zeros(len(days), bool)
at_random[np.random.default_rng(0).choice(len(days), int(by_date.sum()), replace=False)] = True

result = {}
for name, known in (('split by date', by_date), ('split at random', at_random)):
    w, b = learn(sparse.vstack([old_x, new_x[known]]).tocsr(), np.concatenate([old_y, new_y[known]]), K, chosen['l2'], chosen['steps'])
    guess = (new_x @ w + b).argmax(1)
    r = report(new_y[~known], guess[~known], K)
    near = np.zeros(len(days), bool)
    for day in np.unique(days[~known]):
        tested, learned = np.flatnonzero(~known & (days == day)), np.flatnonzero(known & (days == day))
        if len(learned): near[tested] = (new_x[tested] @ new_x[learned].T).max(1).toarray().ravel() >= 0.9
    right = guess == new_y
    result[name] = {'learned': len(old_y) + int(known.sum()), 'tested': int((~known).sum()), 'accuracy': round(r['accuracy'], 4),
                    'macro F1': round(r['macro F1'], 4), 'tested CVEs with a near copy from the same day': int(near.sum()),
                    'accuracy on those': round(float(right[near].mean()), 4) if near.any() else None,
                    'accuracy on the others': round(float(right[~known & ~near].mean()), 4)}
    print(name, result[name], flush=True)
json.dump(result, open(f'{out}/shuffle.json', 'w'), indent=1)
