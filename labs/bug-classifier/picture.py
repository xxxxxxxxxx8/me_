"""python picture.py OUT FILE.svg   Draws the 2026 confusion matrix from OUT/results.json.

One row for each class in NVD, one column for each answer of the model. A cell holds the share of its row, in percent, and its blue
gets lighter as the share grows (on a square-root scale, so that a few percent still show). Turn it into a picture with sharp, for
example `node -e "require('sharp')('confusion.svg').webp().toFile('confusion.webp')"` in a folder where sharp is installed.
"""
import json, sys
import numpy as np

out, path = sys.argv[1:3]
results = json.load(open(f'{out}/results.json'))
table = np.array(results['confusion'], np.float64)
classes = [c['class'] for c in results['classes']]
share = table / table.sum(1, keepdims=True)
K = len(classes)

GROUND, EMPTY, LABEL, QUIET, DARK = '#12161a', '#1d2328', '#c9cdd1', '#9aa1a8', '#12161a'
RAMP = ['#182230', '#0e3d7e', '#1757ac', '#2370cd', '#338ced', '#6aabf1', '#9dc8f7', '#cce3fd']  # one blue, from near the ground to light


def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float64) / 255
def linear(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def light(c): return float(linear(c) @ [0.2126, 0.7152, 0.0722])
def contrast(a, b): return (max(light(a), light(b)) + 0.05) / (min(light(a), light(b)) + 0.05)
def hexed(c): return '#' + ''.join(f'{round(float(v) * 255):02x}' for v in c)


def colour(t):
    """t from 0 to 1 along the ramp, mixed between its two nearest steps."""
    at = t * (len(RAMP) - 1)
    i = min(int(at), len(RAMP) - 2)
    return rgb(RAMP[i]) * (1 - (at - i)) + rgb(RAMP[i + 1]) * (at - i)


PITCH, GAP, LEFT, TOP = 32, 2, 230, 236
right, bottom = LEFT + K * PITCH, TOP + K * PITCH
W, H = 1000, bottom + 92
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="DejaVu Sans, sans-serif">',
       f'<rect width="{W}" height="{H}" fill="{GROUND}"/>',
       f'<text x="16" y="{TOP - 44}" font-size="14" fill="{LABEL}">Rows: the class in NVD</text>',
       f'<text x="16" y="{TOP - 22}" font-size="14" fill="{LABEL}">Columns: the model\'s answer</text>',
       f'<text x="{W - 12}" y="{TOP - 10}" font-size="13" fill="{QUIET}" text-anchor="end">CVEs</text>']
for k, name in enumerate(classes):
    y = TOP + k * PITCH + PITCH / 2 + 5
    svg.append(f'<text x="{LEFT - 10}" y="{y}" font-size="14" fill="{LABEL}" text-anchor="end">{name}</text>')
    svg.append(f'<text x="{W - 12}" y="{y}" font-size="13" fill="{QUIET}" text-anchor="end">{int(table[k].sum()):,}</text>')
    x = LEFT + k * PITCH + PITCH / 2 + 5
    svg.append(f'<text transform="translate({x} {TOP - 10}) rotate(-90)" font-size="14" fill="{LABEL}">{name}</text>')
    for j in range(K):
        v, cx, cy = share[k, j], LEFT + j * PITCH, TOP + k * PITCH
        fill = colour(np.sqrt(v)) if v > 0 else rgb(EMPTY)
        svg.append(f'<rect x="{cx}" y="{cy}" width="{PITCH - GAP}" height="{PITCH - GAP}" fill="{hexed(fill)}"/>')
        if v >= 0.01:
            ink = DARK if contrast(fill, rgb(DARK)) > contrast(fill, rgb('#ffffff')) else '#ffffff'
            svg.append(f'<text x="{cx + (PITCH - GAP) / 2}" y="{cy + PITCH / 2 + 3.5}" font-size="12" fill="{ink}" text-anchor="middle">{round(v * 100)}</text>')

# The key: the ramp with a few marks.
y0 = bottom + 26
svg.append(f'<text x="20" y="{y0 + 12}" font-size="13" fill="{QUIET}">Each cell is the share of its row in percent, written from 1 up. Grey cells are 0.</text>')
x0, width = LEFT + 360, right - LEFT - 360
for i in range(120):
    svg.append(f'<rect x="{x0 + i * width / 120:.2f}" y="{y0}" width="{width / 120 + 0.6:.2f}" height="14" fill="{hexed(colour(i / 119))}"/>')
for p in (1, 10, 25, 50, 100):
    x = x0 + np.sqrt(p / 100) * width
    svg.append(f'<rect x="{x - 0.5:.1f}" y="{y0 + 14}" width="1" height="6" fill="{QUIET}"/>')
    svg.append(f'<text x="{x:.1f}" y="{y0 + 36}" font-size="12" fill="{QUIET}" text-anchor="middle">{p}%</text>')
svg.append('</svg>')
open(path, 'w').write('\n'.join(svg))
print(path, f'{W}x{H}')
