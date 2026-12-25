"""Moves every single number of a tiny model a little up and down, and compares the change of the loss with `backward`."""
import numpy as np
from model import Model

rng = np.random.default_rng(7)
m = Model(vocab=13, width=12, heads=2, layers=2, hidden=10, context=6, dtype=np.float64)
for p in m.p.values(): p += rng.standard_normal(p.shape) * 0.3
x, y = rng.integers(0, 13, (2, 6)), rng.integers(0, 13, (2, 6))
m.loss(x, y)
grad, worst = m.backward(), 0
for name, p in m.p.items():
    slow = np.zeros_like(p)
    for i in np.ndindex(p.shape):
        keep = p[i]
        p[i] = keep + 1e-5; up = m.loss(x, y)
        p[i] = keep - 1e-5; down = m.loss(x, y)
        p[i] = keep; slow[i] = (up - down) / 2e-5
    error = np.abs(slow - grad[name]).max() / np.abs(slow).max()
    worst = max(worst, error)
    print(f'{name:9} {p.size:4} numbers   largest difference {error:.1e}')
print(f'\n{m.size()} numbers checked, worst difference {worst:.1e}')
assert worst < 1e-6
