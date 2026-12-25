"""Draws how many numbers each model learned, on a log scale, as an SVG. python sizes.py > sizes.svg"""
from math import log10

# Numbers each model learned: the GPT papers and the gpt-oss model card. GPT-4 and later: not published.
ROWS = [
    ('GPT', 2018, 117e6, None, '117 million'),
    ('GPT-2', 2019, 1.5e9, None, '1.5 billion'),
    ('GPT-3', 2020, 175e9, None, '175 billion'),
    ('GPT-4 and later', 2023, None, None, 'not published'),
    ('gpt-oss-120b', 2025, 117e9, 5.1e9, '117 billion, 5.1 billion for each token'),
    ('My model', 2026, 0.92e6, None, '0.92 million'),
]
W, H, LEFT, RIGHT, TOP, ROW = 1800, 730, 330, 300, 60, 96
LOW, HIGH = 5, 12  # 100 thousand to 1 trillion
BG, GRID, INK, DIM, DOT = '#12161a', '#2a3138', '#d6d1d9', '#8b949c', '#f4716a'
TICKS = {6: '1 million', 7: '10 million', 8: '100 million', 9: '1 billion', 10: '10 billion', 11: '100 billion', 12: '1 trillion'}

x = lambda v: LEFT + (log10(v) - LOW) / (HIGH - LOW) * (W - LEFT - RIGHT)
out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="DejaVu Sans">',
       f'<rect width="{W}" height="{H}" fill="{BG}"/>']
last = TOP + 30 + ROW * (len(ROWS) - 1)
for p, name in TICKS.items():
    out.append(f'<line x1="{x(10**p):.1f}" y1="{TOP - 10}" x2="{x(10**p):.1f}" y2="{last + 40}" stroke="{GRID}" stroke-width="2"/>')
    out.append(f'<text x="{x(10**p):.1f}" y="{last + 74}" fill="{DIM}" font-size="22" text-anchor="middle">{name}</text>')
for i, (name, year, total, active, label) in enumerate(ROWS):
    y = TOP + 30 + i * ROW
    out.append(f'<text x="40" y="{y - 4}" fill="{INK}" font-size="27" font-weight="bold">{name}</text>')
    out.append(f'<text x="40" y="{y + 26}" fill="{DIM}" font-size="22">{year}</text>')
    if total is None:
        out.append(f'<text x="{LEFT}" y="{y + 8}" fill="{DIM}" font-size="24" font-style="italic">{label}</text>')
        continue
    out.append(f'<line x1="{LEFT}" y1="{y}" x2="{x(total):.1f}" y2="{y}" stroke="{DOT}" stroke-width="3"/>')
    if active:
        out.append(f'<circle cx="{x(active):.1f}" cy="{y}" r="11" fill="{BG}" stroke="{DOT}" stroke-width="4"/>')
        out.append(f'<text x="{x(active):.1f}" y="{y - 24}" fill="{INK}" font-size="22" text-anchor="middle">{label.split(", ")[1]}</text>')
        label = label.split(", ")[0] + ' in all'
    out.append(f'<circle cx="{x(total):.1f}" cy="{y}" r="12" fill="{DOT}"/>')
    out.append(f'<text x="{x(total) + 26:.1f}" y="{y + 8}" fill="{INK}" font-size="24">{label}</text>')
out.append(f'<text x="{LEFT}" y="{last + 118}" fill="{DIM}" font-size="22">Numbers the model learned. Each line of the grid is ten times the one before it.</text>')
out.append('</svg>')
print('\n'.join(out))
