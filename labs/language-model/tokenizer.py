"""Byte pair encoding from scratch: start with single characters, then keep joining the pair that is seen most often."""
import collections, json, re

# Words keep the space in front of them, numbers are cut into groups of three. No token crosses these borders.
SPLIT = re.compile(r"\n| ?[A-Za-z]+| ?[0-9]{1,3}| ?[^\sA-Za-z0-9]+| ")
END = '<end>'

class Tokenizer:
    def __init__(self, merges):
        self.merges = [tuple(m) for m in merges]
        self.vocab = [END, '\n'] + [chr(c) for c in range(32, 127)] + [a + b for a, b in self.merges]
        self.id = {t: i for i, t in enumerate(self.vocab)}
        self.rank = {m: i for i, m in enumerate(self.merges)}
        self.seen = {}

    def word(self, w):
        """Joins the pair that was learned first, again and again, until no known pair is left."""
        if w not in self.seen:
            parts = list(w)
            while len(parts) > 1:
                best = min(zip(parts, parts[1:]), key=lambda p: self.rank.get(p, 1 << 30))
                if best not in self.rank: break
                out, i = [], 0
                while i < len(parts):
                    if tuple(parts[i:i + 2]) == best: out.append(parts[i] + parts[i + 1]); i += 2
                    else: out.append(parts[i]); i += 1
                parts = out
            self.seen[w] = [self.id[p] for p in parts]
        return self.seen[w]

    def encode(self, text): return [i for w in SPLIT.findall(text) for i in self.word(w)]
    def decode(self, ids): return ''.join(self.vocab[i] for i in ids)
    def save(self, file): json.dump(self.merges, open(file, 'w'))
    @classmethod
    def load(cls, file): return cls(json.load(open(file)))

def train(texts, size):
    words = collections.Counter(w for t in texts for w in SPLIT.findall(t))
    parts = {w: list(w) for w in words}
    count, where = collections.Counter(), collections.defaultdict(set)
    for w, p in parts.items():
        for pair in zip(p, p[1:]): count[pair] += words[w]; where[pair].add(w)
    merges = []
    while len(merges) < size - 97:
        best = max(count, key=lambda p: (count[p], p))
        if count[best] < 2: break
        merges.append(best)
        # Only the words that hold this pair change, so only they are counted again.
        for w in list(where[best]):
            p = parts[w]
            for pair in zip(p, p[1:]): count[pair] -= words[w]; where[pair].discard(w)
            out, i = [], 0
            while i < len(p):
                if tuple(p[i:i + 2]) == best: out.append(p[i] + p[i + 1]); i += 2
                else: out.append(p[i]); i += 1
            parts[w] = out
            for pair in zip(out, out[1:]): count[pair] += words[w]; where[pair].add(w)
    return Tokenizer(merges)
