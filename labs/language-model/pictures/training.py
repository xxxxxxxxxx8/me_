"""Draws the loss during training as an SVG. python training.py OUT_FOLDER/log.json > training.svg"""
import json, sys

log = json.load(open(sys.argv[1]))['log']
raw = [(r['step'], r['train']) for r in log if 'train' in r]
# One batch every 50 steps is noisy: each point is the mean of the last five, 250 steps.
train = [(s, sum(v for _, v in raw[max(0, i - 4):i + 1]) / len(raw[max(0, i - 4):i + 1])) for i, (s, _) in enumerate(raw)]
test = [(r['step'], r['test']) for r in log if 'test' in r]
# The two simple models from export.py, measured on the same test text.
FLOORS = [(6.0938, 'Knows only how often', 'each token comes'), (3.6831, 'Knows which token', 'follows which')]

W, H, LEFT, RIGHT, TOP, BOTTOM = 1600, 820, 110, 380, 50, 110
BG, GRID, INK, DIM, TRAIN, TEST = '#12161a', '#2a3138', '#d6d1d9', '#8b949c', '#4f9fe8', '#e8605a'
LAST, LOW, HIGH = 4000, 1.5, 7.5
x = lambda s: LEFT + s / LAST * (W - LEFT - RIGHT)
y = lambda v: TOP + (HIGH - v) / (HIGH - LOW) * (H - TOP - BOTTOM)
out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="DejaVu Sans">',
       f'<rect width="{W}" height="{H}" fill="{BG}"/>']
for v in range(2, 8):
    out.append(f'<line x1="{LEFT}" y1="{y(v):.1f}" x2="{W - RIGHT}" y2="{y(v):.1f}" stroke="{GRID}" stroke-width="2"/>')
    out.append(f'<text x="{LEFT - 18}" y="{y(v) + 8:.1f}" fill="{DIM}" font-size="24" text-anchor="end">{v}</text>')
for s in range(0, LAST + 1, 1000):
    out.append(f'<text x="{x(s):.1f}" y="{H - BOTTOM + 40}" fill="{DIM}" font-size="24" text-anchor="middle">{s:,}</text>')
out.append(f'<text x="{(LEFT + W - RIGHT) / 2:.1f}" y="{H - 24}" fill="{DIM}" font-size="24" text-anchor="middle">Training steps, 2,048 tokens each</text>')
out.append(f'<text x="{LEFT - 18}" y="{TOP - 16}" fill="{DIM}" font-size="24" text-anchor="end">Loss</text>')
for v, first, second in FLOORS:
    out.append(f'<line x1="{LEFT}" y1="{y(v):.1f}" x2="{W - RIGHT}" y2="{y(v):.1f}" stroke="{DIM}" stroke-width="2" stroke-dasharray="10 8"/>')
    out.append(f'<text x="{W - RIGHT + 16}" y="{y(v) - 6:.1f}" fill="{DIM}" font-size="22">{first}</text>')
    out.append(f'<text x="{W - RIGHT + 16}" y="{y(v) + 22:.1f}" fill="{DIM}" font-size="22">{second}, {v:.2f}</text>')
line = lambda pts: ' '.join(f'{x(s):.1f},{y(v):.1f}' for s, v in pts)
out.append(f'<polyline points="{line(train)}" fill="none" stroke="{TRAIN}" stroke-width="3" stroke-linejoin="round"/>')
out.append(f'<polyline points="{line(test)}" fill="none" stroke="{TEST}" stroke-width="3"/>')
for s, v in test:
    out.append(f'<circle cx="{x(s):.1f}" cy="{y(v):.1f}" r="7" fill="{TEST}" stroke="{BG}" stroke-width="2"/>')
(ts, tv), (es, ev) = train[-1], test[-1]
out.append(f'<text x="{x(ts) + 16:.1f}" y="{y(tv) + 30:.1f}" fill="{INK}" font-size="24">Text it trains on: {tv:.2f}</text>')
out.append(f'<text x="{x(es) + 16:.1f}" y="{y(ev) - 12:.1f}" fill="{INK}" font-size="24">Test, never seen: {ev:.2f}</text>')
out.append('</svg>')
print('\n'.join(out))
