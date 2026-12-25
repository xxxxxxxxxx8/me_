import Link from 'next/link';
import type { Settings } from '@/lib/types';
import { ProfileLinks } from './profile-links';

export function SiteFooter({ settings, nav }: { settings: Settings; nav: { href: string; label: string }[] }) {
  return (
    <footer className="foot">
      <p className="foot-name">{settings.handle}</p>
      <ProfileLinks links={settings.links} className="foot-links foot-profiles" />
      <ul className="foot-links">
        {nav.map((n) => <li key={n.href}><Link href={n.href}>{n.label}</Link></li>)}
        <li><a href="/feed.xml">RSS feed</a></li>
        <li><a href="/.well-known/security.txt">security.txt</a></li>
        <li><Link href="/admin" prefetch={false} rel="nofollow">Sign in</Link></li>
      </ul>
      {settings.hero ? null : (
        <p className="foot-credit">
          The artwork is fan art of Gabimaru from Hell&rsquo;s Paradise, a manga by Yuji Kaku. The artist&rsquo;s signature is left in place, and
          all rights stay with the artist.
        </p>
      )}
    </footer>
  );
}
