'use client';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { startBytes } from './hero-bytes';
import { startName } from './hero-name';

/** The opening plays once per visit, not every time somebody comes back to the front page. */
let played = false;

/** The hero shell: the opening, the window under the mouse, and a little depth between name and figure. */
export function HeroMotion({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const hero = ref.current;
    if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (played) hero.dataset.seen = '';
    const name = startName(hero);
    const stop = startBytes(hero, !played, () => { played = true; name.begin(); });
    if (played) name.begin();

    const roomy = matchMedia('(min-width: 761px)');
    let frame = 0;
    const move = (e: PointerEvent) => {
      if (!roomy.matches || e.pointerType !== 'mouse') return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = hero.getBoundingClientRect();
        hero.style.setProperty('--px', ((e.clientX - box.left) / box.width - 0.5).toFixed(3));
      });
    };
    hero.addEventListener('pointermove', move);
    return () => {
      stop();
      name.stop();
      cancelAnimationFrame(frame);
      hero.removeEventListener('pointermove', move);
    };
  }, []);
  return <section ref={ref} className="hero">{children}</section>;
}
