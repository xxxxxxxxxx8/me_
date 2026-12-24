import { getPublished, getSettings } from '@/lib/data';
import { shareImage } from '@/lib/og';
import { isRepo } from '@/lib/repos';

export async function GET(_: Request, { params }: { params: Promise<{ repo: string; slug: string }> }) {
  const { repo, slug } = await params;
  const [post, { handle }] = await Promise.all([isRepo(repo) ? getPublished(repo, slug) : null, getSettings()]);
  return post ? shareImage(post.title, handle) : new Response('Not found', { status: 404 });
}
