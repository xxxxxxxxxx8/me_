"""python export.py NVD_FOLDER OUT MODELS   One byte per weight for the browser, and the check for the TypeScript test.

Writes MODELS/bug-class.json (the classes, the rule, the features and their IDF, the examples), MODELS/bug-class.bin (the bias and one
scale for each class as float32, then one int8 for each weight), and check.json next to this file: the words, features and scores that
NumPy finds for a few texts with exactly these bytes, and the test results of the float and the one-byte model from OUT/results.json.
"""
import glob, json, sys
from collections import Counter
from pathlib import Path
import numpy as np
from words import WORD, quantize, terms, words
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'language-model'))
from data import kind

folder, out, models = sys.argv[1:4]
Path(models).mkdir(parents=True, exist_ok=True)
meta, model, results = json.load(open(f'{out}/final.json')), np.load(f'{out}/model.npz'), json.load(open(f'{out}/results.json'))
classes, features, idf = meta['classes'], meta['features'], np.array(meta['idf'])
K, F = len(classes), len(features)

# Real 2026 CVEs for the page, picked by hand: some it gets right, and the three mistakes from the write-up.
EXAMPLES = ['CVE-2026-43353', 'CVE-2026-23068', 'CVE-2026-16950', 'CVE-2026-36453', 'CVE-2026-11536', 'CVE-2026-3346', 'CVE-2026-91947', 'CVE-2026-58123']
TOKENIZER = 'Ünïcode, naïve “quotes”: x86_64 heap-buffer-overflow in v2.0.1 (CVE-2026-0001)\tand\nSQL'

q, scale = quantize(model['w'].T)
bias = model['b'].astype(np.float32)
open(f'{models}/bug-class.bin', 'wb').write(bias.tobytes() + scale.ravel().tobytes() + q.ravel().tobytes())
small = (q * scale).astype(np.float64)  # what the browser multiplies with: class rows, float32 products

found = {}
for name in sorted(glob.glob(f'{folder}/*.jsonl')):
    for line in open(name, encoding='utf-8'):
        if any(f'"{i}"' in line for i in EXAMPLES):
            r = json.loads(line)
            if r['id'] in EXAMPLES: found[r['id']] = r
examples = [{'id': i, 'label': kind(found[i]['cwe']), 'cwe': found[i]['cwe'], 'text': found[i]['text']} for i in EXAMPLES]

json.dump({'classes': classes, 'tokenizer': {'word': WORD, 'lowercase': True, 'pairs': meta['pairs']}, 'features': features, 'idf': idf.tolist(),
           'shape': {'features': F, 'classes': K}, 'tensors': [['bias', 1, K], ['weights', K, F]], 'examples': examples},
          open(f'{models}/bug-class.json', 'w'), separators=(',', ':'), ensure_ascii=False)


def read(text):
    """The same steps as BugClassifier.read in the browser, one text at a time."""
    ws = words(text)
    index = {t: i for i, t in enumerate(features)}
    counts = Counter(index[t] for t in terms(ws, meta['pairs']) if t in index)
    found = sorted(counts)
    value = np.array([(1 + np.log(counts[f])) * idf[f] for f in found])
    value = value / (np.sqrt((value ** 2).sum()) or 1)
    scores = bias.astype(np.float64) + (value @ small[:, found].T if found else 0)
    return ws, [[f, counts[f], round(float(v), 12)] for f, v in zip(found, value)], scores


check = []
for i, text in [(e['id'], e['text']) for e in examples] + [('tokenizer', TOKENIZER)]:
    ws, ts, scores = read(text)
    check.append({'id': i, 'text': text, 'words': ws, 'terms': ts, 'scores': [round(float(s), 8) for s in scores], 'top': classes[int(scores.argmax())]})
m = results['models']
json.dump({'test': {'CVEs': results['test']['CVEs'], 'accuracy': {'float32 weights': m['softmax regression']['accuracy'], 'one byte per weight': m['softmax regression, one byte per weight']['accuracy']},
                    'macro F1': {'float32 weights': m['softmax regression']['macro F1'], 'one byte per weight': m['softmax regression, one byte per weight']['macro F1']}},
           'bytes': {'bug-class.json': Path(f'{models}/bug-class.json').stat().st_size, 'bug-class.bin': Path(f'{models}/bug-class.bin').stat().st_size},
           'texts': check}, open(Path(__file__).parent / 'check.json', 'w'), indent=1, ensure_ascii=False)
print(json.dumps({k: v for k, v in json.load(open(Path(__file__).parent / 'check.json')).items() if k != 'texts'}, indent=1))
for c in check: print(c['id'], c['top'], len(c['words']), 'words', len(c['terms']), 'features')
