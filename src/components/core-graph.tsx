'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CORE, type CorePart } from '@/lib/school';

const MID = 320, STEP = 47;
const radius = (circle: number) => (circle ? 18 + circle * STEP : 0);
const round = (n: number) => Math.round(n * 10) / 10;

/** Where a project sits, and where its name goes. */
function place(part: CorePart, circle: number) {
  const angle = (part.at * Math.PI) / 180, x = round(MID + radius(circle) * Math.cos(angle)), y = round(MID + radius(circle) * Math.sin(angle));
  const size = part.kind === 'last' ? 27 : part.kind === 'modules' ? 21 : circle ? 16 : 27;
  const side = part.label ?? 's';
  return {
    x, y, size,
    labelX: side === 'e' ? x + size + 7 : side === 'w' ? x - size - 7 : x,
    labelY: side === 'n' ? y - size - 8 : side === 's' ? y + size + 17 : y + 4,
    anchor: side === 'e' ? 'start' as const : side === 'w' ? 'end' as const : 'middle' as const,
  };
}

/** Five small dots, one for each C++ module. */
const DOTS = [0, 1, 2, 3, 4].map((i) => ({ x: round(14 * Math.sin((i * 2 * Math.PI) / 5)), y: round(-14 * Math.cos((i * 2 * Math.PI) / 5)) }));

/**
 * The 42 common core as circles, with the same projects as a list beside it.
 * Pointing at a project in one of them lights it up in the other. The list alone says everything, so the drawing is hidden from screen readers.
 */
export function CoreGraph({ pages, children }: { pages: Record<string, string>; children: React.ReactNode }) {
  const [on, setOn] = useState<string | null>(null);
  const lit = CORE.flat().find((p) => p.name === on);
  const light = (name: string) => ({ onPointerEnter: () => setOn(name), onPointerLeave: () => setOn(null) });
  const href = (part: CorePart) => (part.slug && pages[part.slug] ? `/projects/${part.slug}` : null);

  return (
    <div className="core">
      <div className="core-map">
        <svg viewBox="0 0 640 640" aria-hidden="true">
          {CORE.map((_, n) => (n ? <circle key={n} className={`core-ring is-${n}`} cx={MID} cy={MID} r={radius(n)} pathLength={1} /> : null))}
          {CORE.map((parts, n) => parts.map((part) => {
            const at = place(part, n), to = href(part);
            const shape = (
              <>
                {part.kind === 'exam' ? <rect x={at.x - 21} y={at.y - 9} width={42} height={18} rx={9} /> : null}
                {part.kind === 'modules' ? DOTS.map((d, i) => <circle key={i} cx={round(at.x + d.x)} cy={round(at.y + d.y)} r={7.5} />) : null}
                {part.kind === 'exam' || part.kind === 'modules' ? null : <circle cx={at.x} cy={at.y} r={at.size} />}
                {part.kind === 'exam' ? null : <text x={n ? at.labelX : at.x} y={n ? at.labelY : at.y + 4.5} textAnchor={at.anchor}>{part.name}</text>}
              </>
            );
            return (
              <g key={part.name} className={`core-part is-${n}${on === part.name ? ' is-on' : ''}${part.kind === 'exam' ? ' is-exam' : ''}`} {...light(part.name)}>
                {to ? <Link href={to} tabIndex={-1}>{shape}</Link> : shape}
              </g>
            );
          }))}
        </svg>
        <p className="core-say" aria-hidden="true">
          {lit ? <><b>{lit.name}</b> {(lit.slug && pages[lit.slug]) || (lit.kind === 'exam' ? 'Hours alone at a computer without internet. A program checks every answer.' : lit.kind === 'last' ? 'The last project of the common core, a web app built by a team.' : 'A small Linux server, set up by hand and locked down.')}</> : 'Every dot is a project that other students tested before it counted.'}
        </p>
      </div>
      <div className="core-side">
        {children}
        <ol className="core-list" start={0}>
          {CORE.map((parts, n) => (
            <li key={n}>
              <b aria-hidden="true">{n}</b>
              <span className="sr-only">Circle {n}: </span>
              <span className="core-items">{parts.map((part) => {
                const to = href(part);
                return (
                  <span key={part.name} className={`core-item${on === part.name ? ' is-on' : ''}${part.kind === 'exam' ? ' is-exam' : ''}`} {...light(part.name)}>
                    {to ? <Link href={to} onFocus={() => setOn(part.name)} onBlur={() => setOn(null)}>{part.name}</Link> : part.name}
                  </span>
                );
              })}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
