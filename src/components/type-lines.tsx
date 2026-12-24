'use client';
import { useEffect, useRef, type ReactNode } from 'react';

const PER_LETTER = 26;

/**
 * Types every `[data-type-line]` inside once, in order, when it first scrolls into view.
 * The text itself never changes: a highlight makes the part that is still to come transparent.
 */
export function TypeLines({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const lines = ref.current?.querySelectorAll<HTMLElement>('[data-type-line]');
    if (!lines?.length || !('highlights' in CSS) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rest = new Highlight();
    CSS.highlights.set('untyped', rest);
    const waiting = new Map<Element, Range>();
    const queue: HTMLElement[] = [];
    let timer = 0;

    const type = () => {
      const line = queue[0];
      const range = line && waiting.get(line);
      if (!line || !range) { timer = 0; return; }
      const next = range.startOffset + 1;
      if (next > (range.endContainer.textContent ?? '').length) {
        delete line.dataset.caret;
        rest.delete(range);
        queue.shift();
        timer = window.setTimeout(type, 160);
        return;
      }
      // The cursor stands on the letter that comes next.
      const at = document.createRange();
      at.setStart(range.startContainer, next - 1);
      at.setEnd(range.startContainer, next);
      const letter = at.getBoundingClientRect(), box = line.getBoundingClientRect();
      line.style.setProperty('--caret-x', `${letter.right - box.left}px`);
      line.style.setProperty('--caret-y', `${letter.top - box.top}px`);
      line.dataset.caret = '';
      rest.delete(range);
      range.setStart(range.startContainer, next);
      rest.add(range);
      timer = window.setTimeout(type, PER_LETTER);
    };

    const seen = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        const line = target as HTMLElement, text = line.firstChild;
        if (!isIntersecting) {
          if (waiting.has(line) || !text) continue;
          const range = document.createRange();
          range.selectNodeContents(text);
          waiting.set(line, range);
          rest.add(range);
          continue;
        }
        seen.unobserve(line);
        if (waiting.has(line)) queue.push(line); // otherwise it was on screen from the start and stays as it is
      }
      if (queue.length && !timer) timer = window.setTimeout(type, 140);
    }, { rootMargin: '0px 0px -10% 0px' });
    lines.forEach((line) => seen.observe(line));
    return () => {
      seen.disconnect();
      clearTimeout(timer);
      CSS.highlights.delete('untyped');
    };
  }, []);
  return <div ref={ref}>{children}</div>;
}
