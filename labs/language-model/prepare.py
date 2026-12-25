"""Turns the descriptions into one long line of tokens. The newest months are kept apart: the model never sees them."""
import json, random, sys
from pathlib import Path
import numpy as np
from data import load
from tokenizer import END, Tokenizer, train

out = sys.argv[1]
Path(out).mkdir(parents=True, exist_ok=True)
rng = random.Random(4)
def text(kind, body, drop=0.15): return f"{kind if kind and rng.random() > drop else 'Vulnerability'}\n{body}"
fits = lambda t: 60 <= len(t) <= 620

old = [text(k, t) for day, _, k, t in load('2021-01-01', '2026-09-30') if fits(t)]
new = [text(k, t) for day, _, k, t in load('2026-11-01', '2026-12-31') if fits(t)]
rng.shuffle(old); rng.shuffle(new)
old, new = old[:200_000], new[:4_000]
tok = train(old[:30_000], 1024)
tok.save(f'{out}/merges.json')
end = tok.id[END]
for name, docs in (('train', old), ('test', new)):
    ids = np.array([i for d in docs for i in (*tok.encode(d), end)], np.uint16)
    np.save(f'{out}/{name}.npy', ids)
    print(name, len(docs), 'descriptions,', len(ids), 'tokens,', round(sum(map(len, docs)) / len(ids), 2), 'characters per token')
print('last merges:', tok.vocab[-12:])
