import { getProject, getPublished, getSettings } from '@/lib/data';
import { shareImage } from '@/lib/og';
import { isRepo } from '@/lib/repos';

export async function GET(_: Request, { params }: { params: Promise<{ repo: string; slug: string }> }) {
  const { repo, slug } = await params;
  const [title, { handle }] = await Promise.all([
    repo === 'projects' ? getProject(slug).then((p) => p?.name) : isRepo(repo) ? getPublished(repo, slug).then((p) => p?.title) : undefined,
    getSettings(),
  ]);
  return title ? shareImage(title, handle) : new Response('Not found', { status: 404 });
}
