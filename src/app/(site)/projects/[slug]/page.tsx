import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Demo } from '@/components/demos';
import { Facts } from '@/components/facts';
import { ProjectCards, ProjectLine } from '@/components/project-cards';
import { SmartLink } from '@/components/smart-link';
import { getProject, getSettings, listProjects } from '@/lib/data';
import { leadDemo } from '@/lib/demos';
import { renderMarkdown } from '@/lib/markdown';
import { GROUPS } from '@/lib/repos';
import { madeAt } from '@/lib/school';
import { safeHref } from '@/lib/urls';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [project, { handle }] = await Promise.all([getProject((await params).slug), getSettings()]);
  if (!project) return {};
  const url = `/projects/${project.slug}`;
  return {
    title: project.name,
    description: project.summary,
    alternates: { canonical: url },
    openGraph: { type: 'article', url, title: project.name, description: project.summary, siteName: handle, images: [`/og${url}`] },
  };
}

export default async function ProjectPage({ params }: Props) {
  const project = await getProject((await params).slug);
  if (!project) notFound();
  const { demo, rest } = leadDemo(project.body);
  const [{ content, toc }, all] = await Promise.all([renderMarkdown(rest, project.name), listProjects()]);
  const more = all.filter((p) => p.slug !== project.slug && p.group === project.group).slice(0, 3);
  const url = safeHref(project.url), school = madeAt(project.slug);

  return (
    <article className="post">
      <header className="post-head">
        <ProjectLine project={{ ...project, live: false }} />
        <h1>{project.name}</h1>
        <p>{project.summary}</p>
      </header>
      {demo ? <div className="stage"><Demo name={demo} /></div> : null}
      <div className="post-grid">
        <aside className="post-side" aria-label="Details">
          <Facts
            items={[
              { label: 'Topic', value: <Link href={`/projects#${project.group}`}>{GROUPS[project.group]}</Link> },
              ...(school ? [{ label: 'Made at', value: <Link href={school.href}>{school.name}</Link> }] : []),
              ...(project.stack.length ? [{ label: 'Built with', value: project.stack.join(', ') }] : []),
              ...(url ? [{ label: 'Link', value: <SmartLink href={url}>Open {project.name}</SmartLink> }] : []),
            ]}
          />
          {toc.length > 2 ? (
            <nav className="toc" aria-label="On this page">
              <ol>{toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.text}</a></li>)}</ol>
            </nav>
          ) : null}
        </aside>
        <div className="prose">{content}</div>
      </div>
      <footer className="post-foot">
        {more.length ? (
          <section aria-labelledby="more">
            <h2 id="more">More like this</h2>
            <ProjectCards projects={more} />
          </section>
        ) : null}
        <p><Link href="/projects">All projects</Link></p>
      </footer>
    </article>
  );
}
