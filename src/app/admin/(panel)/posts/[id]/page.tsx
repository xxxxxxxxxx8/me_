import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostEditor } from '@/components/admin/post-editor';
import { requireAdmin } from '@/lib/auth';
import { adminPost } from '@/lib/data';
import { renderMarkdown } from '@/lib/markdown';

export const metadata: Metadata = { title: 'Edit write-up' };

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const post = await adminPost((await params).id);
  if (!post) notFound();
  return <PostEditor key={post.id} post={post} firstPreview={(await renderMarkdown(post.body)).content} />;
}
