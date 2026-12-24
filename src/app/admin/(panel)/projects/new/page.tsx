import type { Metadata } from 'next';
import { ProjectEditor } from '@/components/admin/project-editor';
import { requireAdmin } from '@/lib/auth';
import { adminProjects } from '@/lib/data';

export const metadata: Metadata = { title: 'New project' };

export default async function NewProject() {
  await requireAdmin();
  const last = Math.max(0, ...(await adminProjects()).map((p) => p.sort));
  return <ProjectEditor project={null} nextSort={Math.min(999, last + 1)} />;
}
