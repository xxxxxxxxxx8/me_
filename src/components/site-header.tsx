'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { OPEN_SEARCH } from './prompt';

export type NavItem = { href: string; label: string };

export function SiteHeader({ handle, nav }: { handle: string; nav: NavItem[] }) {
  const pathname = usePathname();
  // Remember where the menu was opened, so moving to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  return (
    <header className="bar" onKeyDown={(e) => e.key === 'Escape' && setOpenOn(null)}>
      <Link className="bar-name" href="/">{handle}</Link>
      <nav id="site-nav" className={`bar-links${open ? ' is-open' : ''}`} aria-label="Main">
        {nav.map(({ href, label }) => (
          <Link
            key={href} href={href} onClick={() => setOpenOn(null)}
            aria-current={pathname === href || pathname.startsWith(`${href}/`) ? 'page' : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <button type="button" className="bar-button bar-find" onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH))}>
        Search <kbd aria-hidden="true">/</kbd>
      </button>
      <button
        type="button" className="bar-button bar-menu" aria-expanded={open} aria-controls="site-nav"
        onClick={() => setOpenOn(open ? null : pathname)}
      >
        {open ? 'Close' : 'Menu'}
      </button>
    </header>
  );
}
