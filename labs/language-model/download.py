"""Downloads the NVD yearly feeds and keeps, for each CVE, its day, its CWE numbers, its score and its English description.

Usage: python download.py FOLDER 2021 2026
Writes FOLDER/2021.jsonl and so on, one CVE per line. A feed is read one CVE at a time, never as a whole file in memory.
"""
import io, json, re, sys, urllib.request, zipfile
from pathlib import Path

FEED = 'https://nvd.nist.gov/feeds/json/cve/2.0/nvdcve-2.0-{}.json.zip'
decode = json.JSONDecoder().raw_decode


def records(name):
    with zipfile.ZipFile(name) as z, z.open(z.namelist()[0]) as raw:
        text = io.TextIOWrapper(raw, encoding='utf-8')
        buf = text.read(1 << 20)
        while '"vulnerabilities"' not in buf: buf += text.read(1 << 20)
        pos = buf.index('[', buf.index('"vulnerabilities"')) + 1
        gap = re.compile(r'[\s,]*')
        while True:
            while True:
                start = gap.match(buf, pos).end()
                if start < len(buf) and buf[start] == ']': return
                try: item, end = decode(buf, start); break
                except ValueError:
                    more = text.read(1 << 20)
                    if not more: raise
                    buf, pos = buf[start:] + more, 0
            pos = end
            yield item['cve']


def keep(c):
    if c.get('vulnStatus') == 'Rejected': return None
    text = next((d['value'] for d in c['descriptions'] if d['lang'] == 'en'), '')
    if not text or text.startswith(('** REJECT', 'Rejected reason')): return None
    cwe = sorted({d['value'] for w in c.get('weaknesses', []) for d in w['description'] if re.fullmatch(r'CWE-\d+', d['value'])})
    score = max((m['cvssData']['baseScore'] for k, v in c.get('metrics', {}).items() if k.startswith(('cvssMetricV3', 'cvssMetricV4')) for m in v), default=None)
    return {'id': c['id'], 'day': c['published'][:10], 'cwe': cwe, 'score': score, 'text': ' '.join(text.split())}


if __name__ == '__main__':
    folder, first, last = Path(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])
    folder.mkdir(parents=True, exist_ok=True)
    for year in range(first, last + 1):
        zipped = folder / f'{year}.json.zip'
        urllib.request.urlretrieve(FEED.format(year), zipped)
        n = 0
        with open(folder / f'{year}.jsonl', 'w') as out:
            for c in records(zipped):
                if (row := keep(c)):
                    out.write(json.dumps(row, ensure_ascii=False) + '\n'); n += 1
        zipped.unlink()
        print(year, n, 'descriptions')
