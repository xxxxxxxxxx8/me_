import { isAdmin } from '@/lib/auth';
import { adminPosts, adminProjects, adminSettings } from '@/lib/data';

/** Write-ups, projects and settings as one file. Pictures, messages and hidden words stay out. */
export async function GET() {
  if (!(await isAdmin())) return new Response('Not found', { status: 404 });
  const [posts, projects, settings] = await Promise.all([adminPosts(), adminProjects(), adminSettings()]);
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify({ exportedOn: day, settings, projects, posts }, null, 2), {
    headers: { 'content-type': 'application/json', 'content-disposition': `attachment; filename="portfolio-${day}.json"`, 'cache-control': 'no-store' },
  });
}
