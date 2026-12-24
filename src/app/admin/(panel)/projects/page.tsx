import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { adminProjects } from '@/lib/data';

export const metadata: Metadata = { title: 'Projects' };

export default async function Projects() {
  await requireAdmin();
  const projects = await adminProjects();
  return (
    <>
      <div className="head"><h1>Projects</h1><Link className="btn is-main" href="/admin/projects/new">New project</Link></div>
      {projects.length ? (
        <div className="scroll" tabIndex={0} role="region" aria-label="Projects">
          <table className="grid">
            <thead><tr><th scope="col">Position</th><th scope="col">Name</th><th scope="col">Summary</th><th scope="col">State</th></tr></thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td>{p.sort}</td><td className="lead"><Link href={`/admin/projects/${p.id}`}>{p.name}</Link></td><td>{p.summary}</td>
                  <td><span className={`state${p.status === 'published' ? ' is-live' : ''}`}>{p.status === 'published' ? 'Published' : 'Draft'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="nothing">No projects yet. <Link href="/admin/projects/new">Add the first one</Link></p>}
    </>
  );
}
