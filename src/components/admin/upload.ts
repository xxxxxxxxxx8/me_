export type Uploaded = { id: string; name: string; width: number; height: number; url: string };

const EDGE = 2000;

/** Large screenshots are scaled down in the browser first, so they fit through Vercel's 4.5 MB limit. */
async function shrink(file: File): Promise<Blob> {
  if (file.type === 'image/gif') return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  if (bitmap.width <= EDGE && file.size < 3_000_000) return file;
  const scale = Math.min(1, EDGE / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? file), 'image/webp', 0.92));
}

export async function uploadImage(file: File): Promise<Uploaded> {
  const response = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'x-file-name': encodeURIComponent(file.name.slice(0, 100)) },
    body: await shrink(file),
  }).catch(() => null);
  if (!response) throw new Error('The upload did not reach the server. Check your connection and try again.');
  const data = await response.json().catch(() => ({ error: 'The server gave an answer I could not read. Try again.' }));
  if (!response.ok) throw new Error(data.error);
  return data;
}

export const pictures = (list: FileList | undefined | null) => [...(list ?? [])].filter((f) => f.type.startsWith('image/'));
