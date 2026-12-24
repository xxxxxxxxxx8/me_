import type { Metadata } from 'next';
import { ProjectCards } from '@/components/project-cards';
import { listProjects } from '@/lib/data';
import { GROUP_KEYS, GROUPS } from '@/lib/repos';

export const metadata: Metadata = {
  title: 'Projects', description: 'Programs I wrote: security tools, a language model, a blockchain, a shell, games and more.', alternates: { canonical: '/projects' },
};

export default async function Projects() {
  const projects = await listProjects();
  const groups = GROUP_KEYS.map((key) => ({ key, name: GROUPS[key], projects: projects.filter((p) => p.group === key) })).filter((g) => g.projects.length);
  return (
    <div className="page">
      <header className="page-head">
        <h1>Projects</h1>
        <p>Writing a small version of a thing is the quickest way to see how the real one works. Each project has its own page: what it does, how it works, and what went wrong on the way.</p>
      </header>
      {groups.length > 1 ? (
        <nav className="tags" aria-label="Topics on this page">
          {groups.map((g) => <a key={g.key} href={`#${g.key}`}>{g.name} <span>{g.projects.length}</span></a>)}
        </nav>
      ) : null}
      {groups.map((g) => (
        <section key={g.key} id={g.key} className="topic" aria-labelledby={`topic-${g.key}`}>
          <h2 id={`topic-${g.key}`}>{g.name}</h2>
          <ProjectCards projects={g.projects} />
        </section>
      ))}
      {projects.length ? null : <p className="empty">Nothing here yet.</p>}
    </div>
  );
}
