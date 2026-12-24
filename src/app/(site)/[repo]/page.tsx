import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostList } from '@/components/post-row';
import { getSettings, listPublished } from '@/lib/data';
import { CATEGORIES, isRepo, REPOS } from '@/lib/repos';
import type { Settings } from '@/lib/types';
import { safeHref } from '@/lib/urls';

type Props = { params: Promise<{ repo: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { repo } = await params;
  if (!isRepo(repo)) return {};
  return { title: REPOS[repo].name, description: REPOS[repo].intro, alternates: { canonical: `/${repo}` } };
}

function Team({ team }: { team: Settings['team'] }) {
  const url = safeHref(team.url);
  return (
    <section className="shelf" aria-labelledby="team">
      <div className="shelf-head">
        <h2 id="team">{team.name}</h2>
        <p>{team.text}</p>
        {url ? <a href={url} rel="noopener noreferrer">All results{url.startsWith('http') ? ` on ${new URL(url).hostname}` : ''}</a> : null}
      </div>
      {team.results.length ? (
        <ul className="scores">
          {team.results.map((r) => (
            <li key={r.event}>
              <b>{r.place}</b>
              <span>{r.event}</span>
              {r.teams ? <small>of {r.teams} teams</small> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default async function RepoPage({ params }: Props) {
  const { repo } = await params;
  if (!isRepo(repo)) notFound();
  const [all, { team }] = await Promise.all([listPublished(), getSettings()]);
  const posts = all.filter((p) => p.repo === repo);
  const kind = (tags: string[]) => Object.keys(CATEGORIES).find((c) => tags.includes(c)) ?? 'more';
  const groups = Object.entries({ ...CATEGORIES, more: 'More' })
    .map(([key, name]) => ({ key, name, posts: posts.filter((p) => kind(p.tags) === key) }))
    .filter((g) => g.posts.length);

  return (
    <div className="page">
      <header className="page-head">
        <h1>{REPOS[repo].name}</h1>
        <p>{REPOS[repo].intro}</p>
      </header>
      {repo === 'ctf' ? (
        <div className="shelves">
          {team.name ? <Team team={team} /> : null}
          {groups.map((g) => (
            <section key={g.key} className="shelf" aria-labelledby={`kind-${g.key}`}>
              <div className="shelf-head"><h2 id={`kind-${g.key}`}>{g.name}</h2></div>
              <PostList posts={g.posts} />
            </section>
          ))}
        </div>
      ) : posts.length ? <PostList posts={posts} level={2} /> : null}
      {posts.length ? null : <p className="empty">Nothing here yet. The first one is on its way.</p>}
    </div>
  );
}
