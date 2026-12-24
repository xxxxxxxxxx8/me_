import type { Leak } from '@/lib/opsec';

/** Shows where a hidden word turned up. */
export function LeakList({ leaks }: { leaks: Leak[] }) {
  return (
    <ul className="leaks">
      {leaks.slice(0, 12).map((l, i) => (
        <li key={i}><b>{l.word}</b> in {l.field.toLowerCase()}, line {l.line}: <code>{l.excerpt}</code></li>
      ))}
      {leaks.length > 12 ? <li>and {leaks.length - 12} more</li> : null}
    </ul>
  );
}
