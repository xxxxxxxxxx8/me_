"""python train.py DATA_FOLDER STEPS   AdamW, a short warm-up, then a slowly falling learning rate."""
import json, sys, time
import numpy as np
from model import Model

folder, steps = sys.argv[1], int(sys.argv[2])
line, test = (np.load(f'{folder}/{n}.npy') for n in ('train', 'test'))  # two bytes per token, widened one batch at a time
BATCH, rng = 16, np.random.default_rng(3)
model = Model(1024, context=128)
T, p = model.shape['context'], model.p
first = {k: np.zeros_like(v) for k, v in p.items()}
second = {k: np.zeros_like(v) for k, v in p.items()}
log = []

def windows(data, starts):
    w = data[starts[:, None] + np.arange(T + 1)].astype(np.int64)
    return w[:, :-1], w[:, 1:]

def exam(parts=8):
    """The same windows of unseen text every time."""
    starts = np.linspace(0, len(test) - T - 2, parts * BATCH).astype(int)
    return float(np.mean([model.loss(*windows(test, s)) for s in np.split(starts, parts)]))

print(f'{model.size():,} numbers to learn, {len(line):,} tokens to read')
began = time.time()
for step in range(steps + 1):
    if step % 250 == 0 or step == steps:
        log.append({'step': step, 'test': round(exam(), 4), 'minutes': round((time.time() - began) / 60, 1)})
        print(log[-1], flush=True)
        np.savez(f'{folder}/model.npz', **p); json.dump({'shape': model.shape, 'log': log}, open(f'{folder}/log.json', 'w'))
    rate = 3e-3 * min(1, (step + 1) / 200) * (0.05 + 0.95 * (1 + np.cos(np.pi * step / steps)) / 2)
    loss = model.loss(*windows(line, rng.integers(0, len(line) - T - 1, BATCH)))
    grad = model.backward()
    size = np.sqrt(sum(float((g * g).sum()) for g in grad.values()))
    calm = min(1, 1 / size)  # one strange batch must not throw the model off
    for k, g in grad.items():
        g *= calm
        first[k] += 0.1 * (g - first[k])
        second[k] += 0.05 * (g * g - second[k])
        move = first[k] / (1 - 0.9 ** (step + 1)) / (np.sqrt(second[k] / (1 - 0.95 ** (step + 1))) + 1e-8)
        if p[k].ndim == 2: p[k] -= rate * 0.05 * p[k]
        p[k] -= (rate * move).astype(p[k].dtype)
    if step % 50 == 0: log.append({'step': step, 'train': round(loss, 4)}); print(step, round(loss, 3), f'{(time.time() - began) / (step + 1):.2f}s', flush=True)
