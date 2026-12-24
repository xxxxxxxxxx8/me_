import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProjectEditor } from '@/components/admin/project-editor';
import { requireAdmin } from '@/lib/auth';
import { adminProject } from '@/lib/data';

export const metadata: Metadata = { title: 'Edit project' };

export default async function EditProject({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const project = await adminProject((await params).id);
  if (!project) notFound();
  return <ProjectEditor key={project.id} project={project} nextSort={project.sort} />;
}
