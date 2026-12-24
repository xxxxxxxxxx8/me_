import { listProjects, listPublished } from '@/lib/data';

/** Everything the search box looks through. Published content only. */
export async function GET() {
  const [posts, projects] = await Promise.all([listPublished(), listProjects()]);
  return Response.json(
    [
      ...posts.map((p) => ({ url: `/${p.repo}/${p.slug}`, repo: p.repo, name: p.slug, title: p.title, summary: p.summary, tags: p.tags })),
      ...projects.map((p) => ({ url: `/projects/${p.slug}`, repo: p.group, name: p.slug, title: p.name, summary: p.summary, tags: p.stack })),
    ],
    { headers: { 'cache-control': 'public, max-age=60' } },
  );
}
