import { listProjects, listPublished } from '@/lib/data';
import { projectAnchor } from '@/lib/site';

/** Everything the search box looks through. Published content only. */
export async function GET() {
  const [posts, projects] = await Promise.all([listPublished(), listProjects()]);
  return Response.json(
    [
      ...posts.map((p) => ({ url: `/${p.repo}/${p.slug}`, repo: p.repo, name: p.slug, title: p.title, summary: p.summary, tags: p.tags })),
      ...projects.map((p) => ({ url: `/projects#${projectAnchor(p)}`, repo: 'project', name: p.name.toLowerCase().replaceAll(' ', '-'), title: p.summary, summary: p.name, tags: p.stack })),
    ],
    { headers: { 'cache-control': 'public, max-age=60' } },
  );
}
