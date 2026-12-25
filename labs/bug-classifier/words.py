"""The rule that turns a description into numbers. src/demos/bug-class/engine.ts does exactly the same in the browser."""
import re
import numpy as np
from scipy import sparse

# A word is a letter followed by letters and digits. Everything else separates words, so version numbers drop out.
WORD = '[A-Za-z][A-Za-z0-9]*'
FEATURES = 8000


def words(text):
    return [w.lower() for w in re.findall(WORD, text)]


def terms(ws, pairs=True):
    """The words, then every two neighbours as one term: 'sql injection'."""
    return ws + ([f'{a} {b}' for a, b in zip(ws, ws[1:])] if pairs else [])


def idf_of(df, n):
    """Inverse document frequency: a term found in every description weighs 1, a rare one up to about 9. Rounded as it is stored."""
    return np.round(np.log((1 + n) / (1 + np.asarray(df, np.float64))) + 1, 4)


def tfidf(counts, idf):
    """1 + ln(count), times the IDF, and then every row scaled to length 1."""
    x = sparse.csr_array(counts, dtype=np.float64, copy=True)
    x.data = (1 + np.log(x.data)) * idf[x.indices]
    length = np.sqrt(np.asarray(x.multiply(x).sum(1)).ravel())
    length[length == 0] = 1
    return sparse.diags_array(1 / length) @ x


def softmax(scores):
    e = np.exp(scores - scores.max(1, keepdims=True))
    return e / e.sum(1, keepdims=True)


def quantize(w):
    """One byte per weight: each class row keeps its largest value as a scale, every weight becomes a whole number from -127 to 127."""
    scale = (np.abs(w).max(1, keepdims=True) / 127).astype(np.float32)
    q = np.round(w / scale).astype(np.int8)
    return q, scale


def report(true, guess, k):
    """Accuracy, macro-F1, and precision, recall and F1 for each class."""
    table = np.bincount(true * k + guess, minlength=k * k).reshape(k, k)
    hit = np.diag(table).astype(np.float64)
    said, real = table.sum(0), table.sum(1)
    p = np.divide(hit, said, out=np.zeros(k), where=said > 0)
    r = np.divide(hit, real, out=np.zeros(k), where=real > 0)
    f = np.divide(2 * p * r, p + r, out=np.zeros(k), where=p + r > 0)
    return {'accuracy': float(hit.sum() / table.sum()), 'macro F1': float(f.mean()), 'precision': p, 'recall': r, 'F1': f, 'table': table}
