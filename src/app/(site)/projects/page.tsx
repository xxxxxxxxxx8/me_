import type { Metadata } from 'next';
import { SmartLink } from '@/components/smart-link';
import { listProjects } from '@/lib/data';
import { renderMarkdown } from '@/lib/markdown';
import { projectAnchor } from '@/lib/site';
import { safeHref } from '@/lib/urls';

export const metadata: Metadata = {
  title: 'Projects', description: 'Programs I wrote, from security tools to a web server in assembly.', alternates: { canonical: '/projects' },
};

export default async function Projects() {
  const projects = await Promise.all((await listProjects()).map(async (p) => ({ ...p, anchor: projectAnchor(p), content: (await renderMarkdown(p.body, p.name)).content })));
  return (
    <div className="page">
      <header className="page-head">
        <h1>Projects</h1>
        <p>Security tools, a game, and small versions of programs I use every day. Writing one is the quickest way to see how the real one works.</p>
      </header>
      {projects.length > 4 ? (
        <nav className="tags" aria-label="Projects on this page">
          {projects.map((p) => <a key={p.id} href={`#${p.anchor}`}>{p.name}</a>)}
        </nav>
      ) : null}
      {projects.length ? projects.map((p) => (
        <section key={p.id} id={p.anchor} className="project" aria-labelledby={`p-${p.anchor}`}>
          <div className="project-head">
            <h2 id={`p-${p.anchor}`}>{p.name}</h2>
            <p>{p.summary}</p>
            <p className="stack">{p.stack.join(', ')}</p>
            {safeHref(p.url) ? <p><SmartLink href={safeHref(p.url)}>Open {p.name}</SmartLink></p> : null}
          </div>
          <div className="prose">{p.content}</div>
        </section>
      )) : <p className="empty">Nothing here yet.</p>}
    </div>
  );
}
