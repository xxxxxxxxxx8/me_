import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PostList } from '@/components/post-row';
import { getSettings, listPublished, type PostCard } from '@/lib/data';
import { CATEGORIES, isRepo, REPOS } from '@/lib/repos';
import { slugify } from '@/lib/site';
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

/** Training is sorted by the platform a challenge comes from. */
function byPlatform(posts: PostCard[]): [string, PostCard[]][] {
  const shelves = new Map<string, PostCard[]>();
  for (const p of posts) {
    const name = p.facts.find((f) => f.label === 'Platform')?.value ?? 'More';
    shelves.set(name, [...(shelves.get(name) ?? []), p]);
  }
  return [...shelves];
}

function TrainingIndex({ posts }: { posts: PostCard[] }) {
  return (
    <section id="training" className="shelf" aria-labelledby="kind-training">
      <div className="shelf-head">
        <h2 id="kind-training">{REPOS.training.name}</h2>
        <p>{REPOS.training.intro}</p>
        <Link href="/training">All {posts.length} training write-ups</Link>
      </div>
      <dl className="groups is-index">
        {byPlatform(posts).map(([name, list]) => (
          <div key={name}>
            <dt>{name}</dt>
            {list.map((p) => <dd key={p.slug}><Link href={`/training/${p.slug}`}>{p.title}</Link></dd>)}
          </div>
        ))}
      </dl>
    </section>
  );
}

export default async function RepoPage({ params }: Props) {
  const { repo } = await params;
  if (!isRepo(repo)) notFound();
  const [all, { team }] = await Promise.all([listPublished(), getSettings()]);
  const posts = all.filter((p) => p.repo === repo);
  const kind = (tags: string[]) => Object.keys(CATEGORIES).find((c) => tags.includes(c)) ?? 'more';
  const groups = repo === 'training'
    ? byPlatform(posts).map(([name, list]) => ({ key: slugify(name), name, posts: list }))
    : Object.entries({ ...CATEGORIES, more: 'More' }).map(([key, name]) => ({ key, name, posts: posts.filter((p) => kind(p.tags) === key) })).filter((g) => g.posts.length);
  const training = repo === 'ctf' ? all.filter((p) => p.repo === 'training') : [];
  const jumps = [...groups.map((g) => ({ key: g.key, name: g.name, n: g.posts.length })), ...(training.length ? [{ key: 'training', name: REPOS.training.name, n: training.length }] : [])];

  return (
    <div className="page">
      <header className="page-head">
        <h1>{REPOS[repo].name}</h1>
        <p>{REPOS[repo].intro}</p>
      </header>
      {(repo === 'ctf' || repo === 'training') && jumps.length > 1 ? (
        <nav className="tags" aria-label="On this page">
          {jumps.map((j) => <a key={j.key} href={`#${j.key}`}>{j.name} <span>{j.n}</span></a>)}
        </nav>
      ) : null}
      {repo === 'ctf' || repo === 'training' ? (
        <div className="shelves">
          {repo === 'ctf' && team.name ? <Team team={team} /> : null}
          {groups.map((g) => (
            <section key={g.key} id={g.key} className="shelf" aria-labelledby={`kind-${g.key}`}>
              <div className="shelf-head"><h2 id={`kind-${g.key}`}>{g.name}</h2></div>
              <PostList posts={g.posts} />
            </section>
          ))}
          {training.length ? <TrainingIndex posts={training} /> : null}
        </div>
      ) : posts.length ? <PostList posts={posts} level={2} /> : null}
      {posts.length ? null : <p className="empty">Nothing here yet. The first one is on its way.</p>}
    </div>
  );
}
