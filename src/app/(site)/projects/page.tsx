import type { Metadata } from 'next';
import Link from 'next/link';
import { CoreGraph } from '@/components/core-graph';
import { ProjectCards } from '@/components/project-cards';
import { listProjects } from '@/lib/data';
import { GROUP_KEYS, GROUPS } from '@/lib/repos';
import { CORE } from '@/lib/school';

export const metadata: Metadata = {
  title: 'Projects', description: 'Programs I wrote: security tools, a language model, a blockchain, a shell, games and more.', alternates: { canonical: '/projects' },
};

export default async function Projects() {
  const projects = await listProjects();
  const groups = GROUP_KEYS.map((key) => ({ key, name: GROUPS[key], projects: projects.filter((p) => p.group === key) })).filter((g) => g.projects.length);
  const inCore = new Set(CORE.flat().map((p) => p.slug));
  const pages = Object.fromEntries(projects.filter((p) => inCore.has(p.slug)).map((p) => [p.slug, p.summary]));
  const stack = projects.find((p) => p.slug === 'stack-language');
  return (
    <div className="page">
      <header className="page-head">
        <h1>Projects</h1>
        <p>Writing a small version of a thing is the quickest way to see how the real one works. Each project has its own page: what it does, how it works, and what went wrong on the way.</p>
      </header>
      {groups.length > 1 ? (
        <nav className="tags" aria-label="On this page">
          <a href="#42">42 common core</a>
          <a href="#alx">ALX</a>
          {groups.map((g) => <a key={g.key} href={`#${g.key}`}>{g.name} <span>{g.projects.length}</span></a>)}
        </nav>
      ) : null}
      <section id="42" className="school" aria-labelledby="school-42">
        <CoreGraph pages={pages}>
          <h2 id="school-42">42, finished</h2>
          <p>42 has no teachers and no lessons. You get a subject, you build it, and other students take it apart until it holds. I finished the common core, all seven circles of it.</p>
        </CoreGraph>
      </section>
      <section id="alx" className="school is-line" aria-labelledby="school-alx">
        <h2 id="school-alx">ALX, finished</h2>
        <p>
          The ALX software engineering programme: C, Python, data structures, Linux servers and the web.
          {stack ? <> My <Link href="/projects/stack-language">stack language interpreter</Link> comes from there.</> : null}
        </p>
      </section>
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
