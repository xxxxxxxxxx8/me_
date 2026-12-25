"""python export.py DATA_FOLDER OUT_FOLDER   Stores every weight in one byte, checks what that costs, and compares with two simple models."""
import json, sys
from pathlib import Path
import numpy as np
from model import Model
from tokenizer import Tokenizer

folder, out = sys.argv[1:3]
Path(out).mkdir(parents=True, exist_ok=True)
meta = json.load(open(f'{folder}/log.json'))
model = Model(**meta['shape'])
saved = np.load(f'{folder}/model.npz')
for k in model.p: model.p[k][...] = saved[k]
merges = json.load(open(f'{folder}/merges.json'))
test = np.load(f'{folder}/test.npy').astype(np.int64)
T = model.shape['context']

def exam(m, windows=192):
    starts = np.linspace(0, len(test) - T - 2, windows).astype(int)
    at = starts[:, None] + np.arange(T + 1)
    return float(np.mean([m.loss(test[a][:, :-1], test[a][:, 1:]) for a in np.split(at, windows // 16)]))

# One byte per number, and one scale for each row.
scales, data, tensors = [], [], []
small = Model(**meta['shape'])
for name, w in model.p.items():
    if w.ndim == 1:
        scales.append(w.astype(np.float32)); tensors.append([name, 1, w.size]); small.p[name][...] = w; continue
    s = np.abs(w).max(1, keepdims=True) / 127
    q = np.round(w / s).astype(np.int8)
    scales.append(s.ravel().astype(np.float32)); data.append(q.ravel()); tensors.append([name, *w.shape])
    small.p[name][...] = q * s
blob = np.concatenate(scales).tobytes() + np.concatenate(data).tobytes()
open(f'{out}/cve-lm.bin', 'wb').write(blob)
json.dump({'shape': meta['shape'], 'merges': merges, 'tensors': tensors}, open(f'{out}/cve-lm.json', 'w'), separators=(',', ':'))

# What a model can do that only counts: how often each token comes, and which token follows which.
train = np.load(f'{folder}/train.npy').astype(np.int64)
V = model.shape['vocab']
one = np.bincount(train, minlength=V) + 1.0
two = np.bincount(train[:-1] * V + train[1:], minlength=V * V).reshape(V, V) + 0.1
starts = np.linspace(0, len(test) - T - 2, 192).astype(int)
at = (starts[:, None] + np.arange(T + 1)).ravel().reshape(-1, T + 1)
x, y = at[:, :-1].ravel(), at[:, 1:].ravel()
counts = {'only how often each token comes': float(-np.log(one[test[y]] / one.sum()).mean()),
          'which token follows which': float(-np.log(two[test[x], test[y]] / two[test[x]].sum(1)).mean())}

result = {'numbers': model.size(), 'bytes': len(blob), 'test loss': round(exam(model), 4), 'test loss, one byte per number': round(exam(small), 4),
          **{f'test loss, a model that knows {k}': round(v, 4) for k, v in counts.items()}}
for k, v in list(result.items()):
    if k.startswith('test'): result[k.replace('loss', 'perplexity')] = round(float(np.exp(v)), 1)

# A fixed text for the browser test: the scores at the end must come out the same there.
tok = Tokenizer(merges)
ids = tok.encode('SQL injection\nA vulnerability in the login form of')
small.loss(np.array([ids]), np.array([ids]))
scores = small.end[2][0, -1] @ small.p['embed'].T
top = np.argsort(-scores)[:8]
result['check'] = {'text': 'SQL injection\nA vulnerability in the login form of', 'ids': ids, 'top': top.tolist(), 'scores': [round(float(scores[i]), 4) for i in top]}
json.dump(result, open(f'{out}/cve-lm-check.json', 'w'), indent=1)
print(json.dumps({k: v for k, v in result.items() if k != 'check'}, indent=1)); print('next after the check text:', [tok.vocab[i] for i in top])
