/**
 * The 42 common core, circle by circle, with the page each project has on this site.
 * `at` is where it sits on its circle, in degrees, the same place as on the school's own map.
 */
export type CorePart = { name: string; at: number; slug?: string; kind?: 'exam' | 'modules' | 'last'; label?: 'n' | 's' | 'e' | 'w' };

export const CORE: CorePart[][] = [
  [{ name: 'Libft', at: 0, slug: 'c-library' }],
  [
    { name: 'ft_printf', at: 330, slug: 'printf', label: 'n' },
    { name: 'get_next_line', at: 210, slug: 'line-reader', label: 'n' },
    { name: 'Born2beroot', at: 90, label: 's' },
  ],
  [
    { name: 'push_swap', at: 231, slug: 'sorting-with-two-stacks', label: 'n' },
    { name: 'minitalk', at: 312, slug: 'messages-over-signals', label: 'n' },
    { name: 'so_long', at: 359, slug: 'tile-game', label: 'n' },
    { name: 'Exam 02', at: 87, kind: 'exam' },
  ],
  [
    { name: 'minishell', at: 35, slug: 'unix-shell', label: 's' },
    { name: 'Philosophers', at: 155, slug: 'dining-philosophers', label: 's' },
    { name: 'Exam 03', at: 275, kind: 'exam' },
  ],
  [
    { name: 'cub3D', at: 205, slug: '3d-maze', label: 'n' },
    { name: 'NetPractice', at: 120, slug: 'network-puzzles', label: 's' },
    { name: 'C++ 00 to 04', at: 300, slug: 'cpp-modules', kind: 'modules', label: 'n' },
    { name: 'Exam 04', at: 30, kind: 'exam' },
  ],
  [
    { name: 'Inception', at: 60, slug: 'web-stack-in-containers', label: 's' },
    { name: 'ft_irc', at: 237, slug: 'irc-server', label: 'n' },
    { name: 'C++ 05 to 09', at: 150, slug: 'cpp-modules', kind: 'modules', label: 's' },
    { name: 'Exam 05', at: 330, kind: 'exam' },
  ],
  [
    { name: 'ft_transcendence', at: 40, kind: 'last', label: 's' },
    { name: 'Exam 06', at: 160, kind: 'exam' },
  ],
];

/** Where a project was made, for its own page. */
export function madeAt(slug: string): { name: string; href: string } | null {
  const circles = CORE.flatMap((parts, n) => (parts.some((p) => p.slug === slug) ? [n] : []));
  if (circles.length) return { name: `42, circle ${circles.join(' and ')}`, href: '/projects#42' };
  return slug === 'stack-language' ? { name: 'ALX', href: '/projects#alx' } : null;
}
