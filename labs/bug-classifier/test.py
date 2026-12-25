"""python test.py OUT   The one look at 2026: the three models, and the model with one byte per weight, on every 2026 CVE with one class.

Writes OUT/results.json: accuracy and macro-F1 of each model, precision, recall and F1 of each class, the confusion matrix,
and the 2026 CVEs the model got wrong with the most confidence, to read by hand.
"""
import json, sys
import numpy as np
from scipy import sparse
from words import quantize, report, softmax, tfidf

out = sys.argv[1]
z, meta, model = np.load(f'{out}/final.npz'), json.load(open(f'{out}/final.json')), np.load(f'{out}/model.npz')
classes, idf = meta['classes'], np.array(meta['idf'])
K, ptr = len(classes), z['test_indptr']
counts = sparse.csr_array((z['test_data'].astype(np.float64), z['test_indices'].astype(np.int32), ptr), shape=(len(ptr) - 1, len(idf)))
x, y, ids, days = tfidf(counts, idf), z['test_y'].astype(np.int64), z['test_ids'], z['test_days']
w, b = model['w'], model['b']
q, scale = quantize(w.T)
small, b32 = (q * scale).T.astype(np.float64), b.astype(np.float32).astype(np.float64)  # exactly what the browser computes with

scores = x @ w + b
guesses = {
    'most common class': np.full(len(y), int(model['floor'])),
    'naive Bayes': (counts @ model['bayes'].T + model['prior']).argmax(1),
    'softmax regression': scores.argmax(1),
    'softmax regression, one byte per weight': (x @ small + b32).argmax(1),
}
results = {'test': {'CVEs': len(y), 'first day': str(min(days)), 'last day': str(max(days))}, 'models': {}}
for name, guess in guesses.items():
    r = report(y, guess, K)
    results['models'][name] = {'accuracy': round(r['accuracy'], 4), 'macro F1': round(r['macro F1'], 4)}
    print(f"{name:40} accuracy {r['accuracy']:.4f}   macro-F1 {r['macro F1']:.4f}")
print('the two softmax models disagree on', int((guesses['softmax regression'] != guesses['softmax regression, one byte per weight']).sum()), 'CVEs')

best = report(y, guesses['softmax regression'], K)
results['classes'] = [{'class': c, 'CVEs': int(best['table'][k].sum()), 'precision': round(float(best['precision'][k]), 4),
                       'recall': round(float(best['recall'][k]), 4), 'F1': round(float(best['F1'][k]), 4)} for k, c in enumerate(classes)]
results['confusion'] = best['table'].tolist()
for c in sorted(results['classes'], key=lambda c: -c['F1']):
    print(f"{c['class']:28} {c['CVEs']:6}   precision {c['precision']:.3f}   recall {c['recall']:.3f}   F1 {c['F1']:.3f}")

# The confident mistakes: where the model gave the wrong class a high chance.
chance, guess = softmax(scores), guesses['softmax regression']
wrong = np.flatnonzero(guess != y)
wrong = wrong[np.argsort(-chance[wrong, guess[wrong]])]
results['wrong'] = {'CVEs': len(wrong), 'with a chance of 90% or more': int((chance[wrong, guess[wrong]] >= 0.9).sum())}
results['mistakes'] = [{'id': str(ids[i]), 'day': str(days[i]), 'NVD': classes[y[i]], 'model': classes[guess[i]],
                        'chance': round(float(chance[i, guess[i]]), 4), 'chance of the NVD class': round(float(chance[i, y[i]]), 4)} for i in wrong[:2000]]
json.dump(results, open(f'{out}/results.json', 'w'), indent=1)
print(results['wrong'])
