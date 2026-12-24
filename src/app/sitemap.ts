import type { MetadataRoute } from 'next';
import { listProjects, listPublished } from '@/lib/data';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, projects] = await Promise.all([listPublished(), listProjects()]);
  const base = siteUrl();
  return [
    ...['', '/writeups', ...new Set(posts.map((p) => `/${p.repo}`)), ...(projects.length ? ['/projects'] : []), '/about', '/contact'].map((path) => ({ url: `${base}${path}` })),
    ...posts.map((p) => ({ url: `${base}/${p.repo}/${p.slug}`, lastModified: p.updatedAt })),
    ...projects.map((p) => ({ url: `${base}/projects/${p.slug}` })),
  ];
}
