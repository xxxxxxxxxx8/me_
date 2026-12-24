import Link from 'next/link';
import type { ProjectCard } from '@/lib/data';
import { Thumb } from './thumb';

/** The `pacman -Qg` line: group/name [live demo]. */
export function ProjectLine({ project }: { project: Pick<ProjectCard, 'group' | 'slug' | 'live'> }) {
  return (
    <p className="pkg-line">
      <span className="pkg-repo">{project.group}/</span><span className="pkg-name">{project.slug}</span>
      {project.live ? <span className="pkg-read"> [live demo]</span> : null}
    </p>
  );
}

export function ProjectCards({ projects, level = 3 }: { projects: ProjectCard[]; level?: 2 | 3 }) {
  const Title = `h${level}` as const;
  return (
    <ul className="cards">
      {projects.map((p) => (
        <li key={p.slug} id={p.slug} className="card">
          {p.shot ? <Thumb src={p.shot} className="card-shot" /> : null}
          <div className="card-copy">
            <ProjectLine project={p} />
            <Title className="card-title"><Link href={`/projects/${p.slug}`}>{p.name}</Link></Title>
            <p>{p.summary}</p>
            <p className="stack">{p.stack.join(', ')}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
