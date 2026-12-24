'use client';
import { useEffect, useRef, useState } from 'react';

type Day = { day: string; n: number };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (iso: string) => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const reads = (n: number) => `${n.toLocaleString('en')} ${n === 1 ? 'read' : 'reads'}`;

/** A round number at or above the busiest day that halves cleanly. */
function ceiling(max: number) {
  const step = 10 ** Math.floor(Math.log10(Math.max(max, 1)));
  const top = [1, 2, 4, 5, 10].map((m) => m * step).find((v) => v >= max)!;
  return Math.max(2, top % 2 ? top + 1 : top);
}

export function ReadsChart({ data }: { data: Day[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry!.contentRect.width))));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const H = 200, left = 34, top = 20, bottom = 26;
  const plot = H - top - bottom, base = top + plot;
  const peak = Math.max(...data.map((d) => d.n));
  const max = ceiling(peak);
  const band = (width - left) / data.length;
  const bar = Math.min(24, Math.max(3, band - 4));
  const x = (i: number) => left + i * band + (band - bar) / 2;
  const h = (n: number) => (n / max) * plot;
  const total = data.reduce((sum, d) => sum + d.n, 0);
  const peakAt = data.findLastIndex((d) => d.n === peak);
  const column = (i: number, n: number) => {
    const r = Math.min(4, bar / 2, h(n)), y = base - h(n);
    return `M${x(i)} ${base}V${y + r}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}V${base}z`;
  };
  const ticks = [0, Math.floor((data.length - 1) / 2), data.length - 1];

  return (
    <figure className="chart">
      <figcaption>
        <h2>Reads in the last 30 days</h2>
        <p>{reads(total)}. Your own visits don&rsquo;t count while you are signed in.</p>
      </figcaption>
      <div className="chart-plot" ref={box}>
        <svg
          width={width} height={H} role="img" tabIndex={0}
          aria-label={`Reads per day. ${reads(total)} in total, most on ${short(data[peakAt]!.day)} with ${peak}. Use the arrow keys to read each day.`}
          onKeyDown={(e) => {
            const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (move) { e.preventDefault(); setActive((a) => Math.min(data.length - 1, Math.max(0, (a ?? data.length - 1 - (move < 0 ? 0 : 1)) + move))); }
            if (e.key === 'Escape') setActive(null);
          }}
          onBlur={() => setActive(null)} onPointerLeave={() => setActive(null)}
        >
          {[max, max / 2].map((v) => (
            <g key={v}>
              <line className="chart-grid" x1={left} x2={width} y1={base - h(v)} y2={base - h(v)} />
              <text className="chart-tick" x={left - 8} y={base - h(v) + 4} textAnchor="end">{v}</text>
            </g>
          ))}
          <line className="chart-base" x1={left} x2={width} y1={base + 0.5} y2={base + 0.5} />
          {data.map((d, i) => (
            <g key={d.day}>
              {d.n ? <path className={`chart-bar${active === i ? ' is-on' : ''}`} d={column(i, d.n)} /> : null}
              <rect className="chart-hit" x={left + i * band} y={top} width={band} height={plot} onPointerEnter={() => setActive(i)} />
            </g>
          ))}
          {active === null ? <text className="chart-cap" x={x(peakAt) + bar / 2} y={base - h(peak) - 6} textAnchor="middle">{peak}</text> : null}
          {ticks.map((i, n) => (
            <text key={i} className="chart-tick" x={n === 0 ? left : n === 2 ? width : x(i) + bar / 2} y={H - 7} textAnchor={n === 0 ? 'start' : n === 2 ? 'end' : 'middle'}>
              {short(data[i]!.day)}
            </text>
          ))}
        </svg>
        {active !== null ? (
          <div className="chart-tip" role="status" style={{ left: Math.min(width - 60, Math.max(60, x(active) + bar / 2)), top: Math.max(0, base - h(data[active]!.n) - 58) }}>
            <b>{reads(data[active]!.n)}</b><span>{short(data[active]!.day)}</span>
          </div>
        ) : null}
      </div>
      <details>
        <summary>Show as a table</summary>
        <table className="grid">
          <thead><tr><th scope="col">Day</th><th scope="col" className="num">Reads</th></tr></thead>
          <tbody>{data.filter((d) => d.n).reverse().map((d) => <tr key={d.day}><td>{short(d.day)}</td><td className="num">{d.n}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
