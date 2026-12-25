"""python train.py OUT   The two baselines and the model. Their settings are chosen on October to December 2025; 2026 is not read here.

Then the final models learn from all of 2016 to 2025 with the chosen settings. Writes OUT/model.npz and OUT/train.json.
"""
import json, sys, time
import numpy as np
from scipy import sparse
from words import report, softmax, tfidf

L2 = [1e-7, 1e-6, 3e-6, 1e-5, 3e-5, 1e-4]
SMOOTHING = [0.0001, 0.0003, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1.0]
STEPS, EVERY, BATCH, RATE = 5000, 250, 1024, 0.01


def load(out, stage):
    z, meta = np.load(f'{out}/{stage}.npz'), json.load(open(f'{out}/{stage}.json'))
    idf = np.array(meta['idf'])
    def part(name):
        ptr = z[f'{name}_indptr']
        counts = sparse.csr_array((z[f'{name}_data'].astype(np.float64), z[f'{name}_indices'].astype(np.int32), ptr), shape=(len(ptr) - 1, len(idf)))
        return counts, tfidf(counts, idf), z[f'{name}_y'].astype(np.int64)
    return meta, part


def bayes(counts, y, k, alpha):
    """Naive Bayes: how often each term comes in each class, smoothed, as a log chance. Plus how common the class is."""
    per = np.stack([np.asarray(counts[y == c].sum(0)).ravel() for c in range(k)])
    return np.log(per + alpha) - np.log(per.sum(1, keepdims=True) + alpha * per.shape[1]), np.log(np.bincount(y, minlength=k) / len(y))


def learn(x, y, k, l2, steps, watch=None):
    """Softmax regression. Every step takes BATCH descriptions, compares the chances with the right classes and moves each weight
    a little downhill (Adam, with its usual settings). L2 adds l2 times the weight to its gradient, which pulls it towards zero."""
    n, f = x.shape
    x, rng = x.astype(np.float32), np.random.default_rng(0)
    w, b = np.zeros((f, k), np.float32), np.log(np.bincount(y, minlength=k) / n).astype(np.float32)  # at step 0: the most common class
    moments = [(np.zeros_like(p), np.zeros_like(p), np.zeros_like(p)) for p in (w, b)]
    order, seen = rng.permutation(n), 0
    for step in range(1, steps + 1):
        if seen + BATCH > n: order, seen = rng.permutation(n), 0
        i = order[seen:seen + BATCH]; seen += BATCH
        xb = x[i]
        g = softmax(xb @ w + b)
        g[np.arange(len(i)), y[i]] -= 1  # the gradient of the cross-entropy with respect to the scores
        g /= len(i)
        gw = xb.T @ g
        gw += np.float32(l2) * w
        size = RATE * np.sqrt(1 - 0.999 ** step) / (1 - 0.9 ** step)
        for p, grad, (m, v, tmp) in ((w, gw, moments[0]), (b, g.sum(0), moments[1])):
            m *= 0.9; m += 0.1 * grad
            v *= 0.999; np.square(grad, out=tmp); tmp *= 0.001; v += tmp
            np.sqrt(v, out=tmp); tmp += 1e-8; np.divide(m, tmp, out=tmp); tmp *= size; p -= tmp
        if watch and step % EVERY == 0: watch(step, w, b)
    w = w.astype(np.float64)
    return w - w.mean(1, keepdims=True), b.astype(np.float64)  # the same chances, but each word now weighs 0 on average over the classes


def judge(x, y, k, w, b):
    s = x @ w + b
    r = report(y, s.argmax(1), k)
    p = softmax(s)[np.arange(len(y)), y]
    return {'accuracy': round(r['accuracy'], 4), 'macro F1': round(r['macro F1'], 4), 'loss': round(float(-np.log(p).mean()), 4)}


if __name__ == '__main__':
    out = sys.argv[1]
    meta, part = load(out, 'tune')
    K = len(meta['classes'])
    fit_counts, fit_x, fit_y = part('fit')
    valid_counts, valid_x, valid_y = part('valid')
    log = {'tune': {'fit': len(fit_y), 'valid': len(valid_y), 'pairs': meta['pairs']}}
    floor = int(np.bincount(fit_y, minlength=K).argmax())
    log['floor'] = {'class': meta['classes'][floor], **{m: round(v, 4) for m, v in report(valid_y, np.full(len(valid_y), floor), K).items() if m in ('accuracy', 'macro F1')}}
    print('floor, validation:', log['floor'], flush=True)

    log['naive Bayes'] = []
    for alpha in SMOOTHING:
        logp, prior = bayes(fit_counts, fit_y, K, alpha)
        r = report(valid_y, (valid_counts @ logp.T + prior).argmax(1), K)
        log['naive Bayes'].append({'smoothing': alpha, 'accuracy': round(r['accuracy'], 4), 'macro F1': round(r['macro F1'], 4)})
        print('naive Bayes, validation:', log['naive Bayes'][-1], flush=True)
    alpha = max(log['naive Bayes'], key=lambda r: r['macro F1'])['smoothing']

    log['softmax'] = []
    for l2 in L2:
        began = time.time()
        def watch(step, w, b):
            log['softmax'].append({'l2': l2, 'steps': step, **judge(valid_x, valid_y, K, w, b)})
            if step % 1000 == 0: print('softmax, validation:', log['softmax'][-1], f'{time.time() - began:.0f}s', flush=True)
        learn(fit_x, fit_y, K, l2, STEPS, watch)
    best = max(log['softmax'], key=lambda r: r['macro F1'])
    print('chosen:', best, 'naive Bayes smoothing', alpha, flush=True)

    # The final models: the same settings, all of 2016 to 2025.
    meta, part = load(out, 'final')
    train_counts, train_x, train_y = part('train')
    began = time.time()
    w, b = learn(train_x, train_y, K, best['l2'], best['steps'])
    seconds = time.time() - began
    logp, prior = bayes(train_counts, train_y, K, alpha)
    floor = int(np.bincount(train_y, minlength=K).argmax())
    log['final'] = {'train': len(train_y), 'l2': best['l2'], 'steps': best['steps'], 'batch': BATCH, 'rate': RATE, 'smoothing': alpha,
                    'seconds': round(seconds, 1), 'floor': meta['classes'][floor], 'train fit': judge(train_x, train_y, K, w, b)}
    np.savez(f'{out}/model.npz', w=w, b=b, bayes=logp, prior=prior, floor=floor)
    json.dump(log, open(f'{out}/train.json', 'w'), indent=1)
    print('final:', log['final'])
