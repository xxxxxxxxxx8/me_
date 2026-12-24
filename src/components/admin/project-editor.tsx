'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { deleteProject, saveProject } from '@/app/admin/actions';
import type { Leak } from '@/lib/opsec';
import { GROUP_KEYS, GROUPS, type Group } from '@/lib/repos';
import type { Project } from '@/lib/types';
import { ConfirmButton } from './confirm-button';
import { LeakList } from './leak-list';

export function ProjectEditor({ project, nextSort }: { project: Project | null; nextSort: number }) {
  const router = useRouter();
  const id = project?.id ?? null;
  const [f, setF] = useState({
    name: project?.name ?? '', slug: project?.slug ?? '', group: project?.group ?? ('security' as Group), summary: project?.summary ?? '', body: project?.body ?? '', stack: project?.stack.join(', ') ?? '',
    url: project?.url ?? '', sort: String(project?.sort ?? nextSort), live: project?.status === 'published',
  });
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [leaks, setLeaks] = useState<Leak[]>([]);
  const [override, setOverride] = useState(false);
  const [busy, start] = useTransition();
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    start(async () => {
      const result = await saveProject(
        {
          id, name: f.name, slug: f.slug, group: f.group, summary: f.summary, body: f.body, url: f.url, sort: Math.max(0, Math.trunc(Number(f.sort)) || 0),
          stack: f.stack.split(',').map((s) => s.trim()).filter(Boolean), status: f.live ? 'published' : 'draft',
        },
        override,
      ).catch(() => null);
      if (!result) return setNotice({ ok: false, text: 'Nothing was saved: the server did not answer. Try again.' });
      if (!result.ok) {
        setLeaks(result.leaks ?? []);
        if (result.error) setNotice({ ok: false, text: result.error });
        return;
      }
      setLeaks([]);
      setOverride(false);
      if (!id) return router.push('/admin/projects'); // the list shows the new one
      setNotice({ ok: true, text: f.live ? 'Saved. The project page is up to date.' : 'Draft saved.' });
    });
  };

  return (
    <form className="stack-form" onSubmit={submit}>
      <h1>{f.name || 'New project'}</h1>
      <div aria-live="polite">{notice ? <p className={`note${notice.ok ? ' is-ok' : ' is-bad'}`}>{notice.text}</p> : null}</div>
      {leaks.length ? (
        <div className="note is-bad" role="alert">
          <b>Not saved yet. These words are on your hidden list:</b>
          <LeakList leaks={leaks} />
          <label className="tick"><input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} /> I looked at each one, and they are safe to publish</label>
        </div>
      ) : null}
      <label className="field"><span>Name</span><input value={f.name} required maxLength={80} onChange={(e) => set({ name: e.target.value })} /></label>
      <label className="field"><span>Address <small>Stays the same when you change the name. Empty means: made from the name.</small></span><input value={f.slug} maxLength={80} spellCheck={false} placeholder="my-project" onChange={(e) => set({ slug: e.target.value })} /></label>
      <label className="field is-short"><span>Topic</span><select value={f.group} onChange={(e) => set({ group: e.target.value as Group })}>{GROUP_KEYS.map((g) => <option key={g} value={g}>{GROUPS[g]}</option>)}</select></label>
      <label className="field"><span>Summary <small>One sentence</small></span><textarea rows={2} maxLength={300} value={f.summary} onChange={(e) => set({ summary: e.target.value })} /></label>
      <label className="field"><span>Text <small>Markdown</small></span><textarea rows={12} className="mono" value={f.body} onChange={(e) => set({ body: e.target.value })} /></label>
      <label className="field"><span>Built with <small>Separated by commas</small></span><input value={f.stack} onChange={(e) => set({ stack: e.target.value })} /></label>
      <label className="field"><span>Link <small>Optional. A public repository can show who you are, so check it first.</small></span><input value={f.url} inputMode="url" maxLength={500} onChange={(e) => set({ url: e.target.value })} /></label>
      <label className="field is-short"><span>Position <small>Small numbers come first</small></span><input type="number" min={0} max={999} value={f.sort} onChange={(e) => set({ sort: e.target.value })} /></label>
      <label className="tick"><input type="checkbox" checked={f.live} onChange={(e) => set({ live: e.target.checked })} /> Show on the site</label>
      <div className="btns">
        <button className="btn is-main" disabled={busy}>{busy ? 'Saving' : 'Save project'}</button>
        {id ? <ConfirmButton label="Delete project" title={`Delete ${f.name || 'this project'}?`} text="It disappears from the site and from here for good." confirm="Delete it" action={() => deleteProject(id)} /> : null}
      </div>
    </form>
  );
}
