'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { deleteImage } from '@/app/admin/actions';
import type { Media } from '@/lib/types';
import { ConfirmButton } from './confirm-button';
import { pictures, uploadImage } from './upload';

export function ImageGrid({ images }: { images: (Media & { used: boolean })[] }) {
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const upload = async (files: File[]) => {
    if (!files.length) return;
    setBusy(true);
    setNotice(null);
    let done = 0;
    try {
      for (const file of files) { await uploadImage(file); done++; }
      setNotice({ ok: true, text: `${done} ${done === 1 ? 'picture' : 'pictures'} uploaded.` });
    } catch (error) {
      setNotice({ ok: false, text: `${done ? `${done} uploaded, then one failed. ` : ''}${(error as Error).message}` });
    } finally {
      setBusy(false);
      router.refresh();
    }
  };
  const copy = async (m: Media) => {
    const text = `![Describe what the picture shows](/media/${m.id}#${m.width}x${m.height} "Caption")`;
    try { await navigator.clipboard.writeText(text); setNotice({ ok: true, text: 'Copied. Paste it into a write-up.' }); }
    catch { setNotice({ ok: false, text: `Copy this by hand: ${text}` }); }
  };

  return (
    <>
      <div className="btns">
        <button type="button" className="btn is-main" disabled={busy} onClick={() => picker.current?.click()}>{busy ? 'Uploading' : 'Upload pictures'}</button>
        <input ref={picker} type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif" multiple hidden onChange={(e) => { void upload(pictures(e.target.files)); e.target.value = ''; }} />
      </div>
      <div aria-live="polite">{notice ? <p className={`note${notice.ok ? ' is-ok' : ' is-bad'}`}>{notice.text}</p> : null}</div>
      {images.length ? (
        <ul className="images">
          {images.map((m) => (
            <li key={m.id}>
              <a href={`/media/${m.id}`} target="_blank" className="thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/media/${m.id}`} width={m.width} height={m.height} alt={m.name} loading="lazy" />
              </a>
              <p><b>{m.name}</b><br />{m.width} by {m.height}, {Math.max(1, Math.round(m.bytes / 1024))} KB<br />{m.used ? 'In use' : 'Not used yet, so nobody else can open it'}</p>
              <div className="btns">
                <button type="button" className="btn is-quiet is-small" onClick={() => copy(m)}>Copy Markdown</button>
                <ConfirmButton
                  label="Delete" title="Delete this picture?" confirm="Delete it" action={() => deleteImage(m.id)}
                  text={`${m.used ? 'A page still uses it and will show a gap. ' : ''}Copies can stay in browser caches for up to an hour.`}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="nothing">No pictures yet. Upload one here, or paste a screenshot straight into a write-up.</p>}
    </>
  );
}
