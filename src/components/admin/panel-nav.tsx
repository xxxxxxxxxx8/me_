'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function PanelNav({ unread, drafts }: { unread: number; drafts: number }) {
  const pathname = usePathname();
  const items = [
    ['/admin', 'Overview', 0], ['/admin/posts', 'Write-ups', drafts], ['/admin/projects', 'Projects', 0],
    ['/admin/images', 'Images', 0], ['/admin/messages', 'Messages', unread], ['/admin/settings', 'Settings', 0],
  ] as const;
  return (
    <nav className="side-nav" aria-label="Dashboard">
      {items.map(([href, label, count]) => (
        <Link key={href} href={href} aria-current={(href === '/admin' ? pathname === href : pathname.startsWith(href)) ? 'page' : undefined}>
          {label}{count ? <span className="count">{count}<span className="sr-only">{label === 'Messages' ? ' unread' : ' drafts'}</span></span> : null}
        </Link>
      ))}
    </nav>
  );
}
