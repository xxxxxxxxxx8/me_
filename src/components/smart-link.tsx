import Link from 'next/link';
import type { ComponentProps } from 'react';
import { isFile, safeHref } from '@/lib/urls';

/** Client-side navigation for pages on this site, a plain link for the rest, and plain text for anything unsafe. */
export function SmartLink({ href, children, ...rest }: ComponentProps<'a'>) {
  const safe = safeHref(href ?? '');
  if (!safe) return <span>{children}</span>;
  if (safe.startsWith('/') && !isFile(safe)) return <Link href={safe} {...rest}>{children}</Link>;
  return <a href={safe} {...(/^https?:/.test(safe) ? { rel: 'noopener noreferrer' } : {})} {...rest}>{children}</a>;
}
