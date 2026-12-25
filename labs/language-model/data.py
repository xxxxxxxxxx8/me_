"""Reads the CVE descriptions and gives each one the plain name of its bug class. Used by the model and by the bug class classifier."""
import glob, json, os, re

DATA = os.environ.get('CVE_DATA', 'data')

# Several numbers of the CWE list describe one kind of bug. A reader knows these names better.
KINDS = {
    'Cross-site scripting': (79, 80, 83, 87),
    'SQL injection': (89, 564),
    'Command injection': (77, 78, 88),
    'Code injection': (94, 95, 96, 1336),
    'Path traversal': (22, 23, 24, 25, 26, 27, 29, 35, 36),
    'Cross-site request forgery': (352,),
    'Broken access control': (284, 285, 639, 862, 863, 425),
    'Broken sign-in': (287, 288, 290, 294, 304, 306, 307, 640, 798),
    'Information leak': (200, 201, 203, 209, 359, 497, 532),
    'Server-side request forgery': (918,),
    'File upload': (434,),
    'Unsafe deserialization': (502,),
    'Open redirect': (601,),
    'XML external entity': (611,),
    'Buffer overflow': (119, 120, 121, 122, 124, 680, 787, 788, 805),
    'Out-of-bounds read': (125, 126, 127),
    'Use after free': (415, 416, 825),
    'Null pointer': (476,),
    'Integer overflow': (190, 191),
    'Race condition': (362, 366, 367),
    'Denial of service': (400, 401, 404, 770, 772, 789, 834, 835, 674, 1333),
}
KIND_OF = {f'CWE-{n}': name for name, numbers in KINDS.items() for n in numbers}

# The tokenizer knows the 95 characters of a US keyboard. A few typographic ones are swapped, the rest goes.
SWAP = str.maketrans({'\u2018': "'", '\u2019': "'", '\u201c': '"', '\u201d': '"', '\u2013': '-', '\u2014': '-', '\u2026': '...', '\u00a0': ' '})
def clean(text):
    return ' '.join(re.sub(r'[^ -~]', '', text.translate(SWAP)).split())

def kind(cwes):
    """The one class all listed numbers agree on, or None."""
    names = {KIND_OF.get(c) for c in cwes}
    return names.pop() if len(names) == 1 else None

def load(first='2016-01-01', last='2026-12-31'):
    """Yields (day, id, class or None, text), oldest file first."""
    for name in sorted(glob.glob(f'{DATA}/*.jsonl')):
        for line in open(name, encoding='utf-8'):
            r = json.loads(line)
            if first <= r['day'] <= last:
                yield r['day'], r['id'], kind(r['cwe']), clean(r['text'])
