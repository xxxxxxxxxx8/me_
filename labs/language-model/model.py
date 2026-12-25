"""
A language model with the parts that current open models use: attention over earlier words, rotary positions,
RMS normalisation and a gated feed-forward layer. NumPy only. `loss` goes forward, `backward` works out by hand
how every number in the model should move. check_gradients.py compares that with brute force.
"""
import numpy as np

def softmax(x):
    e = np.exp(x - x.max(-1, keepdims=True))
    return e / e.sum(-1, keepdims=True)

class Model:
    def __init__(self, vocab, width=128, heads=4, layers=4, hidden=344, context=160, seed=1, dtype=np.float32):
        self.shape = dict(vocab=vocab, width=width, heads=heads, layers=layers, hidden=hidden, context=context)
        self.heads, self.layers = heads, layers
        rng = np.random.default_rng(seed)
        new = lambda *size, scale=0.02: (rng.standard_normal(size) * scale).astype(dtype)
        quiet = 0.02 / np.sqrt(2 * layers)  # the parts that add to the running sum start small
        self.p = {'embed': new(vocab, width), 'norm': np.ones(width, dtype)}
        for n in range(layers):
            self.p |= {
                f'norm1.{n}': np.ones(width, dtype), f'q.{n}': new(width, width), f'k.{n}': new(width, width), f'v.{n}': new(width, width), f'o.{n}': new(width, width, scale=quiet),
                f'norm2.{n}': np.ones(width, dtype), f'gate.{n}': new(width, hidden), f'up.{n}': new(width, hidden), f'down.{n}': new(hidden, width, scale=quiet),
            }
        half = width // heads // 2
        angle = np.outer(np.arange(context), 10000.0 ** (-np.arange(half) / half))
        self.cos, self.sin = np.cos(angle).astype(dtype), np.sin(angle).astype(dtype)

    def size(self): return sum(p.size for p in self.p.values())

    # Rotary positions: turn every pair of numbers by an angle that grows with the place in the text.
    def turn(self, x, back=False):
        T, h = x.shape[2], x.shape[3] // 2
        c, s = self.cos[:T], -self.sin[:T] if back else self.sin[:T]
        a, b = x[..., :h], x[..., h:]
        return np.concatenate([a * c - b * s, a * s + b * c], -1)

    @staticmethod
    def norm(x, g):
        r = 1 / np.sqrt((x * x).mean(-1, keepdims=True) + 1e-6)
        y = x * r
        return y * g, (y, r, g)

    @staticmethod
    def norm_back(d, saved):
        y, r, g = saved
        d_g = (d * y).reshape(-1, y.shape[-1]).sum(0)
        d = d * g
        return r * (d - y * (d * y).mean(-1, keepdims=True)), d_g

    def loss(self, tokens, targets):
        """Average surprise about the next token, in nats. Keeps what `backward` needs."""
        p, H = self.p, self.heads
        B, T = tokens.shape
        x = p['embed'][tokens]
        D = x.shape[-1]
        split = lambda a: a.reshape(B, T, H, D // H).transpose(0, 2, 1, 3)
        future = np.triu(np.ones((T, T), bool), 1)
        self.saved = []
        for n in range(self.layers):
            y, n1 = self.norm(x, p[f'norm1.{n}'])
            q, k, v = self.turn(split(y @ p[f'q.{n}'])), self.turn(split(y @ p[f'k.{n}'])), split(y @ p[f'v.{n}'])
            score = q @ k.transpose(0, 1, 3, 2) / np.sqrt(np.asarray(D // H, x.dtype))
            score[..., future] = -np.inf  # nobody may look at the words that come later
            a = softmax(score)
            z = (a @ v).transpose(0, 2, 1, 3).reshape(B, T, D)
            x = x + z @ p[f'o.{n}']
            w, n2 = self.norm(x, p[f'norm2.{n}'])
            g, u = w @ p[f'gate.{n}'], w @ p[f'up.{n}']
            on = 1 / (1 + np.exp(-g))
            act = g * on
            m = act * u
            x = x + m @ p[f'down.{n}']
            self.saved.append((y, n1, q, k, v, a, z, w, n2, g, u, on, act, m))
        y, last = self.norm(x, p['norm'])
        prob = softmax(y @ p['embed'].T)
        self.end = tokens, targets, y, last, prob
        return float(-np.log(np.take_along_axis(prob, targets[..., None], -1) + 1e-12).mean())

    def backward(self):
        p, H = self.p, self.heads
        tokens, targets, y, last, d = self.end
        B, T, D = y.shape
        flat = lambda a: a.reshape(-1, a.shape[-1])
        join = lambda a: a.transpose(0, 2, 1, 3).reshape(B, T, D)
        d = d.copy()  # chance given to each token, minus 1 for the right one
        np.put_along_axis(d, targets[..., None], np.take_along_axis(d, targets[..., None], -1) - 1, -1)
        d /= B * T
        grad = {'embed': flat(d).T @ flat(y)}
        d, grad['norm'] = self.norm_back(d @ p['embed'], last)
        for n in reversed(range(self.layers)):
            y, n1, q, k, v, a, z, w, n2, g, u, on, act, m = self.saved[n]
            grad[f'down.{n}'] = flat(m).T @ flat(d)
            dm = d @ p[f'down.{n}'].T
            dg, du = dm * u * (on + act * (1 - on)), dm * act
            grad[f'gate.{n}'], grad[f'up.{n}'] = flat(w).T @ flat(dg), flat(w).T @ flat(du)
            back, grad[f'norm2.{n}'] = self.norm_back(dg @ p[f'gate.{n}'].T + du @ p[f'up.{n}'].T, n2)
            d = d + back
            grad[f'o.{n}'] = flat(z).T @ flat(d)
            dz = (d @ p[f'o.{n}'].T).reshape(B, T, H, D // H).transpose(0, 2, 1, 3)
            dv, da = a.transpose(0, 1, 3, 2) @ dz, dz @ v.transpose(0, 1, 3, 2)
            ds = a * (da - (da * a).sum(-1, keepdims=True)) / np.sqrt(np.asarray(D // H, d.dtype))
            dq, dk, dv = join(self.turn(ds @ k, True)), join(self.turn(ds.transpose(0, 1, 3, 2) @ q, True)), join(dv)
            for name, part in (('q', dq), ('k', dk), ('v', dv)): grad[f'{name}.{n}'] = flat(y).T @ flat(part)
            back, grad[f'norm1.{n}'] = self.norm_back(dq @ p[f'q.{n}'].T + dk @ p[f'k.{n}'].T + dv @ p[f'v.{n}'].T, n1)
            d = d + back
        np.add.at(grad['embed'], tokens, d)
        return grad
