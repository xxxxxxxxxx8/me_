import type { Metadata } from 'next';
import { ImageGrid } from '@/components/admin/image-grid';
import { requireAdmin } from '@/lib/auth';
import { adminMedia } from '@/lib/data';

export const metadata: Metadata = { title: 'Images' };

export default async function Images() {
  await requireAdmin();
  return (
    <>
      <div className="head"><h1>Images</h1></div>
      <p className="hint">Every upload is re-encoded, so location, camera and author data inside the file are gone. A picture stays private until a published page uses it.</p>
      <ImageGrid images={await adminMedia()} />
    </>
  );
}
