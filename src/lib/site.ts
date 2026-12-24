export function siteUrl(): string {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (process.env.SITE_URL || (host ? `https://${host}` : 'http://localhost:3000')).replace(/\/+$/, '');
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-10-26" to "26 October 2026", without a time zone getting in the way. */
export function longDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${y}`;
}

/** Package-style version from a date: "2026.10.26". */
export const version = (iso: string) => iso.slice(0, 10).replaceAll('-', '.');

export const minutes = (words: number) => Math.max(1, Math.round(words / 200));

/** Where a project sits on the projects page. */
export const projectAnchor = (p: { id: string; name: string }) => slugify(p.name) || p.id;

export function slugify(text: string): string {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
}
