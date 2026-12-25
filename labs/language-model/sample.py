"""python sample.py DATA_FOLDER "SQL injection" [HEAT] [COUNT]   Writes made-up descriptions, the way the page does."""
import json, sys
import numpy as np
from model import Model, softmax
from tokenizer import END, Tokenizer

folder, kind = sys.argv[1:3]
heat, count = float(sys.argv[3]) if len(sys.argv) > 3 else 0.8, int(sys.argv[4]) if len(sys.argv) > 4 else 3
meta = json.load(open(f'{folder}/log.json'))
model = Model(**meta['shape'])
for k, v in np.load(f'{folder}/model.npz').items(): model.p[k][...] = v
tok, rng = Tokenizer.load(f'{folder}/merges.json'), np.random.default_rng(int(sys.argv[5]) if len(sys.argv) > 5 else 1)
for _ in range(count):
    ids = [tok.id[END], *tok.encode(f'{kind}\n')]   # in training every description follows an end mark
    while len(ids) < model.shape['context']:
        model.loss(np.array([ids]), np.array([ids]))
        p = softmax((model.end[2][0, -1] @ model.p['embed'].T) / heat)
        nxt = int(rng.choice(len(p), p=p))
        if nxt == tok.id[END]: break
        ids.append(nxt)
    print(tok.decode(ids[1:]).split('\n', 1)[1], '\n')
