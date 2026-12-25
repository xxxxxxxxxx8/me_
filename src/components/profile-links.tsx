import { safeHref } from '@/lib/urls';
import type { Settings } from '@/lib/types';
import { SmartLink } from './smart-link';

/** My accounts on other sites. rel="me" says that the page behind the link belongs to the same person. */
export function ProfileLinks({ links, className }: { links: Settings['links']; className?: string }) {
  const usable = links.filter((l) => safeHref(l.url));
  if (!usable.length) return null;
  return (
    <ul className={className} aria-label="My profiles">
      {usable.map((l) => <li key={l.url}><SmartLink href={l.url} rel="me noopener noreferrer">{l.label}</SmartLink></li>)}
    </ul>
  );
}
