import Link from 'next/link';
import { Hero } from '@/components/hero';
import { PostList } from '@/components/post-row';
import { SmartLink } from '@/components/smart-link';
import { ProjectCards } from '@/components/project-cards';
import { TypeLines } from '@/components/type-lines';
import { getSettings, listProjects, listPublished } from '@/lib/data';
import { GROUP_KEYS, REPO_KEYS, REPOS, type Repo } from '@/lib/repos';

/** The order of the shelves on the front page. */
const ORDER: Repo[] = ['cve', 'bounty', 'htb', 'ctf', 'training'];

export default async function Home() {
  const [settings, posts, projects] = await Promise.all([getSettings(), listPublished(), listProjects()]);
  const shelves = [...ORDER, ...REPO_KEYS.filter((r) => !ORDER.includes(r))]
    .map((repo) => ({ repo, posts: posts.filter((p) => p.repo === repo) }))
    .filter((s) => s.posts.length);
  // One project from every topic, then the next ones, until six are found.
  const byTopic = GROUP_KEYS.map((g) => projects.filter((p) => p.group === g));
  const shown = [0, 1, 2].flatMap((n) => byTopic.flatMap((list) => list.slice(n, n + 1))).slice(0, 6);

  return (
    <>
      <Hero settings={settings} />

      <div className="shelves">
        {settings.honors.length ? (
          <section className="shelf" aria-labelledby="honors">
            <div className="shelf-head">
              <h2 id="honors">Achievements</h2>
              <p>Places in CTFs, and the two schools I finished.</p>
            </div>
            <ul className="honors">
              {settings.honors.map((h) => (
                <li key={`${h.mark} ${h.title}`}>
                  <b>{h.mark}</b>
                  <span>{h.url ? <SmartLink href={h.url}>{h.title}</SmartLink> : h.title}</span>
                  {h.text ? <small>{h.text}</small> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {shelves.map(({ repo, posts: shelf }) => (
          <section key={repo} className="shelf" aria-labelledby={`shelf-${repo}`}>
            <div className="shelf-head">
              <h2 id={`shelf-${repo}`}>{REPOS[repo].name}</h2>
              <p>{REPOS[repo].intro}</p>
              {repo === 'ctf' && settings.team.name ? <p>{settings.team.text}</p> : null}
              {shelf.length > 4 ? <Link href={`/${repo}`}>All {shelf.length} write-ups</Link> : null}
            </div>
            <PostList posts={shelf.slice(0, 4)} />
          </section>
        ))}
      </div>

      {settings.method.length ? (
        <section className="method" aria-labelledby="method">
          <h2 id="method">How I find a bug</h2>
          <TypeLines>
            <ol>
              {settings.method.map((step) => (
                <li key={step.title}>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                  {step.example ? <code data-type-line="">{step.example}</code> : null}
                </li>
              ))}
            </ol>
          </TypeLines>
          {posts.some((p) => p.slug === 'coupon-double-spend') ? (
            <p className="method-note">
              The lines in black come from one of my write-ups: <Link href="/ctf/coupon-double-spend">Two public coupons, one free order</Link>.
            </p>
          ) : null}
        </section>
      ) : null}

      {projects.length ? (
        <section className="band is-stacked" aria-labelledby="projects">
          <div className="band-head">
            <h2 id="projects">Things I built</h2>
            <p>Security tools, a language model, a blockchain, a game, and small versions of programs I use every day.</p>
            {projects.length > shown.length ? <Link href="/projects">All {projects.length} projects</Link> : null}
          </div>
          <ProjectCards projects={shown} />
        </section>
      ) : null}

      {settings.arsenal.length ? (
        <section className="band" aria-labelledby="arsenal">
          <div className="band-head">
            <h2 id="arsenal">Arsenal</h2>
            <p>What is installed on the machine I hunt from, by group.</p>
          </div>
          <dl className="groups">
            {settings.arsenal.map((g) => (
              <div key={g.group}>
                <dt>{g.group}</dt>
                <dd>{g.items.map((tool) => <span key={tool}>{tool}</span>)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </>
  );
}
